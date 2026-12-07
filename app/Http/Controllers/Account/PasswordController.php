<?php

namespace App\Http\Controllers\Account;

use App\Http\Controllers\Controller;
use App\Http\Requests\Account\ChangePasswordRequest;
use App\Models\User;
use App\Services\Auth\JwtCookieService;
use App\Services\Auth\RefreshTokenService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class PasswordController extends Controller
{
    public function __construct(
        private readonly RefreshTokenService $refreshTokens,
        private readonly JwtCookieService $jwtCookies,
    ) {}

    public function edit(): Response
    {
        return Inertia::render('account/password');
    }

    public function update(ChangePasswordRequest $request): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        /** @var array{current_password: string, password: string} $validated */
        $validated = $request->validated();

        if (! Hash::check($validated['current_password'], $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => 'The provided password does not match your current password.',
            ]);
        }

        $user->update([
            'password' => Hash::make($validated['password']),
        ]);

        // Revoke all old refresh tokens and issue a clean rotated session for this device.
        $this->refreshTokens->revokeAllForUser($user->id);
        $newSession = $this->refreshTokens->issueSession($user, $request, false);
        $this->jwtCookies->queueAuthCookies(
            $newSession['access_token'],
            $newSession['refresh_token'],
            false,
        );

        if ($request->hasSession()) {
            $request->session()->regenerateToken();
        }

        return back()->with(
            'status',
            'Your password has been updated and previous sessions have been revoked.',
        );
    }
}
