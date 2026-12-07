<?php

namespace App\Http\Middleware;

use App\Exceptions\JwtAuthenticationException;
use App\Models\RefreshToken;
use App\Models\User;
use App\Services\Auth\JwtCookieService;
use App\Services\Auth\JwtTokenService;
use App\Services\Auth\RefreshTokenService;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class ResolveJwtUser
{
    public function __construct(
        private readonly JwtTokenService $jwtTokens,
        private readonly RefreshTokenService $refreshTokens,
        private readonly JwtCookieService $jwtCookies,
    ) {}

    /**
     * Resolve the authenticated user from JWT access cookie or Bearer header,
     * transparently rotating valid refresh cookies when the access cookie expires.
     *
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        // Enforce strict per-request JWT resolution with no fallback to prior guard state.
        Auth::forgetGuards();
        $request->setUserResolver(fn (): null => null);

        $bearerToken = $request->bearerToken();
        $cookieAccessToken = $request->cookie($this->jwtCookies->accessCookieName());
        $rawAccessToken = is_string($bearerToken) && $bearerToken !== ''
            ? $bearerToken
            : (is_string($cookieAccessToken) ? $cookieAccessToken : null);

        $usingBearer = is_string($bearerToken) && $bearerToken !== '';

        if ($rawAccessToken !== null && $rawAccessToken !== '') {
            try {
                $claims = $this->jwtTokens->verifyAccessToken($rawAccessToken);
                $sessionId = $claims['session_id'];

                if ($sessionId !== null) {
                    $activeSession = RefreshToken::query()
                        ->active()
                        ->whereKey($sessionId)
                        ->where('user_id', $claims['user_id'])
                        ->first();

                    if ($activeSession === null) {
                        throw JwtAuthenticationException::revoked();
                    }
                }

                $user = User::query()->find($claims['user_id']);
                if ($user === null) {
                    throw JwtAuthenticationException::invalid();
                }

                $this->bindAuthenticatedUser($request, $user, $sessionId);

                return $next($request);
            } catch (JwtAuthenticationException $exception) {
                $request->attributes->set('jwt_auth_error', $exception->reason);

                // Never auto-refresh raw Authorization: Bearer requests or invalid/tampered access tokens.
                if ($usingBearer || $exception->reason !== 'expired') {
                    if (! $usingBearer) {
                        $this->jwtCookies->clearAuthCookies();
                    }

                    return $next($request);
                }
            }
        }

        // Transparent refresh rotation on normal web/Inertia requests when refresh cookie is valid.
        if (! $usingBearer && ! $request->is('auth/refresh', 'logout')) {
            $rawRefreshToken = $request->cookie($this->jwtCookies->refreshCookieName());

            if (is_string($rawRefreshToken) && $rawRefreshToken !== '') {
                try {
                    $rotated = $this->refreshTokens->rotate($rawRefreshToken, $request);
                    $this->jwtCookies->queueAuthCookies(
                        $rotated['access_token'],
                        $rotated['refresh_token'],
                        $rotated['model']->remember,
                    );
                    $request->attributes->remove('jwt_auth_error');
                    $this->bindAuthenticatedUser($request, $rotated['user'], $rotated['model']->id);
                } catch (JwtAuthenticationException $exception) {
                    $request->attributes->set('jwt_auth_error', $exception->reason);
                    $this->jwtCookies->clearAuthCookies();
                }
            }
        }

        return $next($request);
    }

    private function bindAuthenticatedUser(
        Request $request,
        User $user,
        ?int $sessionId,
    ): void {
        Auth::setUser($user);
        $request->setUserResolver(fn (): User => $user);
        $request->attributes->set('jwt_session_id', $sessionId);
    }
}
