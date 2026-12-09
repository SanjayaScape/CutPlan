import { Head, Link, router, usePage } from '@inertiajs/react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { DimensionCalibrationForm } from '@/components/cutplan/garment-builder/DimensionCalibrationForm';
import { GarmentBuilderLayout } from '@/components/cutplan/garment-builder/GarmentBuilderLayout';
import { PatternCorrectionCanvas } from '@/components/cutplan/garment-builder/PatternCorrectionCanvas';
import { PatternEditorToolbar } from '@/components/cutplan/garment-builder/PatternEditorToolbar';
import { PatternProcessingStatusBadge } from '@/components/cutplan/garment-builder/PatternProcessingStatusBadge';
import { PatternPropertiesPanel } from '@/components/cutplan/garment-builder/PatternPropertiesPanel';
import {
    calculatePolygonArea,
    validatePolygonGeometry,
} from '@/components/cutplan/garment-builder/polygonGeometry';
import type {
    EditorTool,
    GarmentModel,
    GarmentPattern,
    PatternGeometry,
    SiblingPatternNav,
} from '@/components/cutplan/garment-builder/types';

interface PatternEditorPageProps {
    model: GarmentModel;
    pattern: GarmentPattern;
    siblingPatterns: SiblingPatternNav[];
}

interface PageErrorsProps {
    errors?: Record<string, string | string[]>;
    [key: string]: unknown;
}

function serializePoints(points: PatternGeometry | null): string {
    if (!points) {
        return '[]';
    }
    return JSON.stringify(
        points.map((p) => ({
            x: Math.round(p.x * 100) / 100,
            y: Math.round(p.y * 100) / 100,
        })),
    );
}

export default function PatternEditorPage({
    model,
    pattern: initialPattern,
    siblingPatterns,
}: PatternEditorPageProps) {
    const { props } = usePage<PageErrorsProps>();
    const [livePattern, setLivePattern] =
        useState<GarmentPattern>(initialPattern);

    const [activeTool, setActiveTool] = useState<EditorTool>(() =>
        initialPattern.processing_status === 'needs_manual_drawing' ||
        !initialPattern.polygon_data ||
        initialPattern.polygon_data.length < 3
            ? 'draw'
            : 'select',
    );
    const [selectedVertexIndex, setSelectedVertexIndex] = useState<
        number | null
    >(null);
    const [showBoundingBox, setShowBoundingBox] = useState(true);

    // Viewport Pan & Zoom State
    const [zoom, setZoom] = useState(1);
    const [pan, setPan] = useState<{ x: number; y: number }>({ x: 24, y: 24 });
    const [fitTrigger, setFitTrigger] = useState(0);

    // React State Undo / Redo Geometry Stack (strictly in original image pixel space)
    const [history, setHistory] = useState<PatternGeometry[]>(() => [
        initialPattern.polygon_data ?? [],
    ]);
    const [historyIndex, setHistoryIndex] = useState(0);
    const [workingPoints, setWorkingPoints] = useState<PatternGeometry>(
        () => initialPattern.polygon_data ?? [],
    );

    const [savingPolygon, setSavingPolygon] = useState(false);
    const [resettingPolygon, setResettingPolygon] = useState(false);
    const [retryingDetection, setRetryingDetection] = useState(false);

    // Sync when navigating between patterns or receiving server updates
    useEffect(() => {
        setLivePattern(initialPattern);
        const incomingPts = initialPattern.polygon_data ?? [];
        setWorkingPoints(incomingPts);
        setHistory([incomingPts]);
        setHistoryIndex(0);
        setSelectedVertexIndex(null);
        setActiveTool(
            initialPattern.processing_status === 'needs_manual_drawing' ||
                incomingPts.length < 3
                ? 'draw'
                : 'select',
        );
        setFitTrigger((c) => c + 1);
    }, [initialPattern]);

    // Poll while retry detection job is actively queued or processing
    useEffect(() => {
        if (!livePattern.is_processing) {
            return;
        }

        let cancelled = false;
        const timer = window.setInterval(async () => {
            try {
                const res = await fetch(
                    `/garment-patterns/${livePattern.id}/status`,
                    {
                        credentials: 'same-origin',
                        headers: {
                            Accept: 'application/json',
                            'X-Requested-With': 'XMLHttpRequest',
                        },
                    },
                );
                if (!res.ok || cancelled) {
                    return;
                }
                const payload = (await res.json()) as {
                    pattern: GarmentPattern;
                };
                if (!cancelled) {
                    setLivePattern(payload.pattern);
                    if (!payload.pattern.is_processing) {
                        const detectedPts = payload.pattern.polygon_data ?? [];
                        setWorkingPoints(detectedPts);
                        setHistory([detectedPts]);
                        setHistoryIndex(0);
                        setActiveTool(
                            detectedPts.length >= 3 ? 'select' : 'draw',
                        );
                        setFitTrigger((c) => c + 1);
                    }
                }
            } catch {
                // Ignore transient network errors
            }
        }, 2500);

        return () => {
            cancelled = true;
            window.clearInterval(timer);
        };
    }, [livePattern.id, livePattern.is_processing]);

    const commitPointsToHistory = useCallback(
        (nextPoints: PatternGeometry) => {
            const cloned = nextPoints.map((p) => ({ x: p.x, y: p.y }));
            setWorkingPoints(cloned);
            setHistory((prev) => {
                const sliced = prev.slice(0, historyIndex + 1);
                if (
                    sliced.length > 0 &&
                    serializePoints(sliced[sliced.length - 1]) ===
                        serializePoints(cloned)
                ) {
                    return sliced;
                }
                return [...sliced, cloned];
            });
            setHistoryIndex((idx) => idx + 1);
        },
        [historyIndex],
    );

    const canUndo = historyIndex > 0;
    const canRedo = historyIndex < history.length - 1;

    const handleUndo = useCallback(() => {
        if (historyIndex <= 0) {
            return;
        }
        const nextIndex = historyIndex - 1;
        setHistoryIndex(nextIndex);
        setWorkingPoints(history[nextIndex] ?? []);
        setSelectedVertexIndex(null);
    }, [history, historyIndex]);

    const handleRedo = useCallback(() => {
        if (historyIndex >= history.length - 1) {
            return;
        }
        const nextIndex = historyIndex + 1;
        setHistoryIndex(nextIndex);
        setWorkingPoints(history[nextIndex] ?? []);
        setSelectedVertexIndex(null);
    }, [history, historyIndex]);

    // Keyboard shortcuts for Undo (Ctrl+Z), Redo (Ctrl+Y / Ctrl+Shift+Z), and Delete selected vertex
    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            const target = event.target as HTMLElement | null;
            if (
                target &&
                ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
            ) {
                return;
            }

            if (
                (event.ctrlKey || event.metaKey) &&
                event.key.toLowerCase() === 'z'
            ) {
                event.preventDefault();
                if (event.shiftKey) {
                    handleRedo();
                } else {
                    handleUndo();
                }
                return;
            }

            if (
                (event.ctrlKey || event.metaKey) &&
                event.key.toLowerCase() === 'y'
            ) {
                event.preventDefault();
                handleRedo();
                return;
            }

            if (
                (event.key === 'Delete' || event.key === 'Backspace') &&
                selectedVertexIndex !== null &&
                workingPoints.length > 3 &&
                activeTool === 'select'
            ) {
                event.preventDefault();
                const filtered = workingPoints.filter(
                    (_, idx) => idx !== selectedVertexIndex,
                );
                commitPointsToHistory(filtered);
                setSelectedVertexIndex(null);
            }
        };

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [
        activeTool,
        commitPointsToHistory,
        handleRedo,
        handleUndo,
        selectedVertexIndex,
        workingPoints,
    ]);

    const imageWidth = livePattern.image_width ?? 800;
    const imageHeight = livePattern.image_height ?? 800;

    const geometryValidation = useMemo(
        () =>
            validatePolygonGeometry(
                workingPoints,
                livePattern.image_width,
                livePattern.image_height,
            ),
        [livePattern.image_height, livePattern.image_width, workingPoints],
    );

    const hasUnsavedPolygonChanges = useMemo(
        () =>
            serializePoints(workingPoints) !==
            serializePoints(livePattern.polygon_data),
        [livePattern.polygon_data, workingPoints],
    );

    const canResetToOriginal = Boolean(
        livePattern.original_polygon_data &&
        livePattern.original_polygon_data.length >= 3,
    );

    const handleDeleteSelectedVertex = () => {
        if (selectedVertexIndex === null || workingPoints.length <= 3) {
            return;
        }
        const filtered = workingPoints.filter(
            (_, idx) => idx !== selectedVertexIndex,
        );
        commitPointsToHistory(filtered);
        setSelectedVertexIndex(null);
    };

    const handleResetToOriginal = () => {
        if (!livePattern.original_polygon_data || resettingPolygon) {
            return;
        }
        commitPointsToHistory(livePattern.original_polygon_data);
        setResettingPolygon(true);
        router.post(
            `/garment-patterns/${livePattern.id}/reset-polygon`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setResettingPolygon(false),
            },
        );
    };

    const handleSavePolygon = () => {
        if (!geometryValidation.valid || savingPolygon) {
            return;
        }
        setSavingPolygon(true);
        router.patch(
            `/garment-patterns/${livePattern.id}/polygon`,
            {
                polygon_data: workingPoints,
            },
            {
                preserveScroll: true,
                onFinish: () => setSavingPolygon(false),
            },
        );
    };

    const handleRetryOpenCv = () => {
        if (retryingDetection) {
            return;
        }
        setRetryingDetection(true);
        router.post(
            `/garment-patterns/${livePattern.id}/retry`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    setLivePattern((prev) => ({
                        ...prev,
                        processing_status: 'queued',
                        is_processing: true,
                    }));
                },
                onFinish: () => setRetryingDetection(false),
            },
        );
    };

    const serverErrors = Object.values(props.errors ?? {}).flat();
    const candidatePolygons =
        livePattern.latest_detection_job?.candidate_polygons ?? [];

    return (
        <GarmentBuilderLayout wideWorkspace>
            <Head
                title={`Koreksi Pattern ${livePattern.name} — ${model.name}`}
            />

            {/* Top Workspace Header & Sibling Switcher */}
            <div className="flex flex-col gap-3 border-b border-[#DFDACF] pb-5 lg:flex-row lg:items-center lg:justify-between">
                <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#6E6B64]">
                        <Link
                            href="/garment-models"
                            className="hover:text-[#DD3910]"
                        >
                            Garment Models
                        </Link>
                        <span>/</span>
                        <Link
                            href={`/garment-models/${model.id}`}
                            className="hover:text-[#DD3910]"
                        >
                            {model.name}
                        </Link>
                        <span>/</span>
                        <span className="font-semibold text-[#252525]">
                            {livePattern.name}
                        </span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-3">
                        <h1 className="font-sans text-2xl font-bold tracking-tight text-[#252525]">
                            {livePattern.name}
                        </h1>
                        <PatternProcessingStatusBadge
                            status={livePattern.processing_status}
                            isConfirmed={livePattern.is_confirmed}
                        />
                        {livePattern.latest_detection_job?.detection_method && (
                            <span className="rounded-[2px] border border-[#DFDACF] bg-white px-2 py-0.5 text-[11px] font-medium text-[#6E6B64]">
                                Pipeline:{' '}
                                {
                                    livePattern.latest_detection_job
                                        .detection_method
                                }
                            </span>
                        )}
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {livePattern.has_image && (
                        <button
                            type="button"
                            disabled={
                                retryingDetection || livePattern.is_processing
                            }
                            onClick={handleRetryOpenCv}
                            className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-3 py-1.5 text-xs font-semibold text-[#252525] hover:border-[#252525] disabled:opacity-50"
                        >
                            {retryingDetection
                                ? 'Mengantrekan...'
                                : 'Retry OpenCV Detection'}
                        </button>
                    )}

                    <Link
                        href={`/garment-models/${model.id}`}
                        className="inline-flex items-center rounded-[2px] border border-[#252525] bg-[#252525] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#111111]"
                    >
                        &larr; Kembali ke Koleksi Model
                    </Link>
                </div>
            </div>

            {/* Quick Sibling Pattern Switcher */}
            {siblingPatterns.length > 1 && (
                <div className="mt-4 flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-[11px] font-semibold tracking-wider text-[#6E6B64] uppercase">
                        Komponen Model:
                    </span>
                    {siblingPatterns.map((sib) => {
                        const isCurrent = sib.id === livePattern.id;
                        return (
                            <Link
                                key={sib.id}
                                href={`/garment-models/${model.id}/patterns/${sib.id}/edit`}
                                className={`inline-flex items-center gap-1.5 rounded-[2px] border px-2.5 py-1 text-xs font-semibold transition-colors ${
                                    isCurrent
                                        ? 'border-[#DD3910] bg-[#DD3910] text-white'
                                        : 'border-[#DFDACF] bg-white text-[#252525] hover:border-[#252525]'
                                }`}
                            >
                                <span
                                    className={`h-1.5 w-1.5 rounded-full ${
                                        sib.is_confirmed
                                            ? 'bg-[#22C55E]'
                                            : isCurrent
                                              ? 'bg-white'
                                              : 'bg-[#D97706]'
                                    }`}
                                />
                                <span>{sib.name}</span>
                            </Link>
                        );
                    })}
                </div>
            )}

            {serverErrors.length > 0 && (
                <div
                    role="alert"
                    className="mt-4 rounded-[2px] border border-[#C93B2B]/40 bg-[#FDF0EE] px-4 py-3 text-xs font-medium text-[#A82819]"
                >
                    {serverErrors.join(' | ')}
                </div>
            )}

            {/* Main 2-Column Correction & Calibration Workspace */}
            <div className="mt-5 grid grid-cols-1 gap-6 xl:grid-cols-12">
                {/* Left 8 Columns: Interactive Polygon Correction Canvas */}
                <div className="xl:col-span-8">
                    {livePattern.is_processing ? (
                        <div className="flex h-[580px] flex-col items-center justify-center rounded-[4px] border border-[#DFDACF] bg-white p-8 text-center">
                            <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#DFDACF] border-t-[#DD3910]" />
                            <h2 className="mt-4 font-sans text-lg font-bold text-[#252525]">
                                OpenCV Sedang Mendeteksi Kontur Pattern...
                            </h2>
                            <p className="mt-1 max-w-md text-xs text-[#6E6B64]">
                                Halaman ini memperbarui status secara otomatis
                                tanpa perlu me-refresh browser.
                            </p>
                        </div>
                    ) : (
                        <>
                            <PatternEditorToolbar
                                activeTool={activeTool}
                                onSelectTool={setActiveTool}
                                canUndo={canUndo}
                                canRedo={canRedo}
                                canDeleteSelected={
                                    selectedVertexIndex !== null &&
                                    workingPoints.length > 3
                                }
                                canResetToOriginal={canResetToOriginal}
                                zoomPercent={Math.round(zoom * 100)}
                                showBoundingBox={showBoundingBox}
                                onToggleBoundingBox={() =>
                                    setShowBoundingBox((v) => !v)
                                }
                                onUndo={handleUndo}
                                onRedo={handleRedo}
                                onDeleteSelected={handleDeleteSelectedVertex}
                                onResetToOriginal={handleResetToOriginal}
                                onZoomIn={() =>
                                    setZoom((z) => Math.min(6, z * 1.2))
                                }
                                onZoomOut={() =>
                                    setZoom((z) => Math.max(0.08, z / 1.2))
                                }
                                onFitToCanvas={() =>
                                    setFitTrigger((c) => c + 1)
                                }
                            />

                            <PatternCorrectionCanvas
                                imageUrl={livePattern.image_url}
                                imageWidth={imageWidth}
                                imageHeight={imageHeight}
                                points={workingPoints}
                                originalPoints={
                                    livePattern.original_polygon_data
                                }
                                activeTool={activeTool}
                                selectedVertexIndex={selectedVertexIndex}
                                showBoundingBox={showBoundingBox}
                                zoom={zoom}
                                pan={pan}
                                fitTrigger={fitTrigger}
                                onZoomChange={setZoom}
                                onPanChange={setPan}
                                onSelectVertex={setSelectedVertexIndex}
                                onPreviewPoints={setWorkingPoints}
                                onCommitPoints={commitPointsToHistory}
                                onFinishRedrawTool={() =>
                                    setActiveTool('select')
                                }
                            />

                            {/* Step 1 Save Bar & Geometry Validation Readout */}
                            <div className="mt-3 flex flex-col gap-3 rounded-[4px] border border-[#DFDACF] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                                <div className="text-xs">
                                    {geometryValidation.valid ? (
                                        <p className="font-semibold text-[#1F5135]">
                                            Geometri Valid &middot;{' '}
                                            {workingPoints.length} titik sudut
                                            &middot; Area pixel:{' '}
                                            {Math.round(
                                                calculatePolygonArea(
                                                    workingPoints,
                                                ),
                                            ).toLocaleString()}{' '}
                                            px²
                                            {hasUnsavedPolygonChanges && (
                                                <span className="ml-2 rounded-[2px] bg-[#FDF6E9] px-2 py-0.5 text-[11px] text-[#8A5A0A]">
                                                    Perubahan belum disimpan
                                                </span>
                                            )}
                                        </p>
                                    ) : (
                                        <p className="font-semibold text-[#A82819]">
                                            {geometryValidation.error}
                                        </p>
                                    )}
                                    <p className="mt-0.5 text-[11px] text-[#6E6B64]">
                                        Garis putus-putus hijau menampilkan
                                        referensi kontur awal OpenCV (koordinat
                                        pixel asli top-left).
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    disabled={
                                        !geometryValidation.valid ||
                                        !hasUnsavedPolygonChanges ||
                                        savingPolygon
                                    }
                                    onClick={handleSavePolygon}
                                    className="shrink-0 cursor-pointer rounded-[2px] bg-[#DD3910] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#B82D0B] disabled:cursor-not-allowed disabled:opacity-45"
                                >
                                    {savingPolygon
                                        ? 'Menyimpan Geometri...'
                                        : 'Step 1: Simpan Koreksi Polygon'}
                                </button>
                            </div>

                            {/* Alternative Candidate Contours from OpenCV (when ambiguous) */}
                            {candidatePolygons.length > 0 && (
                                <div className="mt-3 rounded-[4px] border border-[#D7B377] bg-[#FDF6E9] p-3.5 text-xs text-[#8A5A0A]">
                                    <p className="font-semibold">
                                        OpenCV mendeteksi kandidat kontur
                                        alternatif pada gambar ini:
                                    </p>
                                    <div className="mt-2 flex flex-wrap gap-2">
                                        {livePattern.original_polygon_data && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    commitPointsToHistory(
                                                        livePattern.original_polygon_data ??
                                                            [],
                                                    )
                                                }
                                                className="cursor-pointer rounded-[2px] border border-[#D7B377] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#252525] hover:border-[#252525]"
                                            >
                                                Gunakan Kandidat Utama (
                                                {
                                                    livePattern
                                                        .original_polygon_data
                                                        .length
                                                }{' '}
                                                titik)
                                            </button>
                                        )}
                                        {candidatePolygons.map((cand, idx) => (
                                            <button
                                                key={`cand-${idx}`}
                                                type="button"
                                                onClick={() =>
                                                    commitPointsToHistory(cand)
                                                }
                                                className="cursor-pointer rounded-[2px] border border-[#D7B377] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#252525] hover:border-[#252525]"
                                            >
                                                Gunakan Kandidat Alternatif #
                                                {idx + 2} ({cand.length} titik)
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>

                {/* Right 4 Columns: Calibration & Pattern Configuration */}
                <div className="space-y-5 xl:col-span-4">
                    <DimensionCalibrationForm
                        pattern={livePattern}
                        workingPoints={workingPoints}
                        hasUnsavedPolygonChanges={hasUnsavedPolygonChanges}
                        polygonIsValid={geometryValidation.valid}
                    />

                    <PatternPropertiesPanel
                        garmentModelId={model.id}
                        pattern={livePattern}
                        hasUnsavedPolygonChanges={hasUnsavedPolygonChanges}
                        polygonIsValid={geometryValidation.valid}
                    />
                </div>
            </div>
        </GarmentBuilderLayout>
    );
}
