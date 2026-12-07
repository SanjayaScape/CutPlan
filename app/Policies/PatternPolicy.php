<?php

namespace App\Policies;

use App\Models\Pattern;
use App\Models\User;

class PatternPolicy
{
    public function viewAny(User $user): bool
    {
        return true;
    }

    public function view(User $user, Pattern $pattern): bool
    {
        return $pattern->isAccessibleBy($user);
    }

    public function create(User $user): bool
    {
        return true;
    }

    public function update(User $user, Pattern $pattern): bool
    {
        return $pattern->isOwnedBy($user);
    }

    public function delete(User $user, Pattern $pattern): bool
    {
        return $pattern->isOwnedBy($user);
    }
}
