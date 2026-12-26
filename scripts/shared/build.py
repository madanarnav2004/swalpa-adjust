"""Build mobile cast, props and modular sets from the game's own Blender library."""

import json
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory

import bpy

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path[:0] = [str(HERE), str(ROOT / "art")]
sys.dont_write_bytecode = True
from pack import pack_model
from geometry import Mesh

target = ROOT / "web/models/shared"
target.mkdir(parents=True, exist_ok=True)
manifest = json.loads((ROOT / "content/gags.json").read_text())
sections = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []


def export(name, section):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if section == "people":
        import wardrobe

        wardrobe.person(name)
    else:
        from objects import prop

        g = Mesh(name)
        if section == "props":
            prop(g, name)
        else:
            from locations import build

            build(g, name)
        g.finish()
    with TemporaryDirectory() as d:
        path = Path(d) / (name + ".glb")
        bpy.ops.export_scene.gltf(
            filepath=str(path),
            export_format="GLB",
            export_cameras=False,
            export_lights=False,
            export_animations=False,
            export_vertex_color="ACTIVE",
            export_skins=True,
            export_rest_position_armature=True,
            export_armature_object_remove=True,
            export_leaf_bone=False,
        )
        pack_model(path)
        out = target / (section + "-" + name + ".glb")
        subprocess.run(
            [
                shutil.which("node"),
                str(ROOT / "node_modules/gltfpack/cli.js"),
                "-i",
                str(path),
                "-o",
                str(out),
                "-cc",
                "-kn",
                "-km",
                "-vp",
                "16",
            ],
            check=True,
        )
        print("PACKED", out.name, out.stat().st_size, flush=True)


places = {k: v for k, v in manifest["places"].items() if k != "club"}
for group, names in [
    ("people", [p for p in manifest["people"] if p != "bouncer"]),
    ("props", manifest["props"]),
    ("places", places),
    ("extras", [x for v in places.values() for x in v if x != "auto"]),
]:
    for name in names:
        if not sections or group in sections or name in sections:
            export(name, group)
