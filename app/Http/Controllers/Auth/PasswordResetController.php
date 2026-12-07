<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ForgotPasswordRequest;
use App\Http\Requests\Auth\ResetPasswordRequest;
use App\Models\User;
use App\Services\Auth\JwtCookieService;
use App\Services\Auth\RefreshTokenService;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class PasswordResetController extends Controller
{
    public function __construct(
        private readonly RefreshTokenService $refreshTokens,
        private readonly JwtCookieService $jwtCookies,
    ) {}

    public function createRequest(): Response
    {
        return Inertia::render('forgot-password');
    }

    public function sendLink(ForgotPasswordRequest $request): RedirectResponse
    {
        Password::broker()->sendResetLink($request->only('email'));

        // Always return an identical message to prevent user enumeration.
        return back()->with(
            'status',
            'If an account exists for that email address, we have sent a password reset link.',
        );
    }

    public function createReset(Request $request, string $token): Response
    {
        $email = $request->query('email', '');

        return Inertia::render('reset-password', [
            'token' => $token,
            'email' => is_string($email) ? $email : '',
        ]);
    }

    public function reset(ResetPasswordRequest $request): RedirectResponse
    {
        $status = Password::broker()->reset(
            $request->only('email', 'password', 'password_confirmation', 'token'),
            function (User $user, string $password): void {
                $user->forceFill([
                    'password' => Hash::make($password),
                    'remember_token' => Str::random(60),
                ])->save();

                $this->refreshTokens->revokeAllForUser($user->id);

                event(new PasswordReset($user));
            },
        );

        if ($status !== Password::PASSWORD_RESET) {
            throw ValidationException::withMessages([
                'email' => [__($status)],
            ]);
        }

        $this->jwtCookies->clearAuthCookies();

        if ($request->hasSession()) {
            $request->session()->regenerateToken();
        }

        return redirect()
            ->route('login')
            ->with('status', 'Your password has been reset. Please sign in with your new password.');
    }
}
