import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { AuthButton } from '../components/cutplan/auth/AuthButton';
import { AuthFormContainer } from '../components/cutplan/auth/AuthFormContainer';
import { AuthLayout } from '../components/cutplan/auth/AuthLayout';
import type { SharedAuthPageProps } from '../types';

export default function VerifyEmail() {
    const { auth, flash } = usePage<SharedAuthPageProps>().props;
    const resendForm = useForm({});
    const [signingOut, setSigningOut] = useState(false);

    const handleResend = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (resendForm.processing) {
            return;
        }
        resendForm.post('/email/verification-notification');
    };

    const handleSignOut = () => {
        if (signingOut) {
            return;
        }
        setSigningOut(true);
        router.post(
            '/logout',
            {},
            {
                onFinish: () => setSigningOut(false),
            },
        );
    };

    return (
        <AuthLayout>
            <Head title="Verify Email" />
            <AuthFormContainer
                title="Verify Your Email"
                subtitle="Email Verification Required"
                description={`We sent a verification link to ${auth.user?.email ?? 'your email address'}. Click the link in that email to unlock your CutPlan workspace.`}
            >
                {flash?.status && (
                    <div
                        role="status"
                        className="rounded-[2px] border border-[#DD3910]/40 bg-white px-4 py-3 text-xs leading-relaxed font-medium text-[#252525]"
                    >
                        {flash.status}
                    </div>
                )}

                {flash?.error && (
                    <div
                        role="alert"
                        className="rounded-[2px] border border-[#DD3910] bg-[#FFF4F0] px-4 py-3 text-xs leading-relaxed font-medium text-[#DD3910]"
                    >
                        {flash.error}
                    </div>
                )}

                <form onSubmit={handleResend} className="space-y-3">
                    <AuthButton
                        loading={resendForm.processing}
                        loadingText="Sending Verification Email..."
                    >
                        Resend Verification Email
                    </AuthButton>
                </form>

                <div className="flex items-center justify-between border-t border-[#DFDACF] pt-5 text-xs">
                    <Link
                        href="/account/profile"
                        className="font-semibold text-[#252525] transition-colors hover:text-[#DD3910]"
                    >
                        Update Email in Profile
                    </Link>

                    <button
                        type="button"
                        onClick={handleSignOut}
                        disabled={signingOut}
                        className="cursor-pointer font-semibold text-[#DD3910] hover:underline disabled:opacity-50"
                    >
                        {signingOut ? 'Signing Out...' : 'Sign Out'}
                    </button>
                </div>
            </AuthFormContainer>
        </AuthLayout>
    );
}
