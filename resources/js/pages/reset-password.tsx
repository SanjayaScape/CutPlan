import { Head, Link, useForm } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { AuthButton } from '../components/cutplan/auth/AuthButton';
import { AuthFormContainer } from '../components/cutplan/auth/AuthFormContainer';
import { AuthInput } from '../components/cutplan/auth/AuthInput';
import { AuthLayout } from '../components/cutplan/auth/AuthLayout';
import { PasswordInput } from '../components/cutplan/auth/PasswordInput';
import { isValidEmail } from '../components/cutplan/auth/passwordValidation';

interface ResetPasswordProps {
    token: string;
    email: string;
}

interface ClientResetErrors {
    email?: string;
    password?: string;
    password_confirmation?: string;
}

export default function ResetPassword({ token, email }: ResetPasswordProps) {
    const [clientErrors, setClientErrors] = useState<ClientResetErrors>({});

    const form = useForm({
        token,
        email: email ?? '',
        password: '',
        password_confirmation: '',
    });

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (form.processing) {
            return;
        }

        const nextErrors: ClientResetErrors = {};
        const trimmedEmail = form.data.email.trim();

        if (!trimmedEmail) {
            nextErrors.email = 'Email address is required.';
        } else if (!isValidEmail(trimmedEmail)) {
            nextErrors.email = 'Enter a valid email address.';
        }

        if (!form.data.password) {
            nextErrors.password = 'New password is required.';
        }

        if (!form.data.password_confirmation) {
            nextErrors.password_confirmation =
                'Please confirm your new password.';
        } else if (form.data.password_confirmation !== form.data.password) {
            nextErrors.password_confirmation = 'Passwords do not match.';
        }

        setClientErrors(nextErrors);
        if (Object.keys(nextErrors).length > 0) {
            return;
        }

        form.post('/reset-password', {
            onError: () => form.reset('password_confirmation'),
            onSuccess: () => form.reset('password', 'password_confirmation'),
        });
    };

    const emailError = clientErrors.email ?? form.errors.email;
    const passwordError = clientErrors.password ?? form.errors.password;
    const confirmError =
        clientErrors.password_confirmation ?? form.errors.password_confirmation;

    return (
        <AuthLayout>
            <Head title="Reset Password" />
            <AuthFormContainer
                title="Reset Password"
                subtitle="Set New Password"
                description="Choose a new password for your CutPlan account. Existing sessions will be signed out."
            >
                <form className="space-y-4" onSubmit={handleSubmit} noValidate>
                    <AuthInput
                        label="Email Address"
                        name="email"
                        type="email"
                        autoComplete="email"
                        placeholder="name@studio.com"
                        value={form.data.email}
                        onChange={(e) => {
                            form.setData('email', e.target.value);
                            if (clientErrors.email || form.errors.email) {
                                setClientErrors((prev) => ({
                                    ...prev,
                                    email: undefined,
                                }));
                                form.clearErrors('email');
                            }
                        }}
                        error={emailError}
                        disabled={form.processing}
                    />

                    <PasswordInput
                        label="New Password"
                        name="password"
                        autoComplete="new-password"
                        placeholder="Enter new password"
                        value={form.data.password}
                        onChange={(e) => {
                            form.setData('password', e.target.value);
                            if (clientErrors.password || form.errors.password) {
                                setClientErrors((prev) => ({
                                    ...prev,
                                    password: undefined,
                                }));
                                form.clearErrors('password');
                            }
                        }}
                        error={passwordError}
                        disabled={form.processing}
                    />

                    <PasswordInput
                        label="Confirm New Password"
                        name="password_confirmation"
                        autoComplete="new-password"
                        placeholder="Re-enter new password"
                        value={form.data.password_confirmation}
                        onChange={(e) => {
                            form.setData(
                                'password_confirmation',
                                e.target.value,
                            );
                            if (
                                clientErrors.password_confirmation ||
                                form.errors.password_confirmation
                            ) {
                                setClientErrors((prev) => ({
                                    ...prev,
                                    password_confirmation: undefined,
                                }));
                                form.clearErrors('password_confirmation');
                            }
                        }}
                        error={confirmError}
                        disabled={form.processing}
                    />

                    <AuthButton
                        loading={form.processing}
                        loadingText="Updating Password..."
                    >
                        Reset Password
                    </AuthButton>
                </form>

                <p className="border-t border-[#DFDACF] pt-5 text-center text-sm text-[#6E6B64]">
                    Return to{' '}
                    <Link
                        href="/login"
                        className="font-semibold text-[#DD3910] transition-colors hover:text-[#A62A0C] hover:underline"
                    >
                        Sign In
                    </Link>
                </p>
            </AuthFormContainer>
        </AuthLayout>
    );
}
