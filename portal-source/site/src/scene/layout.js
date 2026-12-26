import { Vector3 } from 'three'
import { buildOrigin } from './origin.js'
import { buildMemory } from './memory.js'
import { buildRefraction } from './refraction.js'
import { buildWork } from './work.js'
import { buildThreshold } from './threshold.js'
import { buildNetwork } from './network.js'
import { Chapter } from './chapter.js'
const helixCenter = new Vector3(0, 0, -160)
const helixRadius = 160
const helixPoint = (e, t) => {
  const n = (e * Math.PI) / 180
  return [helixCenter.x + helixRadius * Math.cos(n), t, helixCenter.z + helixRadius * Math.sin(n)]
}
const yawBetween = (e, t) => Math.atan2(-(t[0] - e[0]), -(t[2] - e[2]))
function createLayout() {
  const origin = helixPoint(90, 0)
  const memory = helixPoint(142, -65)
  const refraction = helixPoint(194, -130)
  const work = helixPoint(246, -195)
  const threshold = helixPoint(304, -260)
  return {
    origin: origin,
    memory: memory,
    refraction: refraction,
    work: work,
    threshold: threshold,
    originYaw: yawBetween(origin, memory),
    memoryYaw: yawBetween(origin, memory),
    refractionYaw: yawBetween(memory, refraction),
    workYaw: yawBetween(refraction, work),
    thresholdYaw: yawBetween(work, threshold),
  }
}
function buildChapters(context) {
  context.layout = createLayout()
  context.materials = {}
  const layout = context.layout
  const chapters = [
    buildOrigin(context),
    buildMemory(context),
    buildRefraction(context),
    buildWork(context),
  ]
  const threshold = buildThreshold(context)
  chapters.push(threshold)
  layout.networkDoor = [0, 64, 50]
  layout.network = threshold
    .w(
      0,
      threshold.doorCenter.y - layout.networkDoor[1],
      threshold.doorCenter.z - layout.networkDoor[2],
    )
    .toArray()
  layout.networkYaw = layout.thresholdYaw
  chapters.push(buildNetwork(context))
  const finale = new Chapter({
    id: 'finale',
    index: 6,
    origin: [0, -200, -160],
  })
  finale.addLight([0, 200, 160], '#ff2410', 400, 120)
  finale.setGlow([0, 200, 160], '#ff2412', 0.6)
  chapters.push(finale)
  return chapters
}
export { buildChapters }
