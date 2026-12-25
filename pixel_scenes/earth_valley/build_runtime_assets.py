#!/usr/bin/env python3
"""
build_runtime_assets.py — Compile crisp 1:1 hand-pixeled 2.5D sprites (matching NB3
palette & unified 1px #241d22 / #19321f outlines, alpha in {0, 255}) and export the
synced V6.2 Terra Pixel runtime assets into /home/antigravity/terra-pixel/assets/.
"""
from __future__ import annotations

import json
import shutil
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, "/home/antigravity/nb3-pixel-scene-craft/scripts")
from water_25d_utils import encode_walk_sdf

SCENE_DIR = Path("/home/antigravity/terra-pixel/pixel_scenes/earth_valley")
MAPS_DIR = SCENE_DIR / "maps"
ASSETS_DIR = Path("/home/antigravity/terra-pixel/assets")
ASSETS_DIR.mkdir(parents=True, exist_ok=True)

INK_ARCH = (36, 29, 34, 255)   # #241d22 unified structural ink
INK_LEAF = (25, 50, 31, 255)   # #19321f dark-forest botanical ink
INK_WARM = (52, 34, 26, 255)   # warm wood outline
CLEAR = (0, 0, 0, 0)


def apply_outline(img: Image.Image, ink: tuple[int, int, int, int] = INK_ARCH) -> Image.Image:
    """Add crisp 1px 4-connected outline strictly on transparent boundary pixels."""
    arr = np.array(img, dtype=np.uint8)
    alpha = arr[:, :, 3] > 128
    padded = np.pad(alpha, 1, mode="constant", constant_values=False)
    neigh = padded[:-2, 1:-1] | padded[2:, 1:-1] | padded[1:-1, :-2] | padded[1:-1, 2:]
    edge = neigh & (~alpha)
    arr[edge] = ink
    arr[:, :, 3] = np.where(arr[:, :, 3] > 128, 255, 0)
    return Image.fromarray(arr, mode="RGBA")


def px_ellipse(draw: ImageDraw.ImageDraw, box, fill):
    draw.ellipse(box, fill=fill)


def make_oak(maple: bool = False) -> Image.Image:
    im = Image.new("RGBA", (36, 44), CLEAR)
    d = ImageDraw.Draw(im)
    # Trunk & roots
    d.polygon([(15, 40), (16, 27), (20, 27), (21, 40)], fill=(116, 78, 52, 255))
    d.rectangle([16, 28, 17, 39], fill=(142, 98, 66, 255))
    d.point([(14, 40), (22, 40), (15, 39), (21, 39)], fill=(90, 58, 38, 255))
    # Layered 4-band flat leaf clusters
    if maple:
        p = [(134, 46, 36, 255), (176, 68, 42, 255), (214, 108, 48, 255), (238, 158, 68, 255)]
        ink = (48, 24, 24, 255)
    else:
        p = [(38, 86, 48, 255), (58, 118, 58, 255), (86, 152, 72, 255), (132, 186, 94, 255)]
        ink = INK_LEAF
    blobs = [
        (5, 16, 20, 29, p[0]), (14, 16, 31, 30, p[0]), (8, 9, 27, 25, p[0]),
        (6, 15, 19, 26, p[1]), (14, 15, 29, 27, p[1]), (9, 8, 26, 22, p[1]),
        (8, 10, 21, 20, p[2]), (14, 8, 25, 19, p[2]), (11, 5, 23, 14, p[2]),
        (10, 7, 17, 12, p[3]), (16, 6, 21, 11, p[3]),
    ]
    for x0, y0, x1, y1, col in blobs:
        d.ellipse([x0, y0, x1, y1], fill=col)
    return apply_outline(im, ink)


def make_pine() -> Image.Image:
    im = Image.new("RGBA", (30, 46), CLEAR)
    d = ImageDraw.Draw(im)
    d.rectangle([13, 35, 16, 43], fill=(108, 72, 48, 255))
    d.point([(13, 36), (13, 38), (13, 40)], fill=(134, 92, 62, 255))
    tiers = [
        (36, 12, 26, (34, 74, 54, 255), (48, 102, 68, 255), (72, 134, 84, 255)),
        (29, 10, 19, (34, 74, 54, 255), (52, 108, 72, 255), (78, 142, 88, 255)),
        (22, 8, 12, (36, 78, 56, 255), (56, 116, 76, 255), (90, 154, 96, 255)),
        (14, 5, 4, (44, 92, 64, 255), (68, 132, 82, 255), (112, 172, 108, 255)),
    ]
    for y_bot, hw, y_top, c0, c1, c2 in tiers:
        d.polygon([(15 - hw, y_bot), (15, y_top), (15 + hw, y_bot)], fill=c0)
        d.polygon([(15 - hw + 2, y_bot - 1), (15, y_top), (15 + hw - 4, y_bot - 2)], fill=c1)
        d.polygon([(15 - hw + 4, y_bot - 3), (15, y_top + 1), (15 - 1, y_bot - 4)], fill=c2)
    # Subtle snow highlight flecks on peak tip? Keep lush green for valley; snow added dynamically in winter!
    return apply_outline(im, INK_LEAF)


def make_palm() -> Image.Image:
    im = Image.new("RGBA", (36, 46), CLEAR)
    d = ImageDraw.Draw(im)
    # Curved segmented trunk
    pts = [(16, 42), (17, 37), (18, 32), (18, 27), (17, 22), (16, 17)]
    for i, (px, py) in enumerate(pts):
        d.rectangle([px - 1, py - 3, px + 2, py + 2], fill=(142, 104, 68, 255))
        d.line([(px - 1, py), (px + 2, py)], fill=(112, 78, 48, 255))
        d.point([(px - 1, py - 2)], fill=(168, 128, 86, 255))
    # Coconuts
    d.ellipse([13, 16, 16, 19], fill=(112, 76, 42, 255))
    d.ellipse([16, 16, 19, 19], fill=(98, 66, 38, 255))
    # Arching fronds
    fronds = [
        [(16, 14), (9, 10), (3, 15), (9, 13)],
        [(16, 14), (10, 5), (5, 7), (11, 9)],
        [(16, 14), (22, 6), (29, 9), (22, 10)],
        [(16, 14), (25, 11), (32, 17), (24, 15)],
        [(16, 14), (20, 17), (26, 25), (19, 20)],
        [(16, 14), (12, 18), (6, 26), (13, 21)],
    ]
    for i, poly in enumerate(fronds):
        col = (68, 138, 64, 255) if i % 2 == 0 else (98, 168, 76, 255)
        d.polygon(poly, fill=col)
    d.point([(15, 12), (16, 12), (17, 13)], fill=(138, 196, 98, 255))
    return apply_outline(im, INK_LEAF)


def make_cactus() -> Image.Image:
    im = Image.new("RGBA", (22, 32), CLEAR)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([8, 6, 13, 29], radius=2, fill=(68, 138, 74, 255))
    d.rounded_rectangle([3, 13, 8, 17], radius=1, fill=(68, 138, 74, 255))
    d.rounded_rectangle([3, 9, 6, 17], radius=1, fill=(68, 138, 74, 255))
    d.rounded_rectangle([13, 16, 18, 20], radius=1, fill=(54, 116, 62, 255))
    d.rounded_rectangle([15, 11, 18, 20], radius=1, fill=(54, 116, 62, 255))
    # Sunlit ribs
    d.line([(9, 7), (9, 28)], fill=(104, 172, 92, 255))
    d.line([(12, 7), (12, 28)], fill=(46, 98, 54, 255))
    # Tiny desert flower
    d.point([(10, 5), (11, 5)], fill=(238, 196, 92, 255))
    return apply_outline(im, INK_LEAF)


def make_berry_bush() -> Image.Image:
    im = Image.new("RGBA", (20, 18), CLEAR)
    d = ImageDraw.Draw(im)
    d.ellipse([2, 6, 17, 16], fill=(42, 92, 48, 255))
    d.ellipse([3, 4, 14, 13], fill=(64, 128, 62, 255))
    d.ellipse([7, 3, 17, 12], fill=(78, 144, 70, 255))
    d.ellipse([6, 4, 11, 8], fill=(118, 176, 88, 255))
    for bx, by in [(6, 10), (10, 7), (13, 11), (8, 12)]:
        d.point([(bx, by), (bx + 1, by)], fill=(214, 58, 64, 255))
    return apply_outline(im, INK_LEAF)


def make_boulder(with_ore: bool = False) -> Image.Image:
    im = Image.new("RGBA", (24, 20), CLEAR)
    d = ImageDraw.Draw(im)
    d.polygon([(3, 15), (6, 7), (13, 4), (19, 8), (21, 15), (14, 17), (7, 17)], fill=(122, 126, 136, 255))
    d.polygon([(6, 7), (13, 4), (14, 11), (4, 14)], fill=(168, 172, 178, 255))
    d.polygon([(13, 4), (19, 8), (21, 15), (14, 11)], fill=(96, 102, 114, 255))
    if with_ore:
        for ox, oy in [(8, 9), (10, 12), (16, 11)]:
            d.rectangle([ox, oy, ox + 1, oy + 1], fill=(228, 178, 72, 255))
    return apply_outline(im, INK_ARCH)


def make_human(tunic: tuple[int, int, int], hair: tuple[int, int, int], step: int = 0) -> Image.Image:
    im = Image.new("RGBA", (14, 20), CLEAR)
    d = ImageDraw.Draw(im)
    # Boots/legs alternating for crisp walk bob
    dy = 0 if step == 0 else -1
    if step == 0:
        d.rectangle([4, 15, 5, 17], fill=(78, 54, 40, 255))
        d.rectangle([8, 15, 9, 17], fill=(78, 54, 40, 255))
    else:
        d.rectangle([3, 14, 5, 16], fill=(78, 54, 40, 255))
        d.rectangle([8, 16, 10, 18], fill=(78, 54, 40, 255))
    # Tunic torso
    d.rectangle([4, 9 + dy, 9, 15 + dy], fill=tunic + (255,))
    shade = tuple(max(0, c - 36) for c in tunic) + (255,)
    d.line([(8, 9 + dy), (8, 15 + dy)], fill=shade)
    d.line([(9, 9 + dy), (9, 15 + dy)], fill=shade)
    # Belt
    d.line([(4, 13 + dy), (9, 13 + dy)], fill=(92, 62, 38, 255))
    # Head
    d.rectangle([4, 3 + dy, 9, 8 + dy], fill=(234, 194, 158, 255))
    # Hair cap
    d.rectangle([4, 2 + dy, 9, 4 + dy], fill=hair + (255,))
    d.point([(4, 5 + dy)], fill=hair + (255,))
    # Eyes
    d.point([(5, 6 + dy), (8, 6 + dy)], fill=(42, 32, 36, 255))
    return apply_outline(im, INK_ARCH)


def make_animal(kind: str) -> Image.Image:
    if kind == "deer":
        im = Image.new("RGBA", (22, 22), CLEAR)
        d = ImageDraw.Draw(im)
        # Legs
        d.line([(6, 14), (6, 19)], fill=(122, 84, 54, 255))
        d.line([(8, 14), (8, 19)], fill=(104, 68, 44, 255))
        d.line([(13, 14), (13, 19)], fill=(122, 84, 54, 255))
        d.line([(15, 14), (15, 19)], fill=(104, 68, 44, 255))
        # Body
        d.rounded_rectangle([5, 9, 16, 15], radius=2, fill=(168, 118, 72, 255))
        d.line([(6, 10), (15, 10)], fill=(196, 148, 94, 255))
        d.point([(4, 10), (4, 11)], fill=(236, 228, 212, 255))  # white tail
        # Neck & head
        d.rectangle([14, 5, 17, 10], fill=(168, 118, 72, 255))
        d.rectangle([15, 4, 20, 7], fill=(184, 134, 84, 255))
        d.point([(19, 5)], fill=(36, 29, 34, 255))  # eye
        # Antlers
        d.line([(16, 3), (15, 1)], fill=(214, 196, 162, 255))
        d.line([(18, 3), (19, 1)], fill=(214, 196, 162, 255))
        return apply_outline(im, INK_ARCH)
    if kind == "sheep":
        im = Image.new("RGBA", (18, 15), CLEAR)
        d = ImageDraw.Draw(im)
        d.line([(5, 10), (5, 13)], fill=(62, 54, 52, 255))
        d.line([(11, 10), (11, 13)], fill=(62, 54, 52, 255))
        d.ellipse([3, 3, 13, 11], fill=(234, 232, 224, 255))
        d.ellipse([4, 4, 11, 8], fill=(246, 244, 238, 255))
        d.rectangle([12, 5, 16, 9], fill=(74, 66, 62, 255))
        d.point([(14, 6)], fill=(240, 238, 230, 255))
        return apply_outline(im, INK_ARCH)
    if kind == "rabbit":
        im = Image.new("RGBA", (12, 12), CLEAR)
        d = ImageDraw.Draw(im)
        d.ellipse([3, 5, 9, 10], fill=(214, 196, 174, 255))
        d.point([(2, 7)], fill=(244, 240, 232, 255))
        d.rectangle([7, 3, 10, 6], fill=(224, 208, 188, 255))
        d.line([(8, 1), (8, 3)], fill=(214, 196, 174, 255))
        d.line([(9, 2), (9, 3)], fill=(234, 184, 184, 255))
        d.point([(9, 4)], fill=(42, 32, 36, 255))
        return apply_outline(im, INK_ARCH)
    if kind == "wolf":
        im = Image.new("RGBA", (20, 16), CLEAR)
        d = ImageDraw.Draw(im)
        d.line([(5, 11), (5, 14)], fill=(78, 82, 94, 255))
        d.line([(13, 11), (13, 14)], fill=(78, 82, 94, 255))
        d.rounded_rectangle([4, 6, 15, 11], radius=2, fill=(116, 120, 134, 255))
        d.line([(1, 7), (4, 8)], fill=(96, 100, 114, 255))
        d.rectangle([13, 4, 18, 8], fill=(134, 138, 152, 255))
        d.point([(14, 3), (16, 3)], fill=(96, 100, 114, 255))
        d.point([(17, 5)], fill=(236, 196, 86, 255))
        return apply_outline(im, INK_ARCH)
    # bird
    im = Image.new("RGBA", (12, 10), CLEAR)
    d = ImageDraw.Draw(im)
    d.line([(2, 5), (5, 3), (6, 5), (9, 3), (10, 5)], fill=(236, 238, 244, 255))
    d.point([(5, 4), (6, 4)], fill=(196, 208, 224, 255))
    return apply_outline(im, INK_ARCH)


def make_building(kind: str) -> Image.Image:
    if kind == "campfire":
        im = Image.new("RGBA", (22, 20), CLEAR)
        d = ImageDraw.Draw(im)
        # Stone ring
        d.ellipse([3, 10, 18, 17], fill=(136, 138, 144, 255))
        d.ellipse([5, 11, 16, 16], fill=(82, 58, 46, 255))
        # Logs
        d.line([(6, 14), (15, 12)], fill=(124, 82, 52, 255), width=2)
        d.line([(6, 12), (15, 14)], fill=(104, 68, 42, 255), width=2)
        # Flame
        d.polygon([(8, 13), (11, 4), (14, 13)], fill=(228, 112, 46, 255))
        d.polygon([(9, 13), (11, 7), (13, 13)], fill=(246, 198, 72, 255))
        return apply_outline(im, INK_ARCH)
    if kind == "tent":
        im = Image.new("RGBA", (32, 28), CLEAR)
        d = ImageDraw.Draw(im)
        d.polygon([(4, 23), (16, 5), (28, 23), (16, 25)], fill=(198, 168, 124, 255))
        d.polygon([(16, 5), (28, 23), (16, 25)], fill=(166, 134, 94, 255))
        d.polygon([(12, 24), (16, 14), (20, 24)], fill=(64, 48, 40, 255))
        d.line([(16, 4), (16, 24)], fill=(116, 82, 52, 255))
        return apply_outline(im, INK_ARCH)
    if kind == "hut":
        im = Image.new("RGBA", (42, 40), CLEAR)
        d = ImageDraw.Draw(im)
        # 2:1 isometric timber hut walls
        d.polygon([(6, 26), (20, 34), (20, 20), (6, 13)], fill=(184, 142, 98, 255))
        d.polygon([(20, 34), (35, 26), (35, 13), (20, 20)], fill=(146, 108, 74, 255))
        # Door & window
        d.polygon([(11, 28), (15, 31), (15, 23), (11, 21)], fill=(86, 58, 40, 255))
        d.polygon([(26, 25), (30, 23), (30, 19), (26, 21)], fill=(238, 208, 128, 255))
        # Sloped thatch/shingle roof
        d.polygon([(3, 14), (20, 3), (38, 14), (20, 22)], fill=(184, 128, 72, 255))
        d.polygon([(20, 3), (38, 14), (20, 22)], fill=(148, 96, 54, 255))
        d.line([(20, 3), (20, 22)], fill=(112, 72, 42, 255))
        return apply_outline(im, INK_ARCH)
    if kind == "cottage":
        im = Image.new("RGBA", (48, 48), CLEAR)
        d = ImageDraw.Draw(im)
        # Cool-grey stone walls matching NB3 plateau
        d.polygon([(7, 32), (24, 41), (24, 24), (7, 15)], fill=(204, 202, 196, 255))
        d.polygon([(24, 41), (41, 32), (41, 15), (24, 24)], fill=(162, 162, 164, 255))
        # Timber trim & door
        d.polygon([(13, 35), (18, 38), (18, 28), (13, 25)], fill=(116, 76, 48, 255))
        d.polygon([(29, 31), (34, 28), (34, 23), (29, 26)], fill=(242, 214, 134, 255))
        d.line([(7, 32), (24, 41)], fill=(120, 122, 128, 255))
        # Terracotta pitched roof
        d.polygon([(3, 17), (24, 4), (45, 17), (24, 27)], fill=(196, 98, 72, 255))
        d.polygon([(24, 4), (45, 17), (24, 27)], fill=(154, 72, 54, 255))
        # Chimney
        d.rectangle([31, 4, 36, 12], fill=(142, 138, 136, 255))
        d.rectangle([30, 3, 37, 5], fill=(176, 172, 168, 255))
        return apply_outline(im, INK_ARCH)
    if kind == "windmill":
        im = Image.new("RGBA", (46, 58), CLEAR)
        d = ImageDraw.Draw(im)
        # Tapered stone tower
        d.polygon([(12, 48), (23, 53), (23, 20), (15, 17)], fill=(208, 204, 196, 255))
        d.polygon([(23, 53), (34, 48), (31, 17), (23, 20)], fill=(166, 164, 164, 255))
        # Conical wooden roof
        d.polygon([(13, 19), (23, 6), (33, 19), (23, 23)], fill=(146, 86, 58, 255))
        d.polygon([(23, 6), (33, 19), (23, 23)], fill=(116, 66, 44, 255))
        # Hub & door
        d.polygon([(20, 51), (24, 52), (24, 43), (20, 42)], fill=(96, 64, 40, 255))
        d.ellipse([20, 17, 26, 23], fill=(112, 78, 52, 255))
        return apply_outline(im, INK_ARCH)
    if kind == "market":
        im = Image.new("RGBA", (50, 44), CLEAR)
        d = ImageDraw.Draw(im)
        # Timber stall base
        d.polygon([(6, 30), (25, 40), (44, 30), (25, 21)], fill=(174, 168, 158, 255))
        d.polygon([(8, 28), (25, 37), (25, 24), (8, 16)], fill=(196, 158, 108, 255))
        d.polygon([(25, 37), (42, 28), (42, 16), (25, 24)], fill=(154, 118, 78, 255))
        # Striped teal-jade & cream awning (heritage craft palette!)
        for i in range(4):
            c = (46, 138, 132, 255) if i % 2 == 0 else (238, 232, 214, 255)
            x0 = 4 + i * 10
            d.polygon([(x0, 16 - i * 2 + 4), (x0 + 10, 14 - i * 2 + 4), (x0 + 14, 22 - i * 1), (x0 + 4, 24 - i * 1)], fill=c)
        return apply_outline(im, INK_ARCH)
    if kind == "lighthouse":
        im = Image.new("RGBA", (36, 62), CLEAR)
        d = ImageDraw.Draw(im)
        # Classic red-white striped coastal tower
        bands = [(232, 232, 228, 255), (196, 72, 62, 255)]
        for i in range(5):
            y0 = 52 - i * 7
            y1 = y0 - 7
            hw = 10 - i * 0.9
            d.rectangle([18 - hw, y1, 18 + hw, y0], fill=bands[i % 2])
            d.rectangle([18, y1, 18 + hw, y0], fill=tuple(max(0, c - 34) for c in bands[i % 2][:3]) + (255,))
        # Lantern room & dome
        d.rectangle([12, 11, 24, 18], fill=(246, 228, 146, 255))
        d.polygon([(11, 11), (18, 4), (25, 11)], fill=(64, 78, 92, 255))
        d.line([(10, 18), (26, 18)], fill=(64, 78, 92, 255), width=2)
        return apply_outline(im, INK_ARCH)
    if kind == "solar_house":
        im = Image.new("RGBA", (48, 46), CLEAR)
        d = ImageDraw.Draw(im)
        # Clean modern Era 5 white/glass house with blue solar roof!
        d.polygon([(7, 30), (24, 39), (24, 22), (7, 14)], fill=(234, 236, 240, 255))
        d.polygon([(24, 39), (41, 30), (41, 14), (24, 22)], fill=(196, 204, 214, 255))
        d.polygon([(12, 32), (18, 35), (18, 26), (12, 23)], fill=(86, 152, 184, 255))
        d.polygon([(28, 29), (36, 25), (36, 20), (28, 24)], fill=(122, 194, 224, 255))
        d.polygon([(4, 15), (24, 5), (44, 15), (24, 25)], fill=(48, 86, 134, 255))
        d.line([(12, 11), (32, 21)], fill=(92, 146, 196, 255))
        d.line([(20, 7), (38, 17)], fill=(92, 146, 196, 255))
        return apply_outline(im, INK_ARCH)
    if kind == "dock":
        im = Image.new("RGBA", (44, 28), CLEAR)
        d = ImageDraw.Draw(im)
        for px, py in [(8, 14), (16, 19), (28, 19), (36, 14)]:
            d.rectangle([px - 1, py, px + 1, py + 7], fill=(92, 64, 42, 255))
        d.polygon([(4, 14), (22, 24), (40, 14), (22, 5)], fill=(166, 124, 82, 255))
        for i in range(4):
            d.line([(8 + i * 4, 12 + i * 2), (24 + i * 4, 4 + i * 2)], fill=(124, 88, 56, 255))
        return apply_outline(im, INK_ARCH)
    if kind == "boat":
        im = Image.new("RGBA", (28, 22), CLEAR)
        d = ImageDraw.Draw(im)
        d.polygon([(3, 14), (25, 14), (21, 19), (7, 19)], fill=(142, 94, 58, 255))
        d.line([(14, 14), (14, 2)], fill=(104, 70, 44, 255))
        d.polygon([(14, 3), (23, 12), (14, 12)], fill=(242, 236, 220, 255))
        return apply_outline(im, INK_ARCH)
    # farm plot
    im = Image.new("RGBA", (38, 22), CLEAR)
    d = ImageDraw.Draw(im)
    d.polygon([(2, 11), (19, 2), (36, 11), (19, 20)], fill=(126, 86, 56, 255))
    for i in range(4):
        d.line([(8 + i * 4, 14 - i * 2), (22 + i * 4, 20 - i * 2)], fill=(96, 64, 40, 255))
        d.point([(12 + i * 4, 12 - i * 2), (16 + i * 4, 10 - i * 2), (20 + i * 4, 8 - i * 2)], fill=(224, 192, 82, 255))
    return apply_outline(im, INK_WARM)


def main() -> None:
    # 1. Copy verified V6.2 Master, Water Map, Scene Meta & Walk Nav into /assets/
    shutil.copy2(SCENE_DIR / "Master_Final.png", ASSETS_DIR / "earth_master.png")
    shutil.copy2(MAPS_DIR / "06_water_map.png", ASSETS_DIR / "earth_water_mask.png")
    shutil.copy2(MAPS_DIR / "06_scene_meta.json", ASSETS_DIR / "scene_meta.json")
    if (SCENE_DIR / "WaterUnderbed.png").exists():
        shutil.copy2(SCENE_DIR / "WaterUnderbed.png", ASSETS_DIR / "earth_underbed.png")

    # Rebuild 05_walk_nav.png synced to ACTUAL painted water mask so humans NEVER walk on water!
    w_map = np.array(Image.open(MAPS_DIR / "06_water_map.png").convert("RGB"))
    old_nav = np.array(Image.open(MAPS_DIR / "05_walk_nav.png").convert("RGB"))
    water_bool = w_map[:, :, 0] > 128
    elev = old_nav[:, :, 1].astype(np.float64) / 4.0
    surf = old_nav[:, :, 2].copy()
    surf[water_bool] = 240
    # Strictly allow walking on non-water land below snow cap
    yy, xx = np.mgrid[0:360, 0:640]
    snow_block = (xx < 180) & (yy < 64)
    walkable = (~water_bool) & (~snow_block)
    new_nav = encode_walk_sdf(walkable, elev, surf)
    Image.fromarray(new_nav, mode="RGB").save(MAPS_DIR / "05_walk_nav.png")
    Image.fromarray(new_nav, mode="RGB").save(ASSETS_DIR / "earth_walk_nav.png")

    # 2. Generate crisp 1:1 hand-pixeled sprites & pack into one clean atlas + JSON manifest
    sprites: dict[str, Image.Image] = {
        "oak": make_oak(False),
        "maple": make_oak(True),
        "pine": make_pine(),
        "palm": make_palm(),
        "cactus": make_cactus(),
        "berry": make_berry_bush(),
        "boulder": make_boulder(False),
        "ore_rock": make_boulder(True),
        "human_gatherer_0": make_human((184, 128, 72), (82, 54, 36), 0),
        "human_gatherer_1": make_human((184, 128, 72), (82, 54, 36), 1),
        "human_builder_0": make_human((66, 124, 168), (58, 42, 32), 0),
        "human_builder_1": make_human((66, 124, 168), (58, 42, 32), 1),
        "human_farmer_0": make_human((96, 152, 76), (142, 92, 52), 0),
        "human_farmer_1": make_human((96, 152, 76), (142, 92, 52), 1),
        "human_explorer_0": make_human((178, 76, 86), (48, 38, 42), 0),
        "human_explorer_1": make_human((178, 76, 86), (48, 38, 42), 1),
        "deer": make_animal("deer"),
        "sheep": make_animal("sheep"),
        "rabbit": make_animal("rabbit"),
        "wolf": make_animal("wolf"),
        "bird": make_animal("bird"),
        "campfire": make_building("campfire"),
        "tent": make_building("tent"),
        "hut": make_building("hut"),
        "cottage": make_building("cottage"),
        "windmill": make_building("windmill"),
        "market": make_building("market"),
        "lighthouse": make_building("lighthouse"),
        "solar_house": make_building("solar_house"),
        "dock": make_building("dock"),
        "boat": make_building("boat"),
        "farm": make_building("farm"),
    }

    # Pack into single sprite atlas PNG (fast zero-latency GitHub Pages load!)
    pad = 2
    max_w = 512
    x = pad
    y = pad
    row_h = 0
    manifest: dict[str, dict[str, int]] = {}
    placed = []
    for name, im in sprites.items():
        sw, sh = im.size
        if x + sw + pad > max_w:
            x = pad
            y += row_h + pad
            row_h = 0
        manifest[name] = {"x": x, "y": y, "w": sw, "h": sh}
        placed.append((im, x, y))
        x += sw + pad
        row_h = max(row_h, sh)

    atlas_h = y + row_h + pad
    atlas = Image.new("RGBA", (max_w, atlas_h), CLEAR)
    for im, px, py in placed:
        atlas.paste(im, (px, py))
    atlas.save(ASSETS_DIR / "sprites_atlas.png")
    (ASSETS_DIR / "sprites_manifest.json").write_text(json.dumps(manifest, indent=2))

    # Also build a composite showcase preview with 2.5D trees, campfire, humans & animals on Master_Final.png!
    preview = Image.open(ASSETS_DIR / "earth_master.png").convert("RGBA")
    meta = json.loads((ASSETS_DIR / "scene_meta.json").read_text())
    items = []
    for pit in meta["tree_pits"]:
        sp = sprites.get(pit["kind"], sprites["oak"])
        items.append((pit["y"], pit["x"] - sp.width // 2, pit["y"] - sp.height + 5, sp))
    # Place preview campfire & villagers
    items.append((140, 412 - 11, 134 - 16, sprites["campfire"]))
    items.append((146, 382 - 21, 134 - 30, sprites["hut"]))
    items.append((154, 424 - 7, 146 - 17, sprites["human_builder_0"]))
    items.append((156, 398 - 7, 148 - 17, sprites["human_gatherer_0"]))
    items.append((210, 224 - 11, 210 - 18, sprites["deer"]))
    items.append((230, 368 - 9, 230 - 12, sprites["sheep"]))
    for _, dx, dy, sp in sorted(items, key=lambda t: t[0]):
        preview.alpha_composite(sp, (dx, dy))
    preview.convert("RGB").save(SCENE_DIR / "showcase_with_sprites.png")
    print(f"Packed {len(sprites)} sprites into {ASSETS_DIR / 'sprites_atlas.png'} ({max_w}x{atlas_h})")
    print(f"Saved showcase preview -> {SCENE_DIR / 'showcase_with_sprites.png'}")


if __name__ == "__main__":
    main()
