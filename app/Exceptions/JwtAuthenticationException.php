<?php

namespace App\Exceptions;

use RuntimeException;

class JwtAuthenticationException extends RuntimeException
{
    public function __construct(
        string $message,
        public readonly string $reason = 'invalid',
    ) {
        parent::__construct($message);
    }

    public static function expired(string $message = 'Access token has expired.'): self
    {
        return new self($message, 'expired');
    }

    public static function invalid(string $message = 'Authentication token is invalid.'): self
    {
        return new self($message, 'invalid');
    }

    public static function revoked(string $message = 'Session token has been revoked.'): self
    {
        return new self($message, 'revoked');
    }
}
