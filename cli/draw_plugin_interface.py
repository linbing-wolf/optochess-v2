import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parents[1]
SPEC = json.loads((ROOT / "hardware/optochess-v2/plugin-interface.json").read_text())
SCALE = 10
ORIGIN = (90, 90)
SIZE = 1200
image = Image.new("RGB", (SIZE, SIZE), "#f4f3ee")
draw = ImageDraw.Draw(image)
font = ImageFont.truetype("C:/Windows/Fonts/arial.ttf", 18)
small = ImageFont.truetype("C:/Windows/Fonts/arial.ttf", 14)


def point(x, y):
    return ORIGIN[0] + x * SCALE, ORIGIN[1] + y * SCALE


def box(left, top, right, bottom, outline, fill=None, width=2):
    draw.rectangle(
        [point(left, top), point(right, bottom)],
        outline=outline, fill=fill, width=width,
    )


def pin(x, y, label, side="left"):
    cx, cy = point(x, y)
    draw.ellipse([cx - 5, cy - 5, cx + 5, cy + 5], fill="#c62828", outline="white")
    if side == "center":
        draw.text((cx, cy - 14), label, font=small, fill="#202020", anchor="mm")
        return
    anchor = "lm" if side == "left" else "rm"
    dx = 10 if side == "left" else -10
    draw.text((cx + dx, cy), label, font=small, fill="#202020", anchor=anchor)


box(0, 0, 100, 100, "#263238", "#e4ecd8", 4)
draw.text(point(50, -4), "optochess-v2 plugin interface (top view, mm)", font=font, fill="#202020", anchor="mm")

for x, y in SPEC["carrier"]["mountingHoles"]:
    cx, cy = point(x, y)
    draw.ellipse([cx - 16, cy - 16, cx + 16, cy + 16], outline="#263238", width=3)
    draw.text((cx, cy + 23), "M3", font=small, fill="#263238", anchor="ma")

box(17, 6, 83, 45, "#1565c0", "#dcecff", 2)
draw.text(point(50, 25), "5V BUCK MODULE 66 x 39", font=font, fill="#1565c0", anchor="mm")
box(15, 4, 85, 51, "#1565c0", None, 2)
draw.text(point(50, 2), "BUCK ADAPTER (PROVISIONAL)", font=small, fill="#1565c0", anchor="mm")
for pin_data in SPEC["buck"]["pins"]:
    pin(pin_data["x"], pin_data["y"], str(pin_data["number"]), "center")
draw.text(point(50, 53.5), "J13: 1 VBAT | 2 GND | 3 GND | 4 5V_REG", font=small, fill="#c62828", anchor="mm")

module = SPEC["can"]["moduleEnvelope"]
box(
    module["left"], module["top"],
    module["left"] + module["width"], module["top"] + module["height"],
    "#ef6c00", "#fff0dc", 2,
)
draw.text(
    point(module["left"] + module["width"] / 2, module["top"] + module["height"] / 2),
    "CAN MODULE 14 x 47", font=font, fill="#ef6c00", anchor="mm",
)
adapter = SPEC["can"]["provisionalAdapterOutline"]["points"]
draw.line([point(x, y) for x, y in adapter] + [point(*adapter[0])], fill="#ef6c00", width=2)
draw.text(point(75, 46.5), "RIGHT-SIDE CAN ADAPTER (PROVISIONAL)", font=small, fill="#ef6c00", anchor="mm")
for pin_data in SPEC["can"]["logicConnector"]["pins"]:
    pin(pin_data["x"], pin_data["y"], f'{pin_data["number"]} {pin_data["net"]}', "right")
for pin_data in SPEC["can"]["busConnector"]["pins"]:
    pin(pin_data["x"], pin_data["y"], f'{pin_data["number"]} {pin_data["net"]}', "left")

draw.rectangle([point(14.0, 82.6), point(24.0, 100.0)], outline="#6a1b9a", width=3)
draw.text(point(19, 98.5), "J4 10A DC IN", font=small, fill="#6a1b9a", anchor="ma")
for pin_data in SPEC["powerInput"]["pins"]:
    pin(pin_data["x"], pin_data["y"], str(pin_data["number"]), "center")
draw.rectangle([point(79.4, 95.5), point(83.2, 97.5)], outline="#6a1b9a", width=2)
draw.text(point(81.3, 99), "J12 VBAT_OUT", font=small, fill="#6a1b9a", anchor="ma")

draw.text((30, 1135), "Red = socket/header pin. Dashed boxes are provisional adapter outlines, not fabricated boards.", font=small, fill="#37474f")
image.save(ROOT / "docs/dc-plugin-interface.png")
