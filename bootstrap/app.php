<?php

use App\Http\Middleware\AuthenticateJwt;
use App\Http\Middleware\EnsureEmailIsVerifiedJwt;
use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\RedirectIfAuthenticatedJwt;
use App\Http\Middleware\ResolveJwtUser;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->encryptCookies(except: [
            'cutplan_access_token',
            'cutplan_refresh_token',
        ]);

        $middleware->web(append: [
            ResolveJwtUser::class,
            HandleInertiaRequests::class,
            AddLinkHeadersForPreloadedAssets::class,
        ]);

        $middleware->alias([
            'jwt.auth' => AuthenticateJwt::class,
            'jwt.verified' => EnsureEmailIsVerifiedJwt::class,
            'jwt.guest' => RedirectIfAuthenticatedJwt::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || (! $request->header('X-Inertia') && $request->expectsJson()),
        );
    })->create();
