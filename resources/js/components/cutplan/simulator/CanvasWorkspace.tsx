import type { PlacedPatternPiece } from './patternCatalog';
import { CanvasControls } from './CanvasControls';
import { FabricCanvas } from './FabricCanvas';

interface CanvasWorkspaceProps {
    pieces: PlacedPatternPiece[];
    selectedId: string | null;
    overlappingIds: Set<string>;
    activeFolderLabel: string;
    statusMessage: string;
    onSelectPiece: (id: string | null) => void;
    onMovePiece: (id: string, x: number, y: number) => void;
    onRotatePiece: (id: string, rotation: number) => void;
    onRemovePiece: (id: string) => void;
    onSampleArrange: () => void;
    onResetCanvas: () => void;
}

export function CanvasWorkspace({
    pieces,
    selectedId,
    overlappingIds,
    activeFolderLabel,
    statusMessage,
    onSelectPiece,
    onMovePiece,
    onRotatePiece,
    onRemovePiece,
    onSampleArrange,
    onResetCanvas,
}: CanvasWorkspaceProps) {
    const selectedPiece =
        pieces.find((item) => item.instanceId === selectedId) ?? null;

    return (
        <div className="flex flex-col lg:flex-row">
            <div className="min-w-0 flex-1">
                <FabricCanvas
                    pieces={pieces}
                    selectedId={selectedId}
                    overlappingIds={overlappingIds}
                    onSelectPiece={onSelectPiece}
                    onMovePiece={onMovePiece}
                    onRotatePiece={onRotatePiece}
                />
            </div>

            <CanvasControls
                selectedPiece={selectedPiece}
                totalPieces={pieces.length}
                overlapCount={overlappingIds.size}
                activeFolderLabel={activeFolderLabel}
                statusMessage={statusMessage}
                onRotatePiece={onRotatePiece}
                onRemovePiece={onRemovePiece}
                onSampleArrange={onSampleArrange}
                onResetCanvas={onResetCanvas}
            />
        </div>
    );
}
