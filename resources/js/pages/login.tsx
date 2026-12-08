import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { AuthButton } from '../components/cutplan/auth/AuthButton';
import { AuthFormContainer } from '../components/cutplan/auth/AuthFormContainer';
import { AuthInput } from '../components/cutplan/auth/AuthInput';
import { AuthLayout } from '../components/cutplan/auth/AuthLayout';
import { PasswordInput } from '../components/cutplan/auth/PasswordInput';
import { isValidEmail } from '../components/cutplan/auth/passwordValidation';
import type { SharedAuthPageProps } from '../types';

interface ClientLoginErrors {
    email?: string;
    password?: string;
}

export default function Login() {
    const { flash } = usePage<SharedAuthPageProps>().props;
    const [clientErrors, setClientErrors] = useState<ClientLoginErrors>({});
    const [demoLoading, setDemoLoading] = useState(false);

    const form = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const isSubmitting = form.processing || demoLoading;

    const handleDemoLogin = () => {
        if (isSubmitting) {
            return;
        }
        router.post(
            '/login/demo',
            {},
            {
                onStart: () => setDemoLoading(true),
                onFinish: () => setDemoLoading(false),
            },
        );
    };

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (isSubmitting) {
            return;
        }

        const nextErrors: ClientLoginErrors = {};
        const trimmedEmail = form.data.email.trim();

        if (!trimmedEmail) {
            nextErrors.email = 'Email address is required.';
        } else if (!isValidEmail(trimmedEmail)) {
            nextErrors.email = 'Enter a valid email address.';
        }

        if (!form.data.password) {
            nextErrors.password = 'Password is required.';
        }

        setClientErrors(nextErrors);
        if (Object.keys(nextErrors).length > 0) {
            return;
        }

        form.post('/login', {
            onSuccess: () => form.reset('password'),
        });
    };

    const emailError = clientErrors.email ?? form.errors.email;
    const passwordError = clientErrors.password ?? form.errors.password;

    return (
        <AuthLayout>
            <Head title="Sign In" />
            <AuthFormContainer
                title="Sign In"
                subtitle="Welcome Back"
                description="Sign in to access your CutPlan cutting layouts and pattern workspace."
            >
                {flash?.status && (
                    <div
                        role="status"
                        className="rounded-[2px] border border-[#DD3910]/40 bg-white px-4 py-3 text-xs font-medium text-[#252525]"
                    >
                        {flash.status}
                    </div>
                )}

                {flash?.error && (
                    <div
                        role="alert"
                        className="rounded-[2px] border border-[#DD3910] bg-[#FFF4F0] px-4 py-3 text-xs font-medium text-[#DD3910]"
                    >
                        {flash.error}
                    </div>
                )}

                <form className="space-y-5" onSubmit={handleSubmit} noValidate>
                    <AuthInput
                        label="Email Address"
                        name="email"
                        type="email"
                        autoComplete="email"
                        placeholder="Enter your email"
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
                        disabled={isSubmitting}
                    />

                    <PasswordInput
                        label="Password"
                        name="password"
                        autoComplete="current-password"
                        placeholder="Enter your password"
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
                        disabled={isSubmitting}
                    />

                    <div className="flex items-center justify-between gap-4">
                        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#252525] select-none">
                            <input
                                type="checkbox"
                                name="remember"
                                checked={form.data.remember}
                                onChange={(e) =>
                                    form.setData('remember', e.target.checked)
                                }
                                disabled={isSubmitting}
                                className="h-4 w-4 rounded-[2px] border-[#DFDACF] accent-[#DD3910] focus:ring-2 focus:ring-[#DD3910]/25"
                            />
                            <span>Remember me</span>
                        </label>

                        <Link
                            href="/forgot-password"
                            className="text-xs font-semibold text-[#DD3910] transition-colors hover:text-[#A62A0C] hover:underline"
                        >
                            Forgot password?
                        </Link>
                    </div>

                    <AuthButton
                        loading={form.processing}
                        disabled={isSubmitting}
                        loadingText="Signing In..."
                    >
                        Sign In
                    </AuthButton>
                </form>

                <div className="space-y-3 border-t border-[#DFDACF] pt-5">
                    <AuthButton
                        type="button"
                        variant="secondary"
                        loading={demoLoading}
                        disabled={isSubmitting}
                        loadingText="Entering Demo Account..."
                        onClick={handleDemoLogin}
                    >
                        Continue with Demo Account
                    </AuthButton>
                    <p className="text-center text-[11px] text-[#6E6B64]">
                        Instant access to CutPlan workspace with standard user
                        features.
                    </p>
                </div>

                <p className="border-t border-[#DFDACF] pt-5 text-center text-sm text-[#6E6B64]">
                    Don&apos;t have an account?{' '}
                    <Link
                        href="/register"
                        className="font-semibold text-[#DD3910] transition-colors hover:text-[#A62A0C] hover:underline"
                    >
                        Create an account
                    </Link>
                </p>
            </AuthFormContainer>
        </AuthLayout>
    );
}
