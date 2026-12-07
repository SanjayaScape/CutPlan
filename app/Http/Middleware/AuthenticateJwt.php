<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AuthenticateJwt
{
    /**
     * Ensure the incoming request is authenticated via JWT.
     *
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->user() !== null) {
            return $next($request);
        }

        $reason = $request->attributes->get('jwt_auth_error');
        $message = match ($reason) {
            'expired' => 'Your session has expired. Please sign in again.',
            'revoked' => 'Your session is no longer active. Please sign in again.',
            'invalid' => 'Invalid authentication credentials. Please sign in again.',
            default => 'Unauthenticated.',
        };

        if ($this->wantsPureJson($request)) {
            return response()->json([
                'message' => $message,
                'reason' => is_string($reason) ? $reason : 'unauthenticated',
            ], 401);
        }

        $redirect = redirect()->guest(route('login'));
        if (is_string($reason)) {
            $redirect->with('error', $message);
        }

        return $redirect;
    }

    private function wantsPureJson(Request $request): bool
    {
        if ($request->header('X-Inertia')) {
            return false;
        }

        return $request->expectsJson() || $request->bearerToken() !== null;
    }
}
