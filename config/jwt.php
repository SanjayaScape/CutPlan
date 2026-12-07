<?php

return [
    /*
    |--------------------------------------------------------------------------
    | JWT Signing Configuration
    |--------------------------------------------------------------------------
    |
    | Secret key used to sign and verify HS256 JWT access tokens. Never expose
    | this secret to frontend scripts or Inertia shared props.
    |
    */
    'secret' => env('JWT_SECRET'),

    'algo' => env('JWT_ALGO', 'HS256'),

    'issuer' => env('JWT_ISSUER', env('APP_URL', 'http://localhost')),

    'audience' => env('JWT_AUDIENCE', env('APP_URL', 'http://localhost')),

    /*
    |--------------------------------------------------------------------------
    | Token Lifetimes
    |--------------------------------------------------------------------------
    */
    'access_ttl_minutes' => (int) env('JWT_ACCESS_TTL_MINUTES', 15),

    'refresh_ttl_days' => (int) env('JWT_REFRESH_TTL_DAYS', 7),

    'remember_refresh_ttl_days' => (int) env('JWT_REMEMBER_REFRESH_TTL_DAYS', 30),

    /*
    |--------------------------------------------------------------------------
    | HttpOnly Cookie Configuration
    |--------------------------------------------------------------------------
    */
    'access_cookie' => env('JWT_ACCESS_COOKIE', 'cutplan_access_token'),

    'refresh_cookie' => env('JWT_REFRESH_COOKIE', 'cutplan_refresh_token'),

    'cookie_path' => env('JWT_COOKIE_PATH', '/'),

    'cookie_domain' => env('JWT_COOKIE_DOMAIN'),

    'cookie_secure' => env('JWT_COOKIE_SECURE'),

    'cookie_same_site' => env('JWT_COOKIE_SAME_SITE', 'lax'),
];
