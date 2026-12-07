import { Head, router } from '@inertiajs/react';
import { useState } from 'react';
import { AccountLayout } from '../../components/cutplan/auth/AccountLayout';
import type { ActiveSessionItem } from '../../types';

interface ActiveSessionsProps {
    sessions: ActiveSessionItem[];
}

function formatDateTime(iso: string | null): string {
    if (!iso) {
        return 'Just now';
    }
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) {
        return iso;
    }
    return parsed.toLocaleString();
}

export default function ActiveSessions({ sessions }: ActiveSessionsProps) {
    const [busyId, setBusyId] = useState<number | 'others' | 'all' | null>(
        null,
    );

    const handleRevokeOne = (id: number) => {
        if (busyId !== null) {
            return;
        }
        setBusyId(id);
        router.delete(`/account/sessions/${id}`, {
            onFinish: () => setBusyId(null),
        });
    };

    const handleRevokeOthers = () => {
        if (busyId !== null) {
            return;
        }
        setBusyId('others');
        router.delete('/account/sessions', {
            onFinish: () => setBusyId(null),
        });
    };

    const handleRevokeAll = () => {
        if (busyId !== null) {
            return;
        }
        setBusyId('all');
        router.post(
            '/account/sessions/revoke-all',
            {},
            {
                onFinish: () => setBusyId(null),
            },
        );
    };

    const otherCount = sessions.filter((s) => !s.is_current).length;

    return (
        <AccountLayout
            activeTab="sessions"
            subtitle="Device & Token Security"
            title="Active Sessions"
            description="Review devices with active CutPlan refresh tokens and end unrecognized sessions immediately."
        >
            <Head title="Active Sessions" />

            <div className="max-w-2xl space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs font-semibold tracking-wider text-[#6E6B64] uppercase">
                        {sessions.length} Active{' '}
                        {sessions.length === 1 ? 'Session' : 'Sessions'}
                    </p>

                    <div className="flex flex-wrap items-center gap-2.5">
                        {otherCount > 0 && (
                            <button
                                type="button"
                                onClick={handleRevokeOthers}
                                disabled={busyId !== null}
                                className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-3.5 py-2 text-xs font-semibold text-[#252525] transition-colors hover:border-[#DD3910] hover:text-[#DD3910] disabled:opacity-50"
                            >
                                {busyId === 'others'
                                    ? 'Signing Out Others...'
                                    : 'Sign Out Other Sessions'}
                            </button>
                        )}

                        {sessions.length > 0 && (
                            <button
                                type="button"
                                onClick={handleRevokeAll}
                                disabled={busyId !== null}
                                className="cursor-pointer rounded-[2px] bg-[#DD3910] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#B82D0B] disabled:opacity-50"
                            >
                                {busyId === 'all'
                                    ? 'Revoking All...'
                                    : 'Revoke All Sessions'}
                            </button>
                        )}
                    </div>
                </div>

                <div className="space-y-3">
                    {sessions.map((session) => (
                        <div
                            key={session.id}
                            className="flex flex-col justify-between gap-4 rounded-[4px] border border-[#DFDACF] bg-white p-5 sm:flex-row sm:items-center"
                        >
                            <div>
                                <div className="flex items-center gap-2.5">
                                    <p className="text-sm font-bold text-[#252525]">
                                        {session.device_name}
                                    </p>
                                    {session.is_current && (
                                        <span className="rounded-[2px] border border-[#DD3910]/40 bg-[#FFF4F0] px-2 py-0.5 text-[10px] font-semibold text-[#DD3910]">
                                            This Device
                                        </span>
                                    )}
                                </div>
                                <p className="mt-1 text-xs text-[#6E6B64]">
                                    IP: {session.ip_address ?? 'Unknown'}{' '}
                                    &middot; Last active:{' '}
                                    {formatDateTime(session.last_used_at)}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => handleRevokeOne(session.id)}
                                disabled={busyId !== null}
                                className="shrink-0 cursor-pointer self-start rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-3.5 py-1.5 text-xs font-semibold text-[#252525] transition-colors hover:border-[#DD3910] hover:text-[#DD3910] disabled:opacity-50 sm:self-center"
                            >
                                {busyId === session.id
                                    ? 'Revoking...'
                                    : session.is_current
                                      ? 'Sign Out'
                                      : 'Revoke'}
                            </button>
                        </div>
                    ))}
                </div>
            </div>
        </AccountLayout>
    );
}
