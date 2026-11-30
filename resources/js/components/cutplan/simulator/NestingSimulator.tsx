import { useEffect, useMemo, useState } from 'react';
import { CrossMark } from '../CutPlanLogo';
import { CanvasWorkspace } from './CanvasWorkspace';
import { getOverlappingPieceIds } from './overlapDetection';
import {
    CANVAS_HEIGHT,
    CANVAS_WIDTH,
    createInitialPieces,
    createPieceInstance,
    GARMENT_FOLDERS,
    type GarmentFolder,
    type GarmentFolderId,
    type PatternTemplate,
    type PlacedPatternPiece,
} from './patternCatalog';
import { PatternFolders } from './PatternFolders';
import { SimulatorBrand } from './SimulatorBrand';

export function NestingSimulator() {
    const [pieces, setPieces] = useState<PlacedPatternPiece[]>(() =>
        createInitialPieces(),
    );
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [activeFolderId, setActiveFolderId] =
        useState<GarmentFolderId>('shirt');
    const [statusMessage, setStatusMessage] = useState<string>('');

    useEffect(() => {
        if (!selectedId) {
            return;
        }
        const handleOutsidePointerDown = (event: PointerEvent) => {
            const target = event.target as HTMLElement | null;
            if (target?.closest('[data-sim-keep-selection="true"]')) {
                return;
            }
            setSelectedId(null);
        };
        document.addEventListener('pointerdown', handleOutsidePointerDown);
        return () =>
            document.removeEventListener(
                'pointerdown',
                handleOutsidePointerDown,
            );
    }, [selectedId]);

    const overlappingIds = useMemo(
        () => getOverlappingPieceIds(pieces),
        [pieces],
    );

    const activeFolder =
        GARMENT_FOLDERS.find((folder) => folder.id === activeFolderId) ??
        GARMENT_FOLDERS[0];

    function handleMovePiece(id: string, x: number, y: number) {
        setPieces((prev) =>
            prev.map((piece) =>
                piece.instanceId === id ? { ...piece, x, y } : piece,
            ),
        );
    }

    function handleRotatePiece(id: string, rotation: number) {
        setPieces((prev) =>
            prev.map((piece) =>
                piece.instanceId === id ? { ...piece, rotation } : piece,
            ),
        );
    }

    function handleRemovePiece(id: string) {
        setPieces((prev) => prev.filter((piece) => piece.instanceId !== id));
        setSelectedId((prev) => (prev === id ? null : prev));
        setStatusMessage('Pola dihapus dari kanvas.');
    }

    function handleSampleArrange() {
        setPieces((prev) => {
            let cursorX = 24;
            let cursorY = 30;
            let rowHeight = 0;

            return prev.map((piece) => {
                if (cursorX + piece.width > CANVAS_WIDTH - 20) {
                    cursorX = 24;
                    cursorY += rowHeight + 20;
                    rowHeight = 0;
                }

                const clampedY = Math.min(
                    cursorY,
                    Math.max(24, CANVAS_HEIGHT - piece.height - 16),
                );
                const placed = {
                    ...piece,
                    x: cursorX,
                    y: clampedY,
                    rotation: 0,
                };

                cursorX += piece.width + 18;
                rowHeight = Math.max(rowHeight, piece.height);
                return placed;
            });
        });
        setStatusMessage('');
    }

    function handleResetCanvas() {
        const fresh = createInitialPieces();
        setPieces(fresh);
        setSelectedId(null);
        setActiveFolderId('shirt');
        setStatusMessage('');
    }

    function handleFolderChange(folder: GarmentFolder) {
        setActiveFolderId(folder.id);
    }

    function handleAddPiecesToCanvas(templates: PatternTemplate[]) {
        if (templates.length === 0) {
            return;
        }

        const added: PlacedPatternPiece[] = templates.map((template, index) => {
            const x = Math.min(
                40 + (((pieces.length + index) * 72) % (CANVAS_WIDTH - 220)),
                CANVAS_WIDTH - template.width - 16,
            );
            const y = Math.min(
                36 + ((index * 54) % 180),
                CANVAS_HEIGHT - template.height - 16,
            );
            return createPieceInstance(
                template,
                Math.max(16, x),
                Math.max(24, y),
                0,
            );
        });

        setPieces((prev) => [...prev, ...added]);
        setSelectedId(added[added.length - 1].instanceId);
        setStatusMessage(
            `${added.length} pola dari ${activeFolder.name} ditambahkan ke kanvas.`,
        );
    }

    return (
        <section id="simulasi" className="bg-[#F3F1E9] py-12 lg:py-16">
            <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
                <div className="mb-10 text-center">
                    <div className="relative mx-auto inline-block max-w-sm sm:max-w-md">
                        <CrossMark className="pointer-events-none absolute -top-3 -left-5 h-4 w-4 rotate-[24deg] sm:-left-9 sm:h-5 sm:w-5" />
                        <h2 className="font-sans text-4xl leading-tight font-bold tracking-tight text-[#252525] sm:text-5xl">
                            Atur Pola Kain Secara Langsung
                        </h2>
                        <CrossMark className="pointer-events-none absolute -right-5 bottom-1.5 h-3.5 w-3.5 rotate-[64deg] opacity-90 sm:-right-9 sm:h-4 sm:w-4" />
                    </div>
                    <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-[#6E6B64]">
                        Geser, putar, dan susun potongan pola garmen di atas
                        kanvas kain untuk melihat bagaimana rencana potong
                        bekerja lebih rapi sebelum masuk tahap produksi.
                    </p>
                </div>

                <div className="overflow-hidden rounded-[4px] border border-[#D8D3C6] bg-white">
                    {/* 1. TOP — Brand Only */}
                    <SimulatorBrand />

                    {/* 2. MIDDLE — Fabric Canvas & Outside Controls */}
                    <CanvasWorkspace
                        pieces={pieces}
                        selectedId={selectedId}
                        overlappingIds={overlappingIds}
                        activeFolderLabel={activeFolder.name}
                        statusMessage={statusMessage}
                        onSelectPiece={setSelectedId}
                        onMovePiece={handleMovePiece}
                        onRotatePiece={handleRotatePiece}
                        onRemovePiece={handleRemovePiece}
                        onSampleArrange={handleSampleArrange}
                        onResetCanvas={handleResetCanvas}
                    />

                    {/* 3. BOTTOM — Garment Pattern Folders */}
                    <PatternFolders
                        activeFolderId={activeFolderId}
                        onFolderChange={handleFolderChange}
                        onAddPiecesToCanvas={handleAddPiecesToCanvas}
                    />
                </div>
            </div>
        </section>
    );
}
