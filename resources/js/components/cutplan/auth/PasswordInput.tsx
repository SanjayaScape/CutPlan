import { useId, useState, type InputHTMLAttributes } from 'react';

interface PasswordInputProps extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    'type'
> {
    label: string;
    error?: string;
    hint?: string;
}

export function PasswordInput({
    label,
    error,
    hint,
    id,
    className = '',
    ...props
}: PasswordInputProps) {
    const [show, setShow] = useState(false);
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
            <div className="relative">
                <input
                    id={inputId}
                    type={show ? 'text' : 'password'}
                    aria-invalid={Boolean(error)}
                    aria-describedby={
                        error
                            ? `${inputId}-error`
                            : hint
                              ? `${inputId}-hint`
                              : undefined
                    }
                    className={`w-full rounded-[2px] border bg-white/80 py-2.5 pr-16 pl-3.5 text-sm text-[#252525] transition-colors placeholder:text-[#6E6B64]/65 focus:border-[#DD3910] focus:bg-white focus:ring-2 focus:ring-[#DD3910]/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${
                        error ? 'border-[#DD3910] bg-white' : 'border-[#DFDACF]'
                    } ${className}`}
                    {...props}
                />
                <button
                    type="button"
                    onClick={() => setShow((prev) => !prev)}
                    aria-label={show ? 'Hide password' : 'Show password'}
                    aria-pressed={show}
                    className="absolute inset-y-0 right-0 flex items-center gap-1.5 px-3 text-[11px] font-semibold tracking-wider text-[#6E6B64] uppercase transition-colors hover:text-[#DD3910] focus-visible:text-[#DD3910] focus-visible:outline-none"
                >
                    <svg
                        viewBox="0 0 20 20"
                        fill="none"
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                    >
                        {show ? (
                            <>
                                <path
                                    d="M3 3L17 17"
                                    stroke="currentColor"
                                    strokeWidth="1.6"
                                    strokeLinecap="round"
                                />
                                <path
                                    d="M10 4.5C5.6 4.5 2.4 7.7 1.5 10C2 11.3 3.2 13 5 14.1M14.2 14.2C16.2 13 17.7 11.4 18.5 10C17.6 7.7 14.4 4.5 10 4.5"
                                    stroke="currentColor"
                                    strokeWidth="1.6"
                                    strokeLinecap="round"
                                />
                            </>
                        ) : (
                            <>
                                <path
                                    d="M1.5 10C2.5 7.5 5.8 4.5 10 4.5C14.2 4.5 17.5 7.5 18.5 10C17.5 12.5 14.2 15.5 10 15.5C5.8 15.5 2.5 12.5 1.5 10Z"
                                    stroke="currentColor"
                                    strokeWidth="1.6"
                                />
                                <circle
                                    cx="10"
                                    cy="10"
                                    r="2.5"
                                    stroke="currentColor"
                                    strokeWidth="1.6"
                                />
                            </>
                        )}
                    </svg>
                    <span>{show ? 'Hide' : 'Show'}</span>
                </button>
            </div>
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
