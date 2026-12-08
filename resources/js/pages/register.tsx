import { Head, Link, useForm } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { AuthButton } from '../components/cutplan/auth/AuthButton';
import { AuthFormContainer } from '../components/cutplan/auth/AuthFormContainer';
import { AuthInput } from '../components/cutplan/auth/AuthInput';
import { AuthLayout } from '../components/cutplan/auth/AuthLayout';
import { PasswordInput } from '../components/cutplan/auth/PasswordInput';
import { isValidEmail } from '../components/cutplan/auth/passwordValidation';

interface ClientRegisterErrors {
    name?: string;
    email?: string;
    password?: string;
    password_confirmation?: string;
    terms?: string;
}

export default function Register() {
    const [showPolicyNote, setShowPolicyNote] = useState(false);
    const [clientErrors, setClientErrors] = useState<ClientRegisterErrors>({});

    const form = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
        terms: false,
    });

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (form.processing) {
            return;
        }

        const nextErrors: ClientRegisterErrors = {};
        const trimmedName = form.data.name.trim();
        const trimmedEmail = form.data.email.trim();

        if (!trimmedName) {
            nextErrors.name = 'Full name is required.';
        } else if (trimmedName.length < 2) {
            nextErrors.name = 'Full name must be at least 2 characters.';
        }

        if (!trimmedEmail) {
            nextErrors.email = 'Email address is required.';
        } else if (!isValidEmail(trimmedEmail)) {
            nextErrors.email = 'Enter a valid email address.';
        }

        if (!form.data.password) {
            nextErrors.password = 'Password is required.';
        }

        if (!form.data.password_confirmation) {
            nextErrors.password_confirmation = 'Please confirm your password.';
        } else if (form.data.password_confirmation !== form.data.password) {
            nextErrors.password_confirmation = 'Passwords do not match.';
        }

        if (!form.data.terms) {
            nextErrors.terms =
                'You must accept the Terms and Privacy Policy to continue.';
        }

        setClientErrors(nextErrors);
        if (Object.keys(nextErrors).length > 0) {
            return;
        }

        form.post('/register', {
            onError: () => form.reset('password_confirmation'),
            onSuccess: () => form.reset('password', 'password_confirmation'),
        });
    };

    const nameError = clientErrors.name ?? form.errors.name;
    const emailError = clientErrors.email ?? form.errors.email;
    const passwordError = clientErrors.password ?? form.errors.password;
    const confirmError =
        clientErrors.password_confirmation ?? form.errors.password_confirmation;
    const termsError = clientErrors.terms ?? form.errors.terms;

    return (
        <AuthLayout>
            <Head title="Register" />
            <AuthFormContainer
                title="Register"
                subtitle="Create Account"
                description="Set up your CutPlan studio profile to plan pattern layouts efficiently."
            >
                <form className="space-y-4" onSubmit={handleSubmit} noValidate>
                    <AuthInput
                        label="Full Name"
                        name="name"
                        type="text"
                        autoComplete="name"
                        placeholder="e.g. Raka Pratama"
                        value={form.data.name}
                        onChange={(e) => {
                            form.setData('name', e.target.value);
                            if (clientErrors.name || form.errors.name) {
                                setClientErrors((prev) => ({
                                    ...prev,
                                    name: undefined,
                                }));
                                form.clearErrors('name');
                            }
                        }}
                        error={nameError}
                        disabled={form.processing}
                    />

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
                        label="Password"
                        name="password"
                        autoComplete="new-password"
                        placeholder="Create a password"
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
                        label="Confirm Password"
                        name="password_confirmation"
                        autoComplete="new-password"
                        placeholder="Re-enter your password"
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

                    <div className="space-y-2 pt-1">
                        <div className="flex items-start gap-2.5">
                            <input
                                type="checkbox"
                                name="terms"
                                id="terms"
                                checked={form.data.terms}
                                onChange={(e) => {
                                    form.setData('terms', e.target.checked);
                                    if (
                                        clientErrors.terms ||
                                        form.errors.terms
                                    ) {
                                        setClientErrors((prev) => ({
                                            ...prev,
                                            terms: undefined,
                                        }));
                                        form.clearErrors('terms');
                                    }
                                }}
                                disabled={form.processing}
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
                                Your projects, fabric geometries, and custom
                                patterns remain private to your CutPlan account.
                            </p>
                        )}

                        {termsError && (
                            <p
                                role="alert"
                                className="text-xs font-medium text-[#DD3910]"
                            >
                                {termsError}
                            </p>
                        )}
                    </div>

                    <AuthButton
                        loading={form.processing}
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
