import { useState } from 'react';
import {
    GARMENT_FOLDERS,
    type GarmentFolder,
    type GarmentFolderId,
    type PatternTemplate,
} from './patternCatalog';
import { PatternCollection } from './PatternCollection';
import { PatternFolder } from './PatternFolder';

interface PatternFoldersProps {
    activeFolderId: GarmentFolderId;
    onFolderChange: (folder: GarmentFolder) => void;
    onAddPiecesToCanvas: (templates: PatternTemplate[]) => void;
}

export function PatternFolders({
    activeFolderId,
    onFolderChange,
    onAddPiecesToCanvas,
}: PatternFoldersProps) {
    const [expandedFolderId, setExpandedFolderId] =
        useState<GarmentFolderId | null>('shirt');
    const [selectedTemplateIds, setSelectedTemplateIds] = useState<string[]>([
        'shirt-cuff',
    ]);

    function handleFolderSelect(folder: GarmentFolder) {
        onFolderChange(folder);
        if (expandedFolderId === folder.id) {
            setExpandedFolderId(null);
            return;
        }
        setExpandedFolderId(folder.id);
        setSelectedTemplateIds(
            folder.pieces.length > 0 ? [folder.pieces[0].id] : [],
        );
    }

    function handleToggleTemplate(templateId: string) {
        setSelectedTemplateIds((prev) =>
            prev.includes(templateId)
                ? prev.filter((id) => id !== templateId)
                : [...prev, templateId],
        );
    }

    function handleSelectAll(folder: GarmentFolder) {
        setSelectedTemplateIds(folder.pieces.map((piece) => piece.id));
    }

    function handleAddSelected(templates: PatternTemplate[]) {
        onAddPiecesToCanvas(templates);
        setSelectedTemplateIds([]);
    }

    const expandedFolder =
        GARMENT_FOLDERS.find((folder) => folder.id === expandedFolderId) ??
        null;

    return (
        <div className="border-t border-[#DCD7CA] bg-[#F7F5EE] p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
                <p className="text-[10px] font-semibold tracking-[0.12em] text-[#6E6B64] uppercase">
                    Garment Pattern Folders &mdash; Pilih folder untuk melihat
                    pola
                </p>
                <span className="text-[11px] text-[#6E6B64]">
                    {GARMENT_FOLDERS.length} desain garmen
                </span>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {GARMENT_FOLDERS.map((folder) => (
                    <PatternFolder
                        key={folder.id}
                        folder={folder}
                        isActive={
                            expandedFolderId === folder.id ||
                            activeFolderId === folder.id
                        }
                        onSelect={handleFolderSelect}
                    />
                ))}
            </div>

            {expandedFolder && (
                <PatternCollection
                    folder={expandedFolder}
                    selectedTemplateIds={selectedTemplateIds}
                    onToggleTemplate={handleToggleTemplate}
                    onSelectAll={handleSelectAll}
                    onClearSelection={() => setSelectedTemplateIds([])}
                    onAddSelected={handleAddSelected}
                />
            )}
        </div>
    );
}
