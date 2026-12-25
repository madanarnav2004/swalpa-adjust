"""One still only. Distant forms are matched to the framing of the reference.
These temporary meshes are never instantiated during a model export.
"""

import itertools
from math import pi, sin
from random import Random

import bpy
from mathutils import Vector as V

from geometry import Mesh, tone


class Strip:
    # Lay out a few metres of the visible street at a time, in projected coordinates.
    def __init__(self, name, depth):
        self.g = Mesh(name)
        self.step = (14 + depth) / 4700
        self.depth = depth
        self.r = Random(int(depth * 531))

    def p(self, x, y, d=0):
        return V(((x - 540) * self.step, self.depth - d * self.step, 1.19 + (720 - y) * self.step))

    def box(self, x, y, w, h, c, d=0, b=1):
        self.g.box(
            self.p(x + w / 2, y + h / 2, d - b / 2), (w * self.step, b * self.step, h * self.step), c
        )

    def wire(self, pts, w, c, d=1):
        rad = [u * self.step for u in w] if isinstance(w, list) else self.step * w
        self.g.pipe([self.p(x, y, d) for x, y in pts], rad, c, n=5)

    def draw(self, light=1, alpha=1):
        # Unlit distance colours bake the blue cast of the rain into the tiny forms.
        obj = self.g.finish()
        obj.visible_shadow = False
        obj.visible_diffuse = False
        obj.visible_glossy = False
        mat = bpy.data.materials.new(obj.name)
        mat.use_nodes = True
        graph = mat.node_tree
        tint = graph.nodes.new('ShaderNodeVertexColor')
        tint.layer_name = 'Tint'
        glow = graph.nodes.new('ShaderNodeEmission')
        glow.inputs['Strength'].default_value = light
        graph.links.new(tint.outputs[0], glow.inputs[0])
        surf = glow.outputs[0]
        if alpha < 1:
            fade = graph.nodes.new('ShaderNodeMixShader')
            fade.inputs[0].default_value = alpha
            graph.links.new(graph.nodes.new('ShaderNodeBsdfTransparent').outputs[0], fade.inputs[1])
            graph.links.new(surf, fade.inputs[2])
            surf = fade.outputs[0]
        graph.links.new(surf, graph.nodes['Material Output'].inputs['Surface'])
        obj.data.materials[0] = mat


def building(a, glow, x, y, cols, unit, red, wall, shade):
    # Projecting red spines, window hoods and grilles of the Kapila apartments.
    w = cols * unit
    a.box(x, y, w, 425, wall, 0, 45)
    a.box(x - 4, y - 5, w + 8, 5, red, 4)
    a.box(x - 6, y - 6, w + 10, 1.5, 'ec9064', 4)
    a.box(x + w * 0.37, y - 16, w * 0.35, 13, red)
    a.box(x + w * 0.37, y - 17, w * 0.35, 2, wall)
    for j in range(cols):
        left = x + unit * j
        if j % 3 == 0:
            a.box(left, y - 10, unit * 0.21, 364, red, 8, 8)
        for row in range(6):
            top = y + row * unit * 1.12
            a.box(left, top + unit, unit + 1, 2.4, red, 1)
            u = left + 0.28 * unit
            a.box(u, top + 7, unit * 0.53, unit * 0.57, shade, 1.3)
            if a.r.random() < 0.29:
                glow.box(
                    u + 0.9,
                    top + 8,
                    unit * 0.42,
                    unit * 0.45,
                    a.r.choice(['ff7221', 'ff8b34', 'ffcb6a']),
                    2,
                )
            a.box(u - 1, top + 5, unit * 0.61, 4, red, 5)
            a.box(u + unit * 0.50, top + 7, 2.5, unit * 0.56, red, 5)
            a.box(u + 0.22 * unit, top + 7, 0.84, unit * 0.57, shade, 3)
            for v in range(3):
                a.box(u, top + 10 + v * unit * 0.13, unit * 0.5, 0.47, wall, 4)
    # Black rotationally moulded rooftop water tank, lid and vertical supply.
    u = x + unit * 0.74
    a.g.pipe([a.p(u, y - 2), a.p(u, y - 20)], 9 * a.step, '312f42', n=12)
    a.box(u - 6, y - 23, 12, 4, shade, 1)
    for t in range(4):
        a.box(u - 9, y - 18 + 4 * t, 18, 0.87, '645663', 9)
    a.wire([(u - 13, y), (u - 13, y - 24), (u, y - 24)], 1.12, shade, 3)


def apartment_edge():
    a = Strip('Distant terraces', 254)
    b = Strip('Kitchen lights', 254)
    building(a, b, 596, 514, 6, 22, '70505b', '906f70', '504458')
    building(a, b, 687, 470, 4, 27, '663947', '905d60', '3e374f')
    building(a, b, 421, 515, 3, 23, '4b415a', '695464', '39344d')
    a.draw(0.8)
    b.draw(3.5)
    a = Strip('Kapila • red bands and recessed stairs', 168)
    b = Strip('Warm flats', 168)
    building(a, b, 738, 419, 6, 33, '793643', 'be9282', '3d3a53')
    building(a, b, 918, 390, 5, 34, '5d3c48', 'ad826f', '3a3448')
    a.draw(0.56)
    b.draw(4.2)
    # Cool office glass just visible beyond the rain tree.
    a = Strip('Glass and concrete', 115)
    for i in range(4):
        a.box(54 + i * 80, 379 + i * 24, 84, 362, '272c40')
        for row in range(9):
            for col in range(3):
                a.box(
                    56 + i * 80 + col * 26,
                    382 + i * 24 + row * 35,
                    24.5,
                    28,
                    a.r.choice(['335061', '374d5d', '3e6874', '516470']),
                    1,
                )
    a.draw(0.71)


def lines():
    a = Strip('Leaning crossarms and fibre loops', 62)
    for x, y, scale in [(790, 364, 1), (699, 436, 0.6), (426, 481, 0.55), (322, 405, 0.7)]:
        ink = '272437' if scale > 0.9 else '49384a'
        a.wire([(x - 3, 712), (x, y + 23), (x - 1, y)], 4 * scale, ink)
        a.wire([(x - 18 * scale, y + 16), (x + 19 * scale, y + 16)], 2 * scale, ink)
        a.wire([(x - 15 * scale, y + 29), (x + 15 * scale, y + 29)], 1.8 * scale, ink)
        for j in (-1, 0, 1):
            u = x + j * 14 * scale
            a.box(u - 1.7, y + 9, 3.6, 8, ink, 4)
            a.box(u - 2.5, y + 11, 5, 2, '645354', 6)
        a.box(x - 8, y + 41, 16, 18, ink, 3)
        a.box(x - 7, y + 42, 11, 15, '51445a', 4)
        for radius in (10, 12, 13):
            a.g.ring(
                a.p(x + 8 * scale, y + 66, 6),
                radius * scale * a.step,
                1.02 * scale * a.step,
                ink,
                n=18,
                sides=4,
            )
    for x, y, u, v in [
        (792, 374, 699, 447),
        (699, 447, 628, 534),
        (792, 377, 1070, 252),
        (427, 492, 321, 416),
        (320, 416, -30, 331),
    ]:
        for j in range(5):
            sag = a.r.uniform(8, 39)
            a.wire(
                [
                    (x + (u - x) * k / 16, y + (v - y) * k / 16 + j * 5 + sag * sin(pi * k / 16))
                    for k in range(17)
                ],
                a.r.uniform(0.46, 1.06),
                '403142',
                3,
            )
    a.draw(0.76)


def tree():
    a = Strip('Rain tree over the left kerb', 81)
    r = a.r
    a.wire([(314, 720), (325, 534), (321, 489), (345, 442), (346, 409)], [13, 11, 7, 4, 2], '271f31')
    for x, y in [
        (166, 372),
        (235, 385),
        (294, 373),
        (342, 382),
        (394, 395),
        (434, 415),
        (379, 435),
        (427, 452),
        (466, 463),
        (230, 446),
        (309, 427),
        (319, 463),
    ]:
        a.wire(
            [(322, 508), (333 + 0.17 * (x - 333), 455), (x - 10, y + 11), (x, y)],
            [5.2, 3.1, 2.4, 0.62],
            '2b2433',
            1,
        )
        for branch in range(7):
            u = x + r.uniform(-43, 40)
            v = y + r.uniform(-9, 13)
            a.wire([(x, y + 9), (x + (u - x) * 0.3, y + 3), (u, v)], [2.4, 1.3, 0.5], '262332', 1)
            for j in range(22):
                t = r.uniform(-17, 17)
                z = r.uniform(-12, 12)
                c = r.choice(['193137', '22333b', '1e2433', '282d38', '1d2f35', '36323e', '393a48'])
                a.g.ball(
                    a.p(u + t, v + z, r.uniform(1, 23)),
                    (a.step * r.uniform(2, 10), a.step * 5, a.step * r.uniform(2, 8)),
                    c,
                    n=6,
                    rows=4,
                    rot=(0, r.uniform(-1, 1), 0),
                    flat=True,
                    grain=0.31,
                )
    a.draw(0.7)


def awnings():
    a = Strip('Roadside tarps and shutters', 27)
    b = Strip('Tube lights', 27)
    r = a.r
    for sign in (-1, 1):
        for i, (start, end, h, fall) in enumerate(
            [(-46, 97, 365, 59), (97, 161, 423, 43), (161, 212, 466, 31)]
        ):

            def pos(x, sign=sign):
                return x if sign < 0 else 1080 - x

            def edge(t, start=start, end=end, h=h, fall=fall, sign=sign):
                return pos(start + (end - start) * t), h + fall * t + (0 if sign < 0 else 10) + 10 * sin(
                    t * pi
                )

            wall = '213042' if sign < 0 else '362d36'
            ox = '382b30' if sign < 0 else '663839'
            fabric = '24528a' if sign < 0 else '373549'
            a.box(min(pos(start), pos(end)), h + fall + 11, end - start, 300, wall)
            a.box(min(pos(start), pos(end)), h + fall + 58, end - start, 165, '15202c', 1)
            pts = [edge(k / 16) for k in range(17)]
            for j, ((x, y), (u, v)) in enumerate(itertools.pairwise(pts)):
                y += r.uniform(-3, 3)
                a.g.patch([a.p(x, y, 16), a.p(u, v - 4, 16), a.p(u, v + 53, 16), a.p(x, y + 55, 16)], wall)
                a.g.patch(
                    [a.p(x, y, 18), a.p(u, v - 4, 18), a.p(u, v + 19, 29), a.p(x, y + 22, 29)],
                    tone(fabric, r.uniform(0.69, 1.18)),
                )
                if j % 3 == 0:
                    a.wire([(x, y + 31), (x, y + 81)], 0.7, '4b4954', 19)
            a.wire(pts, 2, '557390' if sign < 0 else 'c77340', 22)
            a.wire([(x, y + 19) for x, y in pts], 3.2, '141c2c', 31)
            x, y = edge(0.92)
            a.wire([(x, y + 21), (x + 2, y + 204)], 3.5, ox, 29)
            for j in range(4):
                a.wire([(pos(start), h + 37 + j * 9), (pos(end), h + fall + 41 + j * 7)], 0.85, ox, 22)
            x, y = edge(0.26)
            u, v = edge(0.83)
            a.wire([(x, y + 48), (u, v + 48)], 6, '102230', 30)
            b.wire(
                [(x, y + 48), (u, v + 48)],
                2.7 if not i else 1.9,
                '59e0fc' if sign < 0 or not i else 'ffae61',
                34,
            )
    a.draw(0.9)
    b.draw(9)


def drizzle():
    # Fixed exposure streaks for the comparison. No particles or keyframes.
    for depth, count, light, alpha in [(5, 3650, 1.07, 0.129), (1.2, 730, 0.72, 0.104)]:
        a = Strip('Rain caught by the last light', depth)
        r = a.r
        for j in range(count):
            x = r.uniform(-6, 1086)
            y = r.uniform(-10, 670 if depth > 2 else 1070)
            if 498 < x < 582 and y > 500:
                continue
            length = r.uniform(3, 23) if depth > 2 else r.uniform(7, 28)
            w = r.uniform(0.21, 0.66) if depth > 2 else 0.39
            c = r.choice(
                ['837b95', 'd4cbe0', '93aacb', 'e7dcdc', 'e2a589']
                if x < 700
                else ['d5b3ab', 'd9a58d', 'ffbe95', 'afabc0']
            )
            dx = -length * r.uniform(0.008, 0.064)
            a.g.patch(
                [
                    a.p(x - w, y),
                    a.p(x + w, y + 1),
                    a.p(x + dx + w * 0.28, y + length),
                    a.p(x + dx - w * 0.28, y + length),
                ],
                c,
            )
        a.draw(light, alpha)


def place():
    apartment_edge()
    lines()
    tree()
    awnings()
    drizzle()
