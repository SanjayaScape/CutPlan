export type User = {
    id: number;
    name: string;
    email: string;
    avatar?: string;
    email_verified_at: string | null;
    is_verified?: boolean;
    created_at?: string;
    updated_at?: string;
    [key: string]: unknown;
};

export type Auth = {
    user: User | null;
};

export type FlashMessages = {
    status?: string | null;
    error?: string | null;
};

export type ActiveSessionItem = {
    id: number;
    device_name: string;
    ip_address: string | null;
    last_used_at: string | null;
    created_at: string | null;
    expires_at: string;
    is_current: boolean;
};

export type SharedAuthPageProps = {
    auth: Auth;
    flash?: FlashMessages;
    [key: string]: unknown;
};
