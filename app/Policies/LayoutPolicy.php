<?php

namespace App\Policies;

use App\Models\Layout;
use App\Models\User;

class LayoutPolicy
{
    public function view(User $user, Layout $layout): bool
    {
        return $layout->isOwnedBy($user);
    }

    public function update(User $user, Layout $layout): bool
    {
        return $layout->isOwnedBy($user);
    }

    public function delete(User $user, Layout $layout): bool
    {
        return $layout->isOwnedBy($user);
    }
}
