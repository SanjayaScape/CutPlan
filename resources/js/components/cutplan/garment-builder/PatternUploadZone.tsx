import { router, usePage } from '@inertiajs/react';
import {
    useEffect,
    useRef,
    useState,
    type ChangeEvent,
    type DragEvent,
} from 'react';
import type { UploadFailureNotice, UploadLimits } from './types';

interface QueuedPatternFile {
    id: string;
    file: File;
    previewUrl: string;
    localError: string | null;
}

interface PatternUploadZoneProps {
    garmentModelId: number;
    uploadLimits: UploadLimits;
    onUploadCompleted?: () => void;
}

interface PagePropsWithFailures {
    errors?: Record<string, string | string[]>;
    flash?: {
        upload_failures?: UploadFailureNotice[];
    };
    [key: string]: unknown;
}

function formatFileSize(bytes: number): string {
    if (bytes < 1024) {
        return `${bytes} B`;
    }
    const kb = bytes / 1024;
    if (kb < 1024) {
        return `${kb.toFixed(1)} KB`;
    }
    return `${(kb / 1024).toFixed(2)} MB`;
}

export function PatternUploadZone({
    garmentModelId,
    uploadLimits,
    onUploadCompleted,
}: PatternUploadZoneProps) {
    const { props } = usePage<PagePropsWithFailures>();
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const [queuedFiles, setQueuedFiles] = useState<QueuedPatternFile[]>([]);
    const [isDragging, setIsDragging] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [progressPercent, setProgressPercent] = useState<number | null>(null);
    const [clientNotice, setClientNotice] = useState<string | null>(null);

    const maxBytes = uploadLimits.max_upload_kb * 1024;
    const maxMb = (uploadLimits.max_upload_kb / 1024).toFixed(0);

    useEffect(() => {
        return () => {
            queuedFiles.forEach((item) => URL.revokeObjectURL(item.previewUrl));
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const addFilesToQueue = (incoming: FileList | File[]) => {
        setClientNotice(null);
        const list = Array.from(incoming);
        if (list.length === 0) {
            return;
        }

        setQueuedFiles((current) => {
            const remainingSlots = Math.max(
                0,
                uploadLimits.max_files_per_batch - current.length,
            );
            const slice = list.slice(0, remainingSlots);

            if (list.length > remainingSlots) {
                setClientNotice(
                    `Maksimal ${uploadLimits.max_files_per_batch} gambar per sekali unggah.`,
                );
            }

            const mapped: QueuedPatternFile[] = slice.map((file) => {
                const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
                const validMime =
                    ['image/png', 'image/jpeg', 'image/pjpeg'].includes(
                        file.type.toLowerCase(),
                    ) || ['png', 'jpg', 'jpeg'].includes(ext);

                let localError: string | null = null;
                if (!validMime) {
                    localError = 'Format wajib PNG, JPG, atau JPEG.';
                } else if (file.size > maxBytes) {
                    localError = `Ukuran melebihi batas ${maxMb} MB.`;
                } else if (file.size === 0) {
                    localError = 'File kosong.';
                }

                return {
                    id: `${file.name}-${file.size}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
                    file,
                    previewUrl: URL.createObjectURL(file),
                    localError,
                };
            });

            return [...current, ...mapped];
        });
    };

    const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
        if (event.target.files) {
            addFilesToQueue(event.target.files);
        }
        event.target.value = '';
    };

    const handleDrop = (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        setIsDragging(false);
        if (uploading) {
            return;
        }
        if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
            addFilesToQueue(event.dataTransfer.files);
        }
    };

    const removeQueuedFile = (id: string) => {
        setQueuedFiles((current) => {
            const target = current.find((f) => f.id === id);
            if (target) {
                URL.revokeObjectURL(target.previewUrl);
            }
            return current.filter((f) => f.id !== id);
        });
    };

    const clearAllQueued = () => {
        queuedFiles.forEach((f) => URL.revokeObjectURL(f.previewUrl));
        setQueuedFiles([]);
        setClientNotice(null);
    };

    const validQueuedFiles = queuedFiles.filter((f) => f.localError === null);

    const handleStartUpload = () => {
        if (validQueuedFiles.length === 0 || uploading) {
            return;
        }

        const formData = new FormData();
        validQueuedFiles.forEach((item) => {
            formData.append('files[]', item.file);
        });

        setUploading(true);
        setProgressPercent(0);
        setClientNotice(null);

        router.post(
            `/garment-models/${garmentModelId}/patterns/upload`,
            formData,
            {
                forceFormData: true,
                preserveScroll: true,
                onProgress: (progress) => {
                    if (progress && typeof progress.percentage === 'number') {
                        setProgressPercent(Math.round(progress.percentage));
                    }
                },
                onSuccess: () => {
                    clearAllQueued();
                    onUploadCompleted?.();
                },
                onFinish: () => {
                    setUploading(false);
                    setProgressPercent(null);
                },
            },
        );
    };

    const serverFilesError = props.errors?.files;
    const partialFailures = props.flash?.upload_failures ?? [];

    return (
        <section
            aria-labelledby="pattern-upload-heading"
            className="rounded-[4px] border border-[#DFDACF] bg-white p-6"
        >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <p className="text-[10px] font-semibold tracking-[0.14em] text-[#DD3910] uppercase">
                        Multiple Pattern Image Upload
                    </p>
                    <h2
                        id="pattern-upload-heading"
                        className="mt-0.5 font-sans text-lg font-bold text-[#252525]"
                    >
                        Unggah Gambar Pattern Individual
                    </h2>
                    <p className="mt-0.5 text-xs text-[#6E6B64]">
                        Satu gambar mewakili satu pattern (mis. Front Body, Back
                        Body, Sleeve, Collar). Setiap file diproses secara
                        independen di background oleh OpenCV.
                    </p>
                </div>

                <span className="inline-flex shrink-0 items-center rounded-[2px] border border-[#EFECE3] bg-[#FAF8F2] px-2.5 py-1 text-[11px] font-medium text-[#6E6B64]">
                    PNG / JPG / JPEG &middot; Maks {maxMb} MB/file
                </span>
            </div>

            {/* Drag and Drop Area */}
            <div
                onDragOver={(e) => {
                    e.preventDefault();
                    if (!uploading) setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`mt-4 flex flex-col items-center justify-center rounded-[4px] border-2 border-dashed px-6 py-8 text-center transition-colors ${
                    isDragging
                        ? 'border-[#DD3910] bg-[#FFF4F0]'
                        : 'border-[#DFDACF] bg-[#FAF8F2] hover:border-[#252525]/50'
                }`}
            >
                <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept=".png,.jpg,.jpeg,image/png,image/jpeg"
                    onChange={handleInputChange}
                    className="hidden"
                    aria-label="Pilih beberapa gambar pattern"
                />

                <div className="flex h-11 w-11 items-center justify-center rounded-[2px] border border-[#DFDACF] bg-white text-[#DD3910]">
                    <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        className="h-5 w-5"
                        aria-hidden="true"
                    >
                        <path
                            d="M12 16V5M12 5L7.5 9.5M12 5L16.5 9.5M4 17.5V19.5H20V17.5"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="square"
                        />
                    </svg>
                </div>

                <p className="mt-3 text-sm font-semibold text-[#252525]">
                    Tarik &amp; lepas beberapa foto/scan pattern di sini
                </p>
                <p className="mt-1 text-xs text-[#6E6B64]">
                    atau pilih beberapa file sekaligus dari komputer Anda
                </p>

                <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-4 cursor-pointer rounded-[2px] border border-[#252525] bg-white px-4 py-2 text-xs font-semibold text-[#252525] transition-colors hover:bg-[#252525] hover:text-white disabled:opacity-50"
                >
                    Pilih Gambar Pattern
                </button>
            </div>

            {clientNotice && (
                <div className="mt-3 rounded-[2px] border border-[#D7B377] bg-[#FDF6E9] px-3.5 py-2.5 text-xs font-medium text-[#8A5A0A]">
                    {clientNotice}
                </div>
            )}

            {serverFilesError && (
                <div
                    role="alert"
                    className="mt-3 rounded-[2px] border border-[#C93B2B]/40 bg-[#FDF0EE] px-3.5 py-2.5 text-xs font-medium text-[#A82819]"
                >
                    {Array.isArray(serverFilesError)
                        ? serverFilesError.join(' | ')
                        : serverFilesError}
                </div>
            )}

            {partialFailures.length > 0 && (
                <div
                    role="alert"
                    className="mt-3 rounded-[2px] border border-[#D7B377] bg-[#FDF6E9] p-3.5 text-xs text-[#8A5A0A]"
                >
                    <p className="font-semibold">
                        Sebagian file tidak dapat diproses (file lainnya tetap
                        berhasil diunggah):
                    </p>
                    <ul className="mt-1.5 list-disc space-y-0.5 pl-4">
                        {partialFailures.map((fail, idx) => (
                            <li key={`${fail.filename}-${idx}`}>
                                <strong>{fail.filename}</strong>: {fail.error}
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {/* Pre-Upload Queue */}
            {queuedFiles.length > 0 && (
                <div className="mt-5 border-t border-[#EFECE3] pt-4">
                    <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold tracking-wide text-[#252525] uppercase">
                            Antrean Siap Unggah ({validQueuedFiles.length} valid
                            dari {queuedFiles.length} file)
                        </p>
                        <button
                            type="button"
                            disabled={uploading}
                            onClick={clearAllQueued}
                            className="cursor-pointer text-xs font-medium text-[#6E6B64] hover:text-[#A82819]"
                        >
                            Bersihkan Antrean
                        </button>
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {queuedFiles.map((item) => (
                            <div
                                key={item.id}
                                className={`flex items-center gap-3 rounded-[2px] border p-2.5 ${
                                    item.localError
                                        ? 'border-[#C93B2B]/50 bg-[#FDF0EE]'
                                        : 'border-[#DFDACF] bg-[#FAF8F2]'
                                }`}
                            >
                                <img
                                    src={item.previewUrl}
                                    alt={item.file.name}
                                    className="h-12 w-12 shrink-0 rounded-[2px] border border-[#DFDACF] bg-white object-cover"
                                />
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-xs font-semibold text-[#252525]">
                                        {item.file.name}
                                    </p>
                                    <p className="text-[11px] text-[#6E6B64]">
                                        {formatFileSize(item.file.size)}
                                    </p>
                                    {item.localError && (
                                        <p className="mt-0.5 text-[11px] font-medium text-[#A82819]">
                                            {item.localError}
                                        </p>
                                    )}
                                </div>
                                <button
                                    type="button"
                                    disabled={uploading}
                                    onClick={() => removeQueuedFile(item.id)}
                                    aria-label={`Hapus ${item.file.name} dari antrean`}
                                    className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white p-1 text-[#6E6B64] hover:border-[#A82819] hover:text-[#A82819]"
                                >
                                    <svg
                                        viewBox="0 0 16 16"
                                        fill="none"
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                    >
                                        <path
                                            d="M4 4L12 12M12 4L4 12"
                                            stroke="currentColor"
                                            strokeWidth="1.5"
                                            strokeLinecap="square"
                                        />
                                    </svg>
                                </button>
                            </div>
                        ))}
                    </div>

                    {/* Upload Progress Bar */}
                    {uploading && (
                        <div className="mt-4">
                            <div className="flex items-center justify-between text-xs font-medium text-[#252525]">
                                <span>
                                    Mengunggah gambar ke private storage &amp;
                                    mengirim job ke antrean...
                                </span>
                                <span>{progressPercent ?? 0}%</span>
                            </div>
                            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-[2px] bg-[#EFECE3]">
                                <div
                                    className="h-full bg-[#DD3910] transition-all duration-200"
                                    style={{
                                        width: `${progressPercent ?? 15}%`,
                                    }}
                                />
                            </div>
                        </div>
                    )}

                    <div className="mt-4 flex justify-end">
                        <button
                            type="button"
                            disabled={
                                validQueuedFiles.length === 0 || uploading
                            }
                            onClick={handleStartUpload}
                            className="cursor-pointer rounded-[2px] bg-[#DD3910] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#B82D0B] disabled:opacity-50"
                        >
                            {uploading
                                ? 'Mengunggah...'
                                : `Unggah & Deteksi Kontur (${validQueuedFiles.length} Gambar)`}
                        </button>
                    </div>
                </div>
            )}
        </section>
    );
}
