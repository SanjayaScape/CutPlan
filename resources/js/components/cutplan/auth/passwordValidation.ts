export interface PasswordRuleResult {
    hasMinLength: boolean;
    hasLetter: boolean;
    hasNumber: boolean;
    isValid: boolean;
}

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
    return EMAIL_REGEX.test(email.trim());
}

export function evaluatePassword(password: string): PasswordRuleResult {
    const hasMinLength = password.length >= 8;
    const hasLetter = /[A-Za-z]/.test(password);
    const hasNumber = /\d/.test(password);

    return {
        hasMinLength,
        hasLetter,
        hasNumber,
        isValid: hasMinLength && hasLetter && hasNumber,
    };
}
