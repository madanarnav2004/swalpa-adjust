"""The red travelling case and a cutaway pair of precast spans."""

import itertools
from math import cos, pi, sin
from random import Random

from geometry import Mesh, arc, tone

CASE_HEIGHT = 0.533


def suitcase():
    g = Mesh('Red suitcase')
    rng = Random(560095)
    leather = 'b22b24'
    piping = '671f16'
    brass = 'b1834f'
    z = 0.269
    # Two moulded halves. A dark welt, lock plates and sewn edge piping.
    for s in [-1, 1]:
        g.box((0, s * 0.103, z), (1.012, 0.518, 0.203), leather, 'hide', 0.069, (pi / 2, 0, 0), 5)
        outline = list(arc(0, z, 0.963, 0.476, 0.056, 6))
        g.pipe([(x, s * 0.2008, h) for x, h in outline], 0.006, piping, 'vinyl', 6, (0, 1, 0), True)
        g.pipe(
            [(x, s * 0.2054, h) for x, h in arc(0, z, 0.924, 0.432, 0.048, 5)],
            0.0021,
            'e27648',
            'hide',
            5,
            (0, 1, 0),
            True,
        )
        # The deep panel is worn through where the case gets put down.
        for _ in range(138):
            x = rng.uniform(-0.44, 0.44)
            u = rng.uniform(0.059, 0.468)
            if abs(x) < 0.31 and u > 0.16:
                continue
            a = rng.uniform(0.002, 0.012)
            k = rng.uniform(0.32, 1.6)
            y = s * 0.2051
            g.patch(
                [
                    (x - a, y, u),
                    (x - a * 0.8, y, u - a * k),
                    (x + a * 0.5, y, u - 0.003),
                    (x + a * 0.7, y, u + a * 0.78 * k),
                    (x, y, u + a * 0.35),
                ],
                rng.choice(['cf7654', '8d2f20', 'da8851', 'd34526', '873529']),
                'matte',
                s > 0,
            )
        for j in range(13):
            x = rng.choice([-1, 1]) * rng.uniform(0.29, 0.418)
            u = rng.uniform(0.095, 0.444)
            t = rng.uniform(-0.026, 0.029)
            g.pipe(
                [(x, s * 0.2053, u - 0.027), (x + t * 0.38, s * 0.2053, u), (x + t, s * 0.2053, u + 0.018)],
                [0.0006, 0.0023, 0.0004],
                rng.choice(['761d1f', 'e2895b']),
                'hide',
                4,
            )
        if s < 0:
            # Centuries of sticker residue, with torn edges and no printed marks.
            for transform, points in [
                (
                    (-0.321, 0.28, 0.14),
                    [
                        (-0.049, -0.023),
                        (0.009, -0.018),
                        (0.024, -0.03),
                        (0.016, 0.064),
                        (-0.004, 0.033),
                        (-0.006, 0.055),
                    ],
                ),
                (
                    (0.321, 0.37, -0.056),
                    [
                        (-0.057, -0.008),
                        (-0.027, -0.005),
                        (0.05, -0.009),
                        (0.053, -0.002),
                        (0.049, 0.009),
                        (-0.053, 0.01),
                    ],
                ),
            ]:
                x0, z0, a = transform
                ps = [
                    (x0 + x * cos(a) - z * sin(a), -0.2056, z0 + x * sin(a) + z * cos(a)) for x, z in points
                ]
                g.patch(ps, 'ae7856', 'matte')
                g.pipe(ps[:3], 0.0014, '714635', 'hide', 4)
        for side in (-1, 1):
            # Formed corner shields with a scalloped inner edge.
            for vertical in (-1, 1):
                path = [
                    (0.378, 0.246),
                    (0.456, 0.246),
                    (0.482, 0.227),
                    (0.491, 0.197),
                    (0.491, 0.136),
                    (0.43, 0.136),
                    (0.403, 0.157),
                    (0.403, 0.199),
                    (0.378, 0.211),
                ]
                g.patch([(side * x, s * 0.207, z + vertical * v) for x, v in path], '60382b', 'matte')
                g.pipe(
                    [(side * x, s * 0.207, z + vertical * v) for x, v in path],
                    0.0045,
                    brass,
                    'steel',
                    5,
                    (0, 1, 0),
                    True,
                )
                for x, v in [(0.446, 0.169), (0.414, 0.224)]:
                    g.ball(
                        (side * x, s * 0.211, z + vertical * v), (0.011, 0.005, 0.011), brass, 'steel', 8, 5
                    )
        g.box((s * 0.318, 0, 0.526), (0.107, 0.116, 0.013), '6b3830', 'steel', 0.005)
        g.box((s * 0.318, -0.011, 0.537), (0.069, 0.083, 0.013), brass, 'steel', 0.005)
        g.box((s * 0.355, 0, 0.011), (0.105, 0.297, 0.022), '361d1b', 'rubber', 0.01)
    g.pipe(
        [(x, 0, h) for x, h in arc(0, z, 1.011, 0.515, 0.065, 5)],
        (0.012, 0.004),
        piping,
        'vinyl',
        6,
        (0, 1, 0),
        True,
    )
    g.box((0, 0, 0.525), (0.373, 0.093, 0.012), piping, 'vinyl', 0.005)
    g.pipe(
        [
            (-0.141, 0, 0.525),
            (-0.125, 0, 0.544),
            (-0.085, 0, 0.549),
            (0.085, 0, 0.549),
            (0.125, 0, 0.544),
            (0.141, 0, 0.525),
        ],
        (0.021, 0.014),
        '4c2c27',
        'vinyl',
        8,
    )
    return g.finish()


# The vertical section looks down the longitudinal axis (+/- X).
# A cantilever wing each side, tapered webs and an actual empty post-tension box.
OUTER = [
    (-4.53, 7.53),
    (-4.53, 7.26),
    (-2.734, 7.13),
    (-1.732, 5.72),
    (-1.56, 5.65),
    (1.56, 5.65),
    (1.732, 5.72),
    (2.734, 7.13),
    (4.53, 7.26),
    (4.53, 7.53),
]
INNER = [
    (-2.45, 7.268),
    (-2.443, 7.22),
    (-2.346, 7.128),
    (-1.51, 5.985),
    (-1.44, 5.952),
    (1.44, 5.952),
    (1.51, 5.985),
    (2.346, 7.128),
    (2.443, 7.22),
    (2.45, 7.268),
]
GAP = 3.34
CEMENT = 'aba299'
RUST = '85492d'


def deck(g, x1, x2, c):
    def section(x, path, col):
        return [g.v((x, y, z), tone(col, 0.75 if z < 6.5 else 1)) for y, z in path]

    left, r = sorted([x1, x2])
    a, b = [section(x, OUTER, c) for x in (left, r)]
    u, v = [section(x, INNER, tone(c, 0.51)) for x in (left, r)]
    g.join(a, b, 'cement', True)
    g.join(v, u, 'cement', True)
    g.join(u, a, 'cement', True)
    g.join(b, v, 'cement', True)


def pier(g, x):
    g.box((x, 0, 0.152), (2.24, 2.559, 0.304), '867a69', 'cement', 0.064)
    profile = [
        (0.29, 0.734, 0.823, 0.68),
        (0.389, 0.744, 0.832, 0.72),
        (0.511, 0.712, 0.813, 0.76),
        (1.1, 0.709, 0.808, 0.86),
        (3.887, 0.693, 0.79, 0.95),
        (4.099, 0.717, 0.87, 0.83),
        (4.206, 0.76, 1.07, 0.8),
        (4.369, 0.865, 1.34, 0.88),
        (4.51, 0.951, 1.682, 0.94),
        (4.666, 1.037, 1.856, 0.97),
        (4.81, 1.08, 1.935, 1),
        (5.33, 1.083, 1.943, 1),
        (5.397, 1.068, 1.93, 0.87),
    ]
    g.loft([(z, w, d, x, 0, t) for z, w, d, t in profile], 'aca39a', 'cement', 24, 0.42)
    for h, w, d in [(0.53, 1.426, 1.647), (4.113, 1.449, 1.777), (4.8, 2.173, 3.861)]:
        g.loft(
            [(h - 0.009, w / 2, d / 2, x, 0, 0.88), (h + 0.01, w / 2, d / 2, x, 0)],
            '80756e',
            'cement',
            24,
            0.42,
        )
    for side in (-1, 1):
        for z in (1.2, 2.5, 3.80):
            for dx in (-0.405, 0.405):
                g.pipe([(x + dx, side * 0.747, z), (x + dx, side * 0.824, z)], 0.026, '5d544d', 'cement', 7)
        for y in (-1.19, 1.19):
            g.box((x + side * 0.478, y, 5.507), (0.772, 0.61, 0.241), '625a51', 'cement', 0.022, n=1)
            g.box((x + side * 0.478, y, 5.616), (0.612, 0.516, 0.071), '302f2d', 'rubber')
    # Long water tracks following the actual flare of the cap.
    rng = Random(197 + int(abs(x) * 100))
    for s in [-1, 1]:
        for j in range(14):
            y = rng.uniform(-0.74, 0.74)
            k = rng.randint(0, 6)
            ring = []
            for z, w, d, v in profile[k:]:
                u = x + s * w * ((1 - abs(y) ** (2 / 0.42)) ** (0.42 / 2) + 0.004)
                ring.append([g.v((u, y * d + off, z), tone('827970', v)) for off in (0, 0.024)])
            for a, b in itertools.pairwise(ring):
                g.join(a, b, 'cement', True, False)


def squatter(g):
    """The only one with a connection across the gap."""
    x, y, h = 1.255, -4.457, 7.485
    for s in (-1, 1):
        g.pipe(
            [
                (x + 0.025 * s - 0.034, y + 0.026 * s, h),
                (x + 0.025 * s, y + 0.026 * s, h),
                (x + 0.033 * s, y + 0.027 * s, h + 0.091),
            ],
            0.009,
            '9e4b41',
            'oxides',
            5,
        )
    g.ball((x, y, h + 0.151), (0.145, 0.077, 0.081), '8792aa', 'oxides', 11, 6, (0, 0.38, 0))
    g.ball((x - 0.089, y, h + 0.215), (0.071, 0.058, 0.093), '517277', 'oxides', 9, 6, (0, -0.2, 0))
    g.ball((x - 0.11, y, h + 0.296), (0.062, 0.058, 0.062), '9493a1', 'oxides', 10, 6)
    g.pipe([(x - 0.155, y, h + 0.295), (x - 0.212, y, h + 0.277)], [0.022, 0.005], '35313b', 'oxides', 6)
    g.ball((x - 0.125, y - 0.055, h + 0.301), 0.009, '181321', 'oxides', 6, 4)
    g.pipe(
        [(x + 0.085, y, h + 0.139), (x + 0.248, y, h + 0.06)],
        [(0.046, 0.039), (0.058, 0.011)],
        '363342',
        'oxides',
        6,
    )
    for s in (-1, 1):
        g.ball(
            (x + 0.024, y + s * 0.056, h + 0.167),
            (0.139, 0.04, 0.058),
            '514e61',
            'oxides',
            10,
            5,
            (0, 0.35, 0),
        )


def flyover():
    g = Mesh('Ejipura • two unfinished spans')
    rng = Random(560047)
    for s in (-1, 1):
        x = s * GAP / 2
        start = g.start()
        pier(g, s * 4.385)
        for j in range(4):
            a = x + s * 2.391 * j
            deck(g, a, a + s * 2.375, tone(CEMENT, rng.uniform(0.88, 1.11)))
            g.box((a + s * 1.186, 0, 7.565), (2.378, 8.667, 0.079), '766a61', 'cement')
            for k in (-1, 1):
                y = k * 4.372
                g.box((a + s * 1.187, y, 7.711), (2.368, 0.297, 0.424), 'b8b1a6', 'cement', 0.018, n=1)
                for m in range(5):
                    u = a + s * (0.2 + 0.475 * m)
                    g.pipe([(u, k * 4.493, 7.653), (u, k * 4.531, 7.653)], 0.034, '534942', 'cement', 6)
                if j == 0:
                    for m in range(7):
                        u = a + s * (0.13 + 0.34 * m)
                        height = rng.uniform(8.32, 8.99)
                        g.pipe(
                            [
                                (u, y - 0.086, 7.91),
                                (u, y - 0.086, height - 0.07),
                                (u, y - 0.055, height),
                                (u, y + 0.072, height),
                                (u, y + 0.094, height - 0.071),
                                (u, y + 0.094, 7.89),
                            ],
                            0.019,
                            tone(RUST, rng.uniform(0.6, 1.15)),
                            'oxides',
                            6,
                        )
                    for h in [8.06, 8.292]:
                        g.pipe(
                            [
                                (x - s * rng.uniform(0.08, 0.378), y - 0.105, h),
                                (x + s * 2.33, y - 0.105, h),
                            ],
                            0.023,
                            RUST,
                            'oxides',
                            6,
                        )
                    for h in [7.28, 7.44, 7.73]:
                        for dy in (-0.085, 0.064):
                            g.pipe(
                                [
                                    (x, y + dy, h),
                                    (
                                        x
                                        - s
                                        * (
                                            {7.44: 0.86, 7.73: 0.168}.get(h, 0.65)
                                            if s > 0 and k < 0
                                            else rng.uniform(0.37, 0.91)
                                        ),
                                        y + dy,
                                        h,
                                    ),
                                ],
                                0.024,
                                RUST,
                                'oxides',
                                6,
                            )
                if j == 1:
                    # Partial cage with individual tie loops and uneven, bent ends.
                    for m in range(5):
                        u = a + s * (0.23 + 0.465 * m)
                        g.pipe(
                            [
                                (u, y, 7.91),
                                (u, y, 8.11),
                                (u + s * rng.uniform(-0.04, 0.04), y, 8.41 + (m % 2) * 0.7),
                            ],
                            0.02,
                            RUST,
                            'oxides',
                            6,
                        )
                    for z in [8.04, 8.235]:
                        g.pipe(
                            [(a - s * 0.18, y - 0.02, z), (a + s * 2.43, y - 0.02, z + 0.046)],
                            0.019,
                            RUST,
                            'oxides',
                            6,
                        )
        # Anchorage ducts and shear keys around the open end of the last precast section.
        for k in (-1, 1):
            for j in range(6):
                y = k * (1.51 + 0.16 * j)
                h = 5.81 + 0.222 * j
                g.pipe([(x + s * 0.012, y, h), (x - s * 0.016, y, h)], 0.045, '393736', 'cement', 8)
            for j in range(3):
                y = k * (1.797 + 0.16 * j)
                h = 6.16 + 0.222 * j
                g.box(
                    (x - s * 0.051, y, h), (0.105, 0.158, 0.081), 'afa391', 'cement', 0, (k * 0.967, 0, 0)
                )
            for j in range(3):
                y = k * (0.992 + 0.18 * j)
                g.pipe([(x + s * 0.01, y, 5.794), (x - s * 0.014, y, 5.794)], 0.056, '383532', 'cement', 8)
        # Keep the exposed bearings clear and the opening tall enough in the portrait crop.
        for p in g.xyz[start:]:
            if p.z < 5.65:
                p.z *= 1.079
            elif p.z < 7.53:
                p.z += 0.44635 * (7.53 - p.z) / 1.88
        for j in range(55):
            u = x + s * rng.uniform(0.09, 4.2)
            length = rng.uniform(0.042, 0.316)
            g.patch(
                [
                    (u, -4.522, 7.905),
                    (u + s * 0.027, -4.522, 7.895),
                    (u + s * 0.034, -4.522, 7.903 - length),
                ],
                rng.choice(['82736c', '6d625c', '928980']),
                'oxides',
            )
    squatter(g)
    return g.finish()
