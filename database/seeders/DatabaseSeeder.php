<?php

namespace Database\Seeders;

use App\Http\Controllers\Auth\DemoLoginController;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        User::query()->firstOrCreate(
            ['email' => 'test@example.com'],
            [
                'name' => 'Test User',
                'email_verified_at' => now(),
                'password' => Hash::make('password'),
            ],
        );

        User::query()->firstOrCreate(
            ['email' => DemoLoginController::DEMO_EMAIL],
            [
                'name' => DemoLoginController::DEMO_NAME,
                'email_verified_at' => now(),
                'password' => Hash::make('CutPlanDemo2026!'),
            ],
        );

        $this->call([
            SystemPatternSeeder::class,
        ]);
    }
}
