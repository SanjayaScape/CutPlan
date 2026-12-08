<?php

use App\Http\Controllers\Account\PasswordController;
use App\Http\Controllers\Account\ProfileController;
use App\Http\Controllers\Account\SessionController;
use App\Http\Controllers\Auth\AuthErrorController;
use App\Http\Controllers\Auth\DemoLoginController;
use App\Http\Controllers\Auth\EmailVerificationController;
use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\Auth\PasswordResetController;
use App\Http\Controllers\Auth\RefreshTokenController;
use App\Http\Controllers\Auth\RegisterController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DashboardPatternController;
use App\Http\Controllers\DashboardPreferenceController;
use App\Http\Controllers\DashboardProjectController;
use App\Http\Controllers\ProjectController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::get('/auth/error', [AuthErrorController::class, 'show'])->name('auth.error');
Route::post('/auth/refresh', [RefreshTokenController::class, 'store'])
    ->middleware('throttle:auth-refresh')
    ->name('auth.refresh');
Route::post('/logout', [LoginController::class, 'destroy'])->name('logout');

Route::get('/email/verify/{id}/{hash}', [EmailVerificationController::class, 'verify'])
    ->name('verification.verify');
Route::get('/email/verified', [EmailVerificationController::class, 'success'])
    ->name('verification.success');

Route::middleware('jwt.guest')->group(function (): void {
    Route::get('/login', [LoginController::class, 'create'])->name('login');
    Route::post('/login', [LoginController::class, 'store'])
        ->middleware('throttle:auth-login')
        ->name('login.store');
    Route::post('/login/demo', [DemoLoginController::class, 'store'])
        ->middleware('throttle:auth-login')
        ->name('login.demo');

    Route::get('/register', [RegisterController::class, 'create'])->name('register');
    Route::post('/register', [RegisterController::class, 'store'])
        ->middleware('throttle:auth-register')
        ->name('register.store');

    Route::get('/forgot-password', [PasswordResetController::class, 'createRequest'])
        ->name('password.request');
    Route::post('/forgot-password', [PasswordResetController::class, 'sendLink'])
        ->middleware('throttle:auth-forgot-password')
        ->name('password.email');

    Route::get('/reset-password/{token}', [PasswordResetController::class, 'createReset'])
        ->name('password.reset');
    Route::post('/reset-password', [PasswordResetController::class, 'reset'])
        ->middleware('throttle:auth-forgot-password')
        ->name('password.update');
});

Route::middleware('jwt.auth')->group(function (): void {
    Route::get('/email/verify', [EmailVerificationController::class, 'notice'])
        ->name('verification.notice');
    Route::post('/email/verification-notification', [EmailVerificationController::class, 'resend'])
        ->middleware('throttle:auth-verification-resend')
        ->name('verification.send');

    Route::get('/account/profile', [ProfileController::class, 'edit'])
        ->name('account.profile');
    Route::patch('/account/profile', [ProfileController::class, 'update'])
        ->name('account.profile.update');

    Route::get('/account/password', [PasswordController::class, 'edit'])
        ->name('account.password');
    Route::put('/account/password', [PasswordController::class, 'update'])
        ->name('account.password.update');

    Route::get('/account/sessions', [SessionController::class, 'index'])
        ->name('account.sessions');
    Route::delete('/account/sessions/{sessionId}', [SessionController::class, 'destroy'])
        ->whereNumber('sessionId')
        ->name('account.sessions.destroy');
    Route::delete('/account/sessions', [SessionController::class, 'destroyOthers'])
        ->name('account.sessions.destroy-others');
    Route::post('/account/sessions/revoke-all', [SessionController::class, 'destroyAll'])
        ->name('account.sessions.revoke-all');
});

Route::middleware(['jwt.auth'])->group(function (): void {
    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');
    Route::post('/dashboard/projects', [DashboardProjectController::class, 'store'])
        ->name('dashboard.projects.store');
    Route::patch('/dashboard/projects/{project}', [DashboardProjectController::class, 'update'])
        ->name('dashboard.projects.update');
    Route::patch('/dashboard/projects/{project}/pin', [DashboardProjectController::class, 'togglePin'])
        ->name('dashboard.projects.pin');
    Route::delete('/dashboard/projects/{project}', [DashboardProjectController::class, 'destroy'])
        ->name('dashboard.projects.destroy');
    Route::post('/dashboard/patterns', [DashboardPatternController::class, 'store'])
        ->name('dashboard.patterns.store');
    Route::patch('/dashboard/patterns/pin', [DashboardPatternController::class, 'togglePin'])
        ->name('dashboard.patterns.pin');
    Route::patch('/dashboard/patterns/{pattern}', [DashboardPatternController::class, 'update'])
        ->name('dashboard.patterns.update');
    Route::delete('/dashboard/patterns/{pattern}', [DashboardPatternController::class, 'destroy'])
        ->name('dashboard.patterns.destroy');
    Route::patch('/dashboard/preferences', [DashboardPreferenceController::class, 'update'])
        ->name('dashboard.preferences.update');

    Route::inertia('/workspace', 'workspace')->name('workspace');
    Route::get('/projects/{project}', [ProjectController::class, 'show'])->name('projects.show');
});
