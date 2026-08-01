# FAMILY QUEST — © 2026. All rights reserved. Not licensed for redistribution.
"""Shield sigils, one per house. Drawn at 4x and downsampled for clean edges."""
from PIL import Image, ImageDraw

INK = (20, 17, 38)
GOLD = (227, 178, 60)

HOUSES = {
    "child1":  (200, 64, 79),
    "child2":  (65, 131, 214),
    "child3":  (47, 160, 119),
    "app":     (227, 178, 60),
    "parent":  GOLD,
}


def shield_points(cx, cy, w, h):
    """A heraldic shield: square shoulders, straight sides, tapering to a point."""
    left, right = cx - w / 2, cx + w / 2
    top, bottom = cy - h / 2, cy + h / 2
    shoulder = top + h * 0.52
    pts = [(left, top), (right, top), (right, shoulder)]
    # right side curving in to the point
    steps = 24
    for i in range(steps + 1):
        t = i / steps
        x = right - (right - cx) * (t ** 1.7)
        y = shoulder + (bottom - shoulder) * t
        pts.append((x, y))
    for i in range(steps, -1, -1):
        t = i / steps
        x = left + (cx - left) * (t ** 1.7)
        y = shoulder + (bottom - shoulder) * t
        pts.append((x, y))
    pts.append((left, shoulder))
    return pts


def draw_icon(size, colour, maskable=False):
    s = size * 4
    img = Image.new("RGBA", (s, s), INK + (255,))
    d = ImageDraw.Draw(img)

    inset = 0.68 if maskable else 0.84          # maskable icons need a safe zone
    w = s * inset * 0.78
    h = s * inset * 0.94
    pts = shield_points(s / 2, s / 2 + s * 0.01, w, h)

    d.polygon(pts, fill=colour + (255,), outline=GOLD + (255,), width=max(2, int(s * 0.022)))

    # Divide the face into the three day-blocks the rotation uses.
    top = s / 2 + s * 0.01 - h / 2
    for frac in (0.30, 0.56):
        y = top + h * frac
        d.line([(s / 2 - w / 2, y), (s / 2 + w / 2, y)], fill=INK + (190,), width=max(2, int(s * 0.012)))
    d.line([(s / 2, top + h * 0.30), (s / 2, top + h * 0.56)], fill=INK + (190,), width=max(2, int(s * 0.012)))

    return img.resize((size, size), Image.LANCZOS)


for name, colour in HOUSES.items():
    draw_icon(192, colour).save(f"icon-{name}-192.png")
    draw_icon(512, colour).save(f"icon-{name}-512.png")
    draw_icon(512, colour, maskable=True).save(f"icon-{name}-maskable.png")
    print("wrote", name)
