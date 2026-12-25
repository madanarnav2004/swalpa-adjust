# Rejected ×4

[Approved frame and Blender render](renders/comparison.png) · [Portrait render](renders/ejipura.png) · [GLBs](models/)

## Rebuild

Run from the project root with Blender 5.2.2 in background mode. The launcher uses Blender from your path or the standard macOS application location. Set `BLENDER` to use another executable. Blender supplies the Python dependencies.

```sh
sh art/make.sh
sh art/make.sh --crowd
sh art/make.sh --check
sh art/compare.sh
```

The first command rebuilds the eight main assets. The second writes five optional replacement meshes in `models/crowd/`. Pass `--only bachelor auto` to the first command to rebuild selected assets. The check looks for zero-area triangles, imports both versions of all five people, poses and resets each bone independently, and compares joint order, parent links, rest transforms and inverse bind matrices. Run `python3 -B art/check.py` for the file and budget checks alone.

The last command uses Cycles, FFmpeg and FFprobe to produce the two PNGs. It renders the exported GLBs before placing the approved still on the left. The reference supplies no pixels to the render. For another view, use `sh art/make.sh --proof --view auto_side --width 960 --samples 12` and look in `art/.work/`. Other views include `auto_rear`, `bachelor_sit`, `suitcase`, `flyover`, `faces`, `faces-side`, `faces-jaw` and `faces-crowd`.

## Using the assets

- Blender uses metres, Z up and −Y forward. The GLBs use Y up and +Z forward. Origins are at ground level below the standing pelvis, front tyre, centre of the case and centre of the gap respectively.
- [rig.py](rig.py) defines the **Swalpa** skeleton once. Each standalone character GLB carries a compatible 25-joint skin. Use a separate pose instance for each person. The five meshes differ in silhouette and facial geometry. The drivers run left to right as silver, curls, pencil and quiff.
- The centre chain runs from `root` through `pelvis`, `spine`, `chest`, `neck` and `head`. The `jaw` hinges under the head. Each anatomical side has an `eye`, `brow`, `upper_arm`, `forearm`, `hand`, `fingers`, `thigh`, `shin` and `foot` with a `.L` or `.R` suffix. Work relative to the rest transform. Brows can translate and rotate. Fingers curl as a group. The jaw opens a simple mouth, with no speech shapes or clips.
- Load [auto.glb](models/auto.glb) once and reuse its geometry. In the auto’s local GLB coordinates the hip target is `(0, 0.841, -0.678)` and grip centres are `(±0.357, 1.329, -0.193)`. At the reference angle a driver is scaled by 1.144 relative to the auto. The support surface of the suitcase is about 0.53 m high. [proof.py](proof.py) shows the exact fitting poses.
- Materials use embedded swatches, vertex colour, roughness and metalness. Preserve vertex colour, the blended glass and the emissive headlamps. The largest texture is 256 × 256. The visor uses [Anek Kannada](https://github.com/EkType/Anek) at weight 800 and width 75. [Glyph outlines](source/visor.json) for the single line are tessellated in [auto.py](auto.py). The [font licence](source/Anek-OFL.txt) is included.
- Each hard prop is one mesh. The wheels, handlebars, pigeon and luggage hardware are fixed parts. The GLBs contain no cameras, lights, backdrops or animation.

## Phone budget

| Set | GLB bytes | Triangles on screen | Primitive submissions per pass |
| --- | ---: | ---: | ---: |
| Bachelor | 473,340 | 12,046 | 6 |
| Silver | 414,888 | 12,092 | 7 |
| Curls | 412,000 | 12,356 | 6 |
| Pencil | 400,684 | 11,776 | 6 |
| Quiff | 412,296 | 12,112 | 6 |
| One auto | 847,308 | 23,038 | 10 |
| Suitcase | 211,412 | 5,817 | 5 |
| Flyover | 693,400 | 13,402 | 3 |
| **Four autos with full cast and both props** | **3,865,328** | **171,753** | **79** |
| Four autos with lighter cast and both props | 2,811,216 | 138,649 | 79 |

The five optional crowd replacements range from 5,194 to 5,824 triangles per person. All 13 files together occupy 4,924,424 bytes on disk.

A lineup counts four auto instances for geometry and primitive submissions, and one copy for transfer. Totals exclude the application, extra passes, and any future street assets. Load one level per person. The measured file and triangle counts do not establish phone frame rate or time to first interaction.

## Reference choices

The approved frame sets the pose, scale exaggeration and central gap. [Project photographs of the Koramangala elevated corridor](https://x.com/Ejipuraflyover/status/1999009528894075268) and [The Indian Express site photograph](https://indianexpress.com/article/cities/bangalore/ejipura-flyover-june-target-for-completion-10418469/) informed the flared supports, hollow sections, anchor holes and hanging wires. [Bengaluru auto photography](https://www.thewanderinghedonist.com/wp-content/uploads/2018/02/2018-02-21_18-39-32_220-2.jpeg) informed the canopy piping, windscreen surround, mirror and wiper. The lamp is higher and the cabin taller to fit the approved proportions.

The rain, road, shopfronts, tree, cable loops and [Kapila Block](https://kapilaites.wordpress.com/wp-content/uploads/2017/07/cropped-cropped-cropped-20170727_120236.jpg) window hoods appear only in the comparison render. [proof.py](proof.py) and [review_city.py](review_city.py) build these distant forms for this angle and discard them when Blender exits. Their placement is a composition of local references. The model does not claim surveyed distances or present-day construction progress.
