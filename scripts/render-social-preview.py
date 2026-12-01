"""Render the landing-page share image. Run with Python 3 + Pillow.

Uses the same sky, chrome SF, stickers and Poppins type as the landing page.
Font sources: google/fonts, ofl/poppins (license in design/fonts/OFL.txt).
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[1]
SCALE = 2
SIZE = (1200, 630)
INK = "#1a2b36"


def font(size, weight="SemiBold"):
    return ImageFont.truetype(str(ROOT / f"design/fonts/Poppins-{weight}.ttf"), size * SCALE)


canvas = ImageOps.fit(
    Image.open(ROOT / "public/sf-sky.webp").convert("RGBA"),
    (SIZE[0] * SCALE, SIZE[1] * SCALE),
    centering=(0.5, 0.54),
)
# A light veil keeps the landing's ink typography clear over the cloud texture.
veil = Image.new("RGBA", canvas.size, (230, 242, 249, 38))
canvas = Image.alpha_composite(canvas, veil)


def text(x, y, value, size, weight="SemiBold", fill=INK, tracking=-1):
    draw = ImageDraw.Draw(canvas)
    face = font(size, weight)
    cursor = x * SCALE
    baseline = y * SCALE - face.getbbox("H", anchor="ls")[1]
    for letter in value:
        draw.text((cursor, baseline), letter, font=face, fill=fill, anchor="ls")
        cursor += draw.textlength(letter, font=face) + tracking * SCALE
    return cursor / SCALE


def sticker(name, x, y, width, angle=0):
    art = Image.open(ROOT / f"public/intro/intro-{name}.png").convert("RGBA")
    art = art.crop(art.getbbox())
    art = art.resize((width * SCALE, round(art.height * width * SCALE / art.width)), Image.Resampling.LANCZOS)
    art = art.rotate(angle, Image.Resampling.BICUBIC, expand=True)
    layer = Image.new("RGBA", canvas.size)
    layer.alpha_composite(art, (round(x * SCALE), round(y * SCALE)))
    shadow = Image.new("RGBA", canvas.size, (31, 58, 80, 0))
    shadow.putalpha(layer.getchannel("A").point(lambda a: round(a * 0.24)))
    shadow = shadow.filter(ImageFilter.GaussianBlur(8 * SCALE))
    canvas.alpha_composite(shadow, (0, 8 * SCALE))
    canvas.alpha_composite(layer)


# The white wordmark and restrained arrow repeat the landing's top bar.
text(64, 57, "unreel", 53, "Bold", "#6e8797", -2)
word_end = text(64, 54, "unreel", 53, "Bold", "white", -2)
draw = ImageDraw.Draw(canvas)
x, y = (word_end + 16) * SCALE, 63 * SCALE
draw.line([(x, y + 24 * SCALE), (x + 24 * SCALE, y)], fill="white", width=4 * SCALE)
draw.line([(x + 2 * SCALE, y), (x + 24 * SCALE, y), (x + 24 * SCALE, y + 22 * SCALE)], fill="white", width=4 * SCALE)

text(64, 180, "Your feed.", 76, tracking=-2.6)
text(64, 267, "Your next", 76, tracking=-2.6)
text(64, 354, "adventure.", 76, tracking=-2.6)
text(68, 462, "Turn that saved reel into", 25, "Regular", "#334955", -0.25)
text(68, 499, "somewhere you actually go.", 25, "Regular", "#334955", -0.25)

# The same floating objects as the animated opening, composed for a wide card.
sticker("bridge", 657, 59, 183, 12)
sticker("cable-car", 981, 86, 153, -12)
sticker("sf-chrome", 719, 208, 362)
sticker("coffee", 670, 413, 121, 14)
sticker("shell", 1024, 435, 111, -16)

draw = ImageDraw.Draw(canvas)
draw.rounded_rectangle((64 * SCALE, 564 * SCALE, 272 * SCALE, 601 * SCALE), radius=18 * SCALE, fill=(255, 255, 255, 200))
text(83, 575, "REEL SAVED. PLACE FOUND.", 12, fill="#334955", tracking=0.6)
text(942, 573, "SAN FRANCISCO", 13, fill="#334955", tracking=1.1)

canvas = canvas.convert("RGB").resize(SIZE, Image.Resampling.LANCZOS)
destination = ROOT / "public/og-unreel-sky-v1.jpg"
canvas.save(destination, quality=92, subsampling=0, optimize=True)
print(f"Rendered {destination.name}: {canvas.width} × {canvas.height}")
