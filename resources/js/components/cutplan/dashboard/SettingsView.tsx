import { Link, useForm } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';

interface SettingsViewProps {
    username: string;
}

export function SettingsView({ username }: SettingsViewProps) {
    const [unit, setUnit] = useState<'cm' | 'in'>('cm');
    const [seamAllowance, setSeamAllowance] = useState(true);
    const [savedNotice, setSavedNotice] = useState('');

    const form = useForm({
        name: username,
    });

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (form.processing) {
            return;
        }
        form.patch('/dashboard/preferences', {
            preserveScroll: true,
            onSuccess: () => {
                setSavedNotice('Studio profile preferences saved.');
            },
        });
    };

    return (
        <section aria-labelledby="settings-view-heading" className="space-y-8">
            <div className="border-b border-[#DFDACF] pb-6">
                <p className="text-xs font-semibold tracking-[0.16em] text-[#DD3910] uppercase">
                    Preferences
                </p>
                <h1
                    id="settings-view-heading"
                    className="mt-2 font-display text-4xl leading-none font-normal tracking-[0.02em] text-[#252525] uppercase sm:text-5xl"
                >
                    Workspace Settings
                </h1>
                <p className="mt-2 text-sm text-[#6E6B64]">
                    Manage your workspace preferences and account security.
                </p>

                <div className="mt-4 flex flex-wrap gap-2.5">
                    <Link
                        href="/account/profile"
                        className="rounded-[2px] border border-[#DFDACF] bg-white px-3.5 py-2 text-xs font-semibold text-[#252525] transition-colors hover:border-[#DD3910] hover:text-[#DD3910]"
                    >
                        Account Profile
                    </Link>
                    <Link
                        href="/account/password"
                        className="rounded-[2px] border border-[#DFDACF] bg-white px-3.5 py-2 text-xs font-semibold text-[#252525] transition-colors hover:border-[#DD3910] hover:text-[#DD3910]"
                    >
                        Change Password
                    </Link>
                    <Link
                        href="/account/sessions"
                        className="rounded-[2px] border border-[#DFDACF] bg-white px-3.5 py-2 text-xs font-semibold text-[#252525] transition-colors hover:border-[#DD3910] hover:text-[#DD3910]"
                    >
                        Active Sessions
                    </Link>
                </div>
            </div>

            {savedNotice && (
                <div
                    role="status"
                    className="rounded-[2px] border border-[#DD3910]/40 bg-white px-4 py-3 text-xs font-medium text-[#252525]"
                >
                    {savedNotice}
                </div>
            )}

            <form
                onSubmit={handleSubmit}
                className="max-w-xl space-y-6 rounded-[4px] border border-[#DFDACF] bg-white p-6 sm:p-7"
            >
                <div className="space-y-1.5">
                    <label
                        htmlFor="studio-display-name"
                        className="block text-xs font-semibold tracking-wide text-[#252525] uppercase"
                    >
                        Display Name
                    </label>
                    <input
                        id="studio-display-name"
                        type="text"
                        value={form.data.name}
                        disabled={form.processing}
                        onChange={(e) => {
                            form.setData('name', e.target.value);
                            if (savedNotice || form.errors.name) {
                                setSavedNotice('');
                                form.clearErrors('name');
                            }
                        }}
                        className="w-full rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-3.5 py-2.5 text-sm text-[#252525] focus:border-[#DD3910] focus:bg-white focus:outline-none disabled:opacity-60"
                    />
                    {form.errors.name && (
                        <p className="text-xs font-medium text-[#DD3910]">
                            {form.errors.name}
                        </p>
                    )}
                </div>

                <div className="space-y-1.5">
                    <label
                        htmlFor="measurement-unit"
                        className="block text-xs font-semibold tracking-wide text-[#252525] uppercase"
                    >
                        Default Fabric Measurement Unit
                    </label>
                    <select
                        id="measurement-unit"
                        value={unit}
                        onChange={(e) => {
                            setUnit(e.target.value as 'cm' | 'in');
                            if (savedNotice) {
                                setSavedNotice('');
                            }
                        }}
                        className="w-full rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-3.5 py-2.5 text-sm text-[#252525] focus:border-[#DD3910] focus:bg-white focus:outline-none"
                    >
                        <option value="cm">Centimeters (cm)</option>
                        <option value="in">Inches (in)</option>
                    </select>
                </div>

                <div className="flex items-start gap-3 border-t border-[#EFECE3] pt-5">
                    <input
                        id="seam-guides"
                        type="checkbox"
                        checked={seamAllowance}
                        onChange={(e) => {
                            setSeamAllowance(e.target.checked);
                            if (savedNotice) {
                                setSavedNotice('');
                            }
                        }}
                        className="mt-0.5 h-4 w-4 rounded-[2px] border-[#DFDACF] accent-[#DD3910]"
                    />
                    <label
                        htmlFor="seam-guides"
                        className="text-xs leading-relaxed text-[#252525]"
                    >
                        Show dashed seam-allowance and grainline guides by
                        default on pattern previews.
                    </label>
                </div>

                <div className="flex items-center justify-end border-t border-[#EFECE3] pt-5">
                    <button
                        type="submit"
                        disabled={form.processing}
                        className="cursor-pointer rounded-[2px] bg-[#DD3910] px-6 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#B82D0B] disabled:opacity-60"
                    >
                        {form.processing ? 'Saving...' : 'Save Preferences'}
                    </button>
                </div>
            </form>
        </section>
    );
}
