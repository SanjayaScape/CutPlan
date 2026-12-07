import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { AuthButton } from '../components/cutplan/auth/AuthButton';
import { AuthFormContainer } from '../components/cutplan/auth/AuthFormContainer';
import { AuthInput } from '../components/cutplan/auth/AuthInput';
import { AuthLayout } from '../components/cutplan/auth/AuthLayout';
import { isValidEmail } from '../components/cutplan/auth/passwordValidation';
import type { SharedAuthPageProps } from '../types';

export default function ForgotPassword() {
    const { flash } = usePage<SharedAuthPageProps>().props;
    const [clientEmailError, setClientEmailError] = useState('');

    const form = useForm({
        email: '',
    });

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (form.processing) {
            return;
        }

        const trimmed = form.data.email.trim();
        if (!trimmed) {
            setClientEmailError('Email address is required.');
            return;
        }
        if (!isValidEmail(trimmed)) {
            setClientEmailError('Enter a valid email address.');
            return;
        }

        setClientEmailError('');
        form.post('/forgot-password');
    };

    const emailError = clientEmailError || form.errors.email;

    return (
        <AuthLayout>
            <Head title="Forgot Password" />
            <AuthFormContainer
                title="Forgot Password"
                subtitle="Account Recovery"
                description="Enter your registered email address and we will send you a one-time password reset link."
            >
                {flash?.status && (
                    <div
                        role="status"
                        className="rounded-[2px] border border-[#DD3910]/40 bg-white px-4 py-3 text-xs leading-relaxed font-medium text-[#252525]"
                    >
                        {flash.status}
                    </div>
                )}

                <form className="space-y-5" onSubmit={handleSubmit} noValidate>
                    <AuthInput
                        label="Email Address"
                        name="email"
                        type="email"
                        autoComplete="email"
                        placeholder="name@studio.com"
                        value={form.data.email}
                        onChange={(e) => {
                            form.setData('email', e.target.value);
                            if (clientEmailError || form.errors.email) {
                                setClientEmailError('');
                                form.clearErrors('email');
                            }
                        }}
                        error={emailError}
                        disabled={form.processing}
                    />

                    <AuthButton
                        loading={form.processing}
                        loadingText="Sending Reset Link..."
                    >
                        Send Password Reset Link
                    </AuthButton>
                </form>

                <p className="border-t border-[#DFDACF] pt-5 text-center text-sm text-[#6E6B64]">
                    Remembered your password?{' '}
                    <Link
                        href="/login"
                        className="font-semibold text-[#DD3910] transition-colors hover:text-[#A62A0C] hover:underline"
                    >
                        Back to Sign In
                    </Link>
                </p>
            </AuthFormContainer>
        </AuthLayout>
    );
}
