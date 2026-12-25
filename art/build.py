"""Entry point for the model exports. No startup-file dependency."""

import argparse
import sys
from pathlib import Path

import bpy

ART = Path(__file__).resolve().parent
sys.path.insert(0, str(ART))
sys.dont_write_bytecode = True
from cast import NAMES, actor

LIBRARY = NAMES + ['auto', 'suitcase', 'flyover']


def clean():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def export(asset, crowd=False):
    clean()
    if asset in NAMES:
        actor(NAMES.index(asset), crowd)
    elif asset == 'auto':
        from auto import rickshaw

        rickshaw()
    else:
        from props import flyover, suitcase

        (suitcase if asset == 'suitcase' else flyover)()
    path = ART / 'models' / ('crowd' if crowd else '')
    path.mkdir(parents=True, exist_ok=True)
    filename = path / (asset + '.glb')
    tmp = ART / '.work' / (asset + '.glb')
    bpy.ops.export_scene.gltf(
        filepath=str(tmp),
        export_format='GLB',
        export_cameras=False,
        export_lights=False,
        export_animations=False,
        export_skins=True,
        export_vertex_color='ACTIVE',
        export_texcoords=True,
        export_normals=True,
        export_rest_position_armature=True,
        export_yup=True,
        export_materials='EXPORT',
        export_leaf_bone=False,
        export_armature_object_remove=True,
        export_image_format='AUTO',
    )
    from pack import pack_model

    pack_model(tmp)
    tmp.replace(filename)
    print(asset, filename.stat().st_size, 'bytes', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--only', nargs='+', choices=LIBRARY)
    parser.add_argument('--crowd', action='store_true')
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--proof', action='store_true')
    parser.add_argument('--width', type=int, default=1080)
    parser.add_argument('--samples', type=int, default=24)
    parser.add_argument('--view', default='front')
    args = parser.parse_args(sys.argv[sys.argv.index('--') + 1 :] if '--' in sys.argv else [])
    (ART / '.work').mkdir(exist_ok=True)
    if args.check:
        import check

        check.inspect()
        check.exercise()
    elif args.proof:
        clean()
        import proof

        proof.photo(args.view, args.width, args.samples)
    else:
        for name in args.only or (NAMES if args.crowd else LIBRARY):
            if args.crowd and name not in NAMES:
                raise ValueError('Only people have crowd variants')
            export(name, args.crowd)
