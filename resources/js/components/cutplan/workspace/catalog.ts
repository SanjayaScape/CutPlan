import { GARMENT_FOLDERS } from '../simulator/patternCatalog';
import type {
    GarmentCategory,
    GarmentCategoryId,
    WorkspacePatternTemplate,
} from './types';

const shirtPieces = GARMENT_FOLDERS[0].pieces;
const trousersPieces = GARMENT_FOLDERS[1].pieces;
const hoodiePieces = GARMENT_FOLDERS[2].pieces;

/** Accurate local-space polygons matching the irregular garment SVG paths */
const PIECE_POLYGONS: Record<string, Array<[number, number]>> = {
    'shirt-front': [
        [10, 12],
        [76, 12],
        [128, 24],
        [150, 86],
        [142, 224],
        [76, 232],
        [10, 222],
    ],
    'shirt-back': [
        [48, 12],
        [122, 12],
        [160, 28],
        [166, 96],
        [154, 232],
        [85, 238],
        [16, 232],
        [4, 96],
        [10, 28],
    ],
    'shirt-sleeve-l': [
        [58, 12],
        [92, 14],
        [136, 74],
        [112, 204],
        [32, 204],
        [10, 72],
    ],
    'shirt-sleeve-r': [
        [52, 12],
        [88, 14],
        [132, 72],
        [110, 204],
        [30, 204],
        [6, 74],
    ],
    'shirt-collar': [
        [22, 10],
        [78, 20],
        [134, 10],
        [150, 48],
        [78, 38],
        [6, 48],
    ],
    'shirt-cuff': [
        [8, 10],
        [108, 10],
        [112, 36],
        [58, 41],
        [4, 36],
    ],
    'trousers-front-leg': [
        [22, 10],
        [106, 10],
        [118, 86],
        [102, 118],
        [94, 268],
        [36, 268],
        [16, 112],
        [14, 52],
    ],
    'trousers-back-leg': [
        [32, 8],
        [116, 14],
        [134, 92],
        [116, 132],
        [104, 276],
        [38, 276],
        [14, 120],
        [16, 48],
    ],
    'trousers-waistband': [
        [8, 18],
        [98, 7],
        [188, 18],
        [184, 42],
        [98, 30],
        [12, 42],
    ],
    'trousers-pocket': [
        [10, 10],
        [58, 10],
        [82, 54],
        [82, 98],
        [52, 115],
        [16, 108],
        [10, 72],
    ],
    'hoodie-front': [
        [52, 10],
        [132, 10],
        [172, 28],
        [176, 106],
        [166, 220],
        [18, 220],
        [8, 106],
        [12, 28],
    ],
    'hoodie-back': [
        [52, 10],
        [132, 10],
        [172, 28],
        [176, 108],
        [166, 226],
        [18, 226],
        [8, 108],
        [12, 28],
    ],
    'hoodie-sleeve': [
        [56, 8],
        [96, 8],
        [144, 64],
        [118, 210],
        [34, 210],
        [8, 64],
    ],
    'hoodie-hood': [
        [16, 22],
        [58, 8],
        [108, 20],
        [128, 66],
        [118, 116],
        [84, 152],
        [14, 146],
    ],
    'hoodie-pocket': [
        [32, 10],
        [118, 10],
        [138, 56],
        [132, 88],
        [18, 88],
        [12, 56],
    ],
};

function makeScaledPiece(
    base: (typeof shirtPieces)[number],
    categoryId: GarmentCategoryId,
    categoryLabel: string,
    variantId: string,
    variantName: string,
    overrides?: {
        idSuffix?: string;
        name?: string;
        code?: string;
        scaleX?: number;
        scaleY?: number;
        tint?: string;
    },
): WorkspacePatternTemplate {
    const sx = overrides?.scaleX ?? 1;
    const sy = overrides?.scaleY ?? 1;
    const rawPoly = PIECE_POLYGONS[base.id] ?? [
        [0, 0],
        [base.width, 0],
        [base.width, base.height],
        [0, base.height],
    ];

    // If scaled, scale polygon vertices & dimensions cleanly; SVG path stays aligned via viewBox or scaled coordinates
    // Keeping width/height scaled and scaling path coordinates via simple numeric transform keeps crisp stroke widths.
    const width = Math.round(base.width * sx);
    const height = Math.round(base.height * sy);
    const polygon: Array<[number, number]> = rawPoly.map(([px, py]) => [
        Math.round(px * sx * 10) / 10,
        Math.round(py * sy * 10) / 10,
    ]);

    const scalePath = (d: string): string => {
        if (sx === 1 && sy === 1) {
            return d;
        }
        let axis = 0;
        return d.replace(/-?\d+(\.\d+)?/g, (token) => {
            const num = Number.parseFloat(token);
            const scaled = axis % 2 === 0 ? num * sx : num * sy;
            axis += 1;
            return String(Math.round(scaled * 10) / 10);
        });
    };

    return {
        id: `${variantId}-${base.id}${overrides?.idSuffix ?? ''}`,
        categoryId,
        categoryLabel,
        variantName,
        name: overrides?.name ?? base.name,
        code: overrides?.code ?? base.code,
        width,
        height,
        path: scalePath(base.path),
        seamPath: scalePath(base.seamPath),
        grainLine: {
            x1: Math.round(base.grainLine.x1 * sx),
            y1: Math.round(base.grainLine.y1 * sy),
            x2: Math.round(base.grainLine.x2 * sx),
            y2: Math.round(base.grainLine.y2 * sy),
        },
        polygon,
        tint: overrides?.tint ?? base.tint,
    };
}

const jacketTemplates = {
    front: {
        id: 'jacket-front',
        folderId: 'shirt' as const,
        name: 'Front Panel',
        code: 'JK-FRT',
        width: 146,
        height: 244,
        path: 'M 14 14 L 78 10 L 122 28 C 118 58, 128 84, 140 94 L 132 232 L 14 232 Z',
        seamPath:
            'M 21 21 L 75 18 L 114 34 C 110 60, 120 84, 131 94 L 124 224 L 21 224 Z',
        grainLine: { x1: 68, y1: 48, x2: 68, y2: 204 },
        tint: '#EFECE3',
        polygon: [
            [14, 14],
            [78, 10],
            [122, 28],
            [140, 94],
            [132, 232],
            [14, 232],
        ] as Array<[number, number]>,
    },
    back: {
        id: 'jacket-back',
        folderId: 'shirt' as const,
        name: 'Back Body',
        code: 'JK-BCK',
        width: 176,
        height: 248,
        path: 'M 48 10 C 74 22, 102 22, 128 10 L 166 28 C 154 58, 158 88, 170 100 L 158 236 L 18 236 L 6 100 C 18 88, 22 58, 10 28 Z',
        seamPath:
            'M 52 18 C 75 29, 101 29, 124 18 L 156 34 C 146 60, 150 88, 161 100 L 150 228 L 26 228 L 15 100 C 26 88, 30 60, 20 34 Z',
        grainLine: { x1: 88, y1: 48, x2: 88, y2: 208 },
        tint: '#EAE6DC',
        polygon: [
            [48, 10],
            [128, 10],
            [166, 28],
            [170, 100],
            [158, 236],
            [18, 236],
            [6, 100],
            [10, 28],
        ] as Array<[number, number]>,
    },
    sleeve: {
        id: 'jacket-sleeve',
        folderId: 'shirt' as const,
        name: 'Two-Piece Sleeve',
        code: 'JK-SLV',
        width: 150,
        height: 218,
        path: 'M 10 68 C 32 14, 66 8, 86 12 C 114 18, 132 48, 140 74 L 116 208 L 32 208 Z',
        seamPath:
            'M 18 70 C 38 22, 67 16, 84 20 C 107 25, 123 52, 131 76 L 109 200 L 39 200 Z',
        grainLine: { x1: 75, y1: 42, x2: 75, y2: 184 },
        tint: '#F2EFE7',
        polygon: [
            [56, 10],
            [94, 14],
            [140, 74],
            [116, 208],
            [32, 208],
            [10, 68],
        ] as Array<[number, number]>,
    },
    collar: {
        id: 'jacket-collar',
        folderId: 'shirt' as const,
        name: 'Structured Collar',
        code: 'JK-CLR',
        width: 160,
        height: 64,
        path: 'M 20 12 Q 80 26 140 12 L 154 50 Q 80 38 6 50 Z',
        seamPath: 'M 25 19 Q 80 31 135 19 L 145 44 Q 80 33 15 44 Z',
        grainLine: { x1: 46, y1: 31, x2: 114, y2: 31 },
        tint: '#E7E2D6',
        polygon: [
            [20, 12],
            [80, 22],
            [140, 12],
            [154, 50],
            [80, 40],
            [6, 50],
        ] as Array<[number, number]>,
    },
    pocket: {
        id: 'jacket-pocket',
        folderId: 'shirt' as const,
        name: 'Patch Pocket',
        code: 'JK-PKT',
        width: 96,
        height: 112,
        path: 'M 10 10 L 86 10 L 86 84 L 48 104 L 10 84 Z',
        seamPath: 'M 16 16 L 80 16 L 80 80 L 48 96 L 16 80 Z',
        grainLine: { x1: 48, y1: 28, x2: 48, y2: 84 },
        tint: '#F2EFE7',
        polygon: [
            [10, 10],
            [86, 10],
            [86, 84],
            [48, 104],
            [10, 84],
        ] as Array<[number, number]>,
    },
};

function makeJacketPiece(
    base: (typeof jacketTemplates)[keyof typeof jacketTemplates],
    variantId: string,
    variantName: string,
    overrides?: {
        idSuffix?: string;
        name?: string;
        code?: string;
        scaleX?: number;
        scaleY?: number;
    },
): WorkspacePatternTemplate {
    const sx = overrides?.scaleX ?? 1;
    const sy = overrides?.scaleY ?? 1;
    return {
        id: `${variantId}-${base.id}${overrides?.idSuffix ?? ''}`,
        categoryId: 'jackets',
        categoryLabel: 'Jackets',
        variantName,
        name: overrides?.name ?? base.name,
        code: overrides?.code ?? base.code,
        width: Math.round(base.width * sx),
        height: Math.round(base.height * sy),
        path: base.path,
        seamPath: base.seamPath,
        grainLine: base.grainLine,
        polygon: base.polygon,
        tint: base.tint,
    };
}

export const WORKSPACE_CATEGORIES: GarmentCategory[] = [
    {
        id: 'shirts',
        number: '01',
        name: 'Shirt',
        subtitle: 'Tailored & relaxed button-down blocks',
        previewPath: GARMENT_FOLDERS[0].previewPaths[0],
        variants: [
            {
                id: 'shirt-basic',
                categoryId: 'shirts',
                name: 'Basic Shirt',
                description: 'Classic everyday shirt block with balanced ease.',
                pieces: [
                    makeScaledPiece(
                        shirtPieces[0],
                        'shirts',
                        'Shirt',
                        'shirt-basic',
                        'Basic Shirt',
                    ),
                    makeScaledPiece(
                        shirtPieces[1],
                        'shirts',
                        'Shirt',
                        'shirt-basic',
                        'Basic Shirt',
                    ),
                    makeScaledPiece(
                        shirtPieces[2],
                        'shirts',
                        'Shirt',
                        'shirt-basic',
                        'Basic Shirt',
                    ),
                    makeScaledPiece(
                        shirtPieces[3],
                        'shirts',
                        'Shirt',
                        'shirt-basic',
                        'Basic Shirt',
                    ),
                    makeScaledPiece(
                        shirtPieces[4],
                        'shirts',
                        'Shirt',
                        'shirt-basic',
                        'Basic Shirt',
                    ),
                    makeScaledPiece(
                        shirtPieces[5],
                        'shirts',
                        'Shirt',
                        'shirt-basic',
                        'Basic Shirt',
                    ),
                ],
            },
            {
                id: 'shirt-oversized',
                categoryId: 'shirts',
                name: 'Oversized Shirt',
                description: 'Dropped shoulder silhouette with wider body cut.',
                pieces: [
                    makeScaledPiece(
                        shirtPieces[0],
                        'shirts',
                        'Shirt',
                        'shirt-oversized',
                        'Oversized Shirt',
                        { scaleX: 1.14, scaleY: 1.08 },
                    ),
                    makeScaledPiece(
                        shirtPieces[1],
                        'shirts',
                        'Shirt',
                        'shirt-oversized',
                        'Oversized Shirt',
                        { scaleX: 1.14, scaleY: 1.08 },
                    ),
                    makeScaledPiece(
                        shirtPieces[2],
                        'shirts',
                        'Shirt',
                        'shirt-oversized',
                        'Oversized Shirt',
                        { scaleX: 1.1, scaleY: 1.0 },
                    ),
                    makeScaledPiece(
                        shirtPieces[3],
                        'shirts',
                        'Shirt',
                        'shirt-oversized',
                        'Oversized Shirt',
                        { scaleX: 1.1, scaleY: 1.0 },
                    ),
                    makeScaledPiece(
                        shirtPieces[4],
                        'shirts',
                        'Shirt',
                        'shirt-oversized',
                        'Oversized Shirt',
                    ),
                ],
            },
            {
                id: 'shirt-short-sleeve',
                categoryId: 'shirts',
                name: 'Short Sleeve Shirt',
                description: 'Camp-collar summer shirt with cropped sleeves.',
                pieces: [
                    makeScaledPiece(
                        shirtPieces[0],
                        'shirts',
                        'Shirt',
                        'shirt-short-sleeve',
                        'Short Sleeve Shirt',
                        { scaleY: 0.94 },
                    ),
                    makeScaledPiece(
                        shirtPieces[1],
                        'shirts',
                        'Shirt',
                        'shirt-short-sleeve',
                        'Short Sleeve Shirt',
                        { scaleY: 0.94 },
                    ),
                    makeScaledPiece(
                        shirtPieces[2],
                        'shirts',
                        'Shirt',
                        'shirt-short-sleeve',
                        'Short Sleeve Shirt',
                        {
                            name: 'Short Sleeve L',
                            code: 'SH-SS-L',
                            scaleY: 0.62,
                        },
                    ),
                    makeScaledPiece(
                        shirtPieces[3],
                        'shirts',
                        'Shirt',
                        'shirt-short-sleeve',
                        'Short Sleeve Shirt',
                        {
                            name: 'Short Sleeve R',
                            code: 'SH-SS-R',
                            scaleY: 0.62,
                        },
                    ),
                    makeScaledPiece(
                        shirtPieces[4],
                        'shirts',
                        'Shirt',
                        'shirt-short-sleeve',
                        'Short Sleeve Shirt',
                    ),
                ],
            },
            {
                id: 'shirt-long-sleeve',
                categoryId: 'shirts',
                name: 'Long Sleeve Shirt',
                description: 'Full formal sleeve length with structured cuffs.',
                pieces: [
                    makeScaledPiece(
                        shirtPieces[0],
                        'shirts',
                        'Shirt',
                        'shirt-long-sleeve',
                        'Long Sleeve Shirt',
                    ),
                    makeScaledPiece(
                        shirtPieces[1],
                        'shirts',
                        'Shirt',
                        'shirt-long-sleeve',
                        'Long Sleeve Shirt',
                    ),
                    makeScaledPiece(
                        shirtPieces[2],
                        'shirts',
                        'Shirt',
                        'shirt-long-sleeve',
                        'Long Sleeve Shirt',
                        { scaleY: 1.08 },
                    ),
                    makeScaledPiece(
                        shirtPieces[3],
                        'shirts',
                        'Shirt',
                        'shirt-long-sleeve',
                        'Long Sleeve Shirt',
                        { scaleY: 1.08 },
                    ),
                    makeScaledPiece(
                        shirtPieces[4],
                        'shirts',
                        'Shirt',
                        'shirt-long-sleeve',
                        'Long Sleeve Shirt',
                    ),
                    makeScaledPiece(
                        shirtPieces[5],
                        'shirts',
                        'Shirt',
                        'shirt-long-sleeve',
                        'Long Sleeve Shirt',
                        { idSuffix: '-l', name: 'Left Cuff', code: 'SH-CUF-L' },
                    ),
                    makeScaledPiece(
                        shirtPieces[5],
                        'shirts',
                        'Shirt',
                        'shirt-long-sleeve',
                        'Long Sleeve Shirt',
                        {
                            idSuffix: '-r',
                            name: 'Right Cuff',
                            code: 'SH-CUF-R',
                        },
                    ),
                ],
            },
        ],
    },
    {
        id: 'trousers',
        number: '02',
        name: 'Trousers',
        subtitle: 'Tailored, relaxed & pleated leg blocks',
        previewPath: GARMENT_FOLDERS[1].previewPaths[0],
        variants: [
            {
                id: 'trousers-tailored',
                categoryId: 'trousers',
                name: 'Basic Trousers',
                description: 'Straight tailored leg with structured waistband.',
                pieces: trousersPieces.map((piece) =>
                    makeScaledPiece(
                        piece,
                        'trousers',
                        'Trousers',
                        'trousers-tailored',
                        'Basic Trousers',
                    ),
                ),
            },
            {
                id: 'trousers-wide',
                categoryId: 'trousers',
                name: 'Wide-Leg Trousers',
                description: 'Full-drape wide leg cut with deep pocket bags.',
                pieces: [
                    makeScaledPiece(
                        trousersPieces[0],
                        'trousers',
                        'Trousers',
                        'trousers-wide',
                        'Wide-Leg Trousers',
                        { scaleX: 1.18, scaleY: 1.03 },
                    ),
                    makeScaledPiece(
                        trousersPieces[1],
                        'trousers',
                        'Trousers',
                        'trousers-wide',
                        'Wide-Leg Trousers',
                        { scaleX: 1.18, scaleY: 1.03 },
                    ),
                    makeScaledPiece(
                        trousersPieces[2],
                        'trousers',
                        'Trousers',
                        'trousers-wide',
                        'Wide-Leg Trousers',
                    ),
                    makeScaledPiece(
                        trousersPieces[3],
                        'trousers',
                        'Trousers',
                        'trousers-wide',
                        'Wide-Leg Trousers',
                    ),
                ],
            },
            {
                id: 'trousers-cropped',
                categoryId: 'trousers',
                name: 'Cropped Ankle Trousers',
                description: 'Tapered ankle-length block for lighter twill.',
                pieces: [
                    makeScaledPiece(
                        trousersPieces[0],
                        'trousers',
                        'Trousers',
                        'trousers-cropped',
                        'Cropped Ankle Trousers',
                        { scaleY: 0.86 },
                    ),
                    makeScaledPiece(
                        trousersPieces[1],
                        'trousers',
                        'Trousers',
                        'trousers-cropped',
                        'Cropped Ankle Trousers',
                        { scaleY: 0.86 },
                    ),
                    makeScaledPiece(
                        trousersPieces[2],
                        'trousers',
                        'Trousers',
                        'trousers-cropped',
                        'Cropped Ankle Trousers',
                    ),
                ],
            },
        ],
    },
    {
        id: 'hoodies',
        number: '03',
        name: 'Hoodie',
        subtitle: 'Heavyweight fleece & boxy streetwear cuts',
        previewPath: GARMENT_FOLDERS[2].previewPaths[0],
        variants: [
            {
                id: 'hoodie-pullover',
                categoryId: 'hoodies',
                name: 'Everyday Hoodie',
                description: 'Boxy pullover with double-lined hood & pouch.',
                pieces: [
                    makeScaledPiece(
                        hoodiePieces[0],
                        'hoodies',
                        'Hoodie',
                        'hoodie-pullover',
                        'Everyday Hoodie',
                    ),
                    makeScaledPiece(
                        hoodiePieces[1],
                        'hoodies',
                        'Hoodie',
                        'hoodie-pullover',
                        'Everyday Hoodie',
                    ),
                    makeScaledPiece(
                        hoodiePieces[2],
                        'hoodies',
                        'Hoodie',
                        'hoodie-pullover',
                        'Everyday Hoodie',
                        {
                            idSuffix: '-l',
                            name: 'Left Sleeve',
                            code: 'HD-SLV-L',
                        },
                    ),
                    makeScaledPiece(
                        hoodiePieces[2],
                        'hoodies',
                        'Hoodie',
                        'hoodie-pullover',
                        'Everyday Hoodie',
                        {
                            idSuffix: '-r',
                            name: 'Right Sleeve',
                            code: 'HD-SLV-R',
                        },
                    ),
                    makeScaledPiece(
                        hoodiePieces[3],
                        'hoodies',
                        'Hoodie',
                        'hoodie-pullover',
                        'Everyday Hoodie',
                    ),
                    makeScaledPiece(
                        hoodiePieces[4],
                        'hoodies',
                        'Hoodie',
                        'hoodie-pullover',
                        'Everyday Hoodie',
                    ),
                ],
            },
            {
                id: 'hoodie-cropped',
                categoryId: 'hoodies',
                name: 'Cropped Boxy Hoodie',
                description: 'Shorter body hem with wide dropped sleeves.',
                pieces: [
                    makeScaledPiece(
                        hoodiePieces[0],
                        'hoodies',
                        'Hoodie',
                        'hoodie-cropped',
                        'Cropped Boxy Hoodie',
                        { scaleY: 0.84 },
                    ),
                    makeScaledPiece(
                        hoodiePieces[1],
                        'hoodies',
                        'Hoodie',
                        'hoodie-cropped',
                        'Cropped Boxy Hoodie',
                        { scaleY: 0.84 },
                    ),
                    makeScaledPiece(
                        hoodiePieces[2],
                        'hoodies',
                        'Hoodie',
                        'hoodie-cropped',
                        'Cropped Boxy Hoodie',
                    ),
                    makeScaledPiece(
                        hoodiePieces[3],
                        'hoodies',
                        'Hoodie',
                        'hoodie-cropped',
                        'Cropped Boxy Hoodie',
                    ),
                ],
            },
        ],
    },
    {
        id: 'jackets',
        number: '04',
        name: 'Jacket',
        subtitle: 'Chore coats, field shells & outerwear',
        previewPath:
            'M8 6 L16 4 L22 9 L28 4 L36 6 L40 18 L34 20 L34 42 L10 42 L10 20 L4 18 Z',
        variants: [
            {
                id: 'jacket-chore',
                categoryId: 'jackets',
                name: 'Chore Coat',
                description: 'Unlined workwear jacket with twin patch pockets.',
                pieces: [
                    makeJacketPiece(
                        jacketTemplates.front,
                        'jacket-chore',
                        'Chore Coat',
                        {
                            idSuffix: '-l',
                            name: 'Front Left',
                            code: 'JK-FRT-L',
                        },
                    ),
                    makeJacketPiece(
                        jacketTemplates.front,
                        'jacket-chore',
                        'Chore Coat',
                        {
                            idSuffix: '-r',
                            name: 'Front Right',
                            code: 'JK-FRT-R',
                        },
                    ),
                    makeJacketPiece(
                        jacketTemplates.back,
                        'jacket-chore',
                        'Chore Coat',
                    ),
                    makeJacketPiece(
                        jacketTemplates.sleeve,
                        'jacket-chore',
                        'Chore Coat',
                        {
                            idSuffix: '-l',
                            name: 'Sleeve Left',
                            code: 'JK-SLV-L',
                        },
                    ),
                    makeJacketPiece(
                        jacketTemplates.sleeve,
                        'jacket-chore',
                        'Chore Coat',
                        {
                            idSuffix: '-r',
                            name: 'Sleeve Right',
                            code: 'JK-SLV-R',
                        },
                    ),
                    makeJacketPiece(
                        jacketTemplates.collar,
                        'jacket-chore',
                        'Chore Coat',
                    ),
                    makeJacketPiece(
                        jacketTemplates.pocket,
                        'jacket-chore',
                        'Chore Coat',
                    ),
                ],
            },
            {
                id: 'jacket-field',
                categoryId: 'jackets',
                name: 'Field Shell Jacket',
                description: 'Structured outerwear shell with utility collar.',
                pieces: [
                    makeJacketPiece(
                        jacketTemplates.front,
                        'jacket-field',
                        'Field Shell Jacket',
                        {
                            idSuffix: '-l',
                            name: 'Front Left',
                            code: 'JK-FRT-L',
                        },
                    ),
                    makeJacketPiece(
                        jacketTemplates.front,
                        'jacket-field',
                        'Field Shell Jacket',
                        {
                            idSuffix: '-r',
                            name: 'Front Right',
                            code: 'JK-FRT-R',
                        },
                    ),
                    makeJacketPiece(
                        jacketTemplates.back,
                        'jacket-field',
                        'Field Shell Jacket',
                    ),
                    makeJacketPiece(
                        jacketTemplates.sleeve,
                        'jacket-field',
                        'Field Shell Jacket',
                    ),
                    makeJacketPiece(
                        jacketTemplates.collar,
                        'jacket-field',
                        'Field Shell Jacket',
                    ),
                ],
            },
        ],
    },
];
