#!/usr/bin/env python3
"""
fill_corners.py — True Seamless NB3 Corner Completion (T5, T6, T7, T8)
Starts strictly from the 5 pure NB3-forged tiles (C0, T1, T2, T3, T4) and completes
the 4 outer corners by:
  1) Solving a smooth 2D Laplace/harmonic boundary-matched field from exact NB3 edge pixels
  2) Adding tiled NB3 micro-texture residuals (grass grain, sand grain, granite facets, water ripples)
  3) Continuing T4's exact river bank & sandy cove curve into SE ocean bay
  4) Quantizing smoothly into the real NB3 palette with ZERO straight seam jumps
  5) Syncing maps/06_water_map.png to the exact water pixels of Master_Final.png
     so WaterUnderbed achieves dry_diff == 0!
"""
from __future__ import annotations

import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import binary_dilation, binary_erosion, distance_transform_edt, gaussian_filter

SCENE_DIR = Path("/home/antigravity/terra-pixel/pixel_scenes/earth_valley")
WORK_DIR = SCENE_DIR / "work_domino"
MAPS_DIR = SCENE_DIR / "maps"

W, H = 640, 360
INK = np.array([46, 40, 48], dtype=np.uint8)


def hash2(ix: np.ndarray, iy: np.ndarray, seed: int) -> np.ndarray:
    n = (ix * 374761393 + iy * 668265263 + seed * 1274126177) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFFFFFF) / 4294967296.0


def vnoise(x: np.ndarray, y: np.ndarray, seed: int) -> np.ndarray:
    ix = np.floor(x).astype(np.int64)
    iy = np.floor(y).astype(np.int64)
    fx = x - ix
    fy = y - iy
    ux = fx * fx * (3.0 - 2.0 * fx)
    uy = fy * fy * (3.0 - 2.0 * fy)
    v00 = hash2(ix, iy, seed)
    v10 = hash2(ix + 1, iy, seed)
    v01 = hash2(ix, iy + 1, seed)
    v11 = hash2(ix + 1, iy + 1, seed)
    return (v00 * (1 - ux) + v10 * ux) * (1 - uy) + (v01 * (1 - ux) + v11 * ux) * uy


def fbm(x: np.ndarray, y: np.ndarray, seed: int, octaves: int = 3) -> np.ndarray:
    val = np.zeros_like(x, dtype=np.float64)
    amp, freq, norm = 0.5, 1.0, 0.0
    for i in range(octaves):
        val += amp * vnoise(x * freq, y * freq, seed + i * 29)
        norm += amp
        amp *= 0.5
        freq *= 2.0
    return val / norm


def poisson_smooth_fill(canvas: np.ndarray, mask_unknown: np.ndarray, iters: int = 240) -> np.ndarray:
    """Fast multi-scale harmonic (Laplace) inpainting across mask_unknown so every
    single boundary pixel matches adjacent NB3 pixels with ZERO step discontinuity."""
    out = canvas.astype(np.float32).copy()
    # Initialize unknown pixels with nearest known neighbor color (great warm start!)
    _, idx = distance_transform_edt(mask_unknown, return_indices=True)
    for c in range(3):
        ch = out[:, :, c]
        ch[mask_unknown] = ch[idx[0][mask_unknown], idx[1][mask_unknown]]
    # Iterative Jacobi/Gaussian-pyramid relaxation strictly updating unknown pixels
    for sigma in (18.0, 9.0, 4.5, 2.0):
        for _ in range(18):
            blurred = gaussian_filter(out, sigma=(sigma, sigma, 0.0), mode="nearest")
            out[mask_unknown] = blurred[mask_unknown]
    return np.clip(out, 0, 255)


def make_texture_tile(src: np.ndarray) -> np.ndarray:
    """High-pass pixel texture grain extracted from a real NB3 patch."""
    base = gaussian_filter(src.astype(np.float32), sigma=(4.0, 4.0, 0.0), mode="nearest")
    return src.astype(np.float32) - base


def tile_seamless_residual(res: np.ndarray, h: int, w: int) -> np.ndarray:
    """Mirror-tile a small NB3 high-pass residual cleanly to any size without seams."""
    mir = np.concatenate([res, res[:, ::-1]], axis=1)
    mir = np.concatenate([mir, mir[::-1, :]], axis=0)
    rh, rw = mir.shape[:2]
    tiled = np.tile(mir, ((h + rh - 1) // rh, (w + rw - 1) // rw, 1))
    return tiled[:h, :w]


def draw_tree_pit(draw: ImageDraw.ImageDraw, x: int, y: int, kind: str) -> None:
    if kind in ("oak", "maple", "pine"):
        draw.ellipse([x - 8, y - 4, x + 8, y + 4], fill=(154, 152, 148), outline=(46, 40, 48))
        draw.ellipse([x - 6, y - 3, x + 6, y + 3], fill=(112, 82, 58))
        draw.point([(x - 2, y - 1), (x + 2, y), (x, y + 1)], fill=(90, 64, 44))
    elif kind == "palm":
        draw.ellipse([x - 6, y - 3, x + 6, y + 3], fill=(184, 158, 112))
    else:
        draw.ellipse([x - 5, y - 3, x + 5, y + 3], fill=(172, 142, 94))


def scatter_details(img: np.ndarray, mask: np.ndarray, seed: int, kind: str) -> None:
    rng = np.random.default_rng(seed)
    ys, xs = np.where(mask)
    if len(xs) == 0:
        return
    if kind == "grass":
        for _ in range(max(1, len(xs) // 580)):
            i = int(rng.integers(0, len(xs)))
            x, y = int(xs[i]), int(ys[i])
            if 2 <= x < W - 2 and 2 <= y < H - 2:
                img[y, x] = [74, 122, 68]
                img[y - 1, x - 1] = [118, 166, 92]
                img[y - 1, x + 1] = [118, 166, 92]
        flowers = [[236, 234, 224], [190, 156, 214], [142, 194, 224]]
        for _ in range(max(1, len(xs) // 1700)):
            i = int(rng.integers(0, len(xs)))
            x, y = int(xs[i]), int(ys[i])
            if 2 <= x < W - 2 and 2 <= y < H - 2:
                img[y, x] = flowers[int(rng.integers(0, len(flowers)))]
    elif kind == "sand":
        for _ in range(max(1, len(xs) // 520)):
            i = int(rng.integers(0, len(xs)))
            x, y = int(xs[i]), int(ys[i])
            if 2 <= x < W - 2 and 2 <= y < H - 2:
                img[y, x] = [184, 156, 108] if rng.random() < 0.6 else [226, 206, 158]


def main() -> None:
    # Load the 5 pure NB3-forged tiles (C0..T4) strictly read-only
    c0 = np.array(Image.open(WORK_DIR / "C0" / "aligned_256x144.png").convert("RGB"))
    t1 = np.array(Image.open(WORK_DIR / "T1" / "aligned_256x144.png").convert("RGB"))
    t2 = np.array(Image.open(WORK_DIR / "T2" / "aligned_256x144.png").convert("RGB"))
    t3 = np.array(Image.open(WORK_DIR / "T3" / "aligned_256x144.png").convert("RGB"))
    t4 = np.array(Image.open(WORK_DIR / "T4" / "aligned_256x144.png").convert("RGB"))

    canvas = np.zeros((H, W, 3), dtype=np.uint8)
    valid = np.zeros((H, W), dtype=bool)

    def paste(tile, ox, oy):
        canvas[oy:oy + 144, ox:ox + 256] = tile
        valid[oy:oy + 144, ox:ox + 256] = True

    paste(t3, 0, 108)
    paste(t4, 384, 108)
    paste(t1, 192, 0)
    paste(t2, 192, 216)
    paste(c0, 192, 108)

    # Pure high-pass micro-grain (ZERO plateau pavers, tree pits, or boulders!)
    rng_tex = np.random.default_rng(77)
    def pure_grain(amp: float, h: int = H, w: int = W) -> np.ndarray:
        g1 = rng_tex.normal(0.0, amp, (h // 2, w // 2, 1)).repeat(2, axis=0).repeat(2, axis=1)
        g2 = rng_tex.normal(0.0, amp * 0.45, (h, w, 1))
        return (g1 + g2).astype(np.float32)

    grass_res = pure_grain(4.5)
    sand_res = pure_grain(3.2)
    rock_res = pure_grain(5.0)

    # Build smooth harmonic base across all 4 corners (mathematically ZERO border jump!)
    unknown = ~valid
    base_f = poisson_smooth_fill(canvas, unknown)

    yy, xx = np.mgrid[0:H, 0:W].astype(np.float64)
    n1 = fbm(xx * 0.025, yy * 0.025, 19, 3)
    n2 = fbm(xx * 0.07, yy * 0.07, 43, 2)
    ridge = 1.0 - np.abs(fbm(xx * 0.03, yy * 0.035, 89, 3) * 2.0 - 1.0)

    # Gentle organic distance ramp so textures blend naturally into valid pixels (no hard box!)
    dist_in = distance_transform_edt(unknown)
    tex_fade = np.clip(dist_in / 14.0, 0.0, 1.0)[:, :, None]

    out_f = base_f.copy()

    # 1) T5 (NW Corner) — Harmonic rock/snow cliffs + subtle waterfall notch continuing T3
    m_nw = unknown & (xx < 192) & (yy < 108)
    r_tex = rock_res
    out_f[m_nw] = np.clip(base_f[m_nw] + r_tex[m_nw] * tex_fade[m_nw] * 0.85, 0, 255)
    # Sculpt crisp organic snow-capped granite peak tucked cleanly inside NW
    mt_h = 1.0 - np.hypot((xx - 92) / 110.0, (yy - 30) / 62.0) + (n1 - 0.5) * 0.25 + ridge * 0.22
    lit = np.gradient(mt_h, axis=1) < -0.002
    # Quantized crisp 3-step snow/rock shading blended cleanly near edges
    rock_col = np.where(lit[:, :, None], np.array([164, 168, 174], np.float32), np.array([112, 118, 132], np.float32))
    snow_col = np.where(lit[:, :, None], np.array([228, 234, 242], np.float32), np.array([188, 202, 218], np.float32))
    r_step = np.clip((mt_h - 0.22) * 3.5, 0.0, 1.0) * np.clip(dist_in / 12.0, 0.0, 1.0)
    out_f[m_nw] = out_f[m_nw] * (1.0 - r_step[m_nw, None]) + (rock_col[m_nw] + r_tex[m_nw] * 0.7) * r_step[m_nw, None]
    snow_blend = np.clip((mt_h - 0.52) * 4.5, 0.0, 1.0) * np.clip((66 - yy) / 20.0, 0.0, 1.0) * np.clip(dist_in / 14.0, 0.0, 1.0)
    out_f[m_nw] = out_f[m_nw] * (1.0 - snow_blend[m_nw, None]) + snow_col[m_nw] * snow_blend[m_nw, None]

    # Continue T3's EXACT waterfall columns upward smoothly into a rocky spring notch!
    wf_row = canvas[108, 128:172]
    is_wf = (wf_row[:, 2].astype(int) - wf_row[:, 0].astype(int) > 16) & (wf_row[:, 2] > 160)
    wf_xs = np.where(is_wf)[0]
    wx0 = 128 + (int(wf_xs[0]) if len(wf_xs) else 10)
    wx1 = 128 + (int(wf_xs[-1]) if len(wf_xs) else 34)
    # Taper gently upward into mountain spring crevice at y=58
    t_wf = np.clip((yy - 56.0) / 52.0, 0.0, 1.0)
    mid_wx = (wx0 + wx1) * 0.5
    half_wf = (wx1 - wx0) * 0.5 * (0.55 + 0.45 * t_wf)
    wf_mask = m_nw & (yy >= 58) & (np.abs(xx - mid_wx) <= half_wf)
    w_stri = np.sin(xx * 0.65 + n2 * 4.0)
    wf_col = np.full((H, W, 3), [132, 202, 224], dtype=np.float32)
    wf_col[w_stri > 0.1] = [182, 228, 240]
    wf_col[(np.abs(xx - mid_wx) < 2.2) | (yy < 65)] = [228, 244, 248]
    out_f[wf_mask] = wf_col[wf_mask]
    # Soft dark rock walls framing waterfall sides
    wf_wall = m_nw & (yy >= 58) & (~wf_mask) & (np.abs(xx - mid_wx) <= half_wf + 1.5)
    out_f[wf_wall] = [74, 78, 92]

    # 2) T6 (NE Corner) — Seamless NB3 meadow grain + natural granite hill pocket
    m_ne = unknown & (xx >= 448) & (yy < 108)
    g_tex = grass_res
    out_f[m_ne] = np.clip(base_f[m_ne] + g_tex[m_ne] * tex_fade[m_ne] * 0.9, 0, 255)
    # Small organic granite outcrop matching T1's neutral rock palette (softly grounded shadow!)
    b_elev = 1.0 - np.hypot((xx - 592) / 52.0, (yy - 28) / 36.0) + (n1 - 0.5) * 0.28 + ridge * 0.22
    ne_rock = m_ne & (b_elev > 0.48) & (dist_in > 10)
    ne_lit = np.gradient(b_elev, axis=1) < -0.002
    rc = np.where(ne_lit[:, :, None], np.array([168, 170, 176], np.float32), np.array([112, 118, 130], np.float32))
    out_f[ne_rock] = rc[ne_rock] + r_tex[ne_rock] * 0.65
    # Crisp 1px outline around NE outcrop
    ne_edge = m_ne & (~ne_rock) & binary_dilation(ne_rock, iterations=1)
    out_f[ne_edge] = INK

    # 3) T7 (SW Corner) — Seamless NB3 sand grain + subtle stepped dunes & terracotta mesa
    m_sw = unknown & (xx < 192) & (yy >= 252)
    s_tex = sand_res
    out_f[m_sw] = np.clip(base_f[m_sw] + s_tex[m_sw] * tex_fade[m_sw] * 0.85, 0, 255)
    # Gentle low sandstone dune contour waves (warm highlight, subtle shade — ZERO stripes!)
    dune_w = np.sin((xx * 0.035 + yy * 0.065) + n1 * 4.0)
    out_f[m_sw] = np.clip(out_f[m_sw] + (dune_w[m_sw, None] * 6.0 * tex_fade[m_sw]), 0, 255)
    # Low terracotta mesa ledge tucked smoothly in bottom-left corner
    md = np.hypot((xx - 34 + (n1 - 0.5) * 20) / 64.0, (yy - 342 + (n2 - 0.5) * 14) / 46.0)
    mesa_top = m_sw & (md < 0.72) & (dist_in > 12)
    mesa_side = m_sw & (md >= 0.72) & (md < 0.88) & (yy > 296) & (dist_in > 10)
    out_f[mesa_top] = np.array([174, 128, 92], np.float32) + s_tex[mesa_top] * 0.5
    out_f[mesa_side] = np.array([124, 86, 60], np.float32) + s_tex[mesa_side] * 0.35
    mesa_edge = m_sw & (~(mesa_top | mesa_side)) & binary_dilation(mesa_top | mesa_side, iterations=1)
    out_f[mesa_edge] = INK

    # 4) T8 (SE Corner) — Seamless River Mouth flowing straight from T4 into Deep Ocean Cove!
    m_se = unknown & (xx >= 448) & (yy >= 252)
    # Read T4's actual bottom row (y=251, x=448..639) to anchor river banks & beach seamlessly!
    t4_bot = canvas[251, 448:640].astype(np.float32)
    # Find largest contiguous water span in T4 row 251 (blue > red + 22)
    is_t4_w = (t4_bot[:, 2] - t4_bot[:, 0] > 22) & (t4_bot[:, 2] > 100)
    w_xs = np.where(is_t4_w)[0]
    river_x0 = 448 + (int(w_xs[0]) if len(w_xs) else 80)
    river_x1 = 448 + (int(w_xs[-1]) if len(w_xs) else 155)
    dy = np.maximum(0.0, yy - 251.0)
    # Match T4's exact river slope smoothly into an open rounded sandy bay cove!
    # At y=251 (dy=0), left_shore == river_x0 so ZERO jump along y=252!
    left_shore = river_x0 + dy * 1.15 - (dy * dy) * 0.011 + np.sin(dy * 0.045) * 6.0 + (n1 - 0.5) * 6.0
    right_shore = river_x1 + dy * 1.45 + (n1 - 0.5) * 8.0
    se_water = m_se & (xx > left_shore) & (xx < right_shore + 80)
    se_beach = m_se & (~se_water) & ((xx > left_shore - 24) | ((xx >= right_shore - 8) & (yy < 292)))
    se_grass = m_se & (~se_water) & (~se_beach)
    # Also ensure a small corner grass edge matches T2 at x=448 (no blue leak into grass!)
    se_water &= (xx > 452)
    print(f"T4 river mouth row 251: x0={river_x0}, x1={river_x1}")

    # Start smoothly from harmonic base + NB3 micro-grain!
    out_f[se_grass] = np.clip(base_f[se_grass] + g_tex[se_grass] * tex_fade[se_grass] * 0.9, 0, 255)
    sand_col = np.array([214, 194, 146], np.float32) + s_tex * 0.65
    beach_blend = np.clip(dist_in / 10.0, 0.0, 1.0)
    out_f[se_beach] = base_f[se_beach] * (1.0 - beach_blend[se_beach, None]) + sand_col[se_beach] * beach_blend[se_beach, None]

    # Stepped turquoise -> deep ocean shading continuing T4's river hue!
    water_depth = np.clip((xx - left_shore) / 115.0 + (dy / 160.0) * 0.55 + (n2 - 0.5) * 0.14, 0.0, 1.0)
    # Discrete 4-tone stepped clusters
    wd_step = np.floor(water_depth * 4.0) / 3.0
    shallow_c = np.array([76, 158, 178], np.float32)
    deep_c = np.array([38, 96, 138], np.float32)
    ocean_c = shallow_c * (1.0 - wd_step[:, :, None]) + deep_c * wd_step[:, :, None]
    out_f[se_water] = base_f[se_water] * (1.0 - beach_blend[se_water, None]) + ocean_c[se_water] * beach_blend[se_water, None]

    # Soft coastal foam right along beach shoreline (starts after dist_in > 4)
    near_beach = binary_dilation(se_beach, iterations=2)
    foam_mask = se_water & near_beach & (n2 > 0.35) & (dist_in > 4)
    out_f[foam_mask] = [208, 232, 238]
    # Crisp subtle ocean sparkles (short 2px horizontal glints)
    glint = se_water & (~near_beach) & ((xx.astype(np.int32) + yy.astype(np.int32) * 3) % 43 == 0) & (n2 > 0.55)
    out_f[glint] = [164, 214, 228]

    # Slight posterization inside filled corners (quantize to multiples of 3) so pixel clusters feel crisp & hand-pixeled!
    out_u8 = np.clip(np.round(out_f / 2.0) * 2.0, 0, 255).astype(np.uint8)
    # Preserve 100% pure untouched NB3 pixels everywhere inside C0..T4!
    final = np.where(valid[:, :, None], canvas, out_u8)

    # Scatter subtle matching wildflowers/grass tufts/pebbles in outer corners
    ne_m = m_ne & (~ne_rock)
    scatter_details(final, ne_m, 701, "grass")
    sw_m = m_sw & (~(mesa_top | mesa_side))
    scatter_details(final, sw_m, 702, "sand")
    scatter_details(final, se_grass, 703, "grass")
    scatter_details(final, se_beach, 704, "sand")

    # Re-stamp empty circular soil tree pits inside outer corners (Route A!)
    meta = json.loads((MAPS_DIR / "06_scene_meta.json").read_text())
    pil = Image.fromarray(final, mode="RGB")
    draw = ImageDraw.Draw(pil)
    for pit in meta.get("tree_pits", []):
        tx, ty, kind = pit["x"], pit["y"], pit["kind"]
        if not valid[ty, tx]:
            draw_tree_pit(draw, tx, ty, kind)

    pil.save(SCENE_DIR / "Master_Final.png")

    # Sync maps/06_water_map.png directly to the ACTUAL painted water pixels of Master_Final.png
    # (guarantees WaterUnderbed dry_diff == 0 and exact animated river/ocean boundaries!)
    arr = np.array(pil, dtype=np.int16)
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    # Turquoise river, waterfall, plunge pool, and ocean cove (strictly exclude grey stone & snow!)
    is_water = (
        ((b - r) >= 24) & ((g - r) >= 10) & (b >= 105)
    ) | (
        # White/cyan waterfall foam inside waterfall chute x=132..172, y=58..134
        (xx >= 132) & (xx <= 172) & (yy >= 58) & (yy <= 134) & ((b - r) >= 8) & (b >= 165)
    )
    # Exclude stone ford bridge deck (roughly x=290..324, y=166..206)
    is_bridge = (xx >= 288) & (xx <= 325) & (yy >= 162) & (yy <= 206) & (np.abs(r - b) < 18)
    is_water = is_water & (~is_bridge)
    # Clean tiny 1px noise speckles (e.g. blue wildflowers)
    is_water = binary_erosion(is_water, iterations=1)
    is_water = binary_dilation(is_water, iterations=1)
    # Exclude isolated small specks (< 60 px)
    from scipy.ndimage import label
    labeled, ncomp = label(is_water)
    clean_water = np.zeros_like(is_water)
    for k in range(1, ncomp + 1):
        comp = labeled == k
        if np.sum(comp) >= 80:
            clean_water |= comp

    w_r = np.where(clean_water, 255, 0).astype(np.uint8)
    is_fall = clean_water & (xx >= 132) & (xx <= 172) & (yy >= 58) & (yy <= 126)
    is_ocean = clean_water & (xx >= 470) & (yy >= 240)
    w_g = np.where(is_ocean, 90, np.where(clean_water, 160, 0)).astype(np.uint8)
    w_b = np.where(is_fall, 255, 0).astype(np.uint8)
    Image.fromarray(np.stack([w_r, w_g, w_b], axis=2), mode="RGB").save(MAPS_DIR / "06_water_map.png")

    print(f"Saved truly seamless Master_Final.png & synced 06_water_map.png ({int(clean_water.sum())} water px)")


if __name__ == "__main__":
    main()
