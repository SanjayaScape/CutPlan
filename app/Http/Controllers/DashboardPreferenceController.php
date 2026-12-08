<?php

namespace App\Http\Controllers;

use App\Http\Requests\Dashboard\UpdateDashboardPreferencesRequest;
use App\Models\User;
use Illuminate\Http\RedirectResponse;

class DashboardPreferenceController extends Controller
{
    public function update(UpdateDashboardPreferencesRequest $request): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        /** @var array{name: string} $validated */
        $validated = $request->validated();

        $user->update([
            'name' => trim($validated['name']),
        ]);

        return back()->with('status', 'Studio profile preferences saved.');
    }
}
