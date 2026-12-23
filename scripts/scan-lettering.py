"""Rebuild two display faces from the published Spwashi cutouts.

Run with Python 3, fontTools with Brotli support, and ImageMagick.
The boxes below use the original display WebP pixels, left/top/right/bottom.
The text stays in HTML. Each character gets a real Unicode mapping.
"""
from collections import defaultdict
from pathlib import Path
import subprocess

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

ROOT = Path(__file__).resolve().parents[1]
CUTOUTS = ROOT / "public/images/assets/cutouts"
FONTS = ROOT / "public/fonts"

# Take complete letters, including their counters, from the marker rows.
# Preserve the variation in width and lean across the different pens.
BLOCK = {
    "weekdays": {
        "A": (242, 55, 284, 113), "D": (197, 56, 242, 112),
        "E": (157, 244, 197, 295), "H": (103, 429, 153, 486),
        "N": (159, 147, 210, 201), "O": (105, 148, 154, 201),
        "R": (101, 532, 151, 590), "S": (24, 25, 90, 110),
        "T": (130, 644, 180, 702), "U": (156, 433, 197, 488),
        "Y": (284, 55, 335, 117),
    },
    "web-apis": {
        "B": (148, 50, 190, 106), "C": (264, 371, 305, 428),
        "G": (369, 181, 418, 238), "I": (321, 48, 343, 102),
        "L": (183, 373, 219, 431), "M": (134, 191, 191, 244),
        "P": (267, 50, 311, 108), "W": (44, 50, 104, 109),
    },
    "sauce": {
        "F": (71, 21, 90, 54), "K": (605, 232, 627, 260),
        "V": (611, 389, 627, 412),
    },
    "alphabet": {
        "J": (235, 232, 290, 290), "Q": (294, 385, 334, 446),
        "X": (132, 532, 165, 596), "Z": (44, 604, 96, 667),
    },
}

# The alphabet shares boxes with the lowercase letters. Omit their corners
# and the bits of the adjacent rules that touch the uppercase strokes.
EXCLUDE = {
    "T": [(130, 675, 134, 702)],
    "J": [(273, 249, 290, 290)],
    "X": [(132, 532, 135, 580)],
    "Z": [(44, 604, 50, 644), (79, 645, 96, 667)],
}

# Preserve the signature's common baseline and the spacing between letters.
SIGNATURE = {
    "S": (374, 446, 419, 528), "p": (419, 488, 460, 552),
    "w": (460, 489, 503, 527), "a": (503, 497, 539, 531),
    "s": (539, 495, 573, 534), "h": (573, 483, 600, 535),
    "i": (600, 483, 622, 536),
}


def scan(source, char, box):
    x, y, right, bottom = box
    width, height = right - x, bottom - y
    # The displays have clear margins. Composite on paper before reading ink.
    threshold = {"web-apis": "55%", "weekdays": "63%", "sauce": "64%"}.get(source, "61%")
    path = CUTOUTS / f"cutout-{source}-display.webp"
    data = subprocess.check_output([
        "magick", str(path), "-crop", f"{width}x{height}+{x}+{y}", "+repage",
        "-background", "white", "-alpha", "remove", "-colorspace", "Gray",
        "-threshold", threshold, "-depth", "8", "gray:-",
    ])
    ink = {(i % width, i // width) for i, value in enumerate(data) if value == 0}
    for x0, y0, x1, y1 in EXCLUDE.get(char, []):
        ink = {(u, v) for u, v in ink if not (x0 <= x + u < x1 and y0 <= y + v < y1)}
    if source == "alphabet":
        # Give the fine double lines the weight of the felt tip at title size.
        nib = [(u, v) for u in range(-3, 4) for v in range(-3, 4) if u*u + v*v <= 10]
        ink = {(u + dx, v + dy) for u, v in ink for dx, dy in nib}
    return ink


def contours(ink):
    """Follow exposed pixel edges, keeping enclosed counters wound in reverse."""
    edges = defaultdict(list)
    for x, y in sorted(ink):
        if (x, y - 1) not in ink:
            edges[x, y].append((x + 1, y))
        if (x + 1, y) not in ink:
            edges[x + 1, y].append((x + 1, y + 1))
        if (x, y + 1) not in ink:
            edges[x + 1, y + 1].append((x, y + 1))
        if (x - 1, y) not in ink:
            edges[x, y + 1].append((x, y))

    while edges:
        start = current = next(iter(edges))
        loop = []
        while True:
            loop.append(current)
            following = edges[current].pop()
            if not edges[current]:
                del edges[current]
            current = following
            if current == start:
                break
        if len(loop) >= 10:
            yield loop


def trace(source, char, box):
    ink = scan(source, char, box)
    left, right = min(x for x, y in ink), max(x for x, y in ink) + 1
    top, bottom = min(y for x, y in ink), max(y for x, y in ink) + 1
    if source == "signature":
        scale = 10
        origin, baseline = 0, 527 - box[1]
        advance = (box[2] - box[0]) * scale
    else:
        scale = 710 / (bottom - top)
        origin, baseline = left - 48 / scale, bottom
        advance = round((right - left) * scale) + 96

    pen = TTGlyphPen(None)
    for loop in contours(ink):
        # TrueType interpolates between adjacent off-curve points. Sample
        # more densely for the thin nib and the small recipe annotations.
        stride = 2 if source in ("signature", "sauce") else 4
        points = [(round((x - origin) * scale), round((baseline - y) * scale))
                  for x, y in loop[::stride]]
        pen.qCurveTo(*points, None)
        pen.closePath()
    glyph = pen.glyph()
    glyph.recalcBounds(None)
    return glyph, (advance, glyph.xMin)


def build(name, filename, sources):
    builder = FontBuilder(1000, isTTF=True)
    glyphs = {".notdef": TTGlyphPen(None).glyph(), "space": TTGlyphPen(None).glyph()}
    metrics = {".notdef": (600, 0), "space": (310, 0)}
    mapping = {32: "space"}
    for source, boxes in sources.items():
        for char, box in boxes.items():
            glyphs[char], metrics[char] = trace(source, char, box)
            mapping[ord(char)] = char
    builder.setupGlyphOrder(list(glyphs))
    builder.setupCharacterMap(mapping)
    builder.setupGlyf(glyphs)
    builder.setupHorizontalMetrics(metrics)
    builder.setupHorizontalHeader(ascent=840, descent=-260)
    builder.setupNameTable({
        "familyName": name, "styleName": "Regular", "fullName": name,
        "psName": name.replace(" ", "") + "-Regular", "designer": "Spwashi",
        "description": "Traced from Spwashi cutouts: " + ", ".join(sources),
    })
    builder.setupOS2(sTypoAscender=840, sTypoDescender=-260, usWinAscent=840, usWinDescent=260)
    builder.setupPost()
    builder.font.recalcTimestamp = False
    builder.font["head"].created = builder.font["head"].modified = 3880828800
    builder.font.flavor = "woff2"
    builder.save(FONTS / filename)


if __name__ == "__main__":
    build("Spwashi Block", "spwashi-block.woff2", BLOCK)
    build("Spwashi Signature", "spwashi-signature.woff2", {"signature": SIGNATURE})
