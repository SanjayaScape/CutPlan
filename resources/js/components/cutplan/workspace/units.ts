import type { FabricUnit } from './types';

/** 1 cm = 3 SVG canvas units so a 150x240 cm roll is 450x720 SVG units */
export const SVG_UNITS_PER_CM = 3;

export function toCm(value: number, unit: FabricUnit): number {
    if (!Number.isFinite(value)) {
        return 0;
    }
    if (unit === 'mm') {
        return value / 10;
    }
    if (unit === 'm') {
        return value * 100;
    }
    return value;
}

export function fromCm(cm: number, unit: FabricUnit): number {
    if (!Number.isFinite(cm)) {
        return 0;
    }
    if (unit === 'mm') {
        return Math.round(cm * 10 * 10) / 10;
    }
    if (unit === 'm') {
        return Math.round((cm / 100) * 1000) / 1000;
    }
    return Math.round(cm * 100) / 100;
}

export function toSvgUnits(value: number, unit: FabricUnit): number {
    return toCm(value, unit) * SVG_UNITS_PER_CM;
}

export function fromSvgUnits(svgUnits: number, unit: FabricUnit): number {
    return fromCm(svgUnits / SVG_UNITS_PER_CM, unit);
}

export function formatMeasure(value: number, unit: FabricUnit): string {
    const rounded =
        unit === 'm'
            ? Number(value.toFixed(2))
            : unit === 'mm'
              ? Math.round(value)
              : Number(value.toFixed(1));
    return `${rounded} ${unit}`;
}
