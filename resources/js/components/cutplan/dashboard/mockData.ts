import { GARMENT_FOLDERS } from '../simulator/patternCatalog';
import type { MockProject, PatternCategoryItem } from './types';

const shirtFolder = GARMENT_FOLDERS[0];
const trousersFolder = GARMENT_FOLDERS[1];
const hoodieFolder = GARMENT_FOLDERS[2];

export const INITIAL_MOCK_PROJECTS: MockProject[] = [
    {
        id: 'proj-summer-shirt',
        name: 'Summer Shirt',
        category: 'shirts',
        categoryLabel: 'Shirts',
        fabricSpec: '150 × 240 cm · Washed Linen',
        pieceCount: 6,
        lastEdited: 'Edited 2 hours ago',
        status: 'In Progress',
        previewPaths: shirtFolder.previewPaths,
        pieceLabels: [
            'Front Body',
            'Back Body',
            'Left Sleeve',
            'Right Sleeve',
            'Collar',
            'Cuff',
        ],
    },
    {
        id: 'proj-basic-trousers',
        name: 'Basic Trousers',
        category: 'trousers',
        categoryLabel: 'Trousers',
        fabricSpec: '148 × 210 cm · Cotton Twill',
        pieceCount: 4,
        lastEdited: 'Edited yesterday',
        status: 'Draft',
        previewPaths: trousersFolder.previewPaths,
        pieceLabels: ['Front Leg', 'Back Leg', 'Waistband', 'Pocket'],
    },
    {
        id: 'proj-everyday-hoodie',
        name: 'Everyday Hoodie',
        category: 'hoodies',
        categoryLabel: 'Hoodies',
        fabricSpec: '160 × 260 cm · Heavyweight Fleece',
        pieceCount: 5,
        lastEdited: 'Edited 4 days ago',
        status: 'Ready to Cut',
        previewPaths: hoodieFolder.previewPaths,
        pieceLabels: ['Front', 'Back', 'Sleeves', 'Hood', 'Pocket'],
    },
];

export const PATTERN_CATEGORIES: PatternCategoryItem[] = [
    {
        id: 'shirts',
        number: '01',
        name: 'Shirts',
        subtitle: 'Tailored & relaxed button-down blocks',
        patternCount: 8,
        pieceCount: shirtFolder.pieces.length,
        previewPaths: shirtFolder.previewPaths,
        samplePieces: shirtFolder.pieces.map((p) => ({
            code: p.code,
            name: p.name,
            path: p.path,
        })),
    },
    {
        id: 'trousers',
        number: '02',
        name: 'Trousers',
        subtitle: 'Straight, pleated & workwear leg cuts',
        patternCount: 6,
        pieceCount: trousersFolder.pieces.length,
        previewPaths: trousersFolder.previewPaths,
        samplePieces: trousersFolder.pieces.map((p) => ({
            code: p.code,
            name: p.name,
            path: p.path,
        })),
    },
    {
        id: 'hoodies',
        number: '03',
        name: 'Hoodies',
        subtitle: 'Boxy pullover & raglan fleece silhouettes',
        patternCount: 5,
        pieceCount: hoodieFolder.pieces.length,
        previewPaths: hoodieFolder.previewPaths,
        samplePieces: hoodieFolder.pieces.map((p) => ({
            code: p.code,
            name: p.name,
            path: p.path,
        })),
    },
    {
        id: 'jackets',
        number: '04',
        name: 'Jackets',
        subtitle: 'Chore coats, utility shells & lined outerwear',
        patternCount: 7,
        pieceCount: 7,
        previewPaths: [
            'M8 6 L16 4 L22 9 L28 4 L36 6 L40 18 L34 20 L34 42 L10 42 L10 20 L4 18 Z',
            'M10 6 L34 6 L38 18 L32 42 L12 42 L6 18 Z',
            'M8 8 L36 8 L32 40 L12 40 Z',
        ],
        samplePieces: [
            {
                code: 'JK-FRT',
                name: 'Front Panel',
                path: 'M 14 14 L 58 10 L 82 28 L 76 220 L 14 220 Z',
            },
            {
                code: 'JK-BCK',
                name: 'Back Yoke & Body',
                path: 'M 28 10 C 60 22, 92 22, 124 10 L 148 26 L 138 224 L 14 224 L 4 26 Z',
            },
            {
                code: 'JK-SLV',
                name: 'Two-Piece Sleeve',
                path: 'M 16 48 C 36 12, 76 12, 96 48 L 82 206 L 30 206 Z',
            },
            {
                code: 'JK-CLR',
                name: 'Structured Collar',
                path: 'M 18 12 Q 76 28 134 12 L 146 46 Q 76 34 6 46 Z',
            },
        ],
    },
];
