import { Head, useForm } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { AccountLayout } from '../../components/cutplan/auth/AccountLayout';
import { AuthButton } from '../../components/cutplan/auth/AuthButton';
import { PasswordInput } from '../../components/cutplan/auth/PasswordInput';

interface ClientPasswordErrors {
    current_password?: string;
    password?: string;
    password_confirmation?: string;
}

export default function ChangePassword() {
    const [clientErrors, setClientErrors] = useState<ClientPasswordErrors>({});

    const form = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (form.processing) {
            return;
        }

        const nextErrors: ClientPasswordErrors = {};

        if (!form.data.current_password) {
            nextErrors.current_password = 'Current password is required.';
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

        form.put('/account/password', {
            onSuccess: () => form.reset(),
            onError: () => form.reset('password', 'password_confirmation'),
        });
    };

    return (
        <AccountLayout
            activeTab="password"
            subtitle="Account Security"
            title="Change Password"
            description="Update your password. Updating your password automatically revokes previous refresh tokens across other devices."
        >
            <Head title="Change Password" />

            <form
                onSubmit={handleSubmit}
                noValidate
                className="max-w-xl space-y-5 rounded-[4px] border border-[#DFDACF] bg-white p-6 sm:p-7"
            >
                <PasswordInput
                    label="Current Password"
                    name="current_password"
                    autoComplete="current-password"
                    placeholder="Enter current password"
                    value={form.data.current_password}
                    onChange={(e) => {
                        form.setData('current_password', e.target.value);
                        if (
                            clientErrors.current_password ||
                            form.errors.current_password
                        ) {
                            setClientErrors((prev) => ({
                                ...prev,
                                current_password: undefined,
                            }));
                            form.clearErrors('current_password');
                        }
                    }}
                    error={
                        clientErrors.current_password ??
                        form.errors.current_password
                    }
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
                    error={clientErrors.password ?? form.errors.password}
                    disabled={form.processing}
                />

                <PasswordInput
                    label="Confirm New Password"
                    name="password_confirmation"
                    autoComplete="new-password"
                    placeholder="Re-enter new password"
                    value={form.data.password_confirmation}
                    onChange={(e) => {
                        form.setData('password_confirmation', e.target.value);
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
                    error={
                        clientErrors.password_confirmation ??
                        form.errors.password_confirmation
                    }
                    disabled={form.processing}
                />

                <div className="pt-2">
                    <AuthButton
                        loading={form.processing}
                        loadingText="Updating Password..."
                    >
                        Update Password
                    </AuthButton>
                </div>
            </form>
        </AccountLayout>
    );
}
