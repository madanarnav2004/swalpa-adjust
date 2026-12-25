"""Trim Blender's GLB output without a runtime decompressor or proprietary extension."""

import json
from struct import pack, unpack_from


def split(path):
    data = path.read_bytes()
    magic, version, length, jlen, key = unpack_from('<4sIII4s', data)
    assert (magic, version, length, key) == (b'glTF', 2, len(data), b'JSON')
    n, key = unpack_from('<I4s', data, 20 + jlen)
    assert key == b'BIN\0' and len(data) == 28 + jlen + n
    return json.loads(data[20 : 20 + jlen]), data[28 + jlen :]


def pack_model(path):
    """One accessor per stream. Remove empty UV streams and store weights as UNORM8."""
    import numpy as np

    glb, blob = split(path)
    acc = glb['accessors']
    views = glb['bufferViews']
    unused = set()
    replace = {}
    for mesh in glb['meshes']:
        for prim in mesh['primitives']:
            attr = prim['attributes']
            material = glb['materials'][prim['material']]
            if 'TEXCOORD_0' in attr and 'Texture' not in json.dumps(material):
                unused.add(attr.pop('TEXCOORD_0'))
            if 'WEIGHTS_0' not in attr:
                continue
            a = acc[attr['WEIGHTS_0']]
            v = views[a['bufferView']]
            assert a['type'] == 'VEC4' and a['componentType'] == 5126
            assert (
                not a.get('byteOffset') and not v.get('byteStride') and v['byteLength'] == 16 * a['count']
            )
            weights = np.frombuffer(blob, '<f4', 4 * a['count'], v.get('byteOffset', 0)).reshape(-1, 4)
            assert np.allclose(weights.sum(1), 1)
            fixed = np.rint(weights * 255).astype(np.int16)
            fixed[np.arange(len(fixed)), weights.argmax(1)] += 255 - fixed.sum(1)
            assert fixed.min() >= 0 and fixed.max() <= 255
            replace[a['bufferView']] = fixed.astype('u1').tobytes()
            a.update(componentType=5121, normalized=True)
    keep = [i for i in range(len(acc)) if i not in unused]
    idx = {old: new for new, old in enumerate(keep)}
    glb['accessors'] = [acc[i] for i in keep]
    for mesh in glb['meshes']:
        for p in mesh['primitives']:
            p['attributes'] = {key: idx[val] for key, val in p['attributes'].items()}
            p['indices'] = idx[p['indices']]
    for skin in glb.get('skins', []):
        skin['inverseBindMatrices'] = idx[skin['inverseBindMatrices']]
    chunks = bytearray()
    used = []
    new_id = {}
    for item in glb['accessors'] + glb.get('images', []):
        old = item['bufferView']
        if old not in new_id:
            v = views[old].copy()
            start = v.get('byteOffset', 0)
            part = replace.get(old, blob[start : start + v['byteLength']])
            v.update(byteOffset=len(chunks), byteLength=len(part))
            chunks.extend(part)
            chunks.extend(b'\0' * (-len(chunks) % 4))
            new_id[old] = len(used)
            used.append(v)
        item['bufferView'] = new_id[old]
    glb['bufferViews'] = used
    glb['buffers'] = [{'byteLength': len(chunks)}]
    desc = json.dumps(glb, separators=(',', ':'), ensure_ascii=False).encode()
    desc += b' ' * (-len(desc) % 4)
    header = pack('<4sIII4s', b'glTF', 2, 28 + len(desc) + len(chunks), len(desc), b'JSON')
    path.write_bytes(header + desc + pack('<I4s', len(chunks), b'BIN\0') + chunks)
