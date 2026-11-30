import { Head, Link, router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { AuthButton } from '../components/cutplan/auth/AuthButton';
import { AuthFormContainer } from '../components/cutplan/auth/AuthFormContainer';
import { AuthInput } from '../components/cutplan/auth/AuthInput';
import { AuthLayout } from '../components/cutplan/auth/AuthLayout';
import { PasswordInput } from '../components/cutplan/auth/PasswordInput';
import { PasswordRequirements } from '../components/cutplan/auth/PasswordRequirements';
import {
    evaluatePassword,
    isValidEmail,
} from '../components/cutplan/auth/passwordValidation';

interface RegisterErrors {
    username?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
    terms?: string;
}

export default function Register() {
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [termsAccepted, setTermsAccepted] = useState(false);
    const [showPolicyNote, setShowPolicyNote] = useState(false);
    const [errors, setErrors] = useState<RegisterErrors>({});
    const [loading, setLoading] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (loading) {
            return;
        }

        const nextErrors: RegisterErrors = {};
        const trimmedUsername = username.trim();
        const trimmedEmail = email.trim();
        const passwordRules = evaluatePassword(password);

        if (!trimmedUsername) {
            nextErrors.username = 'Username is required.';
        } else if (trimmedUsername.length < 3) {
            nextErrors.username = 'Username must be at least 3 characters.';
        } else if (!/^[a-zA-Z0-9._-]+$/.test(trimmedUsername)) {
            nextErrors.username =
                'Username may only contain letters, numbers, dots, underscores, and hyphens.';
        }

        if (!trimmedEmail) {
            nextErrors.email = 'Email address is required.';
        } else if (!isValidEmail(trimmedEmail)) {
            nextErrors.email = 'Enter a valid email address.';
        }

        if (!password) {
            nextErrors.password = 'Password is required.';
        } else if (!passwordRules.isValid) {
            nextErrors.password =
                'Password must be at least 8 characters and include a letter and a number.';
        }

        if (!confirmPassword) {
            nextErrors.confirmPassword = 'Please confirm your password.';
        } else if (confirmPassword !== password) {
            nextErrors.confirmPassword = 'Passwords do not match.';
        }

        if (!termsAccepted) {
            nextErrors.terms =
                'You must accept the Terms and Privacy Policy to continue.';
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
                `Account created for @${trimmedUsername}. Redirecting to workspace...`,
            );
            setTimeout(() => {
                router.visit('/dashboard');
            }, 600);
        }, 900);
    };

    return (
        <AuthLayout>
            <Head title="Register" />
            <AuthFormContainer
                title="Register"
                subtitle="Create Account"
                description="Set up your CutPlan studio profile to plan pattern layouts efficiently."
            >
                {successMessage && (
                    <div
                        role="status"
                        className="rounded-[2px] border border-[#DD3910]/40 bg-white px-4 py-3 text-xs font-medium text-[#252525]"
                    >
                        {successMessage}
                    </div>
                )}

                <form className="space-y-4" onSubmit={handleSubmit} noValidate>
                    <AuthInput
                        label="Username"
                        name="username"
                        type="text"
                        autoComplete="username"
                        placeholder="e.g. studio_atelier"
                        value={username}
                        onChange={(e) => {
                            setUsername(e.target.value);
                            if (errors.username) {
                                setErrors((prev) => ({
                                    ...prev,
                                    username: undefined,
                                }));
                            }
                        }}
                        error={errors.username}
                        disabled={loading}
                    />

                    <AuthInput
                        label="Email Address"
                        name="email"
                        type="email"
                        autoComplete="email"
                        placeholder="name@studio.com"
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

                    <div className="space-y-2.5">
                        <PasswordInput
                            label="Password"
                            name="password"
                            autoComplete="new-password"
                            placeholder="Create a strong password"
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
                        <PasswordRequirements password={password} />
                    </div>

                    <PasswordInput
                        label="Confirm Password"
                        name="confirmPassword"
                        autoComplete="new-password"
                        placeholder="Re-enter your password"
                        value={confirmPassword}
                        onChange={(e) => {
                            setConfirmPassword(e.target.value);
                            if (errors.confirmPassword) {
                                setErrors((prev) => ({
                                    ...prev,
                                    confirmPassword: undefined,
                                }));
                            }
                        }}
                        error={errors.confirmPassword}
                        disabled={loading}
                    />

                    <div className="space-y-2 pt-1">
                        <div className="flex items-start gap-2.5">
                            <input
                                type="checkbox"
                                name="terms"
                                id="terms"
                                checked={termsAccepted}
                                onChange={(e) => {
                                    setTermsAccepted(e.target.checked);
                                    if (errors.terms) {
                                        setErrors((prev) => ({
                                            ...prev,
                                            terms: undefined,
                                        }));
                                    }
                                }}
                                disabled={loading}
                                className="mt-0.5 h-4 w-4 rounded-[2px] border-[#DFDACF] accent-[#DD3910] focus:ring-2 focus:ring-[#DD3910]/25"
                            />
                            <label
                                htmlFor="terms"
                                className="text-xs leading-relaxed text-[#252525]"
                            >
                                I agree to the{' '}
                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowPolicyNote((prev) => !prev)
                                    }
                                    className="font-semibold text-[#DD3910] underline-offset-2 hover:underline"
                                >
                                    Terms
                                </button>{' '}
                                and{' '}
                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowPolicyNote((prev) => !prev)
                                    }
                                    className="font-semibold text-[#DD3910] underline-offset-2 hover:underline"
                                >
                                    Privacy Policy
                                </button>
                                .
                            </label>
                        </div>

                        {showPolicyNote && (
                            <p className="rounded-[2px] border border-[#DFDACF] bg-white/70 px-3 py-2 text-[11px] leading-relaxed text-[#6E6B64]">
                                CutPlan frontend preview: account terms and
                                privacy consent apply once backend
                                authentication is connected.
                            </p>
                        )}

                        {errors.terms && (
                            <p
                                role="alert"
                                className="text-xs font-medium text-[#DD3910]"
                            >
                                {errors.terms}
                            </p>
                        )}
                    </div>

                    <AuthButton
                        loading={loading}
                        loadingText="Creating Account..."
                    >
                        Create Account
                    </AuthButton>
                </form>

                <p className="border-t border-[#DFDACF] pt-5 text-center text-sm text-[#6E6B64]">
                    Already have an account?{' '}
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
