<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Auth\Events\Verified;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\URL;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

class EmailVerificationController extends Controller
{
    public function notice(Request $request): Response|RedirectResponse
    {
        /** @var User|null $user */
        $user = $request->user();

        if ($user !== null && $user->hasVerifiedEmail()) {
            return redirect()->route('dashboard');
        }

        return Inertia::render('verify-email');
    }

    public function verify(
        Request $request,
        int $id,
        string $hash,
    ): SymfonyResponse {
        if (! URL::hasCorrectSignature($request)) {
            return $this->rejectVerification(
                $request,
                'invalid_verification_link',
                'This email verification link is invalid.',
            );
        }

        if (! URL::signatureHasNotExpired($request)) {
            return $this->rejectVerification(
                $request,
                'expired_verification_link',
                'This email verification link has expired. Please request a new one.',
            );
        }

        $user = User::query()->find($id);

        if ($user === null || ! hash_equals(sha1($user->getEmailForVerification()), $hash)) {
            return $this->rejectVerification(
                $request,
                'invalid_verification_link',
                'This email verification link is invalid.',
            );
        }

        if ($user->hasVerifiedEmail()) {
            return $this->rejectVerification(
                $request,
                'used_verification_link',
                'This email verification link has already been used.',
            );
        }

        if ($user->markEmailAsVerified()) {
            event(new Verified($user));
        }

        return redirect()
            ->route('verification.success')
            ->with('status', 'Your email address has been verified.');
    }

    public function success(): Response
    {
        return Inertia::render('verify-email-success');
    }

    public function resend(Request $request): RedirectResponse|JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if ($user->hasVerifiedEmail()) {
            if (! $request->header('X-Inertia') && $request->expectsJson()) {
                return response()->json(['message' => 'Email already verified.']);
            }

            return redirect()->route('dashboard');
        }

        $user->sendEmailVerificationNotification();

        if (! $request->header('X-Inertia') && $request->expectsJson()) {
            return response()->json([
                'message' => 'Verification link sent.',
            ]);
        }

        return back()->with(
            'status',
            'A fresh verification link has been sent to your email address.',
        );
    }

    private function rejectVerification(
        Request $request,
        string $reason,
        string $message,
    ): SymfonyResponse {
        if (! $request->header('X-Inertia') && $request->expectsJson()) {
            return response()->json([
                'message' => $message,
                'reason' => $reason,
            ], 403);
        }

        return Inertia::render('auth-error', [
            'reason' => $reason,
            'message' => $message,
        ])->toResponse($request)->setStatusCode(403);
    }
}
