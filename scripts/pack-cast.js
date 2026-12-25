// Run from the project root. Vercel excludes art/ and ships only these mobile copies.
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'

const target = 'web/models/cast'
mkdirSync(target, { recursive: true })
const people = ['bachelor', 'driver-curls']
const crowd = [...people, 'driver-silver', 'driver-pencil', 'driver-quiff']
for (const name of [
  'auto',
  'suitcase',
  'flyover',
  ...people,
  ...crowd.map((name) => 'crowd/' + name),
]) {
  execFileSync(process.execPath, [
    'node_modules/gltfpack/cli.js',
    '-i',
    'art/models/' + name + '.glb',
    '-o',
    target + '/' + name.replace('/', '-') + '.glb',
    '-cc',
    '-kn',
    '-km',
    '-vp',
    '16',
    // One shared body, even in the lineup. Lock open borders so the
    // windscreen and the outlines of the visor lettering stay intact.
    ...(name === 'auto' ? ['-si', '0.37', '-se', '0.005', '-sp', '-slb'] : []),
  ])
}
