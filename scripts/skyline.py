"""Bake only the distant scenery. Run blender -b -t 6 --python-exit-code 1 -P scripts/skyline.py."""
import sys
from math import pi
from pathlib import Path

import bpy

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'art'))
sys.dont_write_bytecode = True

from proof import studio
import review_city

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.world = bpy.data.worlds.new('Six pm')
scene.world.use_nodes = True
studio(scene.world)
# The floor, flyover, shop lights, rain and all actors are rendered in Three.js.
bpy.data.objects.remove(bpy.context.object, do_unlink=True)
review_city.apartment_edge()
walls = review_city.Strip('Horizon', 310)
lights = review_city.Strip('Office lights', 310)
for left, top, unit in [(-218, 319, 36), (40, 580, 32), (364, 534, 21),
                        (488, 604, 22), (885, 553, 33), (1060, 311, 37)]:
    review_city.building(walls, lights, left, top, 10, unit, '433447', '5b4a5a', '302c45')
walls.draw(0.86)
lights.draw(3.1)
review_city.tree()
review_city.lines()
# Fill the street at the foot of the tall blocks, behind the live shopfronts.
walls = review_city.Strip('Back street', 80)
lights = review_city.Strip('Windows at dusk', 80)
for left, top, unit in [(-100, 520, 27), (162, 555, 25), (396, 591, 16),
                        (548, 647, 15), (670, 554, 22), (875, 490, 28)]:
    review_city.building(walls, lights, left, top, 10, unit, '2a2037', '383449', '191827')
walls.draw(0.76)
lights.draw(3.8)

# Use the projection in art/review_city.py with overscan to allow for camera sway.
width, height = 2100, 1900
bpy.ops.object.camera_add(location=(0, -14, 1.19), rotation=(pi / 2, 0, 0))
scene.camera = bpy.context.object
cam = scene.camera.data
cam.lens = 4700 * cam.sensor_width / width
cam.shift_y = (1816 - height / 2) / width
cam.clip_end = 400

scene.render.engine = 'CYCLES'
scene.cycles.samples = 6
scene.cycles.use_denoising = False
scene.render.resolution_x = width
scene.render.resolution_y = height
scene.render.resolution_percentage = 64
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.render.image_settings.file_format = 'JPEG'
scene.render.image_settings.quality = 80
scene.render.filepath = str(ROOT / 'web' / 'models' / 'cast' / 'skyline.jpg')
bpy.ops.render.render(write_still=True)
