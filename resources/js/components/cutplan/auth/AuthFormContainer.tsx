import type { ReactNode } from 'react';

interface AuthFormContainerProps {
    title: ReactNode;
    subtitle: ReactNode;
    description?: ReactNode;
    children: ReactNode;
}

export function AuthFormContainer({
    title,
    subtitle,
    description,
    children,
}: AuthFormContainerProps) {
    return (
        <div className="space-y-7">
            <div className="space-y-2">
                <p className="text-xs font-semibold tracking-[0.16em] text-[#DD3910] uppercase">
                    {title}
                </p>
                <h1 className="font-display text-4xl leading-none font-normal tracking-[0.02em] text-[#252525] uppercase sm:text-[44px]">
                    {subtitle}
                </h1>
                {description && (
                    <p className="pt-1 text-sm leading-relaxed text-[#6E6B64]">
                        {description}
                    </p>
                )}
            </div>
            {children}
        </div>
    );
}
