"""A single rest skeleton definition for every character and level of detail."""

import bpy

SIDES = ((-1, '.R'), (1, '.L'))


def joints():
    # Names .L and .R are anatomical. Bone positions in metres in Blender space.
    yield 'root', None, (0, 0, 0), (0, 0, 0.16)
    yield 'pelvis', 'root', (0, 0, 0.88), (0, 0, 0.97)
    yield 'spine', 'pelvis', (0, 0, 0.97), (0, 0, 1.20)
    yield 'chest', 'spine', (0, 0, 1.20), (0, 0, 1.365)
    yield 'neck', 'chest', (0, 0, 1.365), (0, 0, 1.46)
    yield 'head', 'neck', (0, 0, 1.46), (0, 0, 1.85)
    yield 'jaw', 'head', (0, -0.07, 1.59), (0, -0.145, 1.455)
    for s, end in SIDES:
        yield 'eye' + end, 'head', (s * 0.076, -0.14, 1.695), (s * 0.076, -0.212, 1.695)
        yield 'brow' + end, 'head', (s * 0.077, -0.172, 1.79), (s * 0.14, -0.172, 1.79)
        yield 'upper_arm' + end, 'chest', (s * 0.178, 0, 1.329), (s * 0.226, 0, 1.055)
        yield 'forearm' + end, 'upper_arm' + end, (s * 0.226, 0, 1.055), (s * 0.248, -0.014, 0.822)
        yield 'hand' + end, 'forearm' + end, (s * 0.248, -0.014, 0.822), (s * 0.249, -0.03, 0.758)
        yield 'fingers' + end, 'hand' + end, (s * 0.249, -0.03, 0.758), (s * 0.249, -0.03, 0.685)
        yield 'thigh' + end, 'pelvis', (s * 0.091, 0, 0.88), (s * 0.091, 0, 0.55)
        yield 'shin' + end, 'thigh' + end, (s * 0.091, 0, 0.55), (s * 0.091, 0, 0.103)
        yield 'foot' + end, 'shin' + end, (s * 0.091, 0, 0.103), (s * 0.091, -0.161, 0.051)


def skeleton():
    data = bpy.data.armatures.new('Swalpa')
    rig = bpy.data.objects.new('Swalpa', data)
    bpy.context.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    for name, up, a, b in joints():
        bone = data.edit_bones.new(name)
        bone.head = a
        bone.tail = b
        if up:
            bone.parent = data.edit_bones[up]
    bpy.ops.object.mode_set(mode='OBJECT')
    return rig
