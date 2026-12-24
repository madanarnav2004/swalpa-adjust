"""One set of joint origins for the whole cast. All pieces are local to their joint."""

from shapes import part, ball, cyl, box, rod, loft, export, pi, X, cos, sin


def build(name, skin, shirt, pants, hair, style):
    boy = style == "boy"
    lady = style == "sari"
    dark = "26172a"
    part("chest")
    loft(
        (0, 0, 0),
        shirt,
        [
            (-0.08, 0.225, 0.17),
            (-0.02, 0.257, 0.195),
            (0.08, 0.245, 0.195),
            (0.24, 0.27 if not boy else 0.231, 0.22 if not boy else 0.18),
            (0.44, 0.24, 0.168),
            (0.49, 0.20, 0.144),
            (0.51, 0.13, 0.116),
        ],
        16,
    )
    cyl((0, 0.52, 0), 0.105, 0.18, skin)
    cyl((0, 0.505, 0), 0.132, 0.038, "ded2bc" if boy else "955425")
    if lady:
        ball((0, -0.16, 0), (0.291, 0.39, 0.23), pants)
        box((0, 0.27, 0.19), (0.19, 0.63, 0.045), pants, 0.015, (0, 0, -0.71))
        for i in range(9):
            ball(
                (0.15 * cos(i * pi / 8), 0.45 - 0.12 * sin(i * pi / 8), 0.226),
                (0.019,) * 3,
                "ffbd34",
                n=6,
                steps=4,
            )
    elif not boy:
        for sign in (-1, 1):
            box(
                (sign * 0.105, 0.455, 0.14),
                (0.143, 0.115, 0.045),
                "e6ab63",
                0.017,
                (0.1, 0, sign * 0.59),
            )
            box(
                (sign * 0.135, 0.326, 0.167),
                (0.14, 0.095, 0.032),
                "b47539",
                0.01,
                (0.18, sign * 0.29, 0),
            )
        for i in range(3):
            ball((0, 0.34 - i * 0.107, 0.205), (0.014,) * 3, "794429", n=6, steps=4)
        box((-0.122, 0.342, 0.203), (0.022, 0.125, 0.022), dark)
    for label, sg in [("L", -1), ("R", 1)]:
        part("arm" + label)
        cyl((0, -0.115, 0), 0.097, 0.213, shirt, bevel=0.022)
        ball((0, -0.036, 0), (0.098, 0.099, 0.097), shirt, n=10, steps=6)
        cyl((0, -0.219, 0), 0.097, 0.033, shirt)
        rod((0, -0.2, 0), (0, -0.466, 0.021), 0.071, skin, end=0.057, n=10)
        ball((0, -0.485, 0.023), (0.083, 0.104, 0.082), skin, n=10, steps=6)
        ball((-sg * 0.063, -0.463, 0.072), (0.043, 0.058, 0.046), skin, n=8, steps=5)
        if lady:
            cyl((0, -0.389, 0.018), 0.072, 0.054, "ffae12")
        part("thigh" + label)
        cyl((0, -0.115, 0), 0.114, 0.31, pants, bevel=0.025)
        part("shin" + label)
        ball((0, 0, 0), (0.111, 0.113, 0.113), pants, n=10, steps=6)
        rod((0, 0, 0), (0, -0.265, 0), 0.11, pants, end=0.088, n=12)
        cyl((0, -0.238, 0), 0.098, 0.05, "436199" if boy else pants)
        box((0, -0.297, 0.044), (0.217, 0.123, 0.32), "fff1d9" if boy else "4e2c26", 0.053)
        box((0, -0.343, 0.053), (0.226, 0.04, 0.338), "ab4432" if boy else dark, 0.018)
        if boy:
            for i in range(2):
                box((0, -0.239, 0.099 - i * 0.05), (0.14, 0.019, 0.022), "af9277")
    part("head")
    ball((0, 0.008, -0.02), (0.381, 0.388, 0.343), skin, n=18, steps=12)
    box((0, -0.121, 0.042), (0.575, 0.416, 0.487), skin, 0.184)
    for sign in (-1, 1):
        ball((sign * 0.365, -0.04, -0.006), (0.104, 0.138, 0.082), skin)
        ball((sign * 0.396, -0.044, 0.05), (0.059, 0.083, 0.035), "b55634", n=9, steps=6)
        if lady:
            ball((sign * 0.4, -0.165, 0.032), (0.046, 0.057, 0.043), "ffc83c")
    ball(
        (0, -0.076, 0.336),
        (0.072, 0.074 if boy else 0.09, 0.093),
        "be6135" if not boy else "ce6b37",
    )
    ball((0, 0.193, -0.084), (0.399, 0.283, 0.336), hair)
    if boy or style == "curly":
        for i in range(13):
            a = i * 2.4
            ball(
                (0.331 * cos(a), 0.24 + sin(i * 11) * 0.063, 0.263 * sin(a) - 0.032),
                (0.133, 0.139, 0.124),
                hair if i % 4 else "362333",
                n=8,
                steps=6,
            )
        for x, y in [(-0.17, 0.4), (0.02, 0.435), (0.18, 0.37), (-0.054, 0.294)]:
            ball((x, y, 0.111), (0.164, 0.154, 0.175), hair, n=10, steps=6)
    elif lady:
        ball((0, 0.379, -0.175), (0.235, 0.237, 0.21), hair)
        ball((0, 0.155, 0.323), (0.032, 0.032, 0.02), "ad0914")
    elif style == "elder":
        ball((0, 0.25, 0.091), (0.36, 0.206, 0.283), skin)
        for i in range(3):
            box((0, 0.196 + i * 0.036, 0.37 - i * 0.005), (0.186, 0.013, 0.014), "ffe1c3", 0.005)
    else:
        for i in range(4):
            ball(
                (-0.16 + i * 0.087, 0.314 + 0.024 * i, 0.103),
                (0.225, 0.104, 0.234),
                hair,
                (0, 0, 0.24),
            )
    if style == "beard":
        ball((0, -0.215, 0.072), (0.318, 0.167, 0.245), hair)
    part("whites")
    part("pupils")
    for s in (-1, 1):
        part("whites")
        ball((s * 0.14, 0.049, 0.294), (0.125, 0.147, 0.09), "fff7e8", n=14)
        part("pupils")
        ball((s * 0.136, 0.04, 0.374), (0.065, 0.082, 0.038), "482625")
        ball((s * 0.136, 0.04, 0.391), (0.048, 0.063, 0.033), "161123")
        ball((s * 0.136 - 0.018, 0.073, 0.422), (0.019, 0.022, 0.009), "fffdf4", n=7, steps=4)
        part("brows")
        box(
            (s * 0.147, 0.191, 0.313),
            (0.223, 0.046 if boy else 0.069, 0.055),
            hair,
            0.022,
            (0, 0, s * (-0.13 if boy else 0.24)),
        )
    part("mouth")
    ball((0, 0, 0), (0.069, 0.047, 0.025), "340f1e")
    ball((0, -0.021, 0.016), (0.04, 0.015, 0.01), "dc6654", n=8, steps=5)
    if not boy and not lady:
        part("tache")
        for s in (-1, 1):
            ball((0.103 * s, 0, 0), (0.131, 0.052, 0.058), hair, (0, 0, -s * 0.235))
            rod(
                (0.149 * s, -0.01, 0),
                (0.277 * s, 0.038 if style == "twist" else -0.094, -0.03),
                0.045,
                hair,
                10,
                0.009,
            )
    export(name)
