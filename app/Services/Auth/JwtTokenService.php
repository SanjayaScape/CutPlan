<?php

namespace App\Services\Auth;

use App\Exceptions\JwtAuthenticationException;
use App\Models\User;
use DomainException;
use Firebase\JWT\BeforeValidException;
use Firebase\JWT\ExpiredException;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use Firebase\JWT\SignatureInvalidException;
use Illuminate\Support\Str;
use Throwable;
use UnexpectedValueException;

class JwtTokenService
{
    public function issueAccessToken(
        User $user,
        ?int $sessionId = null,
        ?int $ttlMinutesOverride = null,
    ): string {
        $now = now()->getTimestamp();
        $ttlMinutes = $ttlMinutesOverride ?? max(1, (int) config('jwt.access_ttl_minutes', 15));

        $payload = [
            'iss' => (string) config('jwt.issuer'),
            'aud' => (string) config('jwt.audience'),
            'iat' => $now,
            'nbf' => $now,
            'exp' => $now + ($ttlMinutes * 60),
            'sub' => (string) $user->getKey(),
            'jti' => (string) Str::uuid(),
            'sid' => $sessionId,
            'typ' => 'access',
        ];

        return JWT::encode($payload, $this->signingKey(), $this->algorithm());
    }

    /**
     * Verify a JWT access token signature, expiration, and claims.
     *
     * @return array{user_id: int, session_id: int|null, jti: string, exp: int}
     */
    public function verifyAccessToken(string $jwt): array
    {
        $trimmed = trim($jwt);
        if ($trimmed === '') {
            throw JwtAuthenticationException::invalid('Access token is empty.');
        }

        try {
            JWT::$timestamp = now()->getTimestamp();
            $decoded = JWT::decode(
                $trimmed,
                new Key($this->signingKey(), $this->algorithm()),
            );
        } catch (ExpiredException) {
            throw JwtAuthenticationException::expired();
        } catch (SignatureInvalidException|BeforeValidException|DomainException|UnexpectedValueException) {
            throw JwtAuthenticationException::invalid();
        } catch (Throwable) {
            throw JwtAuthenticationException::invalid();
        } finally {
            JWT::$timestamp = null;
        }

        $issuer = (string) config('jwt.issuer');
        $audience = (string) config('jwt.audience');

        if (($decoded->iss ?? null) !== $issuer || ($decoded->aud ?? null) !== $audience) {
            throw JwtAuthenticationException::invalid('Token issuer or audience mismatch.');
        }

        if (($decoded->typ ?? null) !== 'access') {
            throw JwtAuthenticationException::invalid('Unexpected token type.');
        }

        $sub = $decoded->sub ?? null;
        if (! is_string($sub) && ! is_int($sub)) {
            throw JwtAuthenticationException::invalid('Invalid token subject.');
        }

        $userId = (int) $sub;
        if ($userId <= 0) {
            throw JwtAuthenticationException::invalid('Invalid token subject ID.');
        }

        $sid = isset($decoded->sid) && is_numeric($decoded->sid)
            ? (int) $decoded->sid
            : null;

        return [
            'user_id' => $userId,
            'session_id' => $sid,
            'jti' => isset($decoded->jti) && is_string($decoded->jti) ? $decoded->jti : '',
            'exp' => isset($decoded->exp) && is_numeric($decoded->exp) ? (int) $decoded->exp : 0,
        ];
    }

    private function algorithm(): string
    {
        $algo = config('jwt.algo', 'HS256');

        return is_string($algo) && $algo !== '' ? $algo : 'HS256';
    }

    private function signingKey(): string
    {
        $secret = config('jwt.secret');
        if (is_string($secret) && strlen($secret) >= 32) {
            return $secret;
        }

        $appKey = (string) config('app.key', 'cutplan-fallback-key');

        return hash_hmac('sha256', 'cutplan-jwt-hs256-signing-secret', $appKey);
    }
}
