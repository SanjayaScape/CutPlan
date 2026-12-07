<?php

namespace App\Policies;

use App\Models\Export;
use App\Models\Layout;
use App\Models\User;

class ExportPolicy
{
    public function view(User $user, Export $export): bool
    {
        return $export->isOwnedBy($user);
    }

    public function createForLayout(User $user, Layout $layout): bool
    {
        return $layout->isOwnedBy($user);
    }

    public function delete(User $user, Export $export): bool
    {
        return $export->isOwnedBy($user);
    }
}
