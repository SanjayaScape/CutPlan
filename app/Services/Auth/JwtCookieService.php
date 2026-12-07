<?php

namespace App\Services\Auth;

use Illuminate\Support\Facades\Cookie as CookieFacade;
use Symfony\Component\HttpFoundation\Cookie;

class JwtCookieService
{
    public function accessCookieName(): string
    {
        $name = config('jwt.access_cookie', 'cutplan_access_token');

        return is_string($name) && $name !== '' ? $name : 'cutplan_access_token';
    }

    public function refreshCookieName(): string
    {
        $name = config('jwt.refresh_cookie', 'cutplan_refresh_token');

        return is_string($name) && $name !== '' ? $name : 'cutplan_refresh_token';
    }

    public function queueAuthCookies(
        string $accessToken,
        string $refreshToken,
        bool $remember = false,
    ): void {
        CookieFacade::queue($this->makeAccessCookie($accessToken));
        CookieFacade::queue($this->makeRefreshCookie($refreshToken, $remember));
    }

    public function clearAuthCookies(): void
    {
        $path = $this->cookiePath();
        $domain = $this->cookieDomain();

        CookieFacade::queue(CookieFacade::forget($this->accessCookieName(), $path, $domain));
        CookieFacade::queue(CookieFacade::forget($this->refreshCookieName(), $path, $domain));
    }

    public function makeAccessCookie(string $accessToken): Cookie
    {
        $minutes = max(1, (int) config('jwt.access_ttl_minutes', 15));

        return CookieFacade::make(
            name: $this->accessCookieName(),
            value: $accessToken,
            minutes: $minutes,
            path: $this->cookiePath(),
            domain: $this->cookieDomain(),
            secure: $this->isSecure(),
            httpOnly: true,
            raw: false,
            sameSite: $this->sameSite(),
        );
    }

    public function makeRefreshCookie(string $refreshToken, bool $remember = false): Cookie
    {
        $days = $remember
            ? max(1, (int) config('jwt.remember_refresh_ttl_days', 30))
            : max(1, (int) config('jwt.refresh_ttl_days', 7));

        return CookieFacade::make(
            name: $this->refreshCookieName(),
            value: $refreshToken,
            minutes: $days * 24 * 60,
            path: $this->cookiePath(),
            domain: $this->cookieDomain(),
            secure: $this->isSecure(),
            httpOnly: true,
            raw: false,
            sameSite: $this->sameSite(),
        );
    }

    private function cookiePath(): string
    {
        $path = config('jwt.cookie_path', '/');

        return is_string($path) && $path !== '' ? $path : '/';
    }

    private function cookieDomain(): ?string
    {
        $domain = config('jwt.cookie_domain');

        return is_string($domain) && $domain !== '' ? $domain : null;
    }

    private function isSecure(): bool
    {
        $configured = config('jwt.cookie_secure');
        if (is_bool($configured)) {
            return $configured;
        }
        if (is_string($configured) && $configured !== '') {
            return filter_var($configured, FILTER_VALIDATE_BOOLEAN);
        }

        return app()->environment('production');
    }

    private function sameSite(): string
    {
        $sameSite = config('jwt.cookie_same_site', 'lax');
        if (! is_string($sameSite)) {
            return 'lax';
        }

        $normalized = strtolower($sameSite);

        return in_array($normalized, ['lax', 'strict', 'none'], true) ? $normalized : 'lax';
    }
}
