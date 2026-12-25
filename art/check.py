"""Verify the exported files. Standard Python for budgets, Blender for deformation."""

import struct
from pathlib import Path

from pack import split

HERE = Path(__file__).resolve().parent
CAST = ('bachelor', 'driver-silver', 'driver-curls', 'driver-pencil', 'driver-quiff')
PARTS = ('auto', 'suitcase', 'flyover')
PAIRS = ('eye', 'brow', 'upper_arm', 'forearm', 'hand', 'fingers', 'thigh', 'shin', 'foot')
CONTROLS = ['root', 'pelvis', 'spine', 'chest', 'neck', 'head', 'jaw'] + [
    bone + side for side in ('.L', '.R') for bone in PAIRS
]


def data(glb, blob, idx):
    a = glb['accessors'][idx]
    v = glb['bufferViews'][a['bufferView']]
    assert not a.get('byteOffset') and not v.get('byteStride')
    offset = v.get('byteOffset', 0)
    return blob[offset : offset + v['byteLength']]


def verify(file, person, reference):
    glb, blob = split(file)
    assert not glb.get('animations') and not glb.get('cameras') and not glb.get('lights')
    assert 'KHR_lights_punctual' not in glb.get('extensionsUsed', [])
    assert len(glb['scenes']) == len(glb['meshes']) == len(glb['buffers']) == 1
    assert all('uri' not in obj for obj in glb['buffers'] + glb.get('images', []))
    assert all('camera' not in obj for obj in glb['nodes'])
    assert sum('mesh' in obj for obj in glb['nodes']) == 1
    assert len(glb.get('skins', [])) == int(person)
    prims = glb['meshes'][0]['primitives']
    tris = 0
    if person:
        rig = glb['skins'][0]
        names = [glb['nodes'][n]['name'] for n in rig['joints']]
        assert len(names) == len(set(names)) and set(names) == set(CONTROLS)
        rest = ([glb['nodes'][n] for n in rig['joints']], data(glb, blob, rig['inverseBindMatrices']))
        if reference is None:
            reference = rest
        assert rest == reference, str(file) + ' changed the shared rest skeleton'
        assert any(n.get('skin') == 0 and n.get('mesh') == 0 for n in glb['nodes'])
    for p in prims:
        assert p.get('mode', 4) == 4
        at = p['attributes']
        assert {'POSITION', 'NORMAL', 'COLOR_0'} <= at.keys()
        size = glb['accessors'][at['POSITION']]['count']
        idx = glb['accessors'][p['indices']]
        assert idx['count'] % 3 == 0
        # Check real area in the exported rest mesh. Repeated positions can
        # coincide even when all three vertex indices are different.
        positions = list(struct.iter_unpack('<3f', data(glb, blob, at['POSITION'])))
        kind = {5121: 'B', 5123: 'H', 5125: 'I'}[idx['componentType']]
        for i, j, k in struct.iter_unpack('<3' + kind, data(glb, blob, p['indices'])):
            (x, y, z), (x1, y1, z1), (x2, y2, z2) = positions[i], positions[j], positions[k]
            u, v, w = x1 - x, y1 - y, z1 - z
            a, b, c = x2 - x, y2 - y, z2 - z
            area2 = (v * c - w * b) ** 2 + (w * a - u * c) ** 2 + (u * b - v * a) ** 2
            assert area2 > 1e-24, (file, 'degenerate triangle', i, j, k)
        tris += idx['count'] // 3
        if person:
            assert glb['accessors'][at['WEIGHTS_0']]['normalized']
            weights = data(glb, blob, at['WEIGHTS_0'])
            joints = data(glb, blob, at['JOINTS_0'])
            assert max(joints) < len(names)
            assert len(joints) == len(weights) == size * 4
            assert all(sum(w) == 255 for w in struct.iter_unpack('4B', weights))
    assert 0 < tris and (not person or tris <= 30000)
    return (file.stat().st_size, tris, len(prims)), reference


def inspect():
    skeleton = None
    stats = {}
    for prefix, keys in [('', CAST + PARTS), ('crowd/', CAST)]:
        for name in keys:
            key = prefix + name
            stats[key], skeleton = verify(HERE / 'models' / (key + '.glb'), name in CAST, skeleton)
            print(f'{key:25s} {stats[key][0]:9d} B  {stats[key][1]:6d} tris  {stats[key][2]:2d} primitives')
            if prefix:
                for j in (0, 1):
                    assert stats[key][j] < stats[name][j]
    for variant in ('', 'crowd/'):
        keys = [variant + k for k in CAST] + list(PARTS)
        byte_count = sum(stats[k][0] for k in keys)
        tris, groups = [sum(stats[k][j] for k in keys + ['auto'] * 3) for j in [1, 2]]
        assert byte_count < 5_000_000 and tris <= 300_000 and groups <= 150
        print(
            f'{variant or "full":10s} {byte_count:,} bytes, {tris:,} triangles, {groups} primitive submissions with four autos'
        )
    print('Rest joints, local transforms and inverse bind matrices match across all ten skins.')


def exercise():
    import bpy
    import numpy as np
    from mathutils import Matrix

    from proof import read, turn

    for prefix in ('', 'crowd/'):
        for name in CAST:
            bpy.ops.wm.read_factory_settings(use_empty=True)
            rig = read(prefix + name)
            (obj,) = [c for c in rig.children_recursive if c.type == 'MESH']

            def positions(obj=obj):
                layer = bpy.context.view_layer
                layer.update()
                evaluated = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
                co = np.empty(len(evaluated.data.vertices) * 3, dtype='f')
                evaluated.data.vertices.foreach_get('co', co)
                assert np.isfinite(co).all()
                return co.reshape(-1, 3)

            rest = positions()
            for control in CONTROLS:
                # One static transform at a time, never keyed.
                turn(rig, control, 12, 6, 13)
                delta = np.linalg.norm(positions() - rest, axis=1)
                assert (delta > 0.0005).sum() >= 5, (prefix + name, control, 'no visible deformation')
                if control.startswith(('brow', 'eye')) or control == 'jaw':
                    # Face controls must leave the torso and the opposite eye in place.
                    assert delta[rest[:, 2] < 1.35].max() < 1e-5
                    if control != 'jaw':
                        other = rest[:, 0] < -0.025 if control.endswith('.L') else rest[:, 0] > 0.025
                        assert delta[other].max() < 1e-5
                rig.pose.bones[control].matrix_basis = Matrix.Identity(4)
            assert abs(positions() - rest).max() < 1e-5
            print('Exercised and reset', len(CONTROLS), 'controls on', prefix + name)


if __name__ == '__main__':
    inspect()
