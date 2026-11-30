interface CutPlanLogoProps {
    variant?: 'on-orange' | 'on-light';
    size?: 'sm' | 'md';
    className?: string;
}

export function CutPlanLogo({
    variant = 'on-light',
    size = 'md',
    className = '',
}: CutPlanLogoProps) {
    const isLightText = variant === 'on-orange';
    const iconSize = size === 'sm' ? 'h-6 w-6' : 'h-7 w-7';
    const textSize = size === 'sm' ? 'text-lg' : 'text-xl';

    return (
        <span
            className={`inline-flex items-center gap-2 select-none ${className}`}
        >
            {isLightText ? (
                <img
                    src="/logo_white.png"
                    alt="CutPlan"
                    className={`${iconSize} object-contain`}
                />
            ) : (
                <span
                    className={`inline-flex items-center justify-center rounded-[2px] bg-[#DD3910] p-1 ${iconSize}`}
                >
                    <img
                        src="/logo_white.png"
                        alt="CutPlan"
                        className="h-full w-full object-contain"
                    />
                </span>
            )}
            <span
                className={`font-sans font-bold tracking-tight ${textSize} ${
                    isLightText ? 'text-white' : 'text-[#252525]'
                }`}
            >
                CutPlan
            </span>
        </span>
    );
}

interface CrossMarkProps {
    className?: string;
}

export function CrossMark({ className = 'h-4 w-4 rotate-45' }: CrossMarkProps) {
    return (
        <img
            src="/flyer.png"
            alt=""
            aria-hidden="true"
            className={`object-contain select-none ${className}`}
        />
    );
}
