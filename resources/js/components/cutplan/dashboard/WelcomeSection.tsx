import { CrossMark } from '../CutPlanLogo';

interface WelcomeSectionProps {
    username: string;
}

function getTimeGreeting(): string {
    const hour = new Date().getHours();
    if (hour < 12) {
        return 'Good morning';
    }
    if (hour < 18) {
        return 'Good afternoon';
    }
    return 'Good evening';
}

export function WelcomeSection({ username }: WelcomeSectionProps) {
    const firstName = username.trim().split(' ')[0] || username;
    const greeting = getTimeGreeting();

    return (
        <section aria-labelledby="dashboard-welcome-heading" className="pb-2">
            <div className="flex items-center gap-2.5">
                <p className="text-xs font-semibold tracking-[0.16em] text-[#DD3910] uppercase">
                    Workspace Overview
                </p>
                <CrossMark className="h-3 w-3 rotate-[26deg] opacity-80" />
            </div>

            <h1
                id="dashboard-welcome-heading"
                className="mt-2 font-display text-4xl leading-[0.95] font-normal tracking-[0.02em] text-[#252525] uppercase sm:text-5xl lg:text-[56px]"
            >
                {greeting}, {firstName}.
            </h1>

            <p className="mt-2.5 text-sm leading-relaxed text-[#6E6B64] sm:text-base">
                Ready to make every fabric count?
            </p>
        </section>
    );
}
