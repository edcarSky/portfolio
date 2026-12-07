#!/usr/bin/env python3
"""Generate a professional 1200x630 social card from repository-owned images."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "assets" / "portfolio-social-preview.png"
SOURCE = ROOT / "assets" / "edcar-profile.webp"
W, H = 1200, 630
im = Image.new("RGB", (W, H), "#142638")
px = im.load()
for y in range(H):
    for x in range(W):
        t = x / (W - 1)
        vertical = y / H
        px[x, y] = (
            int(17 + 24 * t + 5 * vertical),
            int(34 + 37 * t + 3 * vertical),
            int(52 + 46 * t + 5 * vertical)
        )
d = ImageDraw.Draw(im)
for x in range(0, W, 78):
    d.line([(x, 0), (x, H)], fill="#29465E", width=1)
for y in range(0, H, 78):
    d.line([(0, y), (W, y)], fill="#29465E", width=1)
d.rounded_rectangle((42, 45, 1158, 584), radius=32, outline="#7495B2", width=2)
d.rounded_rectangle((64, 65, 110, 72), radius=3, fill="#B8D8F2")
d.rounded_rectangle((64, 500, 620, 506), radius=2, fill="#527B9C")

font_dir = "/usr/share/fonts/truetype/dejavu/"
def font(name, size):
    try:
        return ImageFont.truetype(font_dir + name, size)
    except OSError:
        return ImageFont.load_default()

bold = lambda n: font("DejaVuSans-Bold.ttf", n)
regular = lambda n: font("DejaVuSans.ttf", n)
d.text((64, 100), "ONLINE PROFESSIONAL PORTFOLIO", font=bold(21), fill="#BBD8EF")
d.text((64, 157), "edcarSky™", font=bold(60), fill="#FFFFFF")
d.text((64, 236), "PORTFOLIO", font=bold(48), fill="#C5E2F5")
d.text((64, 328), "Edcar Aguirre Tenedero", font=bold(30), fill="#FFFFFF")
d.text((64, 386), "Executive Support  |  Technology", font=regular(20), fill="#D6E7F4")
d.text((64, 422), "Digital Operations  |  Creator Projects", font=regular(20), fill="#D6E7F4")
d.text((64, 529), "edcarsky.github.io/portfolio", font=regular(18), fill="#BED9EC")

photo = Image.open(SOURCE).convert("RGB")
photo = ImageOps.fit(photo, (395, 395), method=Image.Resampling.LANCZOS, centering=(.5, .40))
mask = Image.new("L", (395, 395), 0)
md = ImageDraw.Draw(mask)
md.ellipse((0, 0, 394, 394), fill=255)
border = Image.new("RGB", (423, 423), "#C8E4F7")
border_mask = Image.new("L", (423, 423), 0)
ImageDraw.Draw(border_mask).ellipse((0, 0, 422, 422), fill=255)
im.paste(border, (744, 106), border_mask)
im.paste(photo, (758, 120), mask)
OUTPUT.parent.mkdir(parents=True, exist_ok=True)
im.save(OUTPUT, "PNG", optimize=True)
print("Generated", OUTPUT.name, im.size)
