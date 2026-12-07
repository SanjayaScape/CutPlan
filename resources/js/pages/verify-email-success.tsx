import { Head, Link, usePage } from '@inertiajs/react';
import { AuthFormContainer } from '../components/cutplan/auth/AuthFormContainer';
import { AuthLayout } from '../components/cutplan/auth/AuthLayout';
import type { SharedAuthPageProps } from '../types';

export default function VerifyEmailSuccess() {
    const { auth, flash } = usePage<SharedAuthPageProps>().props;
    const isAuthenticated = auth.user !== null;

    return (
        <AuthLayout>
            <Head title="Email Verified" />
            <AuthFormContainer
                title="Email Verified"
                subtitle="Verification Complete"
                description="Your email address has been confirmed. Your CutPlan workspace and cutting layout projects are ready."
            >
                {flash?.status && (
                    <div
                        role="status"
                        className="rounded-[2px] border border-[#DD3910]/40 bg-white px-4 py-3 text-xs font-medium text-[#252525]"
                    >
                        {flash.status}
                    </div>
                )}

                <div className="space-y-3">
                    <Link
                        href={isAuthenticated ? '/dashboard' : '/login'}
                        className="inline-flex w-full items-center justify-center rounded-[2px] bg-[#DD3910] px-5 py-3 text-sm font-semibold tracking-wide text-white transition-colors hover:bg-[#B82D0B]"
                    >
                        {isAuthenticated
                            ? 'Continue to Workspace'
                            : 'Sign In to Workspace'}
                    </Link>
                </div>
            </AuthFormContainer>
        </AuthLayout>
    );
}
