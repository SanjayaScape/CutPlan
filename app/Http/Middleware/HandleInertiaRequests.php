<?php

namespace App\Http\Middleware;

use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        /** @var User|null $user */
        $user = $request->user();

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $user !== null ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'email_verified_at' => $user->email_verified_at?->toIso8601String(),
                    'is_verified' => $user->hasVerifiedEmail(),
                ] : null,
            ],
            'flash' => [
                'status' => fn (): ?string => is_string($s = $request->session()->get('status')) ? $s : null,
                'error' => fn (): ?string => is_string($e = $request->session()->get('error')) ? $e : null,
                'upload_failures' => fn (): array => is_array($f = $request->session()->get('upload_failures')) ? $f : [],
            ],
        ];
    }
}
