<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RedirectIfAuthenticatedJwt
{
    /**
     * Redirect already-authenticated users away from guest auth pages.
     *
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        /** @var User|null $user */
        $user = $request->user();

        if ($user !== null) {
            return $user->hasVerifiedEmail()
                ? redirect()->route('dashboard')
                : redirect()->route('verification.notice');
        }

        return $next($request);
    }
}
