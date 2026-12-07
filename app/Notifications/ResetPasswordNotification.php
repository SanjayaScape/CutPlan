<?php

namespace App\Notifications;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class ResetPasswordNotification extends Notification
{
    use Queueable;

    public function __construct(public readonly string $token) {}

    /**
     * @return list<string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        /** @var User $notifiable */
        $resetUrl = route('password.reset', [
            'token' => $this->token,
            'email' => $notifiable->getEmailForPasswordReset(),
        ]);

        return (new MailMessage)
            ->subject('Reset Your CutPlan Password')
            ->greeting("Hello {$notifiable->name},")
            ->line('We received a password reset request for your CutPlan account.')
            ->action('Reset Password', $resetUrl)
            ->line('This password reset link expires in 60 minutes and can only be used once.')
            ->line('If you did not request a password reset, you can safely ignore this email.');
    }
}
