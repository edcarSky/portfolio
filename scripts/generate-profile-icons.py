from pathlib import Path
from PIL import Image, ImageDraw, ImageOps

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
SOURCE = ASSETS / "edcar-profile.webp"
if not SOURCE.exists():
    raise SystemExit(f"Missing profile source: {SOURCE}")

photo = Image.open(SOURCE).convert("RGB")
width, height = photo.size
side = min(width, height)
# The supplied portrait is 3:4. Keep the upper square so the face and shoulders
# remain visible in small circular profile icons.
left = max(0, (width - side) // 2)
top = 0 if height >= width else max(0, (height - side) // 2)
crop = photo.crop((left, top, left + side, top + side))

def make_icon(size: int) -> Image.Image:
    canvas = Image.new("RGBA", (size, size), (38, 55, 70, 255))  # approved graphite-navy
    inset = max(1, round(size * 0.045))
    diameter = size - inset * 2
    portrait = ImageOps.fit(crop, (diameter, diameter), method=Image.Resampling.LANCZOS, centering=(0.5, 0.35))
    mask = Image.new("L", (diameter, diameter), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, diameter - 1, diameter - 1), fill=255)
    portrait_rgba = portrait.convert("RGBA")
    portrait_rgba.putalpha(mask)
    canvas.alpha_composite(portrait_rgba, (inset, inset))
    return canvas

make_icon(180).save(ASSETS / "apple-touch-icon.png", format="PNG", optimize=True)
make_icon(32).save(ASSETS / "favicon-32x32.png", format="PNG", optimize=True)
make_icon(16).save(ASSETS / "favicon-16x16.png", format="PNG", optimize=True)
make_icon(48).save(ASSETS / "favicon.ico", format="ICO", sizes=[(16,16), (32,32), (48,48)])
print("Generated Apple touch icon and browser favicons from assets/edcar-profile.webp")
