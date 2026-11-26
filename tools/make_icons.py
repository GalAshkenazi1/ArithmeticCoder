"""Draw the showcase's app icons in the Deep Field world: one spiked gold star inside a gold frame
with corner ticks, on deep-sky black with a few faint stars.

    uv run --group studies python tools/make_icons.py

Writes frontend/icons/{icon-192, icon-512, icon-maskable-512, apple-touch-icon}.png. Drawn at 4x and
scaled down, so the hairlines stay smooth. The maskable icon keeps everything inside the middle 80%
(the part every launcher shows)."""
import math
import random
from pathlib import Path

from PIL import Image, ImageDraw

ICONS = Path(__file__).resolve().parents[1] / "frontend" / "icons"
SKY = (5, 7, 13)
GOLD = (217, 164, 65)
STARLIGHT = (242, 239, 230)
SCALE = 4


def draw(size: int, frame: float) -> Image.Image:
    """frame: the frame's side as a share of the icon's side."""
    n = size * SCALE
    img = Image.new("RGB", (n, n), SKY)
    d = ImageDraw.Draw(img)
    rand = random.Random(1948)  # the same sky every time
    for _ in range(int(40 * (size / 192) ** 0.5)):
        x, y, r = rand.random() * n, rand.random() * n, (0.4 + 1.2 * rand.random() ** 4) * SCALE * size / 192
        tone = int(80 + 120 * rand.random() ** 2)
        d.ellipse((x - r, y - r, x + r, y + r), fill=tuple(int(c * tone / 255) for c in STARLIGHT))
    c, half = n / 2, n * frame / 2
    w = max(SCALE, round(n * 0.022))
    d.rectangle((c - half, c - half, c + half, c + half), outline=GOLD, width=w)
    tick = n * frame * 0.16
    for sx in (-1, 1):  # corner ticks, a little heavier than the frame
        for sy in (-1, 1):
            x, y = c + sx * half, c + sy * half
            d.line((x, y, x - sx * tick, y), fill=GOLD, width=2 * w)
            d.line((x, y, x, y - sy * tick), fill=GOLD, width=2 * w)
    core = n * frame * 0.09
    for deg, length in [(0, 1), (60, 1), (120, 1), (180, 1), (240, 1), (300, 1), (90, 0.45), (270, 0.45)]:
        a = math.radians(deg)
        reach = n * frame * 0.38 * length
        d.line((c, c, c + math.sin(a) * reach, c - math.cos(a) * reach), fill=GOLD, width=max(SCALE, round(w * 0.8)))
    d.ellipse((c - core, c - core, c + core, c + core), fill=GOLD)
    return img.resize((size, size), Image.LANCZOS)


def main() -> None:
    for name, size, frame in [("icon-192.png", 192, 0.62), ("icon-512.png", 512, 0.62),
                              ("icon-maskable-512.png", 512, 0.5), ("apple-touch-icon.png", 180, 0.6)]:
        draw(size, frame).save(ICONS / name, optimize=True)
        print(ICONS / name)


if __name__ == "__main__":
    main()
