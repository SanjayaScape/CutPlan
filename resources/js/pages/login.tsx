import { Head, Link, router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { AuthButton } from '../components/cutplan/auth/AuthButton';
import { AuthFormContainer } from '../components/cutplan/auth/AuthFormContainer';
import { AuthInput } from '../components/cutplan/auth/AuthInput';
import { AuthLayout } from '../components/cutplan/auth/AuthLayout';
import { PasswordInput } from '../components/cutplan/auth/PasswordInput';
import { isValidEmail } from '../components/cutplan/auth/passwordValidation';

interface LoginErrors {
    email?: string;
    password?: string;
}

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [remember, setRemember] = useState(false);
    const [errors, setErrors] = useState<LoginErrors>({});
    const [loading, setLoading] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (loading) {
            return;
        }

        const nextErrors: LoginErrors = {};
        const trimmedEmail = email.trim();

        if (!trimmedEmail) {
            nextErrors.email = 'Email address is required.';
        } else if (!isValidEmail(trimmedEmail)) {
            nextErrors.email = 'Enter a valid email address.';
        }

        if (!password) {
            nextErrors.password = 'Password is required.';
        } else if (password.length < 6) {
            nextErrors.password = 'Password must be at least 6 characters.';
        }

        setErrors(nextErrors);
        if (Object.keys(nextErrors).length > 0) {
            return;
        }

        setLoading(true);
        setSuccessMessage('');

        setTimeout(() => {
            setLoading(false);
            setSuccessMessage(
                `Signed in as ${trimmedEmail}${remember ? ' (session remembered)' : ''}. Redirecting to workspace...`,
            );
            setTimeout(() => {
                router.visit('/dashboard');
            }, 600);
        }, 800);
    };

    return (
        <AuthLayout>
            <Head title="Sign In" />
            <AuthFormContainer
                title="Sign In"
                subtitle="Welcome Back"
                description="Sign in to access your CutPlan cutting layouts and pattern workspace."
            >
                {successMessage && (
                    <div
                        role="status"
                        className="rounded-[2px] border border-[#DD3910]/40 bg-white px-4 py-3 text-xs font-medium text-[#252525]"
                    >
                        {successMessage}
                    </div>
                )}

                <form className="space-y-5" onSubmit={handleSubmit} noValidate>
                    <AuthInput
                        label="Email Address"
                        name="email"
                        type="email"
                        autoComplete="email"
                        placeholder="Enter your email"
                        value={email}
                        onChange={(e) => {
                            setEmail(e.target.value);
                            if (errors.email) {
                                setErrors((prev) => ({
                                    ...prev,
                                    email: undefined,
                                }));
                            }
                        }}
                        error={errors.email}
                        disabled={loading}
                    />

                    <PasswordInput
                        label="Password"
                        name="password"
                        autoComplete="current-password"
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => {
                            setPassword(e.target.value);
                            if (errors.password) {
                                setErrors((prev) => ({
                                    ...prev,
                                    password: undefined,
                                }));
                            }
                        }}
                        error={errors.password}
                        disabled={loading}
                    />

                    <div className="flex items-center justify-between gap-4">
                        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#252525] select-none">
                            <input
                                type="checkbox"
                                name="remember"
                                checked={remember}
                                onChange={(e) => setRemember(e.target.checked)}
                                disabled={loading}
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

                    <AuthButton loading={loading} loadingText="Signing In...">
                        Sign In
                    </AuthButton>
                </form>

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
