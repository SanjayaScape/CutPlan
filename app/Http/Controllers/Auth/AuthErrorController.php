<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AuthErrorController extends Controller
{
    public function show(Request $request): Response
    {
        $reason = $request->query('reason', 'session_expired');

        return Inertia::render('auth-error', [
            'reason' => is_string($reason) ? $reason : 'session_expired',
        ]);
    }
}
