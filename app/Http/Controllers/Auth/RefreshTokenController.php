<?php

namespace App\Http\Controllers\Auth;

use App\Exceptions\JwtAuthenticationException;
use App\Http\Controllers\Controller;
use App\Services\Auth\JwtCookieService;
use App\Services\Auth\RefreshTokenService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class RefreshTokenController extends Controller
{
    public function __construct(
        private readonly RefreshTokenService $refreshTokens,
        private readonly JwtCookieService $jwtCookies,
    ) {}

    public function store(Request $request): JsonResponse|RedirectResponse
    {
        $rawRefreshToken = $request->cookie($this->jwtCookies->refreshCookieName());

        try {
            if (! is_string($rawRefreshToken) || $rawRefreshToken === '') {
                throw JwtAuthenticationException::invalid('Refresh token cookie is missing.');
            }

            $rotated = $this->refreshTokens->rotate($rawRefreshToken, $request);

            $this->jwtCookies->queueAuthCookies(
                $rotated['access_token'],
                $rotated['refresh_token'],
                $rotated['model']->remember,
            );

            if (! $request->header('X-Inertia') && $request->expectsJson()) {
                return response()->json([
                    'message' => 'Authentication token refreshed.',
                ]);
            }

            return back();
        } catch (JwtAuthenticationException $exception) {
            $this->jwtCookies->clearAuthCookies();

            if (! $request->header('X-Inertia') && $request->expectsJson()) {
                return response()->json([
                    'message' => $exception->getMessage(),
                    'reason' => $exception->reason,
                ], 401);
            }

            return redirect()
                ->route('login')
                ->with('error', 'Your session has expired. Please sign in again.');
        }
    }
}
