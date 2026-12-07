import { Head, Link, usePage } from '@inertiajs/react';
import { AuthFormContainer } from '../components/cutplan/auth/AuthFormContainer';
import { AuthLayout } from '../components/cutplan/auth/AuthLayout';
import type { SharedAuthPageProps } from '../types';

interface AuthErrorProps {
    reason?: string;
    message?: string;
}

function getErrorCopy(reason?: string, message?: string) {
    switch (reason) {
        case 'expired_verification_link':
            return {
                subtitle: 'Verification Link Expired',
                title: 'Link Has Expired',
                description:
                    message ??
                    'This email verification link has expired. Sign in to request a fresh verification email.',
            };
        case 'used_verification_link':
            return {
                subtitle: 'Verification Link Used',
                title: 'Already Verified',
                description:
                    message ??
                    'This one-time verification link has already been used.',
            };
        case 'invalid_verification_link':
            return {
                subtitle: 'Invalid Verification Link',
                title: 'Unable to Verify',
                description:
                    message ??
                    'The verification link is invalid or malformed. Please request a new link from your account.',
            };
        default:
            return {
                subtitle: 'Authentication Notice',
                title: 'Session Expired',
                description:
                    message ??
                    'Your authentication session has expired or is no longer valid. Please sign in again to continue.',
            };
    }
}

export default function AuthError({ reason, message }: AuthErrorProps) {
    const { auth } = usePage<SharedAuthPageProps>().props;
    const copy = getErrorCopy(reason, message);

    return (
        <AuthLayout>
            <Head title={copy.title} />
            <AuthFormContainer
                title={copy.title}
                subtitle={copy.subtitle}
                description={copy.description}
            >
                <div className="space-y-3">
                    {auth.user ? (
                        <Link
                            href={
                                auth.user.is_verified
                                    ? '/dashboard'
                                    : '/email/verify'
                            }
                            className="inline-flex w-full items-center justify-center rounded-[2px] bg-[#DD3910] px-5 py-3 text-sm font-semibold tracking-wide text-white transition-colors hover:bg-[#B82D0B]"
                        >
                            {auth.user.is_verified
                                ? 'Go to Workspace'
                                : 'Request New Verification Link'}
                        </Link>
                    ) : (
                        <Link
                            href="/login"
                            className="inline-flex w-full items-center justify-center rounded-[2px] bg-[#DD3910] px-5 py-3 text-sm font-semibold tracking-wide text-white transition-colors hover:bg-[#B82D0B]"
                        >
                            Sign In Again
                        </Link>
                    )}

                    <Link
                        href="/"
                        className="inline-flex w-full items-center justify-center rounded-[2px] border border-[#DFDACF] bg-white px-5 py-2.5 text-xs font-semibold text-[#252525] transition-colors hover:border-[#252525]/40"
                    >
                        Return to Landing Page
                    </Link>
                </div>
            </AuthFormContainer>
        </AuthLayout>
    );
}
