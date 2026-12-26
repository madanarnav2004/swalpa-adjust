"""Costumes, hair and faces on the same anatomical joint layout as the bachelor."""

from math import sin, cos, pi
from geometry import Mesh, tone
from rig import skeleton
import cast, faces

# silhouette, shirt, trousers, hair, skin and wardrobe
roles = {
    "waiter": (3, "fff6db", "653f36", "211c25", "aa6139", "apron towel part"),
    "cabbie": (2, "c2dfdf", "314762", "281e23", "aa613d", "chain curls watch"),
    "conductor": (4, "839ba3", "30415a", "271b25", "c47646", "purse whistle part"),
    "broker": (3, "d67483", "443848", "201728", "bf6b43", "quiff chain shades watch"),
    "pguncle": (1, "ccd883", "614056", "d9c3ae", "aa633f", "glasses keys bald"),
    "landlord": (1, "eeece0", "9d5736", "979296", "c47948", "glasses stole watch part"),
    "aunty": (2, "bb3461", "164b52", "23172a", "bc7047", "sari bun jewels clean"),
    "delivery": (0, "ed6038", "343650", "281e24", "ab5e40", "helmet pack clean"),
    "plumber": (2, "7badc6", "234766", "32212a", "934e32", "bib tool band"),
    "watchman": (3, "7e9bbe", "2f395c", "2e2330", "9d5435", "uniform cap whistle"),
    "vendor": (1, "d96026", "973249", "272031", "a45832", "sari bun jewels clean flowers"),
    "barber": (4, "23223a", "40324a", "1d1520", "cb7b50", "apron scissors quiff glasses"),
    "parkuncle": (1, "844447", "473757", "aea495", "ab5e3e", "glasses tracks knit"),
    "cop": (2, "fff8df", "6c5945", "291f21", "a15b37", "uniform police shades"),
    "fan": (0, "c02d42", "343461", "251a24", "c67844", "jersey headband curls clean"),
    "server": (4, "efb339", "faf5d5", "251b25", "874928", "stole chain part"),
    "newcomer": (0, "58ad98", "3b496a", "301e27", "d38b5d", "glasses straps part clean"),
}
gold = "efb245"
ink = "271e2b"
white = "fff3dc"


def person(name):
    i, shirt, pants, hair, skin, style = roles[name]
    traits = style.split()
    cast.SHIRT[i], cast.PANTS[i], cast.SKIN[i], cast.HAIR[i] = shirt, pants, skin, hair
    rig = skeleton()
    g = Mesh(name)
    cast.trousers(g, i)
    cast.shoes(g, i)
    cast.torso(g, i)
    cast.arms(g, i)
    faces.skull(g, i)
    faces.eyes(g, i)
    if "clean" not in traits:
        faces.whiskers(g, i)
    g.bind = "head"
    # Different hairlines and silhouettes above the same animated brows.
    if "curls" in traits or "quiff" in traits:
        faces.coiffure(g, i)
    else:
        g.ball((0, 0.068, 1.752), (0.196, 0.139, 0.16), hair, "hair", 20, 11)
        for s in (-1, 1):
            g.ball((s * 0.165, 0.004, 1.77), (0.043, 0.115, 0.1), hair, "hair", 12, 9)
        if "part" in traits or "bun" in traits:
            g.ball((0, 0.009, 1.85), (0.201, 0.176, 0.093), hair, "hair", 18, 10)
            for s in (-1, 1):
                w = 0.117 if s == -1 else 0.092
                g.ball(
                    (s * w * 0.79, -0.097, 1.866),
                    (w, 0.091, 0.066),
                    hair,
                    "hair",
                    16,
                    8,
                    rot=(0, 0.28 * s, 0),
                )
        if "bun" in traits:
            g.ball((0, 0.16, 1.858), (0.126, 0.132, 0.13), hair, "hair", 16, 12)
            g.ball((0, -0.169, 1.787), (0.014, 0.011, 0.016), "ac1c36")
            for s in (-1, 1):
                g.ring((s * 0.219, -0.012, 1.58), (0.024, 0.037), 0.007, gold)
                g.ball((s * 0.219, -0.012, 1.542), 0.012, white)
            for k in range(17):
                a = k * 0.23
                g.ball(
                    (0.119 * cos(a), 0.143 - 0.055 * cos(a), 1.86 + 0.105 * sin(a)),
                    0.024,
                    "ffb119" if "flowers" in traits else white,
                    n=8,
                    rows=5,
                )
        if "helmet" in traits:
            g.loft(
                [
                    (1.754, 0.231, 0.214),
                    (1.805, 0.237, 0.217),
                    (1.93, 0.2, 0.198),
                    (1.994, 0.143, 0.128),
                    (2.025, 0.05, 0.048),
                ],
                "e74228",
                "lacquer",
                22,
            )
            g.ring((0, 0, 1.76), (0.23, 0.218), 0.016, ink, plane="xy")
            g.ball((0, -0.202, 1.781), (0.174, 0.104, 0.018), ink)
            for s in (-1, 1):
                g.ball((s * 0.202, 0.018, 1.674), (0.051, 0.101, 0.132), "e74228", "lacquer")
                g.ball((s * 0.247, -0.006, 1.697), (0.009, 0.033, 0.032), ink)
        if "cap" in traits or "police" in traits:
            col = white if "police" in traits else pants
            g.loft(
                [
                    (1.797, 0.204, 0.182),
                    (1.867, 0.228, 0.222),
                    (1.91, 0.235, 0.219),
                    (1.941, 0.182, 0.144),
                ],
                col,
                "cotton",
                20,
            )
            g.loft([(1.80, 0.211, 0.193), (1.855, 0.221, 0.222)], ink, "cotton", 20)
            g.ball((0, -0.194, 1.81), (0.163, 0.136, 0.021), ink, "lacquer", 18, 8)
            g.ball((0, -0.219, 1.868), (0.027, 0.01, 0.036), gold)
        if "knit" in traits or "band" in traits:
            col = "d65e32" if "band" in traits else "293a56"
            g.ball((0, 0.01, 1.846), (0.213, 0.195, 0.159), col, "cotton", 18, 10)
            g.ring((0, 0, 1.809), (0.19, 0.175), 0.03, col, "cotton", 28, 8, "xy")
            if "knit" in traits:
                g.ball((0, 0.012, 2.003), 0.052, "d8ad70", "cotton")
                for j in range(16):
                    a = j * pi / 8
                    g.pipe(
                        [
                            (0.216 * sin(a), 0.197 * cos(a), 1.82),
                            (0.195 * sin(a), 0.18 * cos(a), 1.91),
                            (0.05 * sin(a), 0.05 * cos(a), 2),
                        ],
                        0.004,
                        "637085",
                    )
    if "headband" in traits:
        g.loft([(1.783, 0.208, 0.198), (1.845, 0.224, 0.207)], "e9a61e", "cotton", 24)
    if "glasses" in traits or "shades" in traits:
        for s in (-1, 1):
            g.ring((s * 0.085, -0.219, 1.692), (0.076, 0.065), 0.008, ink, "matte", 24)
            g.pipe([(s * 0.159, -0.22, 1.705), (s * 0.211, 0.02, 1.694)], 0.006, ink)
            if "shades" in traits:
                g.ball(
                    (s * 0.085, -0.221, 1.692), (0.076, 0.014, 0.065), "2d3446", "lacquer", 16, 8
                )
        g.pipe([(-0.023, -0.212, 1.718), (0, -0.229, 1.733), (0.023, -0.212, 1.718)], 0.008, ink)
    g.bind = "chest"
    if "sari" in traits:
        g.bind = "pelvis"
        g.loft(
            [
                (0.09, 0.264, 0.2),
                (0.13, 0.259, 0.196),
                (0.6, 0.223, 0.171),
                (0.89, 0.22, 0.179),
                (1, 0.19, 0.16),
            ],
            pants,
            "cotton",
            28,
        )
        g.ring((0, 0, 0.12), (0.263, 0.198), 0.015, gold, plane="xy")
        g.bind = "chest"
        for n in range(7):
            x = n * 0.023 - 0.07
            g.pipe(
                [
                    (-0.154 + x, -0.096, 1.367),
                    (-0.025 + x, -0.188, 1.21),
                    (0.127 + x, -0.184, 1.04),
                    (0.161 + x, -0.154, 0.89),
                ],
                0.026,
                gold if n == 0 else pants,
                "cotton",
            )
    if "uniform" in traits:
        for s in (-1, 1):
            g.box((s * 0.123, 0, 1.383), (0.124, 0.077, 0.02), pants, r=0.008)
            g.box(
                (s * 0.103, -0.126, 1.245),
                (0.104, 0.022, 0.076),
                tone(shirt, 0.82),
                "cotton",
                0.009,
            )
            g.box((0.105, -0.142, 1.308), (0.078, 0.011, 0.024), ink)
    if "apron" in traits or "bib" in traits:
        col = "852d2f" if name == "waiter" else ("405274" if name == "plumber" else "87604d")
        for s in (-1, 1):
            g.pipe([(s * 0.057, -0.042, 1.4), (s * 0.111, -0.15, 1.259)], 0.012, col)
        g.loft(
            [
                (0.75, 0.199, 0.065, 0, -0.129),
                (0.958, 0.196, 0.055, 0, -0.144),
                (1.23, 0.126, 0.025, 0, -0.128),
                (1.28, 0.126, 0.02, 0, -0.127),
            ],
            col,
            "cotton",
            18,
            0.53,
        )
        g.box((0, -0.198, 1.041), (0.211, 0.012, 0.123), tone(col, 1.4), "cotton", 0.004)
        if "scissors" in traits:
            for s in (-1, 1):
                g.ring((s * 0.03, -0.208, 1.162), 0.023, 0.006, gold)
                g.pipe([(s * 0.023, -0.208, 1.14), (-s * 0.02, -0.2, 1.058)], 0.008, "c1d0cf")
        if "tool" in traits:
            g.pipe([(-0.04, -0.201, 1.072), (0, -0.213, 1.216)], 0.02, "b2bbc0")
            g.box((0, -0.21, 1.215), (0.079, 0.041, 0.045), "bd4024", r=0.009)
    if "chain" in traits or "jewels" in traits or "whistle" in traits:
        g.pipe(
            [
                (s * 0.096, -0.137 - 0.027 * (1 - s * s), 1.229 + 0.163 * s * s)
                for s in [n / 8 for n in range(-8, 9)]
            ],
            0.008,
            gold,
        )
        g.box(
            (0, -0.172, 1.211),
            (0.039, 0.022, 0.049),
            gold if "whistle" not in traits else ink,
            r=0.008,
        )
    if "stole" in traits or "towel" in traits:
        for n in range(6):
            x = -0.169 + n * 0.021
            g.pipe(
                [
                    (x, 0.097, 1.261),
                    (x, 0, 1.395),
                    (x, -0.097, 1.353),
                    (x, -0.167, 1.102),
                    (x, -0.212, 0.875),
                ],
                0.018,
                ("da5438" if not n else white),
                "cotton",
            )
    if "pack" in traits or "straps" in traits:
        for s in (-1, 1):
            g.pipe(
                [
                    (s * 0.161, 0.188, 1.22),
                    (s * 0.144, 0.019, 1.41),
                    (s * 0.158, -0.146, 1.287),
                    (s * 0.134, -0.15, 1.006),
                ],
                0.023,
                ink,
            )
        g.box(
            (0, 0.256, 1.203),
            (0.449, 0.3, 0.536),
            "de412e" if "pack" in traits else "344665",
            "vinyl",
            0.047,
        )
        g.box((0, 0.406, 1.342), (0.42, 0.03, 0.037), white)
    if "purse" in traits:
        g.pipe([(0.14, 0, 1.405), (0.122, -0.136, 1.304), (-0.168, -0.18, 0.932)], 0.024, "522b29")
        g.bind = "pelvis"
        g.box((-0.183, -0.16, 0.843), (0.258, 0.105, 0.213), "603630", "hide", 0.029)
        g.box((-0.18, -0.225, 0.899), (0.251, 0.03, 0.078), "9d6040", "hide", 0.013)
        g.ball((-0.18, -0.24, 0.865), 0.013, gold)
    if "keys" in traits:
        g.bind = "pelvis"
        g.ring((-0.166, -0.157, 0.935), 0.041, 0.007, gold)
        for n in range(3):
            g.box((-0.186 + 0.026 * n, -0.164, 0.861), (0.014, 0.02, 0.099), gold)
    if "jersey" in traits or "tracks" in traits:
        g.bind = "chest"
        for s in (-1, 1):
            for j in range(2):
                g.pipe(
                    [
                        (s * (0.118 - 0.02 * j), -0.109, 1.34),
                        (s * (0.131 - 0.02 * j), -0.157, 1.142),
                        (s * (0.146 - 0.02 * j), -0.17, 0.98),
                    ],
                    0.008,
                    white if j else gold,
                )
        if "jersey" in traits:
            g.patch(
                [(-0.15, -0.132, 1.313), (-0.085, -0.132, 1.318), (-0.116, -0.153, 1.241)], gold
            )
    if "watch" in traits:
        g.bind = "forearm.L"
        g.ring((0.246, -0.008, 0.867), (0.044, 0.049), 0.016, ink, plane="xy")
        g.ball((0.247, -0.061, 0.868), (0.027, 0.009, 0.033), gold)
    g.finish(rig)
