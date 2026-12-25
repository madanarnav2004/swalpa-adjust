"""Bengaluru auto. Front tyre contact is the origin; bench is towards +Y."""

import itertools
import json
from math import cos, pi, sin, tau
from pathlib import Path
from random import Random

from mathutils import Vector as V
from mathutils.geometry import delaunay_2d_cdt

from geometry import Mesh, arc, tone

GREEN = '136941'
EDGE = '0d5439'
HOOD = 'ffa90f'
SEAM = 'b66b11'
DARK = '241d25'
STEEL = 'aba192'
TYRE = '302b30'
SEAT = '422c29'
GRIPS = (0.357, 0.193, 1.329)
# The centre of the hips at the seated pose, and scale of a driver.
DRIVER = (0, 0.678, 0.841)
DRIVER_SCALE = 1.144


def lettering(g):
    """Real Anek Kannada glyphs. Only the outlines needed on the visor are stored."""
    font = json.loads((Path(__file__).parent / 'source' / 'visor.json').read_text())
    assert font['text'] == 'THIS IS NOT AIRPLANE'
    for glyph in font['glyphs']:
        contours = []
        for cmd, *a in glyph['paths']:
            if cmd == 'moveTo':
                cont = [V((*a, 0))]
                contours.append(cont)
            elif cmd == 'lineTo':
                cont.append(V((*a, 0)))
            elif cmd == 'quadraticCurveTo':
                p = cont[-1]
                q = V((*a[:2], 0))
                r = V((*a[2:], 0))
                cont.extend(
                    [p * (1 - t) ** 2 + q * (2 * t * (1 - t)) + r * t * t for t in (0.333, 0.667, 1.0)]
                )
            elif cmd == 'closePath' and (cont[-1] - cont[0]).length < 0.001:
                cont.pop()
        if not contours:
            continue
        # Font outlines may overlap at a stem and its crossbar. Split at
        # intersections and use nonzero winding, just like the font renderer.
        pts = []
        edges = []
        for contour in contours:
            j = len(pts)
            n = len(contour)
            edges.extend([(j + k, j + (k + 1) % n) for k in range(n)])
            pts.extend(p.xy for p in contour)
        pts, _, triangles, *_ = delaunay_2d_cdt(pts, edges, [], 1, 0.001, False)
        inds = []
        for v in pts:
            x = 0.806 * ((glyph['x'] + v.x) / font['advance'] - 0.5)
            inds.append(g.v((x, 0.058, 2.257 + 0.096 * (v.y / font['height']) - 0.054 * x * x), '291810'))
        for a, b, c in triangles:
            x, y = (pts[a] + pts[b] + pts[c]) / 3
            count = 0
            for contour in contours:
                for p, q in zip(contour, contour[1:] + contour[:1]):
                    if (p.y > y) != (q.y > y) and x < p.x + (q.x - p.x) * (y - p.y) / (q.y - p.y):
                        count += 1 if p.y < q.y else -1
            if count:
                g.face((inds[a], inds[b], inds[c]), 'matte', True)


def wheel(g, x, y):
    z = 0.234

    def pt(dx, r, a):
        return (x + dx, y + r * cos(a), z + r * sin(a))

    # Rounded section, grooves in running surface and rim recess.
    profile = [
        (-0.079, 0.128),
        (-0.091, 0.17),
        (-0.084, 0.212),
        (-0.068, 0.228),
        (-0.051, 0.233),
        (-0.043, 0.219),
        (-0.036, 0.234),
        (-0.009, 0.234),
        (0, 0.222),
        (0.009, 0.234),
        (0.036, 0.234),
        (0.043, 0.219),
        (0.051, 0.233),
        (0.068, 0.228),
        (0.084, 0.212),
        (0.091, 0.17),
        (0.079, 0.128),
    ]
    rings = []
    for dx, r in profile:
        rings.append(
            [
                g.v(pt(dx, r, j * tau / 24), tone(TYRE, 0.46 if r in (0.219, 0.222) else 1.28))
                for j in range(24)
            ]
        )
    g.skin(rings, 'rubber', False)
    g.join(rings[-1], rings[0], 'rubber')
    for j in range(22):
        a = tau * j / 22
        for side in (-1, 1):
            g.patch(
                [
                    pt(side * dx, r, a + da)
                    for dx, r, da in [
                        (0.014, 0.235, 0),
                        (0.067, 0.231, 0.065),
                        (0.067, 0.231, 0.09),
                        (0.014, 0.235, 0.027),
                    ]
                ],
                '100f15',
                'matte',
            )
    g.pipe([(x - 0.082, y, z), (x + 0.082, y, z)], 0.13, '84776b', 'steel', 20)
    for s in (-1, 1):
        g.ring((x + s * 0.08, y, z), 0.124, 0.008, 'b3ad93', 'steel', 20, 5, 'yz')
        g.pipe([(x + s * 0.085, y, z), (x + s * 0.108, y, z)], 0.047, '514747', 'steel', 10)
        for j in range(4):
            a = j * pi / 2
            g.pipe([pt(s * 0.083, 0.073, a), pt(s * 0.091, 0.073, a)], 0.012, STEEL, 'steel', 6)


def running_gear(g):
    wheel(g, 0, 0)
    for s in (-1, 1):
        wheel(g, s * 0.442, 1.678)
        g.pipe(
            [(s * 0.112, 0.023, 0.229), (s * 0.112, 0.028, 0.631), (s * 0.04, 0.057, 0.79)],
            0.026,
            '443431',
            'steel',
            8,
        )
    # Enamel guard, turned over at the lip.
    hoops = []
    rng = Random(786)
    for j in range(13):
        a = -0.07 + pi * 0.82 * j / 12
        ring = []
        for k in range(11):
            t = (k - 5) * pi / 10
            r = 0.270 + 0.126 * cos(t)
            ring.append(
                g.v((0.178 * sin(t), -r * cos(a), 0.357 + r * sin(a)), tone(GREEN, 0.72 + 0.5 * cos(t)))
            )
        hoops.append(ring)
    for a, b in itertools.pairwise(hoops):
        g.join(b, a, 'enamel', closed=False)
    for ring in (hoops[0], hoops[-1]):
        g.pipe([g.xyz[p] for p in ring], 0.007, '459063', 'enamel', 5)
    for k in (0, -1):
        g.pipe([g.xyz[p[k]] for p in hoops], 0.007, EDGE, 'enamel', 5)
    for j in range(48):
        a = rng.randrange(0, 9)
        b = rng.randrange(1, 9)
        p, lateral, r = [g.xyz[h] for h in (hoops[a][b], hoops[a][b + 1], hoops[a + 1][b])]
        tangent = lateral - p
        rise = r - p
        n = tangent.cross(rise).normalized()
        point = p + tangent * rng.uniform(0.16, 0.48) + rise * rng.uniform(0.14, 0.33) + n * 0.0017
        g.patch(
            [point - tangent * 0.1, point + rise * 0.23, point + tangent * 0.19, point + rise * 0.02],
            rng.choice(['e3ac60', '799879', '40514b']),
            'oxides',
        )
    # Narrow rear chassis leaves actual clearance for both tyres.
    g.box((0, 0.800, 0.323), (0.936, 1.249, 0.126), EDGE, 'enamel', 0.031)
    g.box((0, 0.80, 0.401), (0.943, 1.253, 0.035), '352b27', 'rubber')
    g.box((0, 1.68, 0.353), (0.67, 0.756, 0.24), EDGE, 'enamel', 0.034)
    g.box((0, 1.72, 0.49), (1.022, 0.698, 0.044), EDGE, 'enamel', 0.013)
    g.pipe([(-0.46, 1.678, 0.234), (0.46, 1.678, 0.234)], 0.049, '423732', 'steel', 10)
    g.pipe([(-0.21, 1.678, 0.223), (-0.21, 1.678, 0.355)], 0.063, EDGE, 'enamel', 8)
    for s in (-1, 1):
        g.box((s * 0.469, 0.823, 0.384), (0.123, 1.24, 0.091), GREEN, 'enamel', 0.016)
        g.pipe([(s * 0.531, 0.294, 0.392), (s * 0.531, 1.407, 0.392)], 0.009, STEEL, 'steel', 6)
        # Wheel arch and inset passenger step.
        g.pipe(
            [
                (s * 0.503, 1.678 + 0.269 * cos(j * pi / 14), 0.234 + 0.266 * sin(j * pi / 14))
                for j in range(15)
            ],
            (0.043, 0.016),
            GREEN,
            'enamel',
            8,
            (1, 0, 0),
        )
        g.box((s * 0.454, 1.958, 0.391), (0.11, 0.091, 0.198), '262429', 'rubber', 0.015)
        g.box((s * 0.462, 1.21, 0.343), (0.134, 0.332, 0.057), '232323', 'rubber', 0.015)
        g.pipe(
            [
                (s * 0.494, 1.042, 0.437),
                (s * 0.494, 1.056, 0.286),
                (s * 0.494, 1.403, 0.286),
                (s * 0.494, 1.415, 0.415),
            ],
            0.016,
            '999584',
            'steel',
        )
        for t in range(5):
            g.pipe(
                [(s * 0.44, 1.091 + 0.065 * t, 0.296), (s * 0.544, 1.091 + 0.065 * t, 0.296)],
                0.011,
                '252327',
                'rubber',
                6,
            )


def cowl(g, rng):
    # Shape the face and taper into the open sides. Front comes forward under the glass.
    rows = [
        (0.297, 0.667, 0.156, 0.42),
        (0.343, 0.872, 0.116, 0.73),
        (0.535, 1.018, 0.027, 0.94),
        (0.812, 1.067, -0.027, 1),
        (0.995, 1.071, -0.035, 1),
        (1.116, 1.063, -0.018, 0.93),
        (1.151, 1.061, -0.013, 1),
        (1.193, 1.051, -0.003, 1),
        (1.248, 1.044, 0.017, 0.96),
    ]
    rings = []
    for j, (z, w, y, v) in enumerate(rows):
        ring = []
        end = max(y + 0.075, 0.168)
        for x, yy in arc(0, (end + y) / 2, w, end - y, 0.094, 4):
            edge = abs(x) / (w / 2)
            yy += 0.022 * edge**2
            ring.append(g.v((x, yy, z - 0.01 * edge**2), tone(GREEN, v * (1 - 0.16 * edge**2))))
        # Extra samples across the front let the shield catch a continuous reflection.
        left, right = ring[14], ring[15]
        a, b = g.xyz[left], g.xyz[right]
        strip = []
        for j in range(-5, 6):
            p = a.lerp(b, (j + 6) / 12)
            p.y = y + 0.022 * (p.x / (w / 2)) ** 2
            strip.append(g.v(p, tone(GREEN, v * (1 - 0.16 * (p.x / (w / 2)) ** 2))))
        ring[15:15] = strip
        rings.append(ring)
    g.skin(rings, 'enamel')
    g.box((0, 0.156, 1.103), (0.932, 0.048, 0.261), '242528', 'rubber', 0.031)
    # Wraparound yellow waist band with black beading.
    g.box((0, 0.088, 1.203), (1.064, 0.192, 0.112), HOOD, 'enamel', 0.033)
    g.pipe([(-0.5, 0.002, 1.25), (0, -0.018, 1.25), (0.5, 0.002, 1.25)], 0.008, DARK, 'rubber', 6)
    for s in (-1, 1):
        for j in range(3):
            x = s * (0.33 + 0.049 * j)
            g.box(
                (x, -0.027 + 0.012 * j, 1.052),
                (0.034, 0.036, 0.052),
                '192927',
                'rubber',
                0.005,
                (0, 0, s * 0.19),
                1,
            )
    # Chips and small streaks in the baked paint, placed on the sloping shield.
    for j in range(116):
        x = rng.uniform(-0.422, 0.422)
        z = rng.choice([rng.uniform(0.62, 1.138), rng.uniform(1.111, 1.144)])
        a, b = next((a, b) for a, b in itertools.pairwise(rows) if a[0] <= z <= b[0])
        y = a[2] + (b[2] - a[2]) * (z - a[0]) / (b[0] - a[0]) + 0.022 * (x / 0.53) ** 2 - 0.002
        r = rng.uniform(0.001, 0.009)
        g.patch(
            [
                (x - r, y, z),
                (x, y - 0.002, z - r * 0.64),
                (x + r * 1.4, y, z + r * 0.45),
                (x - r * 0.1, y, z + r),
            ],
            rng.choice(['859777', 'aaa568', 'b58643', '51684f', '2e3b28']),
            'oxides',
        )
    # Fluted warm lamp inside a double bezel.
    z = 0.967
    g.pipe([(0, -0.02, z), (0, -0.10, z)], [0.143, 0.122], '303033', 'rubber', 24)
    for j, (r, y, col) in enumerate([(0.121, -0.103, 'e5b670'), (0.098, -0.118, '71432b')]):
        g.ring((0, y, z), r, 0.012, col, 'steel', 28, 7)
    g.ball((0, -0.119, z), (0.095, 0.035, 0.095), 'ffb84e', 'wick', 24, 10)
    for i in range(-7, 8):
        x = 0.011 * i
        h = (0.094**2 - x * x) ** 0.5
        g.pipe(
            [
                (x, -0.121 - 0.035 * cos(a) * h / 0.094, z + h * sin(a))
                for a in (-1.5, -0.9, -0.48, 0, 0.48, 0.9, 1.5)
            ],
            0.0026,
            'ffdf94',
            'lens',
            4,
        )
    g.ball((0, -0.15, z), (0.04, 0.012, 0.04), 'fff1a5', 'lens', 14, 7)


def windscreen(g, rng):
    def at(x, z, offset=0):
        return (x, 0.024 + 0.109 * (z - 1.23) + 0.024 * (x / 0.51) ** 2 + offset, z)

    for w, h, r, y, c, m, d in [
        (1.019, 0.952, 0.096, 0.016, HOOD, 'enamel', 0.031),
        (0.987, 0.927, 0.077, -0.009, '241f26', 'rubber', 0.021),
        (0.969, 0.908, 0.071, -0.02, '544841', 'steel', 0.006),
    ]:
        path = [at(x, z, y) for x, z in arc(0, 1.716, w, h, r, 5)]
        g.pipe(path, d, c, m, 8, (0, 1, 0), True)
    outline = list(arc(0, 1.716, 0.969, 0.905, 0.074, 6))
    inds = [g.v(at(x, z), 'a4bdc4') for x, z in outline]
    centre = g.v(at(0, 1.716), 'd7eaf3')
    for i in range(len(inds)):
        g.face((centre, inds[i - 1], inds[i]), 'glass', True)
    for _ in range(142):
        x = rng.choice([-1, 1]) * rng.uniform(0.347, 0.457)
        z = rng.uniform(1.335, 2.12)
        r = rng.uniform(0.0011, 0.0048)
        g.patch(
            [
                at(x - r, z, -0.011),
                at(x, z - r * 0.9, -0.011),
                at(x + r, z, -0.011),
                at(x + 0.0004, z + r * r * 1389, -0.011),
            ],
            rng.choice(['8c8981', 'f0d6a4', 'bacee7']),
            'steel',
        )
    for i in range(24):
        x = rng.choice([-1, 1]) * rng.uniform(0.355, 0.456)
        z = rng.uniform(1.354, 2.101)
        h = rng.uniform(0.024, 0.11)
        g.pipe(
            [at(x, z, -0.008), at(x - 0.002, z + h * 0.31, -0.008), at(x + 0.001, z + h, -0.008)],
            [0.0044, 0.0016, 0.0004],
            rng.choice(['f7d2aa', '7799bf', 'a3c0c8']),
            'steel',
            5,
        )
    g.pipe(
        [at(-0.182, 1.239, -0.064), at(-0.123, 1.269, -0.06), at(0.119, 1.4, -0.06)],
        0.013,
        '393237',
        'steel',
        7,
    )
    g.pipe([at(-0.19, 1.257, -0.068), at(-0.196, 1.239, -0.023)], 0.027, '352a27', 'rubber', 12)
    g.pipe([at(-0.155, 1.251, -0.041), at(0.243, 1.46, -0.042)], (0.009, 0.012), '28252a', 'rubber', 6)
    for s in (-1, 1):
        for j in range(5):
            x = s * (0.408 + 0.028 * sin(j * 0.9))
            z = 2.13 - 0.043 * j
            g.ball(
                at(x, z, 0.069),
                0.042 - j * 0.003,
                rng.choice(['ffba14', 'ef7611', 'ef5507']),
                'matte',
                8,
                5,
                grain=0.22,
                flat=True,
            )
    # Single meter behind the post, facing the driver.
    g.box((-0.398, 0.219, 1.252), (0.06, 0.172, 0.115), DARK, 'steel', 0.008)
    g.box((-0.393, 0.295, 1.29), (0.153, 0.123, 0.12), DARK, 'rubber', 0.013)
    g.box((-0.393, 0.36, 1.297), (0.121, 0.009, 0.082), '17211d', 'eye')
    g.pipe([(0, 0.175, 1.086), (0, 0.354, 1.13), (0, 0.395, 1.175)], 0.038, DARK, 'steel')
    for s in (-1, 1):
        g.pipe(
            [(s * 0.06, 0.39, 1.176), (s * 0.165, 0.208, 1.329), (s * 0.451, 0.193, 1.329)],
            0.016,
            STEEL,
            'steel',
        )
        g.pipe([(s * 0.282, 0.193, 1.329), (s * 0.432, 0.193, 1.329)], 0.024, '3b2b26', 'rubber', 10)
    g.pipe([(-0.328, 0.193, 1.329), (0.328, 0.193, 1.329)], 0.014, '86796c', 'steel', 9)
    # Lemon and chillies strung through the marigolds, clear of the driver's eyes.
    g.pipe([(-0.425, 0.22, 2.18), (-0.429, 0.216, 1.803)], 0.0033, 'cf9849', 'matte', 5)
    g.ball((-0.427, 0.21, 1.819), (0.039, 0.034, 0.036), 'efbe0e', 'matte', 10, 6)
    for i in range(5):
        x = (-1) ** i * 0.053
        z = 1.855 + i * 0.013
        g.pipe(
            [
                (-0.431 - x * 0.25, 0.20, z),
                (-0.423 + x * 0.26, 0.196, z),
                (-0.428 + x, 0.201, z - 0.016),
                (-0.43 + x * 1.34, 0.208, z - 0.049),
            ],
            [0.007, 0.013, 0.010, 0.002],
            '5e9c2a' if i % 2 else '436b1c',
            'matte',
            6,
        )


def hood(g):
    # Section in XZ, extrusion towards the back. Rolled stitched cover.
    profile = [
        (-0.526, 2.153),
        (-0.532, 2.192),
        (-0.516, 2.305),
        (-0.476, 2.366),
        (-0.408, 2.414),
        (-0.316, 2.441),
        (-0.17, 2.451),
        (0, 2.456),
        (0.17, 2.451),
        (0.316, 2.441),
        (0.408, 2.414),
        (0.476, 2.366),
        (0.516, 2.305),
        (0.532, 2.192),
        (0.526, 2.153),
    ]
    rings = []
    for y, dz in [
        (0.063, 0),
        (0.074, 0.008),
        (0.114, 0.016),
        (0.18, 0.013),
        (0.5, 0.026),
        (0.99, 0.035),
        (1.423, 0.022),
        (1.921, -0.023),
        (2.004, -0.059),
        (2.044, -0.105),
    ]:
        rings.append([g.v((x, y, z + dz), tone(HOOD, 1 - 0.15 * abs(x))) for x, z in profile])
    # The canopy is hollow above the driver's head.
    for a, b in itertools.pairwise(rings):
        g.join(a, b, 'enamel', closed=False)
    g.face(rings[0][::-1], 'enamel', True)
    g.face(rings[-1], 'enamel', True)
    inner = []
    for ring in rings:
        inner.append([g.v((g.xyz[v].x * 0.976, g.xyz[v].y, g.xyz[v].z - 0.013), '7d592c') for v in ring])
    for a, b in itertools.pairwise(inner):
        g.join(b, a, 'vinyl', closed=False)
    for y in (0.33, 1.04, 1.84):
        g.pipe([(x * 0.966, y, z - 0.035) for x, z in profile], 0.012, '443124', 'steel', 6)
    g.pipe([(x, 0.052, z - 0.014) for x, z in profile], 0.009, 'f7c247', 'enamel', 6)
    g.pipe([(-0.516, 0.062, 2.158), (0, 0.052, 2.170), (0.516, 0.062, 2.158)], 0.009, SEAM, 'enamel', 6)
    lettering(g)
    for s in (-1, 1):
        g.pipe([g.xyz[row[0 if s < 0 else -1]] for row in rings], 0.014, 'd18b26', 'vinyl', 6)
        for y in (0.224, 1.04, 1.956):
            g.pipe([(s * 0.493, y, 0.41), (s * 0.499, y, 2.186)], 0.022, '383033', 'steel', 8)
        g.box((s * 0.493, 1.795, 0.786), (0.069, 0.57, 0.538), GREEN, 'enamel', 0.024)
        g.box((s * 0.502, 1.846, 1.574), (0.049, 0.425, 1.154), HOOD, 'vinyl', 0.021)
        g.pipe([(s * 0.526, 1.497, 0.987), (s * 0.526, 2.042, 0.987)], 0.014, EDGE, 'enamel')
        g.pipe([(s * 0.515, 1.634, 1.035), (s * 0.515, 1.634, 2.153)], 0.011, SEAM, 'vinyl', 6)
        g.pipe(
            [(s * 0.469, 0.985, 0.40), (s * 0.469, 0.985, 1.399), (s * 0.459, 1.03, 1.448)],
            0.018,
            STEEL,
            'steel',
        )
        g.box((s * 0.48, 0.999, 0.691), (0.046, 0.086, 0.521), GREEN, 'enamel', 0.012)
        g.pipe(
            [(s * 0.483, 1.005, 0.873), (s * 0.488, 1.165, 0.844), (s * 0.487, 1.505, 0.883)],
            0.011,
            '877047',
            'steel',
            7,
        )
        g.box((s * 0.493, 0.754, 0.47), (0.062, 0.488, 0.094), GREEN, 'enamel', 0.016)
        # Small round mirror tucked against the post as in a crowded auto stand.
        g.pipe(
            [(s * 0.493, 0.223, 1.756), (s * 0.507, 0.285, 1.796), (s * 0.509, 0.326, 1.833)],
            0.009,
            '38302c',
        )
        g.ball(
            (s * 0.511, 0.326, 1.835), (0.047, 0.018, 0.054), '211d20', 'rubber', 12, 6, (0, 0, s * 0.74)
        )
        g.ball((s * 0.5, 0.34, 1.835), (0.041, 0.015, 0.05), 'a9c4cb', 'steel', 12, 6, (0, 0, s * 0.74))
    g.pipe([(-0.46, 1.03, 1.448), (0.46, 1.03, 1.448)], 0.018, STEEL, 'steel')
    g.pipe([(-0.47, 1.991, 2.077), (-0.47, 2.048, 1.811), (-0.47, 2.048, 1.221)], 0.016, SEAM)
    g.box((0, 1.836, 0.741), (1.015, 0.466, 0.532), GREEN, 'enamel', 0.069)
    for z, h in ((1.274, 0.552), (1.99, 0.191)):
        g.box((0, 2.022, z), (1.007, 0.055, h), HOOD, 'vinyl', 0.023)
    for s in (-1, 1):
        g.box((s * 0.412, 2.02, 1.729), (0.181, 0.06, 0.431), HOOD, 'vinyl', 0.021)
        g.box((s * 0.364, 2.077, 0.693), (0.135, 0.052, 0.243), '271e21', 'rubber', 0.018)
        g.box((s * 0.364, 2.104, 0.716), (0.105, 0.04, 0.142), 'be281c', 'eye', 0.013)
        g.box((s * 0.364, 2.108, 0.61), (0.103, 0.039, 0.041), 'f78f14', 'eye', 0.011)
    g.pipe(
        [(x, 2.053, z) for x, z in arc(0, 1.73, 0.674, 0.372, 0.051, 4)],
        0.013,
        DARK,
        'rubber',
        6,
        (0, 1, 0),
        True,
    )
    g.box((0, 2.022, 1.73), (0.654, 0.017, 0.364), 'a4b6b6', 'glass')
    g.box((0, 2.061, 0.516), (0.989, 0.079, 0.055), HOOD, 'enamel', 0.017)
    for z in [0.595, 0.64, 0.685, 0.73, 0.775, 0.82]:
        g.box((0, 2.071, z), (0.402, 0.026, 0.021), EDGE, 'enamel', 0.006, n=1)
    # Driver saddle, full rear bench, a split repaired in two shades of tape.
    g.box((0, 0.762, 0.549), (0.537, 0.438, 0.302), EDGE, 'enamel', 0.021)
    g.box((0, 0.718, 0.696), (0.608, 0.449, 0.099), SEAT, 'vinyl', 0.047)
    g.box((0, 0.958, 1.022), (0.663, 0.094, 0.657), SEAT, 'vinyl', 0.046)
    g.box((0, 1.789, 1.227), (0.926, 0.161, 0.598), SEAT, 'vinyl', 0.072)
    g.box((0, 1.591, 0.644), (0.881, 0.451, 0.335), EDGE, 'enamel', 0.045)
    g.box((0, 1.599, 0.878), (0.947, 0.548, 0.174), '55312b', 'vinyl', 0.079)
    g.pipe([(-0.433, 1.324, 0.875), (0.433, 1.324, 0.875)], 0.005, 'cb955f', 'vinyl', 6)
    for x in (-0.316, -0.267):
        g.box((x, 1.473, 0.967), (0.053, 0.19, 0.006), '74645a', 'rubber', 0, (0, 0, 0.13))


def rickshaw():
    g = Mesh('Bengaluru Auto')
    rng = Random(560034)
    running_gear(g)
    cowl(g, rng)
    windscreen(g, rng)
    hood(g)
    return g.finish()
