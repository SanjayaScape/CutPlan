import type {
    GarmentModelStatusValue,
    PatternProcessingStatusValue,
} from './types';

interface PatternProcessingStatusBadgeProps {
    status: PatternProcessingStatusValue;
    isConfirmed?: boolean;
}

const STATUS_META: Record<
    PatternProcessingStatusValue,
    { label: string; className: string; pulse?: boolean }
> = {
    uploaded: {
        label: 'Uploaded',
        className: 'border-[#DFDACF] bg-[#FAF8F2] text-[#6E6B64]',
        pulse: true,
    },
    queued: {
        label: 'Queued',
        className: 'border-[#D7C49E] bg-[#FBF6EA] text-[#8A6116]',
        pulse: true,
    },
    processing: {
        label: 'Detecting Contour...',
        className: 'border-[#DD3910]/40 bg-[#FFF4F0] text-[#DD3910]',
        pulse: true,
    },
    needs_review: {
        label: 'Needs Review',
        className: 'border-[#D7B377] bg-[#FDF6E9] text-[#8A5A0A]',
    },
    needs_manual_drawing: {
        label: 'Manual Drawing Needed',
        className: 'border-[#C99A5B] bg-[#FCF3E6] text-[#7D4908]',
    },
    confirmed: {
        label: 'Confirmed',
        className: 'border-[#2F6B48]/35 bg-[#EDF5F0] text-[#1F5135]',
    },
    failed: {
        label: 'Detection Failed',
        className: 'border-[#C93B2B]/40 bg-[#FDF0EE] text-[#A82819]',
    },
};

export function PatternProcessingStatusBadge({
    status,
    isConfirmed = false,
}: PatternProcessingStatusBadgeProps) {
    const resolvedStatus =
        isConfirmed && status === 'confirmed' ? 'confirmed' : status;
    const meta = STATUS_META[resolvedStatus] ?? STATUS_META.needs_review;

    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-[2px] border px-2 py-0.5 text-[11px] font-semibold tracking-wide uppercase ${meta.className}`}
        >
            {meta.pulse && (
                <span
                    className="h-1.5 w-1.5 animate-pulse rounded-full bg-current"
                    aria-hidden="true"
                />
            )}
            <span>{meta.label}</span>
        </span>
    );
}

export function GarmentModelStatusBadge({
    status,
}: {
    status: GarmentModelStatusValue;
}) {
    const isReady = status === 'ready';

    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-[2px] border px-2.5 py-0.5 text-[11px] font-semibold tracking-wider uppercase ${
                isReady
                    ? 'border-[#2F6B48]/35 bg-[#EDF5F0] text-[#1F5135]'
                    : 'border-[#DFDACF] bg-[#FAF8F2] text-[#6E6B64]'
            }`}
        >
            <span
                className={`h-1.5 w-1.5 rounded-full ${
                    isReady ? 'bg-[#1F5135]' : 'bg-[#9C968B]'
                }`}
                aria-hidden="true"
            />
            <span>{isReady ? 'Ready' : 'Draft'}</span>
        </span>
    );
}
