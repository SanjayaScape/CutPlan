<?php

namespace App\Policies;

use App\Models\Fabric;
use App\Models\Project;
use App\Models\User;

class FabricPolicy
{
    public function view(User $user, Fabric $fabric): bool
    {
        return $fabric->isOwnedBy($user);
    }

    public function createForProject(User $user, Project $project): bool
    {
        return $project->isOwnedBy($user);
    }

    public function update(User $user, Fabric $fabric): bool
    {
        return $fabric->isOwnedBy($user);
    }

    public function delete(User $user, Fabric $fabric): bool
    {
        return $fabric->isOwnedBy($user);
    }
}
