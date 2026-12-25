"""Headless model review only. Read shipped GLBs back in and discard all staging on exit."""

from math import pi, radians
from pathlib import Path

import bpy
from mathutils import Euler
from mathutils import Vector as V

from cast import NAMES
from rig import SIDES

ART = Path(__file__).resolve().parent


def read(name):
    old = set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(
        filepath=str(ART / 'models' / (name + '.glb')),
        bone_heuristic='BLENDER',
        disable_bone_shape=True,
        import_pack_images=False,
    )
    objs = [o for o in bpy.context.scene.objects if o not in old]
    (root,) = [o for o in objs if o.parent is None]
    return root


def turn(rig, name, rx=0, ry=0, rz=0, offset=None):
    p = rig.pose.bones[name]
    q = p.bone.matrix_local.to_quaternion()
    p.rotation_mode = 'QUATERNION'
    p.rotation_quaternion = q.inverted() @ Euler(tuple(map(radians, (rx, ry, rz)))).to_quaternion() @ q
    if offset:
        p.location = q.inverted() @ V(offset)


def sit(rig, driver):
    for s, k in SIDES:
        turn(rig, 'thigh' + k, -116 if driver else -90, 0, s * 22 if driver else 0)
        turn(rig, 'shin' + k, 139 if driver else 90)
        if driver:
            turn(rig, 'foot' + k, -23)
            turn(rig, 'upper_arm' + k, -64, 0, s * 8)
            turn(rig, 'forearm' + k, -69)
            turn(rig, 'hand' + k, 97)
            turn(rig, 'fingers' + k, 50)
            turn(rig, 'eye' + k, 15, 0, 8)
        else:
            turn(rig, 'upper_arm' + k, -27)
            turn(rig, 'forearm' + k, 6)
            turn(rig, 'hand' + k, 23)
            turn(rig, 'fingers' + k, 3)
            turn(rig, 'eye' + k, 1, 0, -s * 6)
    if driver:
        turn(rig, 'head', 0, -26, 17, (0.075, -0.022, 0.023 if driver == 4 else 0.042))
    else:
        turn(rig, 'brow.L', 0, 10, 0)
        turn(rig, 'brow.R', 0, -10, 0)


def add_light(name, p, target, power, color, radius):
    light = bpy.data.lights.new(name, 'AREA')
    light.energy = power
    light.color = color
    light.shape = 'DISK'
    light.size = radius
    o = bpy.data.objects.new(name, light)
    bpy.context.collection.objects.link(o)
    o.location = p
    o.rotation_euler = (V(target) - V(p)).to_track_quat('-Z', 'Y').to_euler()
    if name in (
        'West pier',
        'East pier',
        'Warm rim',
        'Apricot edge',
        'Headlamp return',
        'Sun through steel',
        'Crown',
    ):
        o.visible_glossy = False
    return o


def photo(view, width, samples):
    sc = bpy.context.scene
    world = bpy.data.worlds.new('Review only')
    sc.world = world
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs[0].default_value = (0.34, 0.35, 0.46, 1)
    world.node_tree.nodes['Background'].inputs[1].default_value = 0.65
    cam = bpy.data.cameras.new('Review')
    eye = bpy.data.objects.new('Review', cam)
    bpy.context.collection.objects.link(eye)
    sc.camera = eye
    cam.type = 'ORTHO'
    cam.ortho_scale = 3.08
    eye.location = (0, -7, 1.713)
    eye.rotation_euler = (pi / 2, 0, 0)
    height = int(width * 0.245)
    if view.startswith('faces'):
        for i, name in enumerate(NAMES):
            rig = read(('crowd/' if view == 'faces-crowd' else '') + name)
            rig.location = ((i - 2) * 0.6, 0, 0)
            if view == 'faces-side':
                rig.rotation_mode = 'XYZ'
                rig.rotation_euler.z = 1.17
            elif view == 'faces-jaw':
                turn(rig, 'jaw', 18)
                for s, k in SIDES:
                    turn(rig, 'eye' + k, 8, 0, 17)
                    turn(rig, 'brow' + k, 0, 9 * s, 0, (0, 0, 0.032))
            else:
                sit(rig, i)
    elif view == 'front':
        height = round(width * 16 / 9)
        lineup(eye, cam, world)
    else:
        height = round(width * 0.75)
        target = detail(view, eye, cam)
    if view != 'front':
        target = (0, 0, 1.65) if view.startswith('faces') else target
        add_light('Key', (2, -3, 4), target, 375, (1, 0.735, 0.53), 3)
        add_light('Fill', (-3, -3, 2), target, 225, (0.74, 0.8, 1), 3)
        add_light('Edge', (-1, 1.5, 3), target, 315, (1, 0.46, 0.14), 2)
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 4
    sc.cycles.transparent_max_bounces = 8
    sc.render.resolution_x = width
    sc.render.resolution_y = height
    sc.render.resolution_percentage = 100
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Medium High Contrast'
    if view == 'front':
        graph = bpy.data.node_groups.new('Review • light spill', 'CompositorNodeTree')
        sc.compositing_node_group = graph
        graph.interface.new_socket(name='Image', in_out='OUTPUT', socket_type='NodeSocketColor')
        output = graph.nodes.new('NodeGroupOutput')
        layers = graph.nodes.new('CompositorNodeRLayers')
        glow = graph.nodes.new('CompositorNodeGlare')
        glow.inputs['Type'].default_value = 'Fog Glow'
        glow.inputs['Quality'].default_value = 'High'
        glow.inputs['Threshold'].default_value = 1.08
        glow.inputs['Size'].default_value = 0.34
        glow.inputs['Strength'].default_value = 1.17
        graph.links.new(layers.outputs['Image'], glow.inputs['Image'])
        graph.links.new(glow.outputs['Image'], output.inputs[0])
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGB'
    sc.render.filepath = str(ART / '.work' / (view + '.png'))
    bpy.ops.render.render(write_still=True)


def detail(view, eye, cam):
    name, _, angle = view.partition('_')
    obj = read(name)
    if angle == 'sit':
        sit(obj, False)
        obj.location = (0, 0, -0.247)
        read('suitcase')
    if name == 'auto':
        from auto import DRIVER, DRIVER_SCALE

        pilot = read('driver-silver')
        sit(pilot, True)
        pilot.scale = (DRIVER_SCALE,) * 3
        pilot.location = (0, DRIVER[1], DRIVER[2] - 0.88 * DRIVER_SCALE)
    target = {'auto': (0, 0.93, 1.22), 'suitcase': (0, 0, 0.263), 'flyover': (0, 0, 3.5)}.get(
        name, (0, 0, 1)
    )
    cam.ortho_scale = {'auto': 3.84, 'suitcase': 1.4, 'flyover': 25.0}.get(name, 3)
    delta = {
        'rear': (3.5, 5.8, 1.65),
        'side': (6, -1.4, 1.0),
        'sit': (6, -1.55, 1.5),
        'driver': (0.1, -6, 0.38),
    }.get(angle, (3.5, -6, 1.4))
    eye.location = V(target) + V(delta) * cam.ortho_scale
    eye.rotation_euler = (-V(delta)).to_track_quat('-Z', 'Y').to_euler()
    return target


def studio(world):
    # A camera-only graduated background and a rough floor for contact shadows.
    # Neither is part of any exported file. No reference image is loaded by the renderer.
    w = world.node_tree
    base = w.nodes['Background']
    base.inputs[0].default_value = (0.19, 0.23, 0.38, 1)
    base.inputs[1].default_value = 0.56
    coord = w.nodes.new('ShaderNodeTexCoord')
    xyz = w.nodes.new('ShaderNodeSeparateXYZ')
    w.links.new(coord.outputs['Generated'], xyz.inputs[0])
    a = w.nodes.new('ShaderNodeMapRange')
    a.inputs[1].default_value = 0.153
    a.inputs[2].default_value = 0
    w.links.new(xyz.outputs['Z'], a.inputs[0])
    c = w.nodes.new('ShaderNodeValToRGB')
    r = c.color_ramp
    tones = [
        (0, (0.015, 0.024, 0.091)),
        (0.33, (0.128, 0.102, 0.243)),
        (0.536, (0.27, 0.138, 0.22)),
        (0.611, (0.896, 0.188, 0.084)),
        (0.658, (3.9, 0.864, 0.084)),
        (0.701, (0.802, 0.133, 0.06)),
        (1, (0.049, 0.031, 0.061)),
    ]
    r.interpolation = 'EASE'
    for j, (t, val) in enumerate(tones):
        entry = r.elements[0] if j == 0 else r.elements[-1] if j == len(tones) - 1 else r.elements.new(t)
        entry.position = t
        entry.color = (*val, 1.0)
    swell = w.nodes.new('ShaderNodeVectorMath')
    swell.operation = 'MULTIPLY'
    swell.inputs[1].default_value = (11, 8, 44)
    w.links.new(coord.outputs['Generated'], swell.inputs[0])
    mist = w.nodes.new('ShaderNodeTexNoise')
    mist.inputs['Scale'].default_value = 2.66
    mist.inputs['Detail'].default_value = 6
    mist.inputs['Roughness'].default_value = 0.62
    w.links.new(swell.outputs[0], mist.inputs[0])
    blend = w.nodes.new('ShaderNodeMapRange')
    for k, v in enumerate((0.2, 0.8, -0.044, 0.044)):
        blend.inputs[k + 1].default_value = v
    w.links.new(mist.outputs[0], blend.inputs[0])
    delta = w.nodes.new('ShaderNodeMath')
    delta.operation = 'ADD'
    w.links.new(a.outputs[0], delta.inputs[0])
    w.links.new(blend.outputs[0], delta.inputs[1])
    w.links.new(delta.outputs[0], c.inputs[0])
    sky = w.nodes.new('ShaderNodeBackground')
    modulate = w.nodes.new('ShaderNodeMixRGB')
    modulate.blend_type = 'MULTIPLY'
    modulate.inputs[0].default_value = 0.85
    contrast = w.nodes.new('ShaderNodeMapRange')
    for k, v in enumerate((0.24, 0.77, 0.125, 2.06)):
        contrast.inputs[k + 1].default_value = v
    w.links.new(mist.outputs[0], contrast.inputs[0])
    w.links.new(c.outputs[0], modulate.inputs[1])
    w.links.new(contrast.outputs[0], modulate.inputs[2])
    w.links.new(modulate.outputs[0], sky.inputs[0])
    mix = w.nodes.new('ShaderNodeMixShader')
    lp = w.nodes.new('ShaderNodeLightPath')
    w.links.new(lp.outputs['Is Camera Ray'], mix.inputs[0])
    w.links.new(base.outputs[0], mix.inputs[1])
    w.links.new(sky.outputs[0], mix.inputs[2])
    w.links.new(mix.outputs[0], w.nodes['World Output'].inputs['Surface'])
    bpy.ops.mesh.primitive_plane_add(size=340, location=(0, 5, -0.003))
    floor = bpy.context.object
    floor.name = 'Proof only • contact surface'
    m = bpy.data.materials.new('Proof only • dark reflective sweep')
    m.use_nodes = True
    tree = m.node_tree
    shader = tree.nodes['Principled BSDF']
    shader.inputs['Base Color'].default_value = (0.017, 0.023, 0.046, 1)
    shader.inputs['Specular IOR Level'].default_value = 0.117
    shader.inputs['Roughness'].default_value = 0.32
    uv = tree.nodes.new('ShaderNodeTexCoord')
    noise = tree.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 61
    noise.inputs['Detail'].default_value = 2
    bump = tree.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.4
    bump.inputs['Distance'].default_value = 0.0046
    tree.links.new(uv.outputs['Object'], noise.inputs[0])
    tree.links.new(noise.outputs[0], bump.inputs['Height'])
    tree.links.new(bump.outputs[0], shader.inputs['Normal'])
    coarse = tree.nodes.new('ShaderNodeTexNoise')
    coarse.inputs['Scale'].default_value = 3.72
    coarse.inputs['Detail'].default_value = 4.5
    tree.links.new(uv.outputs['Object'], coarse.inputs[0])
    spread = tree.nodes.new('ShaderNodeMapRange')
    for k, v in enumerate((0.337, 0.601, 0.11, 0.49)):
        spread.inputs[k + 1].default_value = v
    tree.links.new(coarse.outputs[0], spread.inputs[0])
    # Foreground is a damp porous patch with almost no reflection behind the headline.
    split = tree.nodes.new('ShaderNodeSeparateXYZ')
    tree.links.new(uv.outputs['Object'], split.inputs[0])
    falloff = tree.nodes.new('ShaderNodeMapRange')
    for k, v in enumerate((-5.85, -8.88, 0, 0.59)):
        falloff.inputs[k + 1].default_value = v
    tree.links.new(split.outputs['Y'], falloff.inputs[0])
    dry = tree.nodes.new('ShaderNodeMath')
    dry.operation = 'ADD'
    dry.use_clamp = True
    tree.links.new(spread.outputs[0], dry.inputs[0])
    tree.links.new(falloff.outputs[0], dry.inputs[1])
    tree.links.new(dry.outputs[0], shader.inputs['Roughness'])
    floor.data.materials.append(m)


def lineup(eye, cam, world):
    from auto import DRIVER, DRIVER_SCALE

    cam.type = 'PERSP'
    cam.sensor_fit = 'VERTICAL'
    cam.sensor_height = 36
    cam.lens = 88.125
    cam.shift_y = -0.125
    eye.location = (0, -14, 1.19)
    rig = read('bachelor')
    sit(rig, False)
    rig.location = (0, 0, -0.247)
    read('suitcase')
    vehicle = read('auto')
    sc = 0.736
    for j, x in enumerate([-1.498, -0.704, 0.704, 1.498]):
        car = vehicle if j == 0 else vehicle.copy()
        if j:
            bpy.context.collection.objects.link(car)
        car.location = (x, 1.885, 0)
        car.scale = (sc,) * 3
        driver = read(NAMES[j + 1])
        sit(driver, j + 1)
        driver.location = (x, car.location.y + sc * DRIVER[1], sc * (DRIVER[2] - 0.88 * DRIVER_SCALE))
        driver.scale = (sc * DRIVER_SCALE,) * 3
    road = read('flyover')
    road.location = (0, 42, 0)
    studio(world)
    import review_city

    review_city.place()
    cam.dof.use_dof = True
    cam.dof.focus_distance = 15.37
    cam.dof.aperture_fstop = 5.9
    add_light('Crown', (0.14, 1.47, 2.00), (0, -0.04, 1.43), 224, (1, 0.486, 0.145), 0.55)
    add_light('Apricot edge', (3.3, 3.22, 3.32), (0, 1, 1), 926, (1, 0.309, 0.078), 1.86)
    add_light('Sky', (-3.85, -1.84, 5), (0, 1.5, 1.4), 272, (0.37, 0.54, 1), 4.1)
    add_light('Soft key', (2.61, -2.89, 3.01), (0, 0.5, 1.1), 198, (1, 0.641, 0.376), 2.92)
    add_light('Bounce', (-0.82, -2.5, 1.27), (0, 1.97, 1.23), 22, (1, 0.56, 0.36), 2.07)
    add_light('Warm rim', (-1.32, 4.16, 3), (0, 1, 1.29), 780, (1, 0.49, 0.205), 1.92)
    add_light('West pier', (8.51, 33, 6.95), (3.81, 38, 5.31), 1460, (1, 0.383, 0.132), 6.2)
    add_light('East pier', (-8.74, 31, 8.0), (-5, 37, 5), 805, (0.608, 0.671, 1), 8.7)
    add_light(
        'Gold edge', (1.09, 1.23, 2.17), (0, 0.02, 1.19), 185, (1, 0.395, 0.083), 0.86
    ).visible_glossy = False
    add_light(
        'Shop edge', (-1.37, 1.01, 2.18), (0, 0.16, 0.748), 56, (0.248, 0.66, 1), 1.17
    ).visible_glossy = False
    add_light('Sun through steel', (1.31, 41, 10.16), (1.2, 38, 7.68), 5310, (1, 0.319, 0.116), 2.45)
    for sign in (-1, 1):
        add_light(
            'Front passenger opening',
            (sign * 2.61, 0.38, 1.45),
            (sign * 1.42, 2.29, 1.37),
            37,
            (1, 0.68, 0.31),
            0.79,
        ).visible_glossy = False
    for x in (-1.498, -0.704, 0.704, 1.498):
        add_light('Low return', (x, 1.521, 0.259), (x, 1.27, 0), 1.61, (1, 0.348, 0.063), 0.057)
        add_light('Between wheels', (x + 0.29, 3.03, 0.18), (x + 0.29, 2.71, 0), 3.1, (1, 0.4, 0.06), 0.124)
        add_light('Headlamp return', (x, 1.74, 0.712), (x, 0.98, 0), 2.2, (1, 0.513, 0.166), 0.1)
