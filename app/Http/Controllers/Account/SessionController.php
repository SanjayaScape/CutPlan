<?php

namespace App\Http\Controllers\Account;

use App\Http\Controllers\Controller;
use App\Models\RefreshToken;
use App\Models\User;
use App\Services\Auth\JwtCookieService;
use App\Services\Auth\RefreshTokenService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SessionController extends Controller
{
    public function __construct(
        private readonly RefreshTokenService $refreshTokens,
        private readonly JwtCookieService $jwtCookies,
    ) {}

    public function index(Request $request): Response
    {
        /** @var User $user */
        $user = $request->user();
        $currentSessionId = $request->attributes->get('jwt_session_id');

        $sessions = RefreshToken::query()
            ->active()
            ->where('user_id', $user->id)
            ->orderByDesc('last_used_at')
            ->orderByDesc('id')
            ->get()
            ->map(fn (RefreshToken $token): array => [
                'id' => $token->id,
                'device_name' => $token->device_name ?? 'Web Browser',
                'ip_address' => $token->ip_address,
                'last_used_at' => $token->last_used_at?->toIso8601String(),
                'created_at' => $token->created_at?->toIso8601String(),
                'expires_at' => $token->expires_at->toIso8601String(),
                'is_current' => is_int($currentSessionId) && $token->id === $currentSessionId,
            ])
            ->values()
            ->all();

        return Inertia::render('account/sessions', [
            'sessions' => $sessions,
        ]);
    }

    public function destroy(Request $request, int $sessionId): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        $currentSessionId = $request->attributes->get('jwt_session_id');

        $revoked = $this->refreshTokens->revokeSessionForUser($user, $sessionId);

        if (! $revoked) {
            abort(404);
        }

        if (is_int($currentSessionId) && $currentSessionId === $sessionId) {
            $this->jwtCookies->clearAuthCookies();
            if ($request->hasSession()) {
                $request->session()->invalidate();
                $request->session()->regenerateToken();
            }

            return redirect()
                ->route('login')
                ->with('status', 'Current session ended. Please sign in again.');
        }

        return back()->with('status', 'Selected device session has been signed out.');
    }

    public function destroyOthers(Request $request): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        $currentSessionId = $request->attributes->get('jwt_session_id');
        $keepId = is_int($currentSessionId) ? $currentSessionId : null;

        $count = $this->refreshTokens->revokeOtherSessions($user, $keepId);

        return back()->with(
            'status',
            $count > 0
                ? "Signed out {$count} other active session(s)."
                : 'No other active sessions found.',
        );
    }

    public function destroyAll(Request $request): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        $this->refreshTokens->revokeAllForUser($user->id);
        $this->jwtCookies->clearAuthCookies();

        if ($request->hasSession()) {
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return redirect()
            ->route('login')
            ->with('status', 'All active sessions have been revoked. Please sign in again.');
    }
}
