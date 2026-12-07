<?php

namespace App\Services\Auth;

use App\Exceptions\JwtAuthenticationException;
use App\Models\RefreshToken;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class RefreshTokenService
{
    public function __construct(
        private readonly JwtTokenService $jwtTokens,
    ) {}

    /**
     * Issue a new refresh token session and bound JWT access token.
     *
     * @return array{access_token: string, refresh_token: string, model: RefreshToken}
     */
    public function issueSession(
        User $user,
        Request $request,
        bool $remember = false,
    ): array {
        $rawRefreshToken = bin2hex(random_bytes(32));
        $ttlDays = $this->resolveTtlDays($remember);

        $refreshModel = RefreshToken::query()->create([
            'user_id' => $user->id,
            'token_hash' => $this->hashToken($rawRefreshToken),
            'device_name' => $this->parseDeviceName($request->userAgent()),
            'ip_address' => $request->ip(),
            'user_agent' => $this->truncateUserAgent($request->userAgent()),
            'remember' => $remember,
            'expires_at' => now()->addDays($ttlDays),
            'last_used_at' => now(),
        ]);

        $accessToken = $this->jwtTokens->issueAccessToken($user, $refreshModel->id);

        return [
            'access_token' => $accessToken,
            'refresh_token' => $rawRefreshToken,
            'model' => $refreshModel,
        ];
    }

    /**
     * Rotate a valid refresh token into a new refresh token + new access token.
     *
     * Detects replay of rotated tokens and revokes all active tokens for that user.
     *
     * @return array{user: User, access_token: string, refresh_token: string, model: RefreshToken}
     */
    public function rotate(string $rawRefreshToken, Request $request): array
    {
        $trimmed = trim($rawRefreshToken);
        if ($trimmed === '') {
            throw JwtAuthenticationException::invalid('Refresh token is missing.');
        }

        $tokenHash = $this->hashToken($trimmed);

        /** @var RefreshToken|null $existing */
        $existing = RefreshToken::query()
            ->with('user')
            ->where('token_hash', $tokenHash)
            ->first();

        if ($existing === null) {
            throw JwtAuthenticationException::invalid('Refresh token is invalid.');
        }

        if ($existing->isRevoked()) {
            if ($existing->replaced_by !== null) {
                // Token reuse detected after rotation: revoke all active sessions for safety.
                $this->revokeAllForUser($existing->user_id);
            }

            throw JwtAuthenticationException::revoked('Refresh token has been revoked.');
        }

        if ($existing->isExpired()) {
            $existing->update(['revoked_at' => now()]);

            throw JwtAuthenticationException::expired('Refresh token has expired.');
        }

        $user = $existing->user;

        return DB::transaction(function () use ($existing, $user, $request): array {
            $newRawRefreshToken = bin2hex(random_bytes(32));
            $remember = $existing->remember;
            $ttlDays = $this->resolveTtlDays($remember);

            $replacement = RefreshToken::query()->create([
                'user_id' => $user->id,
                'token_hash' => $this->hashToken($newRawRefreshToken),
                'device_name' => $request->userAgent() !== null
                    ? $this->parseDeviceName($request->userAgent())
                    : ($existing->device_name ?? 'Web Browser'),
                'ip_address' => $request->ip() ?? $existing->ip_address,
                'user_agent' => $this->truncateUserAgent($request->userAgent()) ?? $existing->user_agent,
                'remember' => $remember,
                'expires_at' => now()->addDays($ttlDays),
                'last_used_at' => now(),
            ]);

            $existing->update([
                'revoked_at' => now(),
                'replaced_by' => $replacement->id,
                'last_used_at' => now(),
            ]);

            $accessToken = $this->jwtTokens->issueAccessToken($user, $replacement->id);

            return [
                'user' => $user,
                'access_token' => $accessToken,
                'refresh_token' => $newRawRefreshToken,
                'model' => $replacement,
            ];
        });
    }

    public function revokeByRawToken(?string $rawRefreshToken): void
    {
        if ($rawRefreshToken === null || trim($rawRefreshToken) === '') {
            return;
        }

        RefreshToken::query()
            ->where('token_hash', $this->hashToken(trim($rawRefreshToken)))
            ->whereNull('revoked_at')
            ->update(['revoked_at' => now()]);
    }

    public function revokeBySessionId(?int $sessionId): void
    {
        if ($sessionId === null) {
            return;
        }

        RefreshToken::query()
            ->whereKey($sessionId)
            ->whereNull('revoked_at')
            ->update(['revoked_at' => now()]);
    }

    public function revokeSessionForUser(User $user, int $sessionId): bool
    {
        $affected = RefreshToken::query()
            ->where('user_id', $user->id)
            ->whereKey($sessionId)
            ->whereNull('revoked_at')
            ->update(['revoked_at' => now()]);

        return $affected > 0;
    }

    public function revokeOtherSessions(User $user, ?int $keepSessionId): int
    {
        $query = RefreshToken::query()
            ->where('user_id', $user->id)
            ->whereNull('revoked_at');

        if ($keepSessionId !== null) {
            $query->where('id', '!=', $keepSessionId);
        }

        return $query->update(['revoked_at' => now()]);
    }

    public function revokeAllForUser(int $userId): int
    {
        return RefreshToken::query()
            ->where('user_id', $userId)
            ->whereNull('revoked_at')
            ->update(['revoked_at' => now()]);
    }

    public function hashToken(string $rawToken): string
    {
        return hash('sha256', $rawToken);
    }

    private function resolveTtlDays(bool $remember): int
    {
        $days = $remember
            ? (int) config('jwt.remember_refresh_ttl_days', 30)
            : (int) config('jwt.refresh_ttl_days', 7);

        return max(1, $days);
    }

    private function truncateUserAgent(?string $userAgent): ?string
    {
        if ($userAgent === null || trim($userAgent) === '') {
            return null;
        }

        return mb_substr(trim($userAgent), 0, 500);
    }

    private function parseDeviceName(?string $userAgent): string
    {
        if ($userAgent === null || trim($userAgent) === '') {
            return 'Web Browser';
        }

        $browser = match (true) {
            str_contains($userAgent, 'Edg/') => 'Edge',
            str_contains($userAgent, 'Chrome/') => 'Chrome',
            str_contains($userAgent, 'Firefox/') => 'Firefox',
            str_contains($userAgent, 'Safari/') => 'Safari',
            default => 'Browser',
        };

        $platform = match (true) {
            str_contains($userAgent, 'Windows') => 'Windows',
            str_contains($userAgent, 'Mac OS X') || str_contains($userAgent, 'Macintosh') => 'macOS',
            str_contains($userAgent, 'Android') => 'Android',
            str_contains($userAgent, 'iPhone') || str_contains($userAgent, 'iPad') => 'iOS',
            str_contains($userAgent, 'Linux') => 'Linux',
            default => 'Device',
        };

        return "{$browser} on {$platform}";
    }
}
