import {
  Color, FogExp2, MathUtils, PCFShadowMap, PerspectiveCamera, PMREMGenerator,
  Raycaster, Scene, Vector2, Vector3, WebGLRenderer,
} from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { sharedUniforms, fogUniforms, configureStudyMaterials } from './uniforms.js'
import { clamp, lerp, smoothstep } from './math.js'
import { bakeNoise } from './volume.js'
import { createSky } from './sky.js'
import { createDust } from './dust.js'
import { createDebris } from './debris.js'
import { buildChapters } from './layout.js'
import { createThread } from './thread.js'
import { createFlight } from './flight.js'
import { createHero } from './hero.js'
import { LightRig } from './light-rig.js'
import { createLighting, blendLighting, chapterLights } from './lighting.js'
import { createPath } from './camera.js'
import { CameraRig } from './controls.js'
import { composeShots } from './shots.js'
import { Optics } from './optics.js'
import { PostProcessing } from './post.js'
import { lastShot, sampleTimeline } from '../timeline.js'

const presets = {
  low: {
    maxDpr:1, pixels:1_500_000, samples:0, dust:3500, debris:3600, grass:.45, debrisK:.45,
    shadow:1024, dofR:7, vapourScale:.34, vapourSteps:4, liquidRes:160, ao:false, aoSamples:8,
  },
  medium: {
    maxDpr:1.5, pixels:2_400_000, samples:4, dust:9000, debris:12000, grass:1, debrisK:1,
    shadow:2048, dofR:10, vapourScale:.5, vapourSteps:6, liquidRes:256, ao:true, aoSamples:12,
  },
  high: {
    maxDpr:2, pixels:4_800_000, samples:4, dust:12000, debris:18000, grass:1.3, debrisK:1.2,
    shadow:2048, dofR:11, vapourScale:.5, vapourSteps:7, liquidRes:256, ao:true, aoSamples:16,
  },
}

function qualityFor(input, preferred) {
  if (Object.hasOwn(presets,preferred)) return presets[preferred]
  return input.coarse && Math.min(innerWidth,innerHeight) < 700 ? presets.low : presets.medium
}

function stitch(chapters) {
  const points = []
  for (const chapter of chapters.slice(0,6)) {
    if (chapter.thread.length) points.push(...chapter.thread)
    else points.push(chapter.origin.clone().add(new Vector3(0,4,0)))
  }
  const first = points[0]
  const end = points.at(-1)
  // Close the spline high above the starting plane. The last three keys
  // follow this section of the curve back out of the city.
  points.push(
    new Vector3(end.x, end.y + 160, end.z),
    new Vector3(lerp(end.x,first.x,.4),260,lerp(end.z,first.z,.4)),
    new Vector3(lerp(first.x,end.x,.2),first.y+220,lerp(first.z,end.z,.2)),
  )
  return createThread(points)
}

function illuminate(scene, chapters, rig, look, progress) {
  const left = Math.floor(progress)
  const right = Math.min(chapterLights.length-1,left+1)
  const t = smoothstep(0,1,progress-left)
  blendLighting(chapterLights[left],chapterLights[right],t,look)
  const base = i => (i === 6 ? 0 : chapters[i].origin.y) + chapterLights[i].fogBase
  fogUniforms.uFogColor.value.copy(look.fogColor)
  fogUniforms.uFogBase.value = lerp(base(left),base(right),t)
  fogUniforms.uFogDensity.value = look.fogDensity
  fogUniforms.uFogFalloff.value = look.fogFalloff
  fogUniforms.uFogNoise.value = look.fogNoise
  scene.environmentIntensity = look.env
  rig.update(progress, chapters, look)
}

function reflectionMap(renderer) {
  const pmrem = new PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  const target = pmrem.fromScene(room,.04)
  room.dispose()
  pmrem.dispose()
  return target
}

export async function createRenderer({canvas,context,input,sound,labels,tags,gallery,quality:preferred}) {
  const quality = qualityFor(input,preferred)
  const renderer = new WebGLRenderer({canvas,context,antialias:false,stencil:false,alpha:false,powerPreference:'high-performance'})
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.transmissionResolutionScale = .6
  let shaderError = false
  renderer.debug.onShaderError = (gl, program, vertex, fragment) => {
    shaderError = true
    console.warn('Could not compile 3D material',gl.getProgramInfoLog(program),gl.getShaderInfoLog(vertex),gl.getShaderInfoLog(fragment))
  }

  const noise = bakeNoise(renderer)
  fogUniforms.tNoise.value = noise
  const scene = new Scene()
  scene.fog = new FogExp2(0,.01)
  const camera = new PerspectiveCamera(35,innerWidth/innerHeight,.1,6000)
  scene.add(camera)
  const reflections = reflectionMap(renderer)
  scene.environment = reflections.texture
  const post = new PostProcessing(renderer, quality)
  const rig = new LightRig(scene, {shadowSize:quality.shadow})
  const look = createLighting()
  const sky = createSky()
  const dust = createDust({ mode:'wrap',count:quality.dust,box:56,size:.024,amount:.8,repel:1.8,twinkle:.45,seed:99 })
  const debris = createDebris({count:quality.debris,box:24})
  scene.add(sky.group,dust.points,debris.group)

  const chapters = buildChapters({scene,renderer,camera,quality,labels,gallery,makeTags:tags.bind,input})
  for (const chapter of chapters) scene.add(chapter.group)
  const thread = stitch(chapters)
  const flight = createFlight(thread.curve)
  const work = chapters[3]
  const hero = createHero({ work, flight })
  scene.add(thread.mesh,hero.group)
  const path = createPath(chapters,(add,all) => composeShots(add,all,flight))
  if (path.count !== lastShot + 1) throw new Error('Camera path and chapter timeline do not match')
  const rigCamera = new CameraRig(camera,path,flight)
  const raycaster = new Raycaster()
  const optics = new Optics(rig, quality)
  const refractive = []
  // Only distance-cull the scenery. The shell controls its own layers
  // during the dissolve and must not have them switched back on here.
  for (const chapter of chapters) chapter.group.traverse(object => {
    if (object.isMesh && object.material?.transmission > 0) refractive.push(object)
  })
  const point = new Vector3()
  const buffer = new Vector2()
  const maxTexture = Math.min(renderer.capabilities.maxTextureSize,renderer.capabilities.maxCubemapSize)
  let maxDpr, dpr, frame = 0, time = 2.25, lastShotRendered = -1
  let elapsed = 0, samples = 0, slowWindows = 0
  let disposed = false
  const resize = (reset = true) => {
    const w = Math.max(1,innerWidth), h = Math.max(1,innerHeight)
    maxDpr = Math.min(devicePixelRatio, quality.maxDpr, Math.sqrt(quality.pixels/(w*h)),maxTexture/w,maxTexture/h)
    dpr = reset ? maxDpr : Math.min(maxDpr,dpr)
    renderer.setPixelRatio(dpr)
    renderer.setSize(w,h,false)
    renderer.getDrawingBufferSize(buffer)
    post.setSize(buffer.x,buffer.y)
    camera.aspect = w/h
    camera.updateProjectionMatrix()
    sharedUniforms.uPixelRatio.value = dpr
    sharedUniforms.uViewH.value = buffer.y
  }
  resize()

  // Keep the scene live under load. UI stays at native CSS resolution.
  function measure(dt) {
    elapsed += dt
    samples++
    if (elapsed < 1.5) return
    const fps = samples/elapsed
    const minDpr = Math.min(.5,maxDpr)
    if (fps < 34 && dpr > minDpr) {
      dpr = Math.max(minDpr,dpr-.2)
      resize(false)
    } else if (fps > 56 && dpr < maxDpr) {
      dpr = Math.min(maxDpr,dpr+.1)
      resize(false)
    }
    slowWindows = fps < 13 && dpr <= minDpr ? slowWindows+1 : 0
    samples = 0
    elapsed = 0
  }
  function draw(state,dt,interval) {
    if (disposed || context.isContextLost()) return false
    time += dt
    sharedUniforms.uTime.value = time
    const {sceneF,shot} = state
    const change = Math.abs(shot-lastShotRendered)
    if (change > 3) rigCamera.initial = true
    lastShotRendered = shot
    rigCamera.update({state,dt,time,input,hero,chapters,raycaster})
    illuminate(scene,chapters,rig,look,sceneF)
    renderer.shadowMap.needsUpdate = rig.key.intensity > .001 && (frame % 2 === 0 || change > .15)
    sky.update(camera,look)
    dust.uniforms.uCamPos.value.copy(camera.position)
    dust.uniforms.uColor.value.copy(look.dust)
    dust.uniforms.uColor2.value.copy(look.dust)
    dust.uniforms.uAmt.value = look.dustAmt
    dust.points.visible = look.dustAmt > .005
    debris.update(camera,look)
    sharedUniforms.uBokeh.value = look.aperture/5 * (1-smoothstep(0,.6,state.fly))
    const finale = sceneF > 5.35
    for (let i=0; i<6; i++) {
      const chapter = chapters[i]
      const distance = Math.abs(sceneF-i)
      const visible = distance < .8 || finale
      if (chapter.group.visible && !visible) chapter.onHide?.()
      chapter.group.visible = visible
      if (visible) chapter.update({
        t:time, dt, local:path.local(i,shot), weight:1-Math.min(1,distance),
        raycaster, input, camera, look, st:rigCamera.state, finale, awake:state.awake
      })
    }
    for (const item of refractive) item.visible = camera.position.distanceTo(item.getWorldPosition(point)) < 170
    renderer.transmissionResolutionScale = hero.egg.group.visible && hero.group.visible && Math.abs(sceneF-3)<.8 ? .42 : .6
    thread.uniforms.uHead.value = state.fly > .5 ? hero.state.L+3 : thread.nearestL(camera.position)+10
    thread.uniforms.uGain.value = 1+smoothstep(5.6,6,sceneF)*1.4
    optics.update({state,cameraState:rigCamera.state,input,focus:rigCamera.focus,speed:rigCamera.speed,time,dt,look})
    optics.updatePulse(hero,state,time,sound)
    post.render(scene,camera,optics.params)
    if (shaderError) throw new Error('Unsupported scene material')
    frame++
    if (frame>12) measure(interval)
    return true
  }

  function pause() {
    for (const panel of work.panels) panel.media.video?.pause()
  }
  function dispose() {
    if (disposed) return
    disposed = true
    pause()
    const resources = new Set([noise,reflections])
    scene.traverse(object => {
      if (object.geometry) resources.add(object.geometry)
      if (object.skeleton) resources.add(object.skeleton)
      if (object.material) {
        for (const material of [object.material].flat()) {
          resources.add(material)
          for (const value of Object.values(material)) if (value?.isTexture) resources.add(value)
        }
      }
    })
    for (const { media } of work.panels) {
      if (media.tex) resources.add(media.tex)
      if (media.poster) resources.add(media.poster)
    }
    post.quad.geometry.dispose()
    for (const value of Object.values(post).flat()) {
      if (value?.isMaterial || value?.isTexture || value?.isRenderTarget) resources.add(value)
    }
    for (const resource of resources) resource.dispose()
    rig.key.shadow.dispose()
    renderer.dispose()
  }
  // Compile before revealing the first frame. The poster remains available to
  // the visitor and the other chapters remain reachable during this step.
  try {
    const first = path.sample(0,rigCamera.state)
    camera.position.copy(first.pos)
    camera.lookAt(first.look)
    const pending = [post.compile()]
    const media = work.loadMedia().then(() => {
      for (const panel of work.panels) {
        const { poster, tex } = panel.media
        if (poster?.image) renderer.initTexture(poster)
        if (tex.image && (!tex.isVideoTexture || tex.image.readyState >= 2)) {
          renderer.initTexture(tex)
        }
      }
    })
    const model = hero.figure.ready.then(() => {
      if (!hero.figure.state.ready) throw new Error('Figure unavailable')
      hero.figure.state.model.traverse(object => {
        if (object.material?.map) renderer.initTexture(object.material.map)
      })
    })
    await Promise.all([model,media])
    configureStudyMaterials(scene)
    renderer.setRenderTarget(post.rtScene)
    const compile = context.getExtension('KHR_parallel_shader_compile')
      ? node => renderer.compileAsync(node,camera,scene)
      : node => renderer.compile(node,camera,scene)
    for (const node of scene.children) {
      if (!node.isLight) pending.push(compile(node))
    }
    renderer.setRenderTarget(null)
    await Promise.all(pending)
    if (shaderError || context.isContextLost()) throw new Error('Graphics initialization interrupted')
    // compile() links shaders but doesn't upload skin attributes or allocate
    // bone textures. Draw the rig alone into a tiny offscreen viewport first.
    const hidden = scene.children.filter(node => node.visible && !node.isLight && !node.isCamera && node !== hero.group)
    for (const node of hidden) node.visible = false
    hero.egg.group.visible = false
    const target = post.rtScene
    const viewport = target.viewport.clone()
    try {
      target.viewport.set(0,0,1,1)
      // PCF shaders require a depth texture even before the key light comes on.
      renderer.shadowMap.needsUpdate = true
      renderer.setRenderTarget(target)
      renderer.render(scene,camera)
    } finally {
      target.viewport.copy(viewport)
      renderer.setRenderTarget(null)
      hero.egg.group.visible = true
      for (const node of hidden) node.visible = true
    }
    // Compile alone leaves buffers, textures and post-processing targets
    // lazy. Draw the opening once before the tree door can reveal it.
    if (!draw(sampleTimeline(0), 1/60, 1/60)) throw new Error('Opening frame unavailable')
    return {
      draw, resize, pause, dispose,
      pick:(x,y) => work.pick(x,y),
      get speed() {return rigCamera.speed},
      get overloaded() {return slowWindows>=2},
    }
  } catch (error) {
    dispose()
    throw error
  }
}
