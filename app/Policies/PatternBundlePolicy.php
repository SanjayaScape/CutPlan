<?php

namespace App\Policies;

use App\Models\PatternBundle;
use App\Models\User;

class PatternBundlePolicy
{
    public function viewAny(User $user): bool
    {
        return true;
    }

    public function view(User $user, PatternBundle $patternBundle): bool
    {
        return $patternBundle->isOwnedBy($user);
    }

    public function create(User $user): bool
    {
        return true;
    }

    public function update(User $user, PatternBundle $patternBundle): bool
    {
        return $patternBundle->isOwnedBy($user);
    }

    public function delete(User $user, PatternBundle $patternBundle): bool
    {
        return $patternBundle->isOwnedBy($user);
    }
}
