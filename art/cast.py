"""Full-body characters. Sculpted profiles stay independent of the shared rig."""

from math import cos, sin, tau

from geometry import Mesh, tone
from rig import SIDES, skeleton

NAMES = ['bachelor', 'driver-silver', 'driver-curls', 'driver-pencil', 'driver-quiff']
SKIN = ['c16a40', 'ad633f', 'a65a38', 'c06c41', '91482b']
HAIR = ['211b29', 'cbc1ad', '221a20', '241b1b', '201b22']
INK = '241925'
SHIRT = ['fff1dd', 'cf9a62', 'c18c52', 'd19d65', 'b9824a']
PANTS = ['435986', '96724f', '806047', '95714b', '886044']


def shoes(g, i):
    for s, k in SIDES:
        x = 0.091 * s
        g.bind = 'foot' + k
        upper = 'caae91' if not i else '43281f'
        g.loft(
            [
                (0, 0.063, 0.124, x, -0.053, 0.6),
                (0.009, 0.072, 0.132, x, -0.053),
                (0.022, 0.073, 0.133, x, -0.053),
                (0.030, 0.072, 0.133, x, -0.053, 0.93),
            ],
            'b5321c' if not i else '2e2221',
            'rubber',
            14,
            0.63,
        )
        g.loft(
            [
                (0.023, 0.073, 0.132, x, -0.053),
                (0.04, 0.074, 0.134, x, -0.053),
                (0.049, 0.070, 0.132, x, -0.053, 0.9),
            ],
            'ecceb1' if not i else '643c28',
            'rubber',
            14,
            0.67,
        )
        g.loft(
            [
                (0.043, 0.070, 0.130, x, -0.053, 0.7),
                (0.062, 0.072, 0.128, x, -0.053),
                (0.081, 0.069, 0.116, x, -0.045),
                (0.10, 0.064, 0.086, x, -0.019),
                (0.136, 0.059, 0.063, x, -0.008, 0.85),
                (0.154, 0.053, 0.058, x, 0.003, 0.6),
            ],
            upper,
            'cotton',
            16,
            0.74,
        )
        if not i:
            g.pipe(
                [
                    (x + 0.068 * sin(t), -0.113 - 0.059 * cos(t), 0.077 - 0.012 * cos(t))
                    for t in [j * 0.25 for j in range(-6, 7)]
                ],
                0.0038,
                '7b5842',
                'cotton',
                5,
            )
            # Rolled tongue, folded leather eye stays and a contrasting ladder of laces.
            g.ball((x, -0.104, 0.104), (0.041, 0.073, 0.013), '845b44', 'cotton', 10, 6, (0.56, 0, 0), 0.64)
            for side in (-1, 1):
                g.pipe(
                    [
                        (x + side * 0.045, -0.158, 0.079),
                        (x + side * 0.037, -0.112, 0.104),
                        (x + side * 0.031, -0.070, 0.133),
                    ],
                    0.009,
                    '906846',
                    'cotton',
                    6,
                )
            for j in range(4 if not g.crowd else 2):
                y = -0.151 + 0.022 * j
                z = 0.098 + 0.014 * j
                d = 0.042 - 0.003 * j
                for side in [-1, 1]:
                    g.ball((x + d * side, y, z - 0.007), 0.0075, '5b4331', 'rubber', 6, 4)
                g.pipe(
                    [
                        (x - d, y, z - 0.009),
                        (x - d * 0.77, y - 0.004, z - 0.003),
                        (x, y - 0.006, z),
                        (x + d * 0.81, y - 0.004, z - 0.003),
                        (x + d, y, z - 0.009),
                    ],
                    0.0039,
                    'fff6d4',
                    'cotton',
                    6,
                )
            g.pipe(
                [
                    (x - 0.043, 0.047, 0.123),
                    (x - 0.035, 0.068, 0.085),
                    (x + 0.035, 0.068, 0.085),
                    (x + 0.043, 0.047, 0.123),
                ],
                0.007,
                '973722',
                'cotton',
                5,
            )


def trousers(g, i):
    c = PANTS[i]
    g.bind = 'pelvis'
    g.ball((0, 0, 0.886), (0.174, 0.126, 0.110), c, 'cotton', 16, 8, e=0.72)
    for s, k in SIDES:
        x = s * 0.091
        g.bind = 'thigh' + k
        g.loft(
            [
                (0.482, 0.047, 0.050, x, 0, 0.74),
                (0.502, 0.076, 0.080, x),
                (0.543, 0.084, 0.087, x),
                (0.596, 0.087, 0.091, x),
                (0.708, 0.090, 0.102, x),
                (0.835, 0.094, 0.109, x),
                (0.89, 0.086, 0.105, x, 0, 0.92),
                (0.94, 0.071, 0.083, x, 0, 0.72),
            ],
            c,
            'cotton',
            14,
            0.87,
        )
        g.bind = 'shin' + k

        def crease(p, a, j):
            p.z += sin(a + 0.5) * [0, 0, 0, 0.003, 0.0, 0.003, -0.012, 0.009, 0.0, 0.0, 0.0][j]
            p.y += 0.004 * cos(4 * a + 1.7 * j) if j > 2 else 0
            return p

        g.loft(
            [
                (0.166, 0.063, 0.068, x, 0, 0.67),
                (0.182, 0.069, 0.073, x),
                (0.195, 0.067, 0.071, x),
                (0.209, 0.066, 0.069, x, 0, 0.78),
                (0.286, 0.073, 0.078, x),
                (0.410, 0.076, 0.083, x),
                (0.47, 0.075, 0.082, x, -0.001, 0.81),
                (0.502, 0.083, 0.088, x, -0.002),
                (0.548, 0.084, 0.087, x, -0.003),
                (0.588, 0.074, 0.077, x),
                (0.609, 0.045, 0.055, x),
            ],
            c,
            'cotton',
            14,
            0.87,
            crease,
        )
        g.loft(
            [(0.128, 0.052, 0.052, x), (0.18, 0.052, 0.05, x)],
            'b5a188' if not i else '463637',
            'cotton',
            10,
        )
        g.loft(
            [
                (0.165, 0.065, 0.069, x, 0, 0.8),
                (0.17, 0.069, 0.074, x),
                (0.192, 0.069, 0.073, x),
                (0.196, 0.067, 0.072, x),
            ],
            tone(c, 1.27),
            'cotton',
            14,
            0.83,
        )
        if not g.crowd:
            g.pipe(
                [
                    (x + s * w, -0.028, z)
                    for w, z in [(0.065, 0.18), (0.068, 0.29), (0.073, 0.433), (0.08, 0.54)]
                ],
                0.0028,
                tone(c, 0.63),
                'cotton',
                5,
            )
            g.bind = 'thigh' + k
            g.pipe(
                [
                    (x + s * 0.087, -0.025, 0.56),
                    (x + s * 0.09, -0.025, 0.73),
                    (x + s * 0.094, -0.025, 0.86),
                ],
                0.0028,
                tone(c, 1.26),
                'cotton',
                5,
            )


def torso(g, i):
    shirt = SHIRT[i]
    g.bind = 'chest'
    b = [1, 1.20, 1.13, 0.94, 1.04][i]

    def fold(p, a, j):
        p.z += sin(3 * a + 0.49 * j) * (0.009 if j < 10 else 0.001)
        p.y += (0.003 + 0.004 * (j < 11)) * cos(6 * a + 0.28 * j)
        if not i and j < 11:
            p.z += 0.054 - 0.009 * cos(2 * a)
            p.y -= 0.017 + 0.009 * sin(4 * a + 0.62 * j)
        if not i and j >= 13:
            p.z -= (0.012 if j == 13 else 0.032 if j == 14 else 0.039) * max(0, -sin(a)) ** 2
        return p

    levels = [
        (0.908, 0.175, 0.125, 0.72, 'pelvis'),
        (0.923, 0.187, 0.139, 1, 'pelvis'),
        (0.936, 0.187, 0.139, 0.81, 'pelvis'),
        (0.947, 0.177, 0.126, 0.54, {'pelvis': 0.56, 'spine': 0.44}),
        (0.965, 0.185, 0.144, 1.08, 'spine'),
        (0.982, 0.18, 0.131, 0.81, 'spine'),
        (1.003, 0.178, 0.142, 1, 'spine'),
        (1.024, 0.169, 0.126, 0.81, 'spine'),
        (1.04, 0.173, 0.132, 1, 'spine'),
        (1.065, 0.172, 0.129, 1, 'spine'),
        (1.084, 0.165, 0.125, 0.97, 'spine'),
        (1.147, 0.169, 0.131, 0.98, {'chest': 0.42, 'spine': 0.58}),
        (1.265, 0.187, 0.124, 1, 'chest'),
        (1.339, 0.190, 0.113, 1, 'chest'),
        (1.372, 0.163, 0.104, 1, 'chest'),
        (1.39, 0.084, 0.086, 0.94, 'chest'),
    ]
    g.loft(
        [
            (z, w * (b if z < 1.2 else 1), d * b, 0, -(b - 1) * 0.11 if z < 1.2 else 0, shade, joint)
            for z, w, d, shade, joint in levels
        ],
        shirt,
        'cotton',
        24,
        0.85,
        fold,
        cap=True,
    )
    g.bind = 'neck'
    g.loft(
        [
            (1.31, 0.103, 0.105, 0, 0, 0.76),
            (1.354, 0.088, 0.093, 0, 0, 0.83),
            (1.405, 0.068, 0.072, 0, 0, 0.95),
            (1.51, 0.067, 0.071, 0, 0, 0.69),
        ],
        SKIN[i],
        'skin',
        14,
    )
    g.bind = 'chest'
    if not i:
        for j in range(2):
            g.pipe(
                [
                    (
                        (0.091 + j * 0.012) * cos(t),
                        (0.09 + j * 0.009) * sin(t),
                        1.388 - j * 0.005 - 0.039 * max(0, -sin(t)) ** 2,
                    )
                    for t in [v * tau / 32 for v in range(32)]
                ],
                0.011 if not j else 0.0036,
                tone(shirt, 0.77 if not j else 0.63),
                'cotton',
                7,
                loop=True,
            )
    if i:
        g.ring((0, 0, 1.386), (0.092, 0.089), 0.011, tone(shirt, 0.89), 'cotton', 24, 6, 'xy')
        for s in [-1, 1]:
            g.patch(
                [(0, -0.145, 1.26), (s * 0.091, -0.105, 1.39), (0, -0.114, 1.39)],
                tone(SKIN[i], 0.67),
                'matte',
                s < 0,
            )
            ps = [
                (s * 0.028, -0.155, 1.316),
                (s * 0.09, -0.101, 1.420),
                (s * 0.145, -0.112, 1.35),
                (s * 0.099, -0.162, 1.268),
            ]
            g.patch(ps, tone(shirt, 1.18), 'matte', s > 0)
            g.pipe(ps[1:] + ps[:1], 0.004, tone(shirt, 0.75), 'cotton', 5)
        g.box((0, -0.135, 1.202), (0.025, 0.015, 0.18), tone(shirt, 0.83), 'cotton')
        for z in (1.24, 1.16):
            g.ball((0, -0.149, z), 0.009, '6b4225', 'matte', 8, 5)
        g.box((0.113, -0.12, 1.16), (0.096, 0.017, 0.086), tone(shirt, 0.83), 'cotton')
        g.box((0.113, -0.134, 1.19), (0.099, 0.014, 0.025), tone(shirt, 1.07), 'cotton')
    elif not g.crowd:
        for s in (-1, 1):
            g.pipe(
                [(s * 0.168, -0.09, 1.014), (s * 0.153, -0.091, 1.066), (s * 0.134, -0.082, 1.146)],
                [0.004, 0.009, 0.001],
                tone(shirt, 0.93),
                'cotton',
                6,
            )


def arms(g, i):
    c = SKIN[i]
    b = [1, 1.16, 1.14, 0.96, 1.09][i]
    for s, k in SIDES:
        g.bind = 'upper_arm' + k
        if i:
            # Khaki yoke below the turned-up collar. Part follows the upper arm.
            g.bind = {'chest': 0.47, 'upper_arm' + k: 0.53}
            g.ball(
                (s * 0.166, -0.011, 1.314),
                (0.114, 0.102, 0.091),
                SHIRT[i],
                'cotton',
                14,
                8,
                (0, s * 0.26, 0),
                e=0.86,
            )
            g.bind = 'upper_arm' + k

        def sleeve(p, a, j, s=s):
            p.z += cos(a) * s * (0.023 if j < 4 else 0.004)
            return p

        g.loft(
            [
                (1.132, 0.067, 0.078, s * 0.22, 0, 0.7),
                (1.137, 0.073, 0.084, s * 0.219),
                (1.152, 0.073, 0.085, s * 0.218),
                (1.159, 0.068, 0.081, s * 0.216, 0, 0.67),
                (1.191, 0.071, 0.082, s * 0.209),
                (1.298, 0.079, 0.089, s * 0.186),
                (1.341, 0.070, 0.079, s * 0.176),
                (1.36, 0.051, 0.065, s * 0.163),
                (1.374, 0.018, 0.03, s * 0.16),
            ],
            SHIRT[i],
            'cotton',
            14,
            0.98,
            sleeve,
        )
        # One sleeve-to-palm mesh. Three transition rings share each bend.
        # Leave a little extra girth at the creases for linear skinning.
        hand, lower, upper = ('hand' + k, 'forearm' + k, 'upper_arm' + k)

        def transition(a, b, f):
            return {a: 1 - f, b: f}

        g.loft(
            [
                (0.717, 0.033 * b, 0.026, s * 0.249, -0.023, 0.79, hand),
                (0.730, 0.048 * b, 0.039, s * 0.249, -0.024, 0.89, hand),
                (0.755, 0.056 * b, 0.044, s * 0.249, -0.024, 1, hand),
                (0.784, 0.055 * b, 0.045, s * 0.249, -0.023, 1, hand),
                (0.804, 0.047 * b, 0.042, s * 0.249, -0.018, 1, transition(hand, lower, 0.15)),
                (0.822, 0.042 * b, 0.044, s * 0.248, -0.014, 1, transition(hand, lower, 0.50)),
                (0.844, 0.039 * b, 0.041, s * 0.246, -0.012, 1, transition(hand, lower, 0.85)),
                (0.896, 0.040 * b, 0.042, s * 0.241, -0.009, 1, lower),
                (0.968, 0.046 * b, 0.047 * b, s * 0.234, -0.004, 1, lower),
                (1.018, 0.047 * b, 0.048 * b, s * 0.229, 0, 1, transition(lower, upper, 0.11)),
                (1.055, 0.047 * b, 0.050 * b, s * 0.226, 0, 1, transition(lower, upper, 0.5)),
                (1.091, 0.049 * b, 0.051 * b, s * 0.221, 0, 0.93, transition(lower, upper, 0.88)),
                (1.139, 0.054 * b, 0.054 * b, s * 0.215, 0, 0.72, upper),
                (1.219, 0.056 * b, 0.058 * b, s * 0.209, 0, 0.56, upper),
            ],
            c,
            'skin',
            14,
            0.92,
        )
        g.bind = hand
        g.ball((s * 0.203, -0.046, 0.756), (0.021, 0.025, 0.054), c, 'skin', 9, 6, (0.17, -0.29 * s, 0))
        g.bind = 'fingers' + k
        for j in range(4):
            x = s * (0.249 + (j - 1.5) * 0.026 * b)
            d = (0.676 if i else 0.654) + 0.006 * (j - 1.4) ** 2
            g.loft(
                [
                    (d, 0.008, 0.009, x, -0.017, 0.72),
                    (d + 0.006, 0.013 * b, 0.016, x, -0.021, 0.91),
                    (d + 0.025, 0.014 * b, 0.019, x, -0.034),
                    (0.741, 0.014 * b, 0.024, x, -0.04),
                    (0.767, 0.013 * b, 0.019, x, -0.033, 0.96),
                ],
                c,
                'skin',
                8,
            )


def actor(i, crowd=False):
    from faces import portrait

    rig = skeleton()
    g = Mesh(NAMES[i], crowd)
    trousers(g, i)
    shoes(g, i)
    torso(g, i)
    arms(g, i)
    portrait(g, i)
    g.finish(rig)
    return rig
