"""Small parametric modelling tools. Blender coordinates, +Z up, -Y faces camera."""

import itertools
from functools import lru_cache
from math import copysign, cos, pi, sin, tau

import bpy
from mathutils import Euler, Matrix
from mathutils import Vector as V


@lru_cache(None)
def rgb(c):
    if not isinstance(c, str):
        return c

    def linear(x):
        return x / 12.92 if x < 0.04045 else ((x + 0.055) / 1.055) ** 2.4

    return tuple(linear(int(c[i : i + 2], 16) / 255) for i in (0, 2, 4))


def tone(c, value):
    return tuple(min(1, max(0, v * value)) for v in rgb(c))


def power(v, p):
    return copysign(abs(v) ** p, v)


def bez(points, count=7):
    a, b, c, d = map(V, points)
    return [
        a * (1 - t) ** 3 + b * (3 * t * (1 - t) ** 2) + c * (3 * t * t * (1 - t)) + d * t**3
        for t in (i / (count - 1) for i in range(count))
    ]


def arc(x, z, w, h, r, n=3):
    """Rounded rectangle, CCW from the top right in a two dimensional plane."""
    r = min(r, w / 2 - 0.00001, h / 2 - 0.00001)
    for i, (sx, sy) in enumerate([(1, 1), (-1, 1), (-1, -1), (1, -1)]):
        for j in range(n + 1):
            a = (i + j / n) * pi / 2
            yield x + sx * (w / 2 - r) + r * cos(a), z + sy * (h / 2 - r) + r * sin(a)


class Mesh:
    """Batch all details of an asset into one indexed mesh, grouped by finish."""

    def __init__(self, name, crowd=False):
        self.name = name
        self.xyz = []
        self.col = []
        self.weights = []
        self.faces = []
        self.mat = []
        self.flat = []
        self.bind = None
        self.crowd = crowd

    def start(self):
        return len(self.xyz)

    def transform(self, start, mat, origin=(0, 0, 0), shift=(0, 0, 0)):
        org = V(origin)
        dest = org + V(shift)
        for i in range(start, len(self.xyz)):
            self.xyz[i] = dest + mat @ (self.xyz[i] - org)

    def v(self, p, c, joint=None):
        self.xyz.append(V(p))
        self.col.append(rgb(c))
        self.weights.append(self.bind if joint is None else joint)
        return len(self.xyz) - 1

    def face(self, f, m, flat=False):
        self.faces.append(tuple(f))
        self.mat.append(m)
        self.flat.append(flat)

    def join(self, a, b, m, flat=False, closed=True):
        for j in range(len(a) if closed else len(a) - 1):
            k = (j + 1) % len(a)
            self.face((a[j], a[k], b[k], b[j]), m, flat)

    def skin(self, rings, m, cap=True, flat=False):
        for a, b in itertools.pairwise(rings):
            self.join(a, b, m, flat)
        if cap:
            self.face(reversed(rings[0]), m, True)
            self.face(rings[-1], m, True)

    def loft(self, levels, c, m='matte', n=16, e=1, warp=None, flat=False, cap=True):
        """Rings are (z, half width, half depth, x, y, vertex tint, joint)."""
        if self.crowd:
            n = max(6, round(n * 0.55))
        rings = []
        for j, level in enumerate(levels):
            z, w, d, x, y, k, b = (*level, *[0, 0, 1, None][len(level) - 3 :])
            ring = []
            for i in range(n):
                a = tau * i / n + pi / 2
                p = V((x + w * power(cos(a), e), y + d * power(sin(a), e), z))
                if warp:
                    p = warp(p, a, j)
                ring.append(self.v(p, tone(c, k), b))
            rings.append(ring)
        self.skin(rings, m, cap, flat)

    def ball(self, center, radii, c, m='matte', n=12, rows=8, rot=None, e=1, flat=False, grain=0):
        if isinstance(radii, (int, float)):
            radii = (radii,) * 3
        if self.crowd:
            n = max(5, int(n * 0.56))
            rows = max(4, int(rows * 0.54))
        x, y, z = radii
        C = V(center)
        R = Euler(rot).to_matrix() if rot else Matrix.Identity(3)
        rings = []
        for j in range(1, rows):
            a = pi * (j / rows - 0.5)
            s = power(cos(a), e)
            ring = []
            for i in range(n):
                b = tau * (i + (j % 2) * 0.35 * bool(grain)) / n
                pos = V((x * s * power(cos(b), e), y * s * power(sin(b), e), z * power(sin(a), e)))
                pos *= 1 + grain * sin(61 * i + 77 * j)
                ring.append(self.v(C + R @ pos, tone(c, 0.96 + 0.09 * sin(a))))
            rings.append(ring)
        self.skin(rings, m, False, flat)
        for sign, ring in [(-1, rings[0]), (1, rings[-1])]:
            pole = self.v(C + R @ V((0, 0, z * sign)), c)
            for i in range(n):
                self.face((pole, ring[i], ring[(i + sign) % n]), m, flat)

    def box(self, center, dims, c, m='matte', r=0, rot=None, n=2):
        """Rounded profile with small bearing surfaces, no subdivision modifier."""
        w, d, h = dims
        loc = V(center)
        R = Euler(rot).to_matrix() if rot else Matrix.Identity(3)
        r = min(r, w * 0.48, d * 0.48, h * 0.48)
        if not r:
            rings = [
                [
                    self.v(loc + R @ V((sx * w / 2, sy * d / 2, sz * h / 2)), c)
                    for sx, sy in [(1, 1), (-1, 1), (-1, -1), (1, -1)]
                ]
                for sz in (-1, 1)
            ]
            self.skin(rings, m, flat=True)
            return
        rings = []
        for j, (z, dr) in enumerate(
            [
                (-h / 2, r * 0.88),
                (-h / 2 + 0.28 * r, r * 0.26),
                (-h / 2 + r, 0),
                (h / 2 - r, 0),
                (h / 2 - 0.28 * r, r * 0.26),
                (h / 2, r * 0.88),
            ]
        ):
            rings.append(
                [
                    self.v(loc + R @ V((x, y, z)), tone(c, 0.86 if j == 0 else 1))
                    for x, y in arc(0, 0, w - 2 * dr, d - 2 * dr, r - dr, n)
                ]
            )
        self.skin(rings, m)

    def pipe(self, path, r, c, m='matte', n=8, axis=None, loop=False, flat=False):
        """Parallel-transport the cross section along a polyline."""
        if self.crowd:
            n = max(4, int(n * 0.58))
        pts = list(map(V, path))
        u = V(axis) if axis else None
        rings = []
        for j, p in enumerate(pts):
            last = p if not loop and j == 0 else pts[j - 1]
            nxt = p if not loop and j == len(pts) - 1 else pts[(j + 1) % len(pts)]
            t = (nxt - last).normalized()
            if u is None or abs(t.dot(u)) > 0.998:
                u = V((0, 1, 0)) if abs(t.y) < 0.92 else V((1, 0, 0))
            v = t.cross(u).normalized()
            u = v.cross(t).normalized()
            a = r[j] if isinstance(r, list) else r
            ru, rv = a if isinstance(a, tuple) else (a, a)
            rings.append(
                [self.v(p + u * (ru * cos(tau * i / n)) + v * (rv * sin(tau * i / n)), c) for i in range(n)]
            )
        self.skin(rings, m, not loop, flat)
        if loop:
            self.join(rings[-1], rings[0], m, flat)

    def ring(self, center, rad, thick, c, m='matte', n=20, sides=6, plane='xz'):
        if self.crowd:
            n = max(8, int(n * 0.55))
        a, b = rad if isinstance(rad, tuple) else (rad, rad)
        i, j = ['xyz'.index(ch) for ch in plane]
        axis = V((0, 0, 0))
        axis[3 - i - j] = 1
        path = []
        for k in range(n):
            p = V(center)
            p[i] += a * cos(tau * k / n)
            p[j] += b * sin(tau * k / n)
            path.append(p)
        self.pipe(path, thick, c, m, sides, axis, True)

    def patch(self, ps, c, m='matte', reverse=False):
        f = [self.v(p, c) for p in ps]
        self.face(f[::-1] if reverse else f, m, True)

    def finish(self, rig=None):
        from surfaces import TILES, finish

        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.xyz, [], self.faces)
        mesh.update()
        if mesh.validate(verbose=True):
            raise ValueError('Invalid topology: ' + self.name)
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        mats = list(dict.fromkeys(self.mat))
        for key in mats:
            mesh.materials.append(finish(key))
        colours = mesh.color_attributes.new('Tint', 'BYTE_COLOR', 'POINT')
        colours.data.foreach_set('color', [s for col in self.col for s in (*col, 1)])
        mesh.color_attributes.active_color_index = 0
        uv = mesh.uv_layers.new(name='Surface') if any(k in TILES for k in mats) else None
        coords = []
        for i, poly in enumerate(mesh.polygons):
            key = self.mat[i]
            poly.material_index = mats.index(key)
            poly.use_smooth = not self.flat[i]
            if uv:
                scale = TILES.get(key)
                if scale:
                    for idx in poly.vertices:
                        x, y, z = self.xyz[idx]
                        coords.extend(
                            ((x + y * 0.614 + z * 0.049) * scale, (z - y * 0.63 + x * 0.124) * scale)
                        )
                else:
                    coords.extend((0, 0) * len(poly.vertices))
        if uv:
            uv.data.foreach_set('uv', coords)
        if rig:
            groups = {b.name: obj.vertex_groups.new(name=b.name) for b in rig.data.bones}
            batch = {}
            for i, bind in enumerate(self.weights):
                if not bind:
                    raise ValueError('Unweighted part of ' + self.name)
                parts = {bind: 1} if isinstance(bind, str) else bind
                for bone, value in parts.items():
                    if value > 0:
                        batch.setdefault((bone, value), []).append(i)
            for (bone, weight), indices in batch.items():
                groups[bone].add(indices, weight, 'REPLACE')
            obj.parent = rig
            obj.modifiers.new('Deform', 'ARMATURE').object = rig
        return obj
