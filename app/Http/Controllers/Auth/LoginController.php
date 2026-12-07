<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Models\User;
use App\Services\Auth\JwtCookieService;
use App\Services\Auth\RefreshTokenService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class LoginController extends Controller
{
    /**
     * Constant bcrypt hash used for dummy comparison when email does not exist,
     * preventing timing-based user enumeration.
     */
    private const DUMMY_PASSWORD_HASH = '$2y$04$usesomesillystringfore7hnbRJHxXVLeakoG8K30oukPsA.ztMG';

    public function __construct(
        private readonly RefreshTokenService $refreshTokens,
        private readonly JwtCookieService $jwtCookies,
    ) {}

    public function create(): Response
    {
        return Inertia::render('login');
    }

    public function store(LoginRequest $request): RedirectResponse
    {
        /** @var array{email: string, password: string, remember?: bool} $validated */
        $validated = $request->validated();

        $user = User::query()->where('email', $validated['email'])->first();

        if ($user === null) {
            Hash::check($validated['password'], self::DUMMY_PASSWORD_HASH);

            throw ValidationException::withMessages([
                'email' => 'Invalid email address or password.',
            ]);
        }

        if (! Hash::check($validated['password'], $user->password)) {
            throw ValidationException::withMessages([
                'email' => 'Invalid email address or password.',
            ]);
        }

        $remember = $request->boolean('remember');
        $session = $this->refreshTokens->issueSession($user, $request, $remember);

        $this->jwtCookies->queueAuthCookies(
            $session['access_token'],
            $session['refresh_token'],
            $remember,
        );

        $request->session()->regenerateToken();

        if (! $user->hasVerifiedEmail()) {
            return redirect()
                ->route('verification.notice')
                ->with('status', 'Please verify your email address before entering your workspace.');
        }

        return redirect()->intended(route('dashboard'));
    }

    public function destroy(Request $request): RedirectResponse|JsonResponse
    {
        $rawRefreshToken = $request->cookie($this->jwtCookies->refreshCookieName());
        if (is_string($rawRefreshToken) && $rawRefreshToken !== '') {
            $this->refreshTokens->revokeByRawToken($rawRefreshToken);
        }

        $sessionId = $request->attributes->get('jwt_session_id');
        if (is_int($sessionId)) {
            $this->refreshTokens->revokeBySessionId($sessionId);
        }

        $this->jwtCookies->clearAuthCookies();
        Auth::forgetGuards();

        if ($request->hasSession()) {
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        if (! $request->header('X-Inertia') && $request->expectsJson()) {
            return response()->json(['message' => 'Signed out successfully.']);
        }

        return redirect()
            ->route('login')
            ->with('status', 'You have been signed out.');
    }
}
