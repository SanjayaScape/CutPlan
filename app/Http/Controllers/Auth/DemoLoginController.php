<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\Auth\JwtCookieService;
use App\Services\Auth\RefreshTokenService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DemoLoginController extends Controller
{
    public const DEMO_EMAIL = 'demo@cutplan.app';

    public const DEMO_NAME = 'Demo Studio';

    public function __construct(
        private readonly RefreshTokenService $refreshTokens,
        private readonly JwtCookieService $jwtCookies,
    ) {}

    public function store(Request $request): RedirectResponse
    {
        $demoUser = User::query()->firstOrCreate(
            ['email' => self::DEMO_EMAIL],
            [
                'name' => self::DEMO_NAME,
                'email_verified_at' => now(),
                'password' => Hash::make(Str::random(32)),
            ],
        );

        if (! $demoUser->hasVerifiedEmail()) {
            $demoUser->forceFill(['email_verified_at' => now()])->save();
        }

        $session = $this->refreshTokens->issueSession($demoUser, $request, false);

        $this->jwtCookies->queueAuthCookies(
            $session['access_token'],
            $session['refresh_token'],
            false,
        );

        $request->session()->regenerateToken();

        return redirect()
            ->route('dashboard')
            ->with('status', 'Signed in with Demo Account.');
    }
}
