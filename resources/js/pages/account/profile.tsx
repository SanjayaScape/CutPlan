import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { AccountLayout } from '../../components/cutplan/auth/AccountLayout';
import { AuthButton } from '../../components/cutplan/auth/AuthButton';
import { AuthInput } from '../../components/cutplan/auth/AuthInput';
import { isValidEmail } from '../../components/cutplan/auth/passwordValidation';
import type { SharedAuthPageProps } from '../../types';

interface ClientProfileErrors {
    name?: string;
    email?: string;
}

export default function AccountProfile() {
    const { auth } = usePage<SharedAuthPageProps>().props;
    const user = auth.user;
    const isVerified = Boolean(user?.is_verified ?? user?.email_verified_at);

    const [clientErrors, setClientErrors] = useState<ClientProfileErrors>({});
    const [resending, setResending] = useState(false);

    const form = useForm({
        name: user?.name ?? '',
        email: user?.email ?? '',
    });

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (form.processing) {
            return;
        }

        const nextErrors: ClientProfileErrors = {};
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

        setClientErrors(nextErrors);
        if (Object.keys(nextErrors).length > 0) {
            return;
        }

        form.patch('/account/profile');
    };

    const handleResendVerification = () => {
        if (resending) {
            return;
        }
        setResending(true);
        router.post(
            '/email/verification-notification',
            {},
            {
                onFinish: () => setResending(false),
            },
        );
    };

    return (
        <AccountLayout
            activeTab="profile"
            subtitle="Account Settings"
            title="Account Profile"
            description="Manage your studio display name, email address, and verification status."
        >
            <Head title="Account Profile" />

            <div className="max-w-xl space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-[#DFDACF] bg-white px-5 py-4">
                    <div>
                        <p className="text-[11px] font-semibold tracking-wider text-[#6E6B64] uppercase">
                            Email Verification Status
                        </p>
                        <p className="mt-1 text-sm font-semibold text-[#252525]">
                            {user?.email}
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        <span
                            className={`rounded-[2px] border px-2.5 py-1 text-xs font-semibold ${
                                isVerified
                                    ? 'border-[#252525]/20 bg-[#FAF8F2] text-[#252525]'
                                    : 'border-[#DD3910]/40 bg-[#FFF4F0] text-[#DD3910]'
                            }`}
                        >
                            {isVerified ? 'Verified' : 'Unverified'}
                        </span>

                        {!isVerified && (
                            <button
                                type="button"
                                onClick={handleResendVerification}
                                disabled={resending}
                                className="cursor-pointer rounded-[2px] bg-[#DD3910] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#B82D0B] disabled:opacity-50"
                            >
                                {resending ? 'Sending...' : 'Resend Link'}
                            </button>
                        )}
                    </div>
                </div>

                <form
                    onSubmit={handleSubmit}
                    noValidate
                    className="space-y-5 rounded-[4px] border border-[#DFDACF] bg-white p-6 sm:p-7"
                >
                    <AuthInput
                        label="Full Name"
                        name="name"
                        type="text"
                        autoComplete="name"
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
                        error={clientErrors.name ?? form.errors.name}
                        disabled={form.processing}
                    />

                    <AuthInput
                        label="Email Address"
                        name="email"
                        type="email"
                        autoComplete="email"
                        hint="Changing your email address will require verifying the new address."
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
                        error={clientErrors.email ?? form.errors.email}
                        disabled={form.processing}
                    />

                    <div className="pt-2">
                        <AuthButton
                            loading={form.processing}
                            loadingText="Saving Profile..."
                        >
                            Save Profile Changes
                        </AuthButton>
                    </div>
                </form>
            </div>
        </AccountLayout>
    );
}
