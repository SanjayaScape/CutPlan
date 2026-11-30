import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface AuthButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    children: ReactNode;
    loading?: boolean;
    loadingText?: string;
    variant?: 'primary' | 'secondary';
}

export function AuthButton({
    children,
    loading = false,
    loadingText = 'Processing...',
    variant = 'primary',
    disabled,
    type = 'submit',
    className = '',
    ...props
}: AuthButtonProps) {
    const variantClasses =
        variant === 'primary'
            ? 'bg-[#DD3910] text-white hover:bg-[#B82D0B] focus-visible:ring-[#DD3910]'
            : 'border border-[#DFDACF] bg-white/80 text-[#252525] hover:border-[#252525]/40 hover:bg-white focus-visible:ring-[#252525]';

    return (
        <button
            type={type}
            disabled={loading || disabled}
            aria-busy={loading}
            className={`inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-[2px] px-5 py-3 text-sm font-semibold tracking-wide transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#F3F1E9] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-55 ${variantClasses} ${className}`}
            {...props}
        >
            {loading ? (
                <>
                    <svg
                        className="h-4 w-4 animate-spin"
                        viewBox="0 0 24 24"
                        fill="none"
                        aria-hidden="true"
                    >
                        <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="3"
                        />
                        <path
                            className="opacity-85"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z"
                        />
                    </svg>
                    <span>{loadingText}</span>
                </>
            ) : (
                children
            )}
        </button>
    );
}
