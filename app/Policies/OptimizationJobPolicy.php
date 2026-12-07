<?php

namespace App\Policies;

use App\Models\OptimizationJob;
use App\Models\Project;
use App\Models\User;

class OptimizationJobPolicy
{
    public function view(User $user, OptimizationJob $optimizationJob): bool
    {
        return $optimizationJob->isOwnedBy($user);
    }

    public function createForProject(User $user, Project $project): bool
    {
        return $project->isOwnedBy($user);
    }

    public function update(User $user, OptimizationJob $optimizationJob): bool
    {
        return $optimizationJob->isOwnedBy($user);
    }

    public function delete(User $user, OptimizationJob $optimizationJob): bool
    {
        return $optimizationJob->isOwnedBy($user);
    }
}
