<?php

namespace App\Policies;

use App\Models\GarmentModel;
use App\Models\User;

class GarmentModelPolicy
{
    public function viewAny(User $user): bool
    {
        return true;
    }

    public function view(User $user, GarmentModel $garmentModel): bool
    {
        return $garmentModel->isOwnedBy($user);
    }

    public function create(User $user): bool
    {
        return true;
    }

    public function update(User $user, GarmentModel $garmentModel): bool
    {
        return $garmentModel->isOwnedBy($user);
    }

    public function delete(User $user, GarmentModel $garmentModel): bool
    {
        return $garmentModel->isOwnedBy($user);
    }
}
