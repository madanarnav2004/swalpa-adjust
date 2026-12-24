"""Small mesh kit for the temporary cast. Metres, Y up, +Z towards the audience."""

from math import pi, sin, cos
from pathlib import Path
from functools import lru_cache
import bpy
import subprocess
import tempfile
from mathutils import Vector, Euler

output = Path(__file__).resolve().parents[2] / "web" / "models" / "preview"
TAU = 2 * pi
X = (pi / 2, 0, 0)
Z = (0, 0, pi / 2)
parts = {}


@lru_cache(None)
def rgb(hexcode):
    def linear(v):
        return ((v / 255 + 0.055) / 1.055) ** 2.4 if v > 10 else v / 3294.6

    return tuple(linear(int(hexcode[i : i + 2], 16)) for i in (0, 2, 4))


def part(name):
    global target
    target = parts.setdefault(name, ([], [], []))


def patch(at, color, vertices, faces, rot=(0, 0, 0)):
    verts, polys, shades = target
    offset = len(verts)
    matrix = Euler(rot).to_matrix()
    tone = rgb(color)
    for v in vertices:
        x, y, z = matrix @ Vector(v)
        verts.append((x + at[0], -z - at[2], y + at[1]))
        shades.extend((*tone, 1))
    polys.extend([i + offset for i in face] for face in faces)


def loft(at, color, rings, n=12, rot=(0, 0, 0), cap=True, arc=(0, TAU)):
    verts, faces = [], []
    closed = arc == (0, TAU)
    count = n if closed else n + 1
    for j, (y, rx, rz) in enumerate(rings):
        for i in range(count):
            angle = arc[0] + (arc[1] - arc[0]) * i / n
            verts.append((rx * cos(angle), y, rz * sin(angle)))
            if i < n and j:
                a, b = i + (j - 1) * count, (i + 1) % count + (j - 1) * count
                faces.append((a, a + count, b + count, b))
    if cap and closed:
        faces.extend((tuple(range(n)), tuple(range(len(verts) - 1, len(verts) - n - 1, -1))))
    patch(at, color, verts, faces, rot)


def ball(at, size, color, rot=(0, 0, 0), n=12, steps=8):
    x, y, z = size
    rings = []
    for i in range(steps + 1):
        a = pi * (i / steps - 0.5)
        r = max(0.002, cos(a))
        rings.append((y * sin(a), x * r, z * r))
    loft(at, color, rings, n, rot, False)


def cyl(at, radius, length, color, rot=(0, 0, 0), n=12, bevel=0.01):
    h, r = length / 2, radius
    b = min(h * 0.7, r * 0.25, bevel)
    loft(at, color, [(-h, r - b, r - b), (-h + b, r, r), (h - b, r, r), (h, r - b, r - b)], n, rot)


def box(at, size, color, bevel=0, rot=(0, 0, 0)):
    half = [v / 2 for v in size]
    b = min(min(half) * 0.95, bevel)
    verts, faces, ids = [], [], {}
    for k in range(3):
        a, c = (k + 1) % 3, (k + 2) % 3
        for sign in (-1, 1):

            def path(h):
                return [-h, -h + b, h - b, h] if b else [-h, h]

            grid = {}
            for i, u in enumerate(path(half[a])):
                for j, v in enumerate(path(half[c])):
                    p = [0, 0, 0]
                    p[k], p[a], p[c] = sign * half[k], u, v
                    key = tuple(p) if b else (tuple(p), k)
                    if key not in ids:
                        ids[key] = len(verts)
                        center = Vector([max(-h + b, min(h - b, x)) for x, h in zip(p, half)])
                        verts.append(center + (Vector(p) - center).normalized() * b)
                    grid[i, j] = ids[key]
                    if i and j:
                        face = (grid[i - 1, j - 1], grid[i, j - 1], grid[i, j], grid[i - 1, j])
                        faces.append(face if sign > 0 else face[::-1])
    patch(at, color, verts, faces, rot)


def rod(a, b, r, color, n=8, end=None):
    d = Vector(b) - Vector(a)
    rot = Vector((0, 1, 0)).rotation_difference(d.normalized()).to_euler()
    s = end if end is not None else r
    h = d.length / 2
    loft((Vector(a) + Vector(b)) / 2, color, [(-h, r, r), (h, s, s)], n, rot)


def export(name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for label, (verts, polys, shades) in parts.items():
        data = bpy.data.meshes.new(label)
        data.from_pydata(verts, [], polys)
        data.update()
        data.polygons.foreach_set("use_smooth", [True] * len(data.polygons))
        layer = data.color_attributes.new(name="Pigment", type="BYTE_COLOR", domain="POINT")
        layer.data.foreach_set("color", shades)
        obj = bpy.data.objects.new(label, data)
        bpy.context.scene.collection.objects.link(obj)
    output.mkdir(parents=True, exist_ok=True)
    packer = output.parents[2] / "node_modules" / ".bin" / "gltfpack"
    with tempfile.TemporaryDirectory() as tmp:
        original = Path(tmp) / (name + ".glb")
        bpy.ops.export_scene.gltf(
            filepath=str(original),
            export_format="GLB",
            export_vertex_color="ACTIVE",
            export_active_vertex_color_when_no_material=True,
            export_materials="EXPORT",
            export_cameras=False,
            export_lights=False,
            export_yup=True,
        )
        # Keep node names and local joint origins intact for the live rig.
        subprocess.run(
            [
                str(packer),
                "-i",
                str(original),
                "-o",
                str(output / original.name),
                "-cc",
                "-kn",
                "-vpf",
                "-vp",
                "16",
                "-kv",
            ],
            check=True,
        )
    print("Built", name, len(parts), "moving parts")
    parts.clear()
