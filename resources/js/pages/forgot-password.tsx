import { Head, Link, router } from '@inertiajs/react';
import { useEffect, useState, type FormEvent } from 'react';
import { AuthButton } from '../components/cutplan/auth/AuthButton';
import { AuthFormContainer } from '../components/cutplan/auth/AuthFormContainer';
import { AuthInput } from '../components/cutplan/auth/AuthInput';
import { AuthLayout } from '../components/cutplan/auth/AuthLayout';
import { OTPInput } from '../components/cutplan/auth/OTPInput';
import { PasswordInput } from '../components/cutplan/auth/PasswordInput';
import { PasswordRequirements } from '../components/cutplan/auth/PasswordRequirements';
import {
    evaluatePassword,
    isValidEmail,
} from '../components/cutplan/auth/passwordValidation';

type RecoveryStep = 1 | 2 | 3 | 4;

const STEP_LABELS: Array<{ step: RecoveryStep; label: string }> = [
    { step: 1, label: 'Email' },
    { step: 2, label: 'Verify' },
    { step: 3, label: 'Reset' },
    { step: 4, label: 'Done' },
];

const RESEND_COOLDOWN_SECONDS = 60;

function maskEmailAddress(rawEmail: string): string {
    const trimmed = rawEmail.trim();
    const atIndex = trimmed.indexOf('@');
    if (atIndex <= 1) {
        return trimmed;
    }
    const local = trimmed.slice(0, atIndex);
    const domain = trimmed.slice(atIndex);
    const visible = local.slice(0, 2);
    return `${visible}${'*'.repeat(Math.max(2, local.length - 2))}${domain}`;
}

export default function ForgotPassword() {
    const [step, setStep] = useState<RecoveryStep>(1);
    const [email, setEmail] = useState('');
    const [emailError, setEmailError] = useState('');

    const [otp, setOtp] = useState('');
    const [otpError, setOtpError] = useState('');
    const [countdown, setCountdown] = useState(RESEND_COOLDOWN_SECONDS);
    const [resendNotice, setResendNotice] = useState('');

    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [newPasswordError, setNewPasswordError] = useState('');
    const [confirmPasswordError, setConfirmPasswordError] = useState('');

    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (step !== 2 || countdown <= 0) {
            return;
        }
        const timer = window.setInterval(() => {
            setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
        }, 1000);
        return () => window.clearInterval(timer);
    }, [step, countdown]);

    const handleEmailSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (loading) {
            return;
        }
        const trimmed = email.trim();
        if (!trimmed) {
            setEmailError('Email address is required.');
            return;
        }
        if (!isValidEmail(trimmed)) {
            setEmailError('Enter a valid email address.');
            return;
        }

        setEmailError('');
        setLoading(true);
        setTimeout(() => {
            setLoading(false);
            setOtp('');
            setOtpError('');
            setResendNotice('');
            setCountdown(RESEND_COOLDOWN_SECONDS);
            setStep(2);
        }, 700);
    };

    const handleOtpSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (loading) {
            return;
        }
        if (otp.length !== 6) {
            setOtpError('Please enter all 6 digits of the verification code.');
            return;
        }

        setOtpError('');
        setResendNotice('');
        setLoading(true);

        setTimeout(() => {
            setLoading(false);
            if (otp === '000000') {
                setOtpError(
                    'Invalid verification code. Please check the code and try again.',
                );
                return;
            }
            setNewPassword('');
            setConfirmPassword('');
            setNewPasswordError('');
            setConfirmPasswordError('');
            setStep(3);
        }, 700);
    };

    const handleResendCode = () => {
        if (countdown > 0 || loading) {
            return;
        }
        setOtp('');
        setOtpError('');
        setCountdown(RESEND_COOLDOWN_SECONDS);
        setResendNotice(
            `A new 6-digit verification code has been sent to ${maskEmailAddress(email)}.`,
        );
    };

    const handleResetSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (loading) {
            return;
        }

        const rules = evaluatePassword(newPassword);
        let hasError = false;

        if (!newPassword) {
            setNewPasswordError('New password is required.');
            hasError = true;
        } else if (!rules.isValid) {
            setNewPasswordError(
                'Password must be at least 8 characters and include a letter and a number.',
            );
            hasError = true;
        } else {
            setNewPasswordError('');
        }

        if (!confirmPassword) {
            setConfirmPasswordError('Please confirm your new password.');
            hasError = true;
        } else if (confirmPassword !== newPassword) {
            setConfirmPasswordError('Passwords do not match.');
            hasError = true;
        } else {
            setConfirmPasswordError('');
        }

        if (hasError) {
            return;
        }

        setLoading(true);
        setTimeout(() => {
            setLoading(false);
            setStep(4);
        }, 800);
    };

    return (
        <AuthLayout>
            <Head title="Forgot Password" />

            <nav
                aria-label="Password recovery progress"
                className="mb-8 grid grid-cols-4 gap-2 border-b border-[#DFDACF] pb-4"
            >
                {STEP_LABELS.map((item) => {
                    const isActive = step === item.step;
                    const isCompleted = step > item.step;
                    return (
                        <div key={item.step} className="space-y-1.5">
                            <div
                                className={`h-[2px] w-full transition-colors ${
                                    isActive || isCompleted
                                        ? 'bg-[#DD3910]'
                                        : 'bg-[#DFDACF]'
                                }`}
                            />
                            <p
                                className={`text-[11px] font-semibold tracking-wider uppercase ${
                                    isActive
                                        ? 'text-[#DD3910]'
                                        : isCompleted
                                          ? 'text-[#252525]'
                                          : 'text-[#6E6B64]/70'
                                }`}
                            >
                                0{item.step} {item.label}
                            </p>
                        </div>
                    );
                })}
            </nav>

            {step === 1 && (
                <AuthFormContainer
                    title="Step 01 · Recovery"
                    subtitle="Forgot Password"
                    description="Enter your registered email address and we will send you a 6-digit verification code."
                >
                    <form
                        className="space-y-5"
                        onSubmit={handleEmailSubmit}
                        noValidate
                    >
                        <AuthInput
                            label="Email Address"
                            name="email"
                            type="email"
                            autoComplete="email"
                            placeholder="name@studio.com"
                            value={email}
                            onChange={(e) => {
                                setEmail(e.target.value);
                                if (emailError) {
                                    setEmailError('');
                                }
                            }}
                            error={emailError}
                            disabled={loading}
                        />
                        <AuthButton
                            loading={loading}
                            loadingText="Sending Code..."
                        >
                            Send Verification Code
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
            )}

            {step === 2 && (
                <AuthFormContainer
                    title="Step 02 · Verification"
                    subtitle="Enter Verification Code"
                    description={
                        <>
                            We sent a 6-digit code to{' '}
                            <span className="font-semibold text-[#252525]">
                                {maskEmailAddress(email)}
                            </span>
                            . Enter or paste the code below.
                        </>
                    }
                >
                    {resendNotice && (
                        <div
                            role="status"
                            className="rounded-[2px] border border-[#DFDACF] bg-white px-3.5 py-2.5 text-xs font-medium text-[#252525]"
                        >
                            {resendNotice}
                        </div>
                    )}

                    <form
                        className="space-y-5"
                        onSubmit={handleOtpSubmit}
                        noValidate
                    >
                        <div className="space-y-2">
                            <OTPInput
                                value={otp}
                                onChange={(nextValue) => {
                                    setOtp(nextValue);
                                    if (otpError) {
                                        setOtpError('');
                                    }
                                }}
                                error={otpError}
                            />
                            {otpError && (
                                <p
                                    role="alert"
                                    className="text-center text-xs font-medium text-[#DD3910]"
                                >
                                    {otpError}
                                </p>
                            )}
                            <p className="text-center text-[11px] text-[#6E6B64]">
                                Demo tip: enter any 6 digits to proceed, or{' '}
                                <span className="font-semibold text-[#252525]">
                                    000000
                                </span>{' '}
                                to test invalid code feedback.
                            </p>
                        </div>

                        <AuthButton
                            loading={loading}
                            loadingText="Verifying Code..."
                        >
                            Verify Code
                        </AuthButton>
                    </form>

                    <div className="flex flex-col items-center justify-between gap-2 border-t border-[#DFDACF] pt-5 text-xs sm:flex-row">
                        <div className="text-[#6E6B64]">
                            {countdown > 0 ? (
                                <span>
                                    Resend code in{' '}
                                    <span className="font-semibold text-[#252525] tabular-nums">
                                        {countdown}s
                                    </span>
                                </span>
                            ) : (
                                <button
                                    type="button"
                                    onClick={handleResendCode}
                                    className="cursor-pointer font-semibold text-[#DD3910] hover:underline"
                                >
                                    Resend verification code
                                </button>
                            )}
                        </div>

                        <button
                            type="button"
                            onClick={() => {
                                setOtpError('');
                                setStep(1);
                            }}
                            className="cursor-pointer font-medium text-[#6E6B64] transition-colors hover:text-[#252525]"
                        >
                            &larr; Change email
                        </button>
                    </div>
                </AuthFormContainer>
            )}

            {step === 3 && (
                <AuthFormContainer
                    title="Step 03 · New Password"
                    subtitle="Create New Password"
                    description="Choose a strong password that you have not used before on CutPlan."
                >
                    <form
                        className="space-y-5"
                        onSubmit={handleResetSubmit}
                        noValidate
                    >
                        <div className="space-y-2.5">
                            <PasswordInput
                                label="New Password"
                                name="newPassword"
                                autoComplete="new-password"
                                placeholder="Enter new password"
                                value={newPassword}
                                onChange={(e) => {
                                    setNewPassword(e.target.value);
                                    if (newPasswordError) {
                                        setNewPasswordError('');
                                    }
                                }}
                                error={newPasswordError}
                                disabled={loading}
                            />
                            <PasswordRequirements password={newPassword} />
                        </div>

                        <PasswordInput
                            label="Confirm New Password"
                            name="confirmNewPassword"
                            autoComplete="new-password"
                            placeholder="Re-enter new password"
                            value={confirmPassword}
                            onChange={(e) => {
                                setConfirmPassword(e.target.value);
                                if (confirmPasswordError) {
                                    setConfirmPasswordError('');
                                }
                            }}
                            error={confirmPasswordError}
                            disabled={loading}
                        />

                        <AuthButton
                            loading={loading}
                            loadingText="Updating Password..."
                        >
                            Reset Password
                        </AuthButton>
                    </form>

                    <div className="border-t border-[#DFDACF] pt-5 text-center">
                        <button
                            type="button"
                            onClick={() => setStep(2)}
                            className="cursor-pointer text-xs font-medium text-[#6E6B64] transition-colors hover:text-[#252525]"
                        >
                            &larr; Back to verification step
                        </button>
                    </div>
                </AuthFormContainer>
            )}

            {step === 4 && (
                <AuthFormContainer
                    title="Step 04 · Complete"
                    subtitle="Password Reset"
                    description="Your password reset request has been completed."
                >
                    <div
                        role="status"
                        className="space-y-4 rounded-[2px] border border-[#DFDACF] bg-white/85 p-6"
                    >
                        <div className="inline-flex h-9 w-9 items-center justify-center rounded-[2px] bg-[#DD3910] text-sm font-bold text-white">
                            &#10003;
                        </div>
                        <div className="space-y-1.5">
                            <h2 className="font-sans text-base font-bold text-[#252525]">
                                Your password has been updated
                            </h2>
                            <p className="text-sm leading-relaxed text-[#6E6B64]">
                                Password recovery for{' '}
                                <span className="font-medium text-[#252525]">
                                    {email.trim()}
                                </span>{' '}
                                succeeded in this frontend demo. You can now
                                return to Sign In.
                            </p>
                        </div>
                    </div>

                    <AuthButton
                        type="button"
                        onClick={() => router.visit('/login')}
                    >
                        Back to Sign In
                    </AuthButton>
                </AuthFormContainer>
            )}
        </AuthLayout>
    );
}
