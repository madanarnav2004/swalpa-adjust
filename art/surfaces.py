"""Small, deterministic tiling material swatches baked into the GLBs."""

from pathlib import Path

import bpy
import numpy as np

# Roughness, metallic, alpha, emission strength. All albedos are multiplied by Tint.
FINISH = {
    'matte': (0.57, 0, 1, 0),
    'skin': (0.59, 0, 1, 0),
    'hair': (0.44, 0.025, 1, 0),
    'eye': (0.21, 0, 1, 0),
    'cotton': (0.85, 0, 1, 0),
    'vinyl': (0.46, 0.02, 1, 0),
    'enamel': (0.27, 0.43, 1, 0),
    'steel': (0.315, 0.78, 1, 0),
    'rubber': (0.73, 0, 1, 0),
    'wick': (0.41, 0.06, 1, 2.3),
    'lens': (0.22, 0.08, 1, 7.2),
    'glass': (0.23, 0, 0.0175, 0),
    'cement': (0.92, 0, 1, 0),
    'oxides': (0.74, 0.42, 1, 0),
    'lacquer': (0.34, 0.18, 1, 0),
    'hide': (0.545, 0.07, 1, 0),
}
TILES = {'cotton': 3.2, 'enamel': 1.42, 'cement': 0.355, 'hide': 2.45, 'vinyl': 2.2}


def swatch(name):
    rng = np.random.default_rng(2607 + list(TILES).index(name))
    n = {'cotton': 64, 'cement': 256, 'vinyl': 64, 'enamel': 256, 'hide': 128}[name]
    v, u = np.mgrid[:n, :n]

    def noise(size):
        grid = rng.standard_normal((size, size))
        x, y = u * size / n, v * size / n
        i = x.astype(int)
        j = y.astype(int)
        k = (i + 1) % size
        next_row = (j + 1) % size
        return (grid[j, i] * (1 - x + i) + grid[j, k] * (x - i)) * (1 - y + j) + (
            grid[next_row, i] * (1 - x + i) + grid[next_row, k] * (x - i)
        ) * (y - j)

    fine = noise(n)
    if name == 'cotton':
        tile = (
            234
            + 13 * np.cos(np.pi * (u + v))
            + 8 * np.sin(np.pi * (u + 2 * v) / 2)
            + fine * 7
            + noise(6) * 7
        )
    elif name == 'cement':
        leaks = noise(13) + noise(4) * 0.9
        streak = leaks.clip(-1, 2) * np.maximum(0, noise(92).mean(axis=0) * 7)
        tile = (
            213
            + noise(6) * 15
            + noise(24) * 8
            + fine * 9
            + noise(110) * 7
            - streak * 18
            - (fine > 2.18) * 49
        )
        tile -= ((v % 64 == 0) | (u % 128 == 0)) * 20
    elif name == 'enamel':
        tile = 238 + fine * 5 + noise(8) * 9 - (noise(84) > 1.99) * 56 - (fine > 2.5) * 63
    else:
        tile = 232 + noise(6) * 10 + fine * 9 + (noise(36) < -1.6) * 16 - (fine > 2.25) * 50
    px = np.ones((n, n, 4), np.float32)
    px[:, :, :3] = np.clip(tile / 255, 0.1, 1)[:, :, None] ** 2.2
    image = bpy.data.images.new(name + ' · grain', width=n, height=n, alpha=False)
    image.pixels.foreach_set(px.ravel())
    image.file_format = 'PNG'
    path = Path(__file__).resolve().parent / '.work' / (name + '.png')
    image.filepath_raw = str(path)
    image.save()
    return image


def finish(key):
    name = 'SA · ' + key
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.use_backface_culling = key not in ('glass', 'matte', 'oxides')
    node = mat.node_tree.nodes.get('Principled BSDF')
    rough, metal, alpha, power = FINISH[key]
    for k, val in [
        ('Roughness', rough),
        ('Metallic', metal),
        ('Alpha', alpha),
        ('Base Color', (1, 1, 1, 1)),
    ]:
        node.inputs[k].default_value = val
    if power:
        node.inputs['Emission Color'].default_value = (1, 0.485, 0.126, 1)
        node.inputs['Emission Strength'].default_value = power
    if key == 'glass':
        mat.surface_render_method = 'BLENDED'
    if key in TILES:
        tex = mat.node_tree.nodes.new('ShaderNodeTexImage')
        tex.image = swatch(key)
        tex.location = (-540, 200)
        mat.node_tree.links.new(tex.outputs[0], node.inputs['Base Color'])
    return mat
