import {
    useRef,
    type ChangeEvent,
    type ClipboardEvent,
    type KeyboardEvent,
} from 'react';

interface OTPInputProps {
    value: string;
    onChange: (value: string) => void;
    error?: string;
    length?: number;
}

export function OTPInput({
    value,
    onChange,
    error,
    length = 6,
}: OTPInputProps) {
    const inputs = useRef<Array<HTMLInputElement | null>>([]);

    const digits = Array.from({ length }, (_, index) => value[index] ?? '');

    const updateDigits = (nextDigits: string[]) => {
        onChange(nextDigits.join('').slice(0, length));
    };

    const handleChange = (e: ChangeEvent<HTMLInputElement>, index: number) => {
        const cleaned = e.target.value.replace(/\D/g, '');
        if (!cleaned) {
            const next = [...digits];
            next[index] = '';
            updateDigits(next);
            return;
        }

        if (cleaned.length > 1) {
            const next = [...digits];
            for (let offset = 0; offset < cleaned.length; offset++) {
                if (index + offset < length) {
                    next[index + offset] = cleaned[offset];
                }
            }
            updateDigits(next);
            const targetIndex = Math.min(index + cleaned.length, length - 1);
            inputs.current[targetIndex]?.focus();
            return;
        }

        const next = [...digits];
        next[index] = cleaned;
        updateDigits(next);
        if (index < length - 1) {
            inputs.current[index + 1]?.focus();
        }
    };

    const handleKeyDown = (
        e: KeyboardEvent<HTMLInputElement>,
        index: number,
    ) => {
        if (e.key === 'Backspace') {
            e.preventDefault();
            const next = [...digits];
            if (next[index]) {
                next[index] = '';
                updateDigits(next);
            } else if (index > 0) {
                next[index - 1] = '';
                updateDigits(next);
                inputs.current[index - 1]?.focus();
            }
            return;
        }

        if (e.key === 'ArrowLeft' && index > 0) {
            e.preventDefault();
            inputs.current[index - 1]?.focus();
            return;
        }

        if (e.key === 'ArrowRight' && index < length - 1) {
            e.preventDefault();
            inputs.current[index + 1]?.focus();
        }
    };

    const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
        const pasted = e.clipboardData
            .getData('text')
            .replace(/\D/g, '')
            .slice(0, length);
        if (!pasted) {
            return;
        }
        e.preventDefault();
        const next = Array.from({ length }, (_, idx) => pasted[idx] ?? '');
        updateDigits(next);
        const focusIndex = Math.min(pasted.length - 1, length - 1);
        inputs.current[Math.max(0, focusIndex)]?.focus();
    };

    return (
        <div
            className="flex items-center justify-between gap-2 sm:gap-2.5"
            role="group"
            aria-label="6-digit verification code"
        >
            {digits.map((digit, index) => (
                <input
                    key={index}
                    ref={(el) => {
                        inputs.current[index] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    autoComplete={index === 0 ? 'one-time-code' : 'off'}
                    maxLength={1}
                    aria-label={`Verification digit ${index + 1}`}
                    aria-invalid={Boolean(error)}
                    value={digit}
                    onChange={(e) => handleChange(e, index)}
                    onKeyDown={(e) => handleKeyDown(e, index)}
                    onPaste={handlePaste}
                    onFocus={(e) => e.currentTarget.select()}
                    className={`h-12 w-full max-w-[52px] rounded-[2px] border bg-white/85 text-center font-sans text-lg font-semibold text-[#252525] transition-colors focus:border-[#DD3910] focus:bg-white focus:ring-2 focus:ring-[#DD3910]/20 focus:outline-none ${
                        error ? 'border-[#DD3910] bg-white' : 'border-[#DFDACF]'
                    }`}
                />
            ))}
        </div>
    );
}
