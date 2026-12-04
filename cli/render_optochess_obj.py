import sys
from pathlib import Path
from zipfile import ZipFile

import cv2
import moderngl
import numpy as np


archive = Path(sys.argv[1])
colors, vertices, faces, face_colors = {}, [], [], []
with ZipFile(archive) as bundle:
    for line in bundle.read(next(n for n in bundle.namelist() if n.endswith(".mtl"))).decode().splitlines():
        fields = line.split()
        if fields[:1] == ["newmtl"]:
            material = fields[1]
        elif fields[:1] == ["Kd"]:
            colors[material] = [float(value) for value in fields[:0:-1]]
    with bundle.open(next(n for n in bundle.namelist() if n.endswith(".obj"))) as model:
        for line in model:
            if line.startswith(b"v "):
                vertices.append(tuple(map(float, line.split()[1:4])))
            elif line.startswith(b"usemtl "):
                face_color = colors[line.split()[1].decode()]
            elif line.startswith(b"f "):
                indices = [int(token.split(b"/")[0]) - 1 for token in line.split()[1:]]
                for index in range(1, len(indices) - 1):
                    faces.append((indices[0], indices[index], indices[index + 1]))
                    face_colors.append(face_color)

vertices = np.asarray(vertices)
faces = np.asarray(faces)
triangles = vertices[faces]
normal = np.cross(triangles[:, 1] - triangles[:, 0], triangles[:, 2] - triangles[:, 0])
normal /= np.maximum(np.linalg.norm(normal, axis=1, keepdims=True), 1e-15)
print("OBJ bounds", vertices.min(axis=0), vertices.max(axis=0), "triangles", len(faces))
context = moderngl.create_standalone_context()
frame = context.simple_framebuffer((2600, 2420))
frame.use()
context.enable(moderngl.DEPTH_TEST)
program = context.program(
    vertex_shader="""#version 330
        in vec3 position;
        in vec3 color;
        out vec3 shade;
        void main() { gl_Position = vec4(position, 1); shade = color; }""",
    fragment_shader="""#version 330
        in vec3 shade;
        out vec4 pixel;
        void main() { pixel = vec4(shade, 1); }""",
)
for name, direction in (("front", [0.13, -0.48, 1]), ("back", [-0.13, -0.48, -1]), ("outline", [0, 0, 1])):
    camera = np.array(direction, dtype=float)
    camera /= np.linalg.norm(camera)
    right = np.cross([0, 1, 0], camera)
    right /= np.linalg.norm(right)
    up = np.cross(camera, right)
    projected = vertices @ np.column_stack((right, -up))
    center = (projected.max(axis=0) + projected.min(axis=0)) / 2
    screen = (projected - center) * (1040 / np.ptp(projected, axis=0).max())
    screen = screen / [650, -605] + [0, -8 / 605]
    depth = vertices @ camera
    depth = -(depth - (depth.max() + depth.min()) / 2) / np.ptp(depth)
    lighting = 0.76 + 0.24 * np.abs(normal @ (camera * 0.9 + up * 0.25))
    palette = np.clip(np.asarray(face_colors)[:, ::-1] * lighting[:, None], 0, 1)
    positions = np.column_stack((screen, depth))[faces].reshape(-1, 3)
    data = np.column_stack((positions, np.repeat(palette, 3, axis=0))).astype("f4")
    buffer = context.buffer(data.tobytes())
    mesh = context.vertex_array(program, [(buffer, "3f 3f", "position", "color")])
    frame.clear(29 / 255, 32 / 255, 38 / 255)
    mesh.render()
    pixels = np.frombuffer(frame.read(components=3), dtype=np.uint8).reshape(2420, 2600, 3)
    image = cv2.resize(pixels[::-1, :, ::-1], (1300, 1210), interpolation=cv2.INTER_AREA)
    mesh.release()
    buffer.release()
    label = {"front": "3D FRONT", "back": "3D BACK", "outline": "TOP VIEW"}[name]
    cv2.putText(image, f"optochess-v2  |  {label}  |  100 x 100 mm", (68, 58), cv2.FONT_HERSHEY_SIMPLEX, 0.91, (244, 239, 235), 2, cv2.LINE_AA)
    output = archive.with_name(f"{archive.stem.removesuffix('-model')}-{name}.png")
    encoded, png = cv2.imencode(".png", image)
    if not encoded:
        raise OSError(f"Could not write {output}")
    output.write_bytes(png.tobytes())
