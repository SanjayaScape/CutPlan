<?php

namespace App\Providers;

use Carbon\CarbonImmutable;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();
        $this->configureRateLimiting();
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : Password::min(8)
                ->letters()
                ->numbers(),
        );
    }

    /**
     * Configure authentication and security rate limiters.
     */
    protected function configureRateLimiting(): void
    {
        RateLimiter::for('auth-register', fn (Request $request): Limit => Limit::perMinute(5)
            ->by('register|'.($request->ip() ?? 'unknown')));

        RateLimiter::for('auth-login', function (Request $request): Limit {
            $email = Str::lower(trim((string) $request->input('email', '')));

            return Limit::perMinute(5)->by('login|'.$email.'|'.($request->ip() ?? 'unknown'));
        });

        RateLimiter::for('auth-forgot-password', function (Request $request): array {
            $email = Str::lower(trim((string) $request->input('email', '')));
            $ip = $request->ip() ?? 'unknown';

            return [
                Limit::perMinute(3)->by('forgot|'.$email.'|'.$ip),
                Limit::perMinute(10)->by('forgot-ip|'.$ip),
            ];
        });

        RateLimiter::for('auth-verification-resend', function (Request $request): Limit {
            $key = $request->user()?->getAuthIdentifier() ?? ($request->ip() ?? 'unknown');

            return Limit::perMinute(3)->by('verify-resend|'.$key);
        });

        RateLimiter::for('auth-refresh', fn (Request $request): Limit => Limit::perMinute(30)
            ->by('refresh|'.($request->ip() ?? 'unknown')));

        RateLimiter::for('pattern-upload', function (Request $request): Limit {
            $key = $request->user()?->getAuthIdentifier() ?? ($request->ip() ?? 'unknown');

            return Limit::perMinute(20)->by('pattern-upload|'.$key);
        });

        RateLimiter::for('pattern-retry', function (Request $request): Limit {
            $key = $request->user()?->getAuthIdentifier() ?? ($request->ip() ?? 'unknown');

            return Limit::perMinute(15)->by('pattern-retry|'.$key);
        });
    }
}
