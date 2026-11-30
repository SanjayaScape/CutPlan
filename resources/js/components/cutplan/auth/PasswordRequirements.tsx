import { evaluatePassword } from './passwordValidation';

interface PasswordRequirementsProps {
    password: string;
}

export function PasswordRequirements({ password }: PasswordRequirementsProps) {
    const { hasMinLength, hasLetter, hasNumber } = evaluatePassword(password);
    const hasStarted = password.length > 0;

    const rules = [
        { label: 'At least 8 characters', met: hasMinLength },
        { label: 'Contains at least one letter', met: hasLetter },
        { label: 'Contains at least one number', met: hasNumber },
    ];

    return (
        <ul
            aria-label="Password requirements"
            className="space-y-1 border-l-2 border-[#DFDACF] pl-3 text-xs"
        >
            {rules.map((rule) => (
                <li
                    key={rule.label}
                    className={`flex items-center gap-2 transition-colors ${
                        rule.met
                            ? 'font-medium text-[#252525]'
                            : hasStarted
                              ? 'text-[#6E6B64]'
                              : 'text-[#6E6B64]/85'
                    }`}
                >
                    <span
                        aria-hidden="true"
                        className={`inline-flex h-3.5 w-3.5 items-center justify-center rounded-[2px] text-[10px] font-bold ${
                            rule.met
                                ? 'bg-[#DD3910] text-white'
                                : 'border border-[#DFDACF] bg-white text-transparent'
                        }`}
                    >
                        &#10003;
                    </span>
                    <span>{rule.label}</span>
                </li>
            ))}
        </ul>
    );
}
