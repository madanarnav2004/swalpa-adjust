"""Sculpt profiles and silhouettes. No face cards, scanned meshes or painted eyes."""

from math import cos, pi, sin, tau

from mathutils import Vector as V

from cast import HAIR, INK, SKIN
from geometry import bez, tone
from rig import SIDES

# Jaw, cheek, crown radii, superellipse power, nose reach
PROFILE = [
    (0.146, 0.166, 0.172, 0.43, 0.23),
    (0.211, 0.226, 0.179, 0.75, 0.253),
    (0.19, 0.175, 0.173, 0.36, 0.259),
    (0.130, 0.155, 0.166, 0.52, 0.309),
    (0.138, 0.177, 0.177, 0.48, 0.248),
]


def skull(g, i):
    chin, cheek, crown, e, reach = PROFILE[i]
    skin = SKIN[i]
    g.bind = 'head'
    lo = 1.454 if i != 1 else 1.434
    g.loft(
        [
            (lo, 0.74 * chin, 0.094, 0, -0.016, 0.76, {'head': 0.12, 'jaw': 0.88}),
            (lo + 0.012, 0.94 * chin, 0.125, 0, -0.008, 0.9, {'head': 0.25, 'jaw': 0.75}),
            (lo + 0.026, chin, 0.142, 0, -0.003, 1, {'head': 0.38, 'jaw': 0.62}),
            (1.514, chin * 1.02, 0.149, 0, 0, 1, {'head': 0.68, 'jaw': 0.32}),
            (1.55, (chin + cheek) * 0.5, 0.151, 0, 0, 1),
            (1.587, cheek, 0.154, 0, 0, 1.03),
            (1.66, cheek, 0.153),
            (1.73, crown, 0.158),
            (1.797, crown, 0.159),
            (1.841, crown * 0.98, 0.155),
            (1.878, crown * 0.91, 0.147),
            (1.911, crown * 0.77, 0.129),
            (1.939, crown * 0.55, 0.096),
            (1.953, crown * 0.28, 0.050),
            (1.956, 0.024, 0.027),
        ],
        skin,
        'skin',
        24,
        e,
    )
    for s in (-1, 1):
        x = s * (cheek + 0.022)
        g.ball((x, 0, 1.599), (0.054, 0.048, 0.067), tone(skin, 0.97), 'skin', 12, 8, (0, s * 0.46, 0))
        g.ball(
            (x + s * 0.006, -0.043, 1.60),
            (0.034, 0.012, 0.043),
            tone(skin, 0.58),
            'skin',
            10,
            6,
            (0, s * 0.46, 0),
        )
        path = [
            (x + s * (0.006 + 0.036 * cos(t)), -0.046, 1.607 + 0.042 * sin(t))
            for t in [j * 0.48 - 0.61 for j in range(8)]
        ]
        g.pipe(path, 0.007, tone(skin, 1.17), 'skin', 6)
    # A tapered bridge with a bevel at the nostrils.
    width = [0.027, 0.043, 0.035, 0.026, 0.031][i]
    g.loft(
        [
            (1.588, width * 0.53, (reach - 0.145) * 0.27, 0, -(reach + 0.146) / 2, 0.68),
            (1.599, width, (reach - 0.135) / 2, 0, -(reach + 0.135) / 2, 0.89),
            (1.62, width, (reach - 0.134) / 2, 0, -(reach + 0.134) / 2),
            (1.688, width * 0.62, 0.03, 0, -0.163),
            (1.75, 0.013, 0.015, 0, -0.157),
        ],
        tone(skin, 0.95),
        'skin',
        12,
        0.59,
    )
    if i == 1:
        for j in range(3):
            g.pipe(
                [
                    (0.076 * t, -0.161 + 0.013 * t * t + j * 0.004, 1.827 + j * 0.023 + 0.003 * (1 - t * t))
                    for t in (-1, -0.55, 0, 0.55, 1)
                ],
                0.0057,
                'fff0d4',
                'matte',
                6,
            )
    if i == 3:
        g.ball((-0.113, -0.147, 1.602), 0.008, '64351e', 'matte', 8, 5)
    # Inner mouth is a dark flexible pocket. The lower rim follows the jaw.
    w = 0.027 if i == 0 else 0.051
    z = 1.517 if i != 4 else 1.51
    y = -0.153 if i != 1 else -0.154
    h = 0.012 if i == 0 else 0.005
    # Blend the corners of the lip into the hinge, including the rolled edge.
    g.bind = 'jaw'
    start = g.start()
    g.pipe(
        [
            (w * 1.16 * cos(t), y - 0.001, z + h * 1.24 * sin(t))
            for t in [pi + j * pi / 12 for j in range(13)]
        ],
        0.005,
        tone(skin, 1.14),
        'skin',
        6,
    )
    stride = (g.start() - start) // 13
    high, low = [], []
    for j in range(13):
        t = j * pi / 12
        x = w * cos(t)
        height = sin(t)
        drop = 0.50 + height * 0.5
        weight = {'head': 1 - drop, 'jaw': drop}
        for k in range(stride):
            g.weights[start + j * stride + k] = weight
        if j in (0, 12):
            corner = g.v((x, y - 0.005, z), '3c1016', weight)
            high.append(corner)
            low.append(corner)
        else:
            high.append(g.v((x, y - 0.005, z + h * height), '2a0d13', {'head': drop, 'jaw': 1 - drop}))
            low.append(g.v((x, y - 0.005, z - h * height), '531618', weight))
        if j:
            outline = (high[j - 1], high[j], low[j], low[j - 1])
            g.face(list(dict.fromkeys(outline)), 'matte', True)
    g.bind = 'head'


def eyes(g, i):
    for s, k in SIDES:
        x = s * 0.076
        z = 1.695
        w, h = (
            (0.066, 0.072)
            if not i
            else [None, (0.058, 0.057), (0.061, 0.057), (0.054, 0.058), (0.056, 0.047)][i]
        )
        g.bind = 'eye' + k
        g.ball((x, -0.142, z), (w, 0.059, h), 'fff6e9', 'eye', 16, 11)
        # Eye highlights are modelled, so the performance survives diffuse mobile light.
        r = 0.026 if i == 0 else 0.02
        g.ball((x, -0.199, z), (r, 0.009, r * 1.08), '49271f', 'eye', 12, 7)
        g.ball((x, -0.205, z + 0.002), (r * 0.89, 0.006, r * 0.93), '181522', 'eye', 12, 7)
        g.ball((x + 0.007, -0.211, z + 0.011), 0.0044, 'fff6da', 'eye', 7, 4)
        g.bind = 'brow' + k
        if i == 0:
            p = [
                (s * 0.02, -0.168, 1.787),
                (s * 0.055, -0.169, 1.798),
                (s * 0.116, -0.159, 1.781),
                (s * 0.139, -0.151, 1.767),
            ]
            g.pipe(p, [(0.011, 0.013), (0.014, 0.017), (0.012, 0.015), (0.01, 0.01)], INK, 'hair', 8)
        else:
            mid = [0, 1.75, 1.74, 1.745, 1.729][i]
            g.box(
                (x, -0.196, mid),
                (0.134, 0.041, 0.048 if i != 4 else 0.036),
                INK,
                'hair',
                0.006,
                (0, -0.045 * s, 0),
                1,
            )
        g.bind = 'head'
        if i == 1:
            g.ring((x, -0.22, z), (0.068, 0.066), 0.005, '33242a', 'steel', 24, 6)
            g.pipe(
                [
                    (x + s * 0.066, -0.221, z + 0.008),
                    (s * 0.211, -0.149, z + 0.009),
                    (s * 0.229, -0.025, z - 0.026),
                ],
                0.0046,
                '36201a',
                'steel',
                6,
            )
    if i == 1:
        g.pipe(
            [(-0.01, -0.221, z), (0.0, -0.224, z + 0.005), (0.01, -0.221, z)], 0.005, '382322', 'steel', 6
        )


def whiskers(g, i):
    if not i:
        return
    g.bind = 'head'
    curves = {
        1: (
            [(-0.004, -0.191, 1.56), (0.061, -0.24, 1.621), (0.134, -0.153, 1.472), (0.198, -0.124, 1.541)],
            [0.013, 0.033, 0.04, 0.04, 0.034, 0.028, 0.018, 0.01, 0.002],
        ),
        2: (
            [(-0.002, -0.191, 1.564), (0.074, -0.231, 1.625), (0.144, -0.215, 1.58), (0.186, -0.15, 1.485)],
            [0.022, 0.037, 0.041, 0.043, 0.04, 0.036, 0.033, 0.023, 0.006],
        ),
        3: (
            [
                (-0.003, -0.18, 1.557),
                (0.091, -0.242, 1.614),
                (0.193, -0.091, 1.497),
                (0.205, -0.097, 1.583),
            ],
            [0.012, 0.019, 0.018, 0.014, 0.011, 0.009, 0.007, 0.005, 0.001],
        ),
        4: (
            [
                (-0.004, -0.186, 1.563),
                (0.048, -0.209, 1.589),
                (0.121, -0.167, 1.575),
                (0.142, -0.133, 1.509),
            ],
            [0.016, 0.023, 0.025, 0.023, 0.021, 0.018, 0.014, 0.009, 0.004],
        ),
    }
    ctrl, sizes = curves[i]
    g.ball((0, -0.163, 1.562), (0.052, 0.032, 0.014 if i == 3 else 0.021), HAIR[i], 'hair', 10, 5)
    for s in [-1, 1]:
        path = bez([(x * s, y, z) for x, y, z in ctrl], 9)
        g.pipe(path, sizes, HAIR[i], 'hair', 10)
        if not g.crowd:
            for j in (-0.45, 0, 0.46):
                strand = [p + V((0, -size * 0.94, j * size)) for p, size in zip(path, sizes)]
                g.pipe(strand, 0.0018, tone(HAIR[i], 0.65 if j == 0 else 1.5), 'hair', 4)
    if i == 4:
        g.bind = 'jaw'
        g.loft(
            [
                (1.397, 0.012, 0.014, 0, -0.117),
                (1.423, 0.08, 0.097, 0, -0.065),
                (1.456, 0.131, 0.14, 0, -0.026),
                (1.497, 0.154, 0.162),
                (1.514, 0.153, 0.16),
            ],
            '211a20',
            'hair',
            16,
            0.62,
        )
        g.bind = 'head'
        for s in (-1, 1):
            g.pipe(
                [
                    (s * 0.172, -0.052, 1.68),
                    (s * 0.172, -0.079, 1.58),
                    (s * 0.136, -0.135, 1.508),
                    (s * 0.057, -0.157, 1.483),
                ],
                [0.014, 0.025, 0.04, 0.017],
                '201920',
                'hair',
                9,
            )


def coiffure(g, i):
    g.bind = 'head'
    c = HAIR[i]
    if i == 0:
        # Hand placed, faceted curls with an uneven silhouette.
        g.ball((0, 0.047, 1.78), (0.21, 0.177, 0.211), c, 'hair', 14, 9, e=0.78, flat=True)
        locks = [
            (-0.205, -0.006, 1.775, 0.079),
            (-0.165, -0.065, 1.851, 0.092),
            (-0.099, -0.095, 1.918, 0.086),
            (-0.026, -0.053, 1.96, 0.086),
            (0.068, -0.035, 1.953, 0.077),
            (0.132, -0.067, 1.91, 0.084),
            (0.187, -0.046, 1.838, 0.081),
            (0.205, 0.004, 1.77, 0.072),
            (-0.139, -0.132, 1.862, 0.061),
            (-0.053, -0.133, 1.903, 0.087),
            (0.055, -0.132, 1.89, 0.075),
            (0.13, -0.133, 1.857, 0.058),
        ]
        for j, (x, y, z, r) in enumerate(locks):
            g.ball(
                (x, y, z),
                (r * 1.14, r * 0.88, r),
                tone(c, 0.79 + 0.28 * (j % 4)),
                'hair',
                7,
                5,
                (0.28 * cos(j), sin(j * 3.1 + 0.14) * 0.72, j * 0.8),
                0.75,
                True,
                0.105,
            )
        return
    if i == 1:
        for s in [-1, 1]:
            g.ball((s * 0.174, 0.042, 1.762), (0.063, 0.113, 0.091), '81776d', 'hair', 10, 7)
            for j in range(6 if not g.crowd else 3):
                g.pipe(
                    bez(
                        [
                            (s * 0.164, 0.015, 1.717 + j * 0.016),
                            (s * 0.198, -0.048, 1.751 + j * 0.01),
                            (s * 0.246, -0.024, 1.73 + j * 0.014),
                            (s * (0.235 + 0.004 * j), 0, 1.763 + j * 0.017),
                        ],
                        5,
                    ),
                    [0.019, 0.024, 0.019, 0.014, 0.006],
                    tone(c, 0.58 + 0.1 * j),
                    'hair',
                    6,
                )
        return
    g.ball((0, 0.052, 1.806), (0.194, 0.155, 0.176), c, 'hair', 14, 8, e=0.77)
    for s in [-1, 1]:
        g.ball((s * 0.16, 0.015, 1.786), (0.04, 0.094, 0.109), c, 'hair', 10, 6, (0, 0.08 * s, 0), 0.81)
    if i == 2:
        for j in range(12):
            a = j * tau / 12
            g.ball(
                (0.162 * cos(a), 0.14 * sin(a), 1.888 + 0.016 * cos(j * 7)),
                (0.061, 0.061, 0.065),
                tone(c, 1 + 0.26 * sin(j)),
                'hair',
                9,
                6,
            )
        for j in range(6):
            g.ball(
                (-0.156 + j * 0.061, -0.137, 1.879 + 0.019 * sin(j * 0.8)),
                (0.052, 0.049, 0.053),
                c,
                'hair',
                9,
                6,
            )
    if i in (3, 4):
        y = -0.071 if i == 3 else -0.088
        z = 1.913 if i == 3 else 1.933
        g.ball(
            (0.003, y, z),
            (0.19, 0.12, 0.074 if i == 3 else 0.096),
            c,
            'hair',
            16,
            9,
            (0, 0.13 if i == 3 else -0.106, 0),
            0.76,
        )
        for j in range(9 if not g.crowd else 4):
            if i == 3:
                q = bez(
                    [
                        (-0.184, -0.057, 1.80 + j * 0.009),
                        (-0.096, -0.261, 1.868 + j * 0.013),
                        (0.038, -0.19, 1.959 + j * 0.006),
                        (0.134, -0.069, 1.940),
                    ],
                    7,
                )
            else:
                x = -0.124 + j * 0.033
                q = bez(
                    [
                        (x - 0.026, -0.132, 1.852),
                        (x + 0.061, -0.298, 1.931),
                        (x + 0.079, -0.140, 2.092),
                        (x - 0.017, 0.01, 1.974),
                    ],
                    8,
                )
            g.pipe(
                q,
                [0.005] + [0.011 if i == 3 else 0.016] * (len(q) - 2) + [0.004],
                tone(c, 1.25 + 0.52 * sin(j * 5)),
                'hair',
                6,
            )


def portrait(g, i):
    skull(g, i)
    eyes(g, i)
    coiffure(g, i)
    whiskers(g, i)
