import { useId, type InputHTMLAttributes } from 'react';

interface AuthInputProps extends InputHTMLAttributes<HTMLInputElement> {
    label: string;
    error?: string;
    hint?: string;
}

export function AuthInput({
    label,
    error,
    hint,
    id,
    className = '',
    ...props
}: AuthInputProps) {
    const generatedId = useId();
    const inputId = id ?? generatedId;

    return (
        <div className="space-y-1.5">
            <label
                htmlFor={inputId}
                className="block text-xs font-semibold tracking-wide text-[#252525] uppercase"
            >
                {label}
            </label>
            <input
                id={inputId}
                aria-invalid={Boolean(error)}
                aria-describedby={
                    error
                        ? `${inputId}-error`
                        : hint
                          ? `${inputId}-hint`
                          : undefined
                }
                className={`w-full rounded-[2px] border bg-white/80 px-3.5 py-2.5 text-sm text-[#252525] transition-colors placeholder:text-[#6E6B64]/65 focus:border-[#DD3910] focus:bg-white focus:ring-2 focus:ring-[#DD3910]/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${
                    error ? 'border-[#DD3910] bg-white' : 'border-[#DFDACF]'
                } ${className}`}
                {...props}
            />
            {hint && !error && (
                <p id={`${inputId}-hint`} className="text-xs text-[#6E6B64]">
                    {hint}
                </p>
            )}
            {error && (
                <p
                    id={`${inputId}-error`}
                    role="alert"
                    className="text-xs font-medium text-[#DD3910]"
                >
                    {error}
                </p>
            )}
        </div>
    );
}
