export type GarmentFolderId = 'shirt' | 'trousers' | 'hoodie';

export interface PatternTemplate {
    id: string;
    folderId: GarmentFolderId;
    name: string;
    code: string;
    width: number;
    height: number;
    path: string;
    seamPath: string;
    grainLine: { x1: number; y1: number; x2: number; y2: number };
    tint: string;
}

export interface GarmentFolder {
    id: GarmentFolderId;
    number: string;
    name: string;
    subtitle: string;
    previewPaths: string[];
    pieces: PatternTemplate[];
}

export interface PlacedPatternPiece {
    instanceId: string;
    templateId: string;
    folderId: GarmentFolderId;
    name: string;
    code: string;
    width: number;
    height: number;
    path: string;
    seamPath: string;
    grainLine: { x1: number; y1: number; x2: number; y2: number };
    tint: string;
    x: number;
    y: number;
    rotation: number;
}

export const CANVAS_WIDTH = 900;
export const CANVAS_HEIGHT = 500;
export const FABRIC_DUMMY_WIDTH_CM = 150;
export const FABRIC_DUMMY_LENGTH_CM = 240;

export const GARMENT_FOLDERS: GarmentFolder[] = [
    {
        id: 'shirt',
        number: 'Folder #01',
        name: 'Shirt',
        subtitle: 'Kemeja lengan panjang standar',
        previewPaths: [
            'M10 6 L28 4 L34 14 L30 17 L30 42 L6 42 L6 17 L2 14 L8 4 Z',
            'M6 8 C12 2, 24 2, 30 8 L26 40 L10 40 Z',
            'M4 10 Q18 2 32 10 L36 18 Q18 14 0 18 Z',
        ],
        pieces: [
            {
                id: 'shirt-front',
                folderId: 'shirt',
                name: 'Front Body',
                code: 'SH-FRT',
                width: 155,
                height: 235,
                path: 'M 26 12 C 42 26, 62 28, 76 12 L 128 24 C 122 52, 134 78, 150 86 L 142 224 C 102 232, 48 232, 10 222 L 10 12 Z',
                seamPath:
                    'M 32 20 C 46 32, 62 34, 74 20 L 120 30 C 115 54, 126 78, 141 88 L 134 216 C 98 223, 52 223, 18 214 L 18 20 Z',
                grainLine: { x1: 72, y1: 54, x2: 72, y2: 190 },
                tint: '#EFECE3',
            },
            {
                id: 'shirt-back',
                folderId: 'shirt',
                name: 'Back Body',
                code: 'SH-BCK',
                width: 170,
                height: 242,
                path: 'M 48 12 C 70 22, 100 22, 122 12 L 160 28 C 148 56, 152 84, 166 96 L 154 232 C 110 238, 60 238, 16 232 L 4 96 C 18 84, 22 56, 10 28 Z',
                seamPath:
                    'M 52 20 C 72 28, 98 28, 118 20 L 150 34 C 140 58, 144 84, 157 96 L 146 224 C 106 230, 64 230, 24 224 L 13 96 C 26 84, 30 58, 20 34 Z',
                grainLine: { x1: 85, y1: 52, x2: 85, y2: 200 },
                tint: '#EAE6DC',
            },
            {
                id: 'shirt-sleeve-l',
                folderId: 'shirt',
                name: 'Left Sleeve',
                code: 'SH-SLV-L',
                width: 142,
                height: 212,
                path: 'M 10 72 C 28 16, 62 6, 86 12 C 112 18, 128 46, 136 74 L 112 204 L 32 204 Z',
                seamPath:
                    'M 18 74 C 34 24, 64 14, 85 20 C 106 25, 120 50, 128 76 L 105 196 L 39 196 Z',
                grainLine: { x1: 72, y1: 42, x2: 72, y2: 175 },
                tint: '#F2EFE7',
            },
            {
                id: 'shirt-sleeve-r',
                folderId: 'shirt',
                name: 'Right Sleeve',
                code: 'SH-SLV-R',
                width: 142,
                height: 212,
                path: 'M 6 74 C 14 46, 30 18, 56 12 C 80 6, 114 16, 132 72 L 110 204 L 30 204 Z',
                seamPath:
                    'M 14 76 C 22 50, 36 25, 57 20 C 78 14, 108 24, 124 74 L 103 196 L 37 196 Z',
                grainLine: { x1: 70, y1: 42, x2: 70, y2: 175 },
                tint: '#F2EFE7',
            },
            {
                id: 'shirt-collar',
                folderId: 'shirt',
                name: 'Collar',
                code: 'SH-CLR',
                width: 156,
                height: 62,
                path: 'M 22 10 Q 78 24 134 10 L 150 48 Q 78 36 6 48 Z',
                seamPath: 'M 26 17 Q 78 30 130 17 L 141 42 Q 78 31 15 42 Z',
                grainLine: { x1: 46, y1: 30, x2: 110, y2: 30 },
                tint: '#E7E2D6',
            },
            {
                id: 'shirt-cuff',
                folderId: 'shirt',
                name: 'Cuff',
                code: 'SH-CUF',
                width: 116,
                height: 48,
                path: 'M 8 10 L 108 10 L 112 36 Q 94 42 58 40 Q 22 42 4 36 Z',
                seamPath:
                    'M 14 15 L 102 15 L 105 32 Q 78 36 58 35 Q 38 36 11 32 Z',
                grainLine: { x1: 30, y1: 24, x2: 86, y2: 24 },
                tint: '#E7E2D6',
            },
        ],
    },
    {
        id: 'trousers',
        number: 'Folder #02',
        name: 'Trousers',
        subtitle: 'Celana panjang tailored fit',
        previewPaths: [
            'M8 4 L30 4 L34 16 C28 18, 28 24, 28 42 L14 42 L10 18 Z',
            'M8 4 L32 4 L38 18 C30 22, 30 28, 30 42 L12 42 Z',
            'M4 16 Q22 10 40 16 L38 24 Q22 18 6 24 Z',
        ],
        pieces: [
            {
                id: 'trousers-front-leg',
                folderId: 'trousers',
                name: 'Front Leg',
                code: 'TR-FRT',
                width: 128,
                height: 278,
                path: 'M 22 10 L 106 10 L 114 78 C 122 92, 102 98, 102 118 L 94 268 L 36 268 L 16 112 C 12 72, 16 38, 22 10 Z',
                seamPath:
                    'M 28 17 L 100 17 L 106 78 C 112 89, 95 96, 95 118 L 87 260 L 43 260 L 24 112 C 20 74, 23 42, 28 17 Z',
                grainLine: { x1: 63, y1: 42, x2: 63, y2: 238 },
                tint: '#EFECE3',
            },
            {
                id: 'trousers-back-leg',
                folderId: 'trousers',
                name: 'Back Leg',
                code: 'TR-BCK',
                width: 148,
                height: 286,
                path: 'M 32 8 L 116 14 L 128 84 C 144 98, 120 110, 116 132 L 104 276 L 38 276 L 14 120 C 8 76, 18 42, 32 8 Z',
                seamPath:
                    'M 37 16 L 110 21 L 120 84 C 132 96, 112 108, 108 132 L 97 268 L 45 268 L 22 120 C 16 78, 25 46, 37 16 Z',
                grainLine: { x1: 72, y1: 46, x2: 72, y2: 244 },
                tint: '#EAE6DC',
            },
            {
                id: 'trousers-waistband',
                folderId: 'trousers',
                name: 'Waistband',
                code: 'TR-WST',
                width: 196,
                height: 50,
                path: 'M 8 18 Q 98 4 188 18 L 184 42 Q 98 28 12 42 Z',
                seamPath: 'M 14 22 Q 98 10 182 22 L 179 36 Q 98 24 17 36 Z',
                grainLine: { x1: 48, y1: 24, x2: 148, y2: 24 },
                tint: '#E7E2D6',
            },
            {
                id: 'trousers-pocket',
                folderId: 'trousers',
                name: 'Pocket',
                code: 'TR-PKT',
                width: 92,
                height: 124,
                path: 'M 10 10 L 58 10 L 82 54 L 82 96 C 82 112, 62 118, 36 114 C 16 110, 10 92, 10 72 Z',
                seamPath:
                    'M 16 16 L 54 16 L 75 55 L 75 94 C 75 106, 59 111, 37 107 C 21 104, 16 89, 16 72 Z',
                grainLine: { x1: 42, y1: 32, x2: 42, y2: 92 },
                tint: '#F2EFE7',
            },
        ],
    },
    {
        id: 'hoodie',
        number: 'Folder #03',
        name: 'Hoodie',
        subtitle: 'Pullover boxy heavyweight',
        previewPaths: [
            'M12 6 C18 12, 26 12, 32 6 L40 16 L36 42 L8 42 L4 16 Z',
            'M10 14 C16 4, 30 4, 36 16 L32 38 L12 38 Z',
            'M6 12 L34 12 L38 30 L2 30 Z',
        ],
        pieces: [
            {
                id: 'hoodie-front',
                folderId: 'hoodie',
                name: 'Front',
                code: 'HD-FRT',
                width: 184,
                height: 230,
                path: 'M 52 10 C 74 32, 110 32, 132 10 L 172 28 C 160 64, 166 92, 176 106 L 166 220 L 18 220 L 8 106 C 18 92, 24 64, 12 28 Z',
                seamPath:
                    'M 56 18 C 76 38, 108 38, 128 18 L 162 34 C 151 66, 157 92, 167 106 L 158 212 L 26 212 L 17 106 C 27 92, 33 66, 22 34 Z',
                grainLine: { x1: 92, y1: 58, x2: 92, y2: 192 },
                tint: '#EFECE3',
            },
            {
                id: 'hoodie-back',
                folderId: 'hoodie',
                name: 'Back',
                code: 'HD-BCK',
                width: 184,
                height: 236,
                path: 'M 52 10 C 76 18, 108 18, 132 10 L 172 28 C 160 64, 166 92, 176 108 L 166 226 L 18 226 L 8 108 C 18 92, 24 64, 12 28 Z',
                seamPath:
                    'M 56 18 C 78 25, 106 25, 128 18 L 162 34 C 151 66, 157 92, 167 108 L 158 218 L 26 218 L 17 108 C 27 92, 33 66, 22 34 Z',
                grainLine: { x1: 92, y1: 48, x2: 92, y2: 198 },
                tint: '#EAE6DC',
            },
            {
                id: 'hoodie-sleeve',
                folderId: 'hoodie',
                name: 'Sleeves',
                code: 'HD-SLV',
                width: 152,
                height: 218,
                path: 'M 8 64 C 32 14, 62 8, 76 8 C 90 8, 120 14, 144 64 L 118 210 L 34 210 Z',
                seamPath:
                    'M 16 66 C 38 22, 64 16, 76 16 C 88 16, 114 22, 136 66 L 111 202 L 41 202 Z',
                grainLine: { x1: 76, y1: 38, x2: 76, y2: 182 },
                tint: '#F2EFE7',
            },
            {
                id: 'hoodie-hood',
                folderId: 'hoodie',
                name: 'Hood',
                code: 'HD-HOD',
                width: 138,
                height: 162,
                path: 'M 14 146 L 16 32 C 18 10, 56 6, 86 14 C 122 24, 132 62, 122 108 C 116 128, 102 142, 84 152 Z',
                seamPath:
                    'M 21 140 L 23 36 C 25 18, 56 14, 84 21 C 114 30, 124 64, 114 106 C 109 123, 97 135, 81 144 Z',
                grainLine: { x1: 58, y1: 42, x2: 58, y2: 122 },
                tint: '#E7E2D6',
            },
            {
                id: 'hoodie-pocket',
                folderId: 'hoodie',
                name: 'Pocket',
                code: 'HD-PKT',
                width: 150,
                height: 98,
                path: 'M 32 10 L 118 10 L 138 56 L 132 88 L 18 88 L 12 56 Z',
                seamPath:
                    'M 36 17 L 114 17 L 130 56 L 125 81 L 25 81 L 20 56 Z',
                grainLine: { x1: 75, y1: 28, x2: 75, y2: 72 },
                tint: '#F2EFE7',
            },
        ],
    },
];

export function createPieceInstance(
    template: PatternTemplate,
    x: number,
    y: number,
    rotation = 0,
    suffix = '',
): PlacedPatternPiece {
    return {
        instanceId: `${template.id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}${suffix}`,
        templateId: template.id,
        folderId: template.folderId,
        name: template.name,
        code: template.code,
        width: template.width,
        height: template.height,
        path: template.path,
        seamPath: template.seamPath,
        grainLine: template.grainLine,
        tint: template.tint,
        x,
        y,
        rotation,
    };
}

export function createInitialPieces(): PlacedPatternPiece[] {
    const shirtPieces = GARMENT_FOLDERS[0].pieces;
    const find = (id: string) =>
        shirtPieces.find((piece) => piece.id === id) ?? shirtPieces[0];

    return [
        createPieceInstance(find('shirt-front'), 32, 34, 0, '1'),
        createPieceInstance(find('shirt-back'), 214, 30, 0, '2'),
        createPieceInstance(find('shirt-sleeve-l'), 410, 38, 0, '3'),
        createPieceInstance(find('shirt-sleeve-r'), 572, 38, 0, '4'),
        createPieceInstance(find('shirt-collar'), 726, 56, 8, '5'),
    ];
}
