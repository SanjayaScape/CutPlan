<?php

use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');
Route::inertia('/login', 'login')->name('login');
Route::inertia('/register', 'register')->name('register');
Route::inertia('/forgot-password', 'forgot-password')->name('password.request');
Route::inertia('/dashboard', 'dashboard')->name('dashboard');
Route::inertia('/workspace', 'workspace')->name('workspace');
