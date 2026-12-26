import * as T from 'three'
import { group, place } from '../models/library.js'
import { ball, box } from './effects.js'
import { poseKey } from '../catalog.js'

// Physical business in the question, before the eyes-only beat of an answer.
export function poses({ chapter, models, scene, you, me }) {
  const staging = group(scene)
  const pail = scene.getObjectByName('pail')
  const food = chapter.decor === 'beds' ? place(staging, models.object('chapati')) : null
  let mirror, chair
  if (chapter.decor === 'salon') {
    chair = group(staging)
    box(chair, 0.709, 0.18, 0.642, 0x95402b, 0.01, 0.417, 0.112, 0.074)
    box(chair, 0.09, 0.38, 0.09, 0xad9981, 0.01, 0.193, 0.152)
    box(chair, 0.667, 0.074, 0.635, 0x553f37, 0.01, 0.054, 0.152)
    box(chair, 0.687, 0.574, 0.135, 0x95402b, 0.01, 0.778, -0.178, 0.056)
    box(chair, 0.74, 0.171, 0.571, 0x392925, -0.101, 0.085, -0.539)
    mirror = group(staging)
    box(mirror, 0.055, 0.323, 0.06, 0x573935, 0, -0.261, 0)
    ball(mirror, 0xc58336, 0, 0, 0, 0.235, 0.283, 0.045)
    ball(mirror, 0xb2deec, 0, 0, 0.023, 0.213, 0.252, 0.035)
    ball(mirror, 0xfff0ca, 0.094, 0.083, 0.048, 0.044, 0.107, 0.013).rotation.z = -0.391
  }
  const left = you.root.getObjectByName('handL'),
    right = you.root.getObjectByName('handR')
  const a = new T.Vector3(),
    b = new T.Vector3()
  let pose
  function show(q) {
    pose = poseKey(chapter, q)
    staging.visible = !!q
    if (food) food.visible = pose === 'chapati'
    if (chair) chair.visible = pose === 'massage'
    if (mirror) mirror.visible = pose === 'mirror'
    if (pail) {
      const tip = pose === 'pour'
      pail.position.set(tip ? -0.471 : -1.375, tip ? 1.219 : 0.917, 0.098)
      pail.rotation.z = tip ? -1.078 : 0
    }
    if (pose === 'massage') {
      you.step(-0.101, 0.18, -0.488)
      you.root.rotation.y = 0.138
      me.step(0.011, -0.422, 0.147)
      me.root.rotation.y = -0.062
    }
  }
  function poseActors(t, actor, boy) {
    if (pose === 'massage') {
      actor.reach = 1.766 + 0.088 * Math.sin(t * 6)
      actor.nod = 0.201
      actor.turn = 0
      boy.seat = 1
      boy.nod = 0.186 + 0.052 * Math.cos(t * 6)
      boy.tilt = 0.092 * Math.sin(t * 6)
      boy.blink = 0.969
    }
    if (pose === 'chapati' || pose === 'mirror' || pose === 'pour')
      actor.reach = 1.129 + 0.023 * Math.sin(t * 2)
    you.pose(actor)
    me.pose(boy)
    if (food?.visible || mirror?.visible) {
      left.getWorldPosition(a)
      right.getWorldPosition(b)
      a.lerp(b, 0.5)
      if (food) {
        food.position.set(a.x + 0.065, a.y + 0.044, a.z + 0.059)
        food.rotation.set(0.531, 0, -0.23)
      } else {
        mirror.position.set(a.x + 0.314, a.y + 0.229, a.z + 0.033)
        mirror.rotation.y = 0.713
      }
    }
  }
  return { show, poseActors }
}
