#!/usr/bin/env python3
"""
build_layout.py — Deterministic 30-degree 2:1 Isometric Earth Valley Greybox/Layout
Full-bleed 640x360 canvas (zero dead sky strip) matching nb3-pixel-scene-craft V6.2:
  - NW snow-capped alpine ridge & faceted rock cliffs
  - Mountain spring waterfall plunging into turquoise S-curve river flowing smoothly into SE ocean bay
  - Cool-grey neutral limestone village clearing on the north sunny bank (R-B <= 10)
  - Natural stone ford crossing linking north & south banks
  - Organic arid sandstone / desert dunes terrace in SW
  - Golden sandy beach & shallow turquoise coastal cove in SE
  - Route A empty circular stone-rimmed soil tree pits (canopy_px == 0)
"""
from __future__ import annotations

import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, "/home/antigravity/nb3-pixel-scene-craft/scripts")
from water_25d_utils import encode_walk_sdf, encode_depth_v2

OUT_DIR = Path("/home/antigravity/terra-pixel/pixel_scenes/earth_valley/maps")
OUT_DIR.mkdir(parents=True, exist_ok=True)

W, H = 640, 360


def smoothstep(edge0: float, edge1: float, x: np.ndarray | float) -> np.ndarray | float:
    t = np.clip((x - edge0) / (edge1 - edge0 + 1e-9), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def hash_noise(x: np.ndarray, y: np.ndarray, seed: int) -> np.ndarray:
    ix = np.floor(x).astype(np.int64)
    iy = np.floor(y).astype(np.int64)
    fx = x - ix
    fy = y - iy
    ux = fx * fx * (3.0 - 2.0 * fx)
    uy = fy * fy * (3.0 - 2.0 * fy)

    def h(a, b):
        n = (a * 374761393 + b * 668265263 + seed * 1274126177) & 0xFFFFFFFF
        n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
        return ((n ^ (n >> 16)) & 0xFFFFFFFF) / 4294967296.0

    v00 = h(ix, iy)
    v10 = h(ix + 1, iy)
    v01 = h(ix, iy + 1)
    v11 = h(ix + 1, iy + 1)
    return (v00 * (1 - ux) + v10 * ux) * (1 - uy) + (v01 * (1 - ux) + v11 * ux) * uy


def fbm(x: np.ndarray, y: np.ndarray, seed: int, octaves: int = 4) -> np.ndarray:
    val = np.zeros_like(x, dtype=np.float64)
    amp = 0.5
    freq = 1.0
    norm = 0.0
    for i in range(octaves):
        val += amp * hash_noise(x * freq, y * freq, seed + i * 31)
        norm += amp
        amp *= 0.5
        freq *= 2.0
    return val / norm


def river_center_y(x: np.ndarray) -> np.ndarray:
    t = np.clip((x - 140.0) / 440.0, 0.0, 1.0)
    return 118.0 + t * 195.0 + np.sin(t * math.pi * 1.9 + 0.25) * 26.0


def main() -> None:
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float64)

    n1 = fbm(xx * 0.011, yy * 0.011, 17, 4)
    n2 = fbm(xx * 0.038, yy * 0.038, 53, 3)
    ridge_noise = 1.0 - np.abs(fbm(xx * 0.018, yy * 0.022, 91, 3) * 2.0 - 1.0)

    # Alpine mountain ridge across NW corner (faceted ridgeline)
    dist_mt1 = np.hypot((xx - 122.0) / 145.0, (yy - 68.0) / 96.0)
    dist_mt2 = np.hypot((xx - 260.0) / 135.0, (yy - 40.0) / 80.0)
    dist_mt3 = np.hypot((xx - 20.0) / 120.0, (yy - 110.0) / 100.0)
    mt1 = np.maximum(0.0, 1.0 - dist_mt1 + (n1 - 0.5) * 0.28 + ridge_noise * 0.24) ** 1.3 * 46.0
    mt2 = np.maximum(0.0, 1.0 - dist_mt2 + (n1 - 0.5) * 0.24 + ridge_noise * 0.22) ** 1.35 * 36.0
    mt3 = np.maximum(0.0, 1.0 - dist_mt3 + (n1 - 0.5) * 0.22 + ridge_noise * 0.20) ** 1.35 * 34.0
    elev = np.maximum(np.maximum(mt1, mt2), mt3) + 6.0 + (n1 - 0.5) * 6.0

    # Organic coastal bay & ocean in SE corner
    bay_dist = (xx - 510.0) * 0.78 + (yy - 250.0) * 1.15 + (n1 - 0.5) * 52.0 - np.sin(xx * 0.022) * 14.0
    ocean_mask = bay_dist > 106.0
    shallow_ocean = ocean_mask & (bay_dist < 142.0)
    beach_mask = (bay_dist > 74.0) & (~ocean_mask)

    # Organic arid canyon / desert terrace in SW corner (broken contour via fbm)
    d_warp_x = xx + (n1 - 0.5) * 58.0
    d_warp_y = yy + (n2 - 0.5) * 34.0
    desert_d = np.hypot((d_warp_x - 102.0) / 145.0, (d_warp_y - 305.0) / 88.0)
    desert_mask = (desert_d < 0.98) & (~ocean_mask) & (~beach_mask)
    mesa_mask = (np.hypot((d_warp_x - 68.0) / 68.0, (d_warp_y - 325.0) / 48.0) < 0.85) & desert_mask

    # Highland forest terrace, granite cliffs, snow caps
    highland_mask = (elev > 14.0) & (elev <= 24.5) & (~ocean_mask)
    rock_mask = (elev > 24.5) & (elev <= 35.5) & (~ocean_mask)
    snow_mask = (elev > 35.5) & (~ocean_mask)

    # Winding turquoise river from waterfall spring to ocean bay (extends past bay so seamless!)
    ry = river_center_y(xx)
    t_riv = np.clip((xx - 140.0) / 440.0, 0.0, 1.0)
    riv_half_w = 8.0 + t_riv * 19.0 + (n2 - 0.5) * 4.5
    # River mouth fans wide into the bay
    riv_half_w += smoothstep(0.68, 1.0, t_riv) * 28.0
    river_mask = (xx >= 146.0) & (xx <= 639.0) & (np.abs(yy - ry) < riv_half_w)
    pool_mask = np.hypot((xx - 156.0) / 24.0, (yy - 122.0) / 13.0) < 1.0
    fall_mask = (xx >= 140.0) & (xx <= 162.0) & (yy >= 82.0) & (yy <= 122.0)

    # Natural cool-grey stone ford crossing around x=306
    ford_y = float(river_center_y(np.array([306.0]))[0])
    ford_mask = (np.abs(xx - 306.0) < 14.0) & (np.abs(yy - ford_y) < 18.0)
    water_mask = (ocean_mask | river_mask | pool_mask | fall_mask) & (~ford_mask)

    # Clean cool-grey limestone village clearing strictly on the sunny NORTH/EAST bank of the river!
    cx, cy = 412.0, 134.0
    pu = (xx - cx) * 0.62 + (yy - cy) * 1.18
    pv = (xx - cx) * 0.62 - (yy - cy) * 1.18
    plateau_mask = (np.abs(pu) < 62.0) & (np.abs(pv) < 52.0) & (~water_mask) & (~rock_mask) & (~snow_mask)

    # Narrow dirt/stone footpath hint connecting ford (306,ford_y) -> village clearing (412,134)
    path_dist = np.abs((yy - ford_y) * (cx - 306.0) - (xx - 306.0) * (cy - ford_y)) / math.hypot(cx - 306.0, cy - ford_y)
    path_mask = (path_dist < 7.5) & (xx >= 296.0) & (xx <= 415.0) & (~water_mask) & (~plateau_mask)

    # Riverbank sand/pebble edge
    river_bank = (xx >= 138.0) & (xx <= 639.0) & (np.abs(yy - ry) < riv_half_w + 5.5) & (~water_mask) & (~ford_mask) & (~rock_mask) & (~plateau_mask)

    # Jagged highland stone ridge on the far NE hill
    ne_elev = np.maximum(0.0, 1.0 - np.hypot((xx - 575.0) / 72.0, (yy - 68.0) / 52.0) + (n1 - 0.5) * 0.45 + ridge_noise * 0.3)
    ne_rock = ne_elev > 0.42
    elev = np.maximum(elev, ne_elev * 28.0)

    # Paint crisp morning-daylight 3-tone stepped palette (neutral cool-grey ground!)
    rgb = np.zeros((H, W, 3), dtype=np.float64)
    m_band = np.where(n2 > 0.60, 1.0, np.where(n2 < 0.36, -1.0, 0.0))

    # Temperate meadow greens
    rgb[:, :, 0] = 104 + m_band * 11
    rgb[:, :, 1] = 152 + m_band * 13
    rgb[:, :, 2] = 90 + m_band * 8

    # Highland forest moss
    rgb[highland_mask, 0] = 78 + m_band[highland_mask] * 10
    rgb[highland_mask, 1] = 124 + m_band[highland_mask] * 12
    rgb[highland_mask, 2] = 80 + m_band[highland_mask] * 8

    # Arid desert sandstone & terracotta mesa
    d_band = np.where(n2 > 0.58, 1.0, np.where(n2 < 0.38, -1.0, 0.0))
    rgb[desert_mask, 0] = 206 + d_band[desert_mask] * 10
    rgb[desert_mask, 1] = 178 + d_band[desert_mask] * 9
    rgb[desert_mask, 2] = 126 + d_band[desert_mask] * 8
    rgb[mesa_mask] = [176, 128, 92]

    # Cool-grey rock slopes & NE hill boulders
    slope_x = np.gradient(elev, axis=1)
    lit_rock = slope_x < -0.05
    all_rock = rock_mask | ne_rock
    rgb[all_rock] = [132, 134, 142]
    rgb[all_rock & lit_rock] = [164, 166, 170]
    rgb[all_rock & (~lit_rock)] = [98, 104, 118]

    # Snow-capped peaks
    rgb[snow_mask] = [234, 238, 244]
    rgb[snow_mask & (~lit_rock)] = [194, 208, 224]

    # Beach sand & riverbanks
    rgb[beach_mask] = [218, 198, 150]
    rgb[river_bank] = [184, 176, 148]

    # Neutral cool-grey limestone village plateau & footpath (R-B <= 10!)
    rgb[plateau_mask] = [178, 176, 172]
    rgb[path_mask] = [166, 166, 163]
    rgb[ford_mask] = [170, 174, 176]

    # Subtle 2:1 isometric paving hint on village clearing
    iso_g1 = ((xx + 2 * yy) % 24) < 1.0
    iso_g2 = ((xx - 2 * yy) % 24) < 1.0
    rgb[plateau_mask & (iso_g1 | iso_g2)] = [154, 156, 158]

    # Turquoise river, plunge pool, shallow cove, deep ocean
    rgb[ocean_mask] = [40, 102, 144]
    rgb[shallow_ocean] = [64, 146, 172]
    rgb[river_mask & (~ford_mask) | pool_mask] = [60, 148, 168]
    rgb[fall_mask] = [188, 230, 240]

    # Crisp shoreline & waterfall foam lines (skip river mouth inside ocean bay)
    shore_foam = ((ocean_mask & (bay_dist < 112.0) & (~river_mask)) | ((river_mask | pool_mask) & (np.abs(yy - ry) > riv_half_w - 2.2) & (~ocean_mask) & (~ford_mask)))
    rgb[shore_foam] = [214, 236, 240]

    # Route A: empty circular stone-rimmed soil tree pits (zero baked canopies!)
    tree_pits = [
        (78, 192, "oak"), (126, 212, "oak"), (204, 196, "oak"), (236, 238, "oak"),
        (288, 278, "oak"), (336, 304, "oak"), (386, 286, "oak"), (424, 256, "oak"),
        (338, 96, "oak"), (488, 128, "oak"), (516, 158, "oak"), (466, 196, "maple"),
        (536, 118, "pine"), (286, 86, "pine"), (342, 62, "pine"), (398, 56, "pine"),
        (456, 62, "pine"), (204, 118, "pine"), (68, 146, "pine"),
        (96, 274, "cactus"), (144, 316, "cactus"), (188, 284, "cactus"),
        (486, 294, "palm"), (528, 224, "palm"), (566, 186, "palm"),
    ]
    img = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8), mode="RGB")
    draw = ImageDraw.Draw(img)
    for tx, ty, kind in tree_pits:
        if 12 <= tx < W - 12 and 12 <= ty < H - 12 and not water_mask[ty, tx]:
            if kind in ("oak", "maple", "pine"):
                draw.ellipse([tx - 8, ty - 4, tx + 8, ty + 4], fill=(156, 154, 150), outline=(38, 30, 36))
                draw.ellipse([tx - 6, ty - 3, tx + 6, ty + 3], fill=(112, 82, 58))
            elif kind == "palm":
                draw.ellipse([tx - 6, ty - 3, tx + 6, ty + 3], fill=(184, 158, 112))
            else:
                draw.ellipse([tx - 5, ty - 3, tx + 5, ty + 3], fill=(172, 142, 94))

    # V6.2 auxiliary maps
    hard_mask = ((all_rock | snow_mask | fall_mask | plateau_mask | ford_mask).astype(np.uint8) * 255)
    water_r = np.where(water_mask, 255, 0).astype(np.uint8)
    water_g = np.where(river_mask | pool_mask, 160, np.where(ocean_mask, 90, 0)).astype(np.uint8)
    water_b = np.where(fall_mask | shore_foam, 255, 0).astype(np.uint8)
    water_map = np.stack([water_r, water_g, water_b], axis=2)

    walkable = (~water_mask) & (~snow_mask) & (elev <= 27.5)
    surface_id = np.full((H, W), 160, dtype=np.uint8)
    surface_id[plateau_mask] = 200  # cool-grey stone
    surface_id[ford_mask] = 120     # stone ford
    surface_id[beach_mask | desert_mask] = 80  # sand
    surface_id[water_mask] = 240    # water
    walk_nav = encode_walk_sdf(walkable, np.clip(elev, 0, 60), surface_id)

    occluder_mask = rock_mask | snow_mask
    depth_d = np.where(occluder_mask, np.clip(yy + 8, 0, 65535), 0)
    depth16 = encode_depth_v2(occluder_mask, depth_d, np.zeros((H, W), dtype=np.uint8))

    img.save(OUT_DIR / "01_color.png")
    img.resize((1344, 756), Image.Resampling.NEAREST).save(OUT_DIR / "01_color_1344x756.png")
    Image.fromarray(hard_mask, mode="L").save(OUT_DIR / "02_hard_mask.png")
    Image.fromarray(water_map, mode="RGB").save(OUT_DIR / "06_water_map.png")
    Image.fromarray(walk_nav, mode="RGB").save(OUT_DIR / "05_walk_nav.png")
    Image.fromarray(depth16, mode="RGBA").save(OUT_DIR / "05_depth16.png")

    meta = {
        "scene_id": "earth_valley",
        "logical_size": [W, H],
        "camera": {"azimuth_deg": 45.0, "elevation_deg": 30.0, "iso_ratio": 2.0, "ortho_px_per_m": 32.0},
        "route": "Route A (No-Tree Greybox + 1:1 2.5D Tree Sprites)",
        "tree_pits": [{"x": x, "y": y, "kind": k} for x, y, k in tree_pits if not water_mask[y, x]],
        "village_center": {"x": 412, "y": 134},
        "build_plots": [
            {"x": 412, "y": 134, "role": "campfire"},
            {"x": 382, "y": 122, "role": "hut"},
            {"x": 442, "y": 124, "role": "hut"},
            {"x": 454, "y": 152, "role": "farm"},
            {"x": 388, "y": 156, "role": "farm"},
            {"x": 424, "y": 106, "role": "storage"},
            {"x": 356, "y": 146, "role": "mill"},
            {"x": 472, "y": 146, "role": "market"},
            {"x": 476, "y": 248, "role": "dock"},
            {"x": 258, "y": 128, "role": "mine"},
            {"x": 306, "y": int(ford_y), "role": "bridge"},
            {"x": 524, "y": 258, "role": "lighthouse"},
        ],
        "river_ford": {"x": 306, "y": int(ford_y)},
        "spring_origin": {"x": 150, "y": 88},
        "ocean_bay": {"x": 565, "y": 295},
        "desert_center": {"x": 108, "y": 295},
        "mountain_peak": {"x": 122, "y": 62},
    }
    (OUT_DIR / "06_scene_meta.json").write_text(json.dumps(meta, indent=2))
    print(f"Wrote polished V6.2 Earth Valley layout maps to {OUT_DIR}")


if __name__ == "__main__":
    main()
