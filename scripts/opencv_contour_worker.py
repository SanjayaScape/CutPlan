#!/usr/bin/env python3
"""
CutPlan OpenCV Pattern Contour Detection Worker.

Processes a single garment pattern image and extracts candidate geometric
contours in the ORIGINAL image's pixel coordinate system (origin at top-left,
X right, Y down).

Usage:
    python scripts/opencv_contour_worker.py --input /path/to/image.png
"""

from __future__ import annotations

import argparse
import json
import math
import os
import sys
from typing import Any

import cv2
import numpy as np
from PIL import Image, ImageOps


MAX_PROCESSING_DIMENSION = 1600
MIN_AREA_RATIO = 0.008
MAX_FRAME_AREA_RATIO = 0.985


def load_normalized_image(image_path: str) -> tuple[np.ndarray, int, int, bool]:
    """Load image with Pillow, apply EXIF orientation transpose, and convert to BGR."""
    if not os.path.isfile(image_path):
        raise FileNotFoundError("Input image file does not exist.")

    with Image.open(image_path) as pil_img:
        pil_img.load()
        raw_size = pil_img.size
        transposed = ImageOps.exif_transpose(pil_img)
        exif_applied = transposed.size != raw_size

        if transposed.mode == "RGBA":
            # Composite transparent PNGs onto clean white background for contour contrast
            background = Image.new("RGB", transposed.size, (255, 255, 255))
            background.paste(transposed, mask=transposed.split()[3])
            rgb_img = background
        elif transposed.mode != "RGB":
            rgb_img = transposed.convert("RGB")
        else:
            rgb_img = transposed

        orig_w, orig_h = rgb_img.size
        if orig_w < 16 or orig_h < 16:
            raise ValueError(f"Image dimensions ({orig_w}x{orig_h}) are too small for contour detection.")

        rgb_array = np.asarray(rgb_img, dtype=np.uint8)
        bgr_array = cv2.cvtColor(rgb_array, cv2.COLOR_RGB2BGR)

    return bgr_array, orig_w, orig_h, exif_applied


def downscale_for_processing(bgr: np.ndarray) -> tuple[np.ndarray, float]:
    """Downscale huge images for faster processing while retaining exact scale factor."""
    h, w = bgr.shape[:2]
    longest = max(w, h)
    if longest <= MAX_PROCESSING_DIMENSION:
        return bgr, 1.0

    scale = MAX_PROCESSING_DIMENSION / float(longest)
    new_w = max(16, int(round(w * scale)))
    new_h = max(16, int(round(h * scale)))
    resized = cv2.resize(bgr, (new_w, new_h), interpolation=cv2.INTER_AREA)
    return resized, scale


def estimate_background_is_light(gray: np.ndarray) -> bool:
    """Estimate background luminance from image border pixels."""
    h, w = gray.shape[:2]
    margin = max(2, min(h, w) // 25)
    top = gray[:margin, :]
    bottom = gray[h - margin :, :]
    left = gray[:, :margin]
    right = gray[:, w - margin :]
    border_pixels = np.concatenate([top.ravel(), bottom.ravel(), left.ravel(), right.ravel()])
    return float(np.median(border_pixels)) >= 127.0


def generate_binary_masks(bgr: np.ndarray) -> list[tuple[str, np.ndarray]]:
    """Run multiple computer-vision segmentation strategies with morphological cleanup."""
    h, w = bgr.shape[:2]
    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)
    bg_is_light = estimate_background_is_light(blurred)

    close_k = max(3, int(round(min(w, h) * 0.01)) | 1)
    kernel_close = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (close_k, close_k))
    kernel_open = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))

    masks: list[tuple[str, np.ndarray]] = []

    # Strategy 1: Otsu threshold aligned with border polarity
    thresh_flag = cv2.THRESH_BINARY_INV if bg_is_light else cv2.THRESH_BINARY
    _, otsu = cv2.threshold(blurred, 0, 255, thresh_flag | cv2.THRESH_OTSU)
    otsu_clean = cv2.morphologyEx(otsu, cv2.MORPH_CLOSE, kernel_close, iterations=2)
    otsu_clean = cv2.morphologyEx(otsu_clean, cv2.MORPH_OPEN, kernel_open, iterations=1)
    masks.append(("otsu_threshold", otsu_clean))

    # Strategy 2: Opposite-polarity Otsu fallback (handles dark mats with bright borders)
    opp_flag = cv2.THRESH_BINARY if bg_is_light else cv2.THRESH_BINARY_INV
    _, otsu_inv = cv2.threshold(blurred, 0, 255, opp_flag | cv2.THRESH_OTSU)
    otsu_inv_clean = cv2.morphologyEx(otsu_inv, cv2.MORPH_CLOSE, kernel_close, iterations=2)
    otsu_inv_clean = cv2.morphologyEx(otsu_inv_clean, cv2.MORPH_OPEN, kernel_open, iterations=1)
    masks.append(("otsu_inverse_fallback", otsu_inv_clean))

    # Strategy 3: CLAHE + Adaptive Gaussian Threshold
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    enhanced = clahe.apply(gray)
    enhanced_blur = cv2.GaussianBlur(enhanced, (5, 5), 0)
    block_size = max(15, (min(w, h) // 16) | 1)
    if block_size % 2 == 0:
        block_size += 1
    adaptive_type = cv2.THRESH_BINARY_INV if bg_is_light else cv2.THRESH_BINARY
    adaptive = cv2.adaptiveThreshold(
        enhanced_blur, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, adaptive_type, block_size, 4
    )
    adaptive_clean = cv2.morphologyEx(adaptive, cv2.MORPH_CLOSE, kernel_close, iterations=2)
    adaptive_clean = cv2.morphologyEx(adaptive_clean, cv2.MORPH_OPEN, kernel_open, iterations=1)
    masks.append(("adaptive_gaussian", adaptive_clean))

    # Strategy 4: Median-adaptive Canny edge detection + morphological contour sealing
    v = float(np.median(blurred))
    sigma = 0.33
    lower = int(max(10, (1.0 - sigma) * v))
    upper = int(min(250, max(lower + 30, (1.0 + sigma) * v)))
    edges = cv2.Canny(blurred, lower, upper)
    dilated = cv2.dilate(edges, kernel_open, iterations=2)
    canny_closed = cv2.morphologyEx(dilated, cv2.MORPH_CLOSE, kernel_close, iterations=2)
    masks.append(("canny_morphology", canny_closed))

    # Strategy 5: HSV saturation channel for colored paper patterns on neutral tables
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV)
    sat = cv2.GaussianBlur(hsv[:, :, 1], (5, 5), 0)
    if float(np.std(sat)) > 12.0:
        _, sat_otsu = cv2.threshold(sat, 0, 255, cv2.THRESH_BINARY | cv2.THRESH_OTSU)
        sat_clean = cv2.morphologyEx(sat_otsu, cv2.MORPH_CLOSE, kernel_close, iterations=2)
        sat_clean = cv2.morphologyEx(sat_clean, cv2.MORPH_OPEN, kernel_open, iterations=1)
        masks.append(("hsv_saturation", sat_clean))

    return masks


def segments_intersect(p1: tuple[float, float], q1: tuple[float, float], p2: tuple[float, float], q2: tuple[float, float]) -> bool:
    eps = 1e-6

    def orient(a: tuple[float, float], b: tuple[float, float], c: tuple[float, float]) -> int:
        val = (b[1] - a[1]) * (c[0] - b[0]) - (b[0] - a[0]) * (c[1] - b[1])
        if abs(val) < eps:
            return 0
        return 1 if val > 0 else 2

    def on_seg(a: tuple[float, float], b: tuple[float, float], c: tuple[float, float]) -> bool:
        return (
            min(a[0], c[0]) - eps <= b[0] <= max(a[0], c[0]) + eps
            and min(a[1], c[1]) - eps <= b[1] <= max(a[1], c[1]) + eps
        )

    o1 = orient(p1, q1, p2)
    o2 = orient(p1, q1, q2)
    o3 = orient(p2, q2, p1)
    o4 = orient(p2, q2, q1)

    if o1 != o2 and o3 != o4:
        return True
    if o1 == 0 and on_seg(p1, p2, q1):
        return True
    if o2 == 0 and on_seg(p1, q2, q1):
        return True
    if o3 == 0 and on_seg(p2, p1, q2):
        return True
    if o4 == 0 and on_seg(p2, q1, q2):
        return True
    return False


def polygon_is_simple(pts: list[tuple[float, float]]) -> bool:
    n = len(pts)
    if n < 3:
        return False
    for i in range(n):
        a1 = pts[i]
        a2 = pts[(i + 1) % n]
        for j in range(i + 1, n):
            if j == i or j == (i + 1) % n or (i == 0 and j == n - 1):
                continue
            b1 = pts[j]
            b2 = pts[(j + 1) % n]
            if segments_intersect(a1, a2, b1, b2):
                return False
    return True


def shoelace_area(pts: list[tuple[float, float]]) -> float:
    n = len(pts)
    if n < 3:
        return 0.0
    acc = 0.0
    for i in range(n):
        j = (i + 1) % n
        acc += pts[i][0] * pts[j][1] - pts[j][0] * pts[i][1]
    return abs(acc) / 2.0


def approximate_clean_polygon(
    contour: np.ndarray,
    inv_scale: float,
    orig_w: int,
    orig_h: int,
) -> list[dict[str, float]] | None:
    """Approximate contour into a clean, non-self-intersecting polygon in original pixel coords."""
    peri = cv2.arcLength(contour, True)
    if peri <= 0:
        return None

    for eps_factor in (0.005, 0.008, 0.012, 0.018, 0.025):
        approx = cv2.approxPolyDP(contour, eps_factor * peri, True)
        raw_pts = approx.reshape(-1, 2)
        if len(raw_pts) < 3 or len(raw_pts) > 120:
            continue

        scaled: list[tuple[float, float]] = []
        for x_val, y_val in raw_pts:
            sx = round(min(float(orig_w), max(0.0, float(x_val) * inv_scale)), 2)
            sy = round(min(float(orig_h), max(0.0, float(y_val) * inv_scale)), 2)
            if not scaled or (abs(scaled[-1][0] - sx) > 0.5 or abs(scaled[-1][1] - sy) > 0.5):
                scaled.append((sx, sy))

        if len(scaled) > 3 and abs(scaled[0][0] - scaled[-1][0]) <= 0.5 and abs(scaled[0][1] - scaled[-1][1]) <= 0.5:
            scaled.pop()

        if len(scaled) >= 3 and shoelace_area(scaled) > 10.0 and polygon_is_simple(scaled):
            return [{"x": pt[0], "y": pt[1]} for pt in scaled]

    # Convex hull fallback when contour boundary has tiny self-crossing spurs
    hull = cv2.convexHull(contour)
    hull_peri = cv2.arcLength(hull, True)
    approx_hull = cv2.approxPolyDP(hull, 0.008 * hull_peri, True).reshape(-1, 2)
    scaled_hull: list[tuple[float, float]] = []
    for x_val, y_val in approx_hull:
        sx = round(min(float(orig_w), max(0.0, float(x_val) * inv_scale)), 2)
        sy = round(min(float(orig_h), max(0.0, float(y_val) * inv_scale)), 2)
        if not scaled_hull or (abs(scaled_hull[-1][0] - sx) > 0.5 or abs(scaled_hull[-1][1] - sy) > 0.5):
            scaled_hull.append((sx, sy))

    if len(scaled_hull) > 3 and abs(scaled_hull[0][0] - scaled_hull[-1][0]) <= 0.5 and abs(scaled_hull[0][1] - scaled_hull[-1][1]) <= 0.5:
        scaled_hull.pop()

    if len(scaled_hull) >= 3 and shoelace_area(scaled_hull) > 10.0 and polygon_is_simple(scaled_hull):
        return [{"x": pt[0], "y": pt[1]} for pt in scaled_hull]

    return None


def score_contour(contour: np.ndarray, img_w: int, img_h: int) -> tuple[float, dict[str, Any]] | None:
    """Validate and score a candidate contour based on area, aspect, solidity, and border touch."""
    img_area = float(img_w * img_h)
    area = float(cv2.contourArea(contour))
    area_ratio = area / img_area

    if area_ratio < MIN_AREA_RATIO:
        return None

    x, y, bw, bh = cv2.boundingRect(contour)
    if bw < 6 or bh < 6:
        return None

    aspect = max(bw, bh) / float(max(1, min(bw, bh)))
    if aspect > 22.0:
        return None

    border_pad = 3
    touches = sum([
        1 if x <= border_pad else 0,
        1 if y <= border_pad else 0,
        1 if (x + bw) >= (img_w - border_pad) else 0,
        1 if (y + bh) >= (img_h - border_pad) else 0,
    ])

    # Reject contours that are simply the outer image border rectangle
    if area_ratio > MAX_FRAME_AREA_RATIO or (touches == 4 and area_ratio > 0.90):
        return None

    hull = cv2.convexHull(contour)
    hull_area = float(cv2.contourArea(hull))
    if hull_area <= 0:
        return None

    solidity = area / hull_area
    if solidity < 0.18:
        return None

    # Centrality score: garment pattern pieces are normally photographed near the frame center
    cx = x + bw / 2.0
    cy = y + bh / 2.0
    norm_dist = math.hypot((cx - img_w / 2.0) / img_w, (cy - img_h / 2.0) / img_h)
    centrality = max(0.25, 1.0 - norm_dist)

    # Area preference peaks between 5% and 75% of image area
    if 0.05 <= area_ratio <= 0.78:
        area_weight = 1.0
    elif area_ratio < 0.05:
        area_weight = area_ratio / 0.05
    else:
        area_weight = max(0.3, (1.0 - area_ratio) / 0.22)

    border_penalty = 1.0 - (0.16 * touches)
    solidity_weight = min(1.0, max(0.4, solidity))

    score = area_weight * centrality * border_penalty * solidity_weight * math.sqrt(area_ratio)

    meta = {
        "area_ratio": round(area_ratio, 4),
        "solidity": round(solidity, 4),
        "aspect_ratio": round(aspect, 3),
        "border_touches": touches,
    }
    return score, meta


def detect_pattern_contour(image_path: str) -> dict[str, Any]:
    bgr_orig, orig_w, orig_h, exif_applied = load_normalized_image(image_path)
    bgr_proc, scale = downscale_for_processing(bgr_orig)
    proc_h, proc_w = bgr_proc.shape[:2]
    inv_scale = 1.0 / scale

    candidates: list[dict[str, Any]] = []

    for method_name, mask in generate_binary_masks(bgr_proc):
        contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        MethodCandidates: list[dict[str, Any]] = []

        for contour in contours:
            scored = score_contour(contour, proc_w, proc_h)
            if scored is None:
                continue

            score, meta = scored
            polygon = approximate_clean_polygon(contour, inv_scale, orig_w, orig_h)
            if polygon is None:
                continue

            xs = [pt["x"] for pt in polygon]
            ys = [pt["y"] for pt in polygon]
            min_x, max_x = min(xs), max(xs)
            min_y, max_y = min(ys), max(ys)
            bbox = {
                "x": round(min_x, 2),
                "y": round(min_y, 2),
                "width": round(max_x - min_x, 2),
                "height": round(max_y - min_y, 2),
            }
            orig_area = round(shoelace_area([(pt["x"], pt["y"]) for pt in polygon]), 2)

            MethodCandidates.append({
                "method": method_name,
                "score": round(score, 6),
                "polygon": polygon,
                "bounding_box": bbox,
                "contour_area": orig_area,
                "meta": meta,
            })

        MethodCandidates.sort(key=lambda c: c["score"], reverse=True)
        candidates.extend(MethodCandidates[:3])

    if not candidates:
        return {
            "status": "needs_manual_drawing",
            "image_width": orig_w,
            "image_height": orig_h,
            "exif_transposed": exif_applied,
            "polygon": None,
            "bounding_box": None,
            "contour_area": 0.0,
            "detection_method": "none",
            "ambiguous_candidates": False,
            "perspective_warning": False,
            "candidates_evaluated": 0,
            "message": "No reliable closed garment contour was detected. Please draw the polygon boundary manually.",
        }

    candidates.sort(key=lambda c: c["score"], reverse=True)
    best = candidates[0]

    # Check if there is a distinct competing contour in the winning method with comparable score
    same_method = [c for c in candidates if c["method"] == best["method"]]
    ambiguous = False
    alternative_polygons: list[list[dict[str, float]]] = []
    if len(same_method) >= 2:
        second = same_method[1]
        if second["score"] >= best["score"] * 0.72:
            ambiguous = True
            alternative_polygons = [c["polygon"] for c in same_method[1:3]]

    aspect = best["meta"]["aspect_ratio"]
    touches = best["meta"]["border_touches"]
    perspective_warning = bool(aspect > 8.0 or touches >= 2)

    return {
        "status": "needs_review",
        "image_width": orig_w,
        "image_height": orig_h,
        "exif_transposed": exif_applied,
        "polygon": best["polygon"],
        "candidate_polygons": alternative_polygons,
        "bounding_box": best["bounding_box"],
        "contour_area": best["contour_area"],
        "detection_method": best["method"],
        "ambiguous_candidates": ambiguous,
        "perspective_warning": perspective_warning,
        "candidates_evaluated": len(candidates),
        "meta": best["meta"],
        "message": (
            "Multiple plausible contours detected; review polygon boundary carefully."
            if ambiguous
            else "Contour detected. Review and adjust vertices before confirming."
        ),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="CutPlan OpenCV pattern contour detector")
    parser.add_argument("--input", required=True, help="Absolute path to input image")
    args = parser.parse_args()

    try:
        result = detect_pattern_contour(args.input)
        sys.stdout.write(json.dumps(result))
        sys.stdout.flush()
        return 0
    except Exception as exc:
        err_payload = {
            "status": "failed",
            "error": str(exc),
        }
        sys.stdout.write(json.dumps(err_payload))
        sys.stdout.flush()
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
