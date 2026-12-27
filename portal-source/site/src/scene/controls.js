import { Vector3, MathUtils } from 'three'
import { clamp, damp, smoothstep } from './math.js'
import { sharedUniforms } from './uniforms.js'

export class CameraRig {
  constructor(camera, path, flight) {
    this.camera = camera
    this.path = path
    this.state = path.createState()
    this.chase = flight.makeChase()
    this.chase.lookTo = new Vector3(0,-210,-160)
    this.pointer = { x:0, y:0, vx:0, vy:0 }
    this.previous = new Vector3()
    this.direction = new Vector3()
    this.horizontal = new Vector3()
    this.vertical = new Vector3()
    this.delta = new Vector3()
    this.speed = 0
    this.focus = 38
    this.drift = 0
    this.initial = true
  }

  // Integrate the damped spring in short substeps so pointer parallax is
  // independent of display refresh rate, including when frames are skipped.
  followPointer(target, dt) {
    const p = this.pointer
    const steps = Math.max(1,Math.ceil(dt*240))
    const h = dt/steps
    for (let step=0; step<steps; step++) {
      p.vx += ((target.x-p.x)*16 - p.vx*8)*h
      p.vy += ((target.y-p.y)*16 - p.vy*8)*h
      p.x += p.vx*h
      p.y += p.vy*h
    }
  }

  update({state, dt, time, input, hero, chapters, raycaster}) {
    const {path, camera, chase, direction, vertical, horizontal, pointer} = this
    const key = path.sample(state.shot,this.state)
    const end = smoothstep(path.count-1.5,path.count-1,state.shot)
    this.drift = end > 0 ? this.drift+dt*2.4*end : damp(this.drift,0,2.5,dt)
    key.L += this.drift
    hero.group.visible = key.sceneF > 2.3
    hero.update({ t:time, dt, st:key, phase:state, raycaster, input, camera })
    if (key.fly > 0) {
      hero.chase(key.L,key,chase)
      for (const chapter of chapters) {
        if (chapter.floorAt && chapter.group.visible) {
          chase.pos.y = Math.max(chase.pos.y, chapter.floorAt(chase.pos))
        }
      }
      const blend = smoothstep(0,1,key.fly)
      key.pos.lerp(chase.pos,blend)
      key.look.lerp(chase.look,blend)
      key.up.lerp(chase.up,blend).normalize()
      key.focus.lerp(chase.focus,blend)
    }

    this.followPointer(input.target, dt)
    direction.subVectors(key.look, key.pos).normalize()
    horizontal.crossVectors(direction,key.up)
    if (horizontal.lengthSq() < 1e-8) horizontal.set(1,0,0)
    horizontal.normalize()
    vertical.crossVectors(horizontal,direction).normalize()
    camera.position.copy(key.pos)
      .addScaledVector(horizontal,pointer.x*key.par)
      .addScaledVector(vertical,pointer.y*key.par*.55)

    const extraRoom = clamp((1.1-camera.aspect)/.6,0,1) * .45 * clamp((state.shot-29.5)/.6,0,1)*(1-key.fly)
    if (extraRoom > 0) camera.position.sub(key.look).multiplyScalar(1+extraRoom).add(key.look)
    // Keep the face inside the frame on narrow screens as the rider flies by.
    const portrait = smoothstep(path.count - 1.18, path.count - 1, state.shot)
    hero.figure.turnToCamera(camera, portrait)
    if (portrait > 0) {
      const narrow = 1 - smoothstep(0.48, 1.4, camera.aspect)
      key.look.lerp(hero.figure.eyesWorld(this.delta), portrait * (0.16 + 0.52 * narrow))
    }
    camera.up.copy(key.up)
    camera.lookAt(key.look)
    camera.rotateY(-pointer.x*.04)
    camera.rotateX(pointer.y*.024)
    camera.rotateZ(key.roll)
    camera.rotateX(-smoothstep(0,1,input.footerS)*.05)
    const overscan = Math.sqrt(Math.max(1,1.5/camera.aspect))
    camera.fov = MathUtils.radToDeg(2*Math.atan(Math.tan(MathUtils.degToRad(key.fov)/2)*overscan))
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const u = sharedUniforms
    u.uProjScale.value = u.uViewH.value / (2*Math.tan(MathUtils.degToRad(camera.fov)/2))
    const speed = this.initial ? 0 : camera.position.distanceTo(this.previous) / Math.max(dt,.0001)
    this.previous.copy(camera.position)
    this.speed = damp(this.speed, Math.min(speed,200), 4, dt)
    const distance = Math.max(.5,this.delta.subVectors(key.focus,camera.position).dot(direction))
    this.focus = this.initial ? distance : damp(this.focus,distance,5,dt)
    this.initial = false
    u.uFocus.value = this.focus
    raycaster.setFromCamera(input.fast,camera)
    u.uRayO.value.copy(raycaster.ray.origin)
    u.uRayD.value.copy(raycaster.ray.direction)
    u.uCursor.value.copy(input.ndc)
    u.uCursorVel.value = input.energyS
  }
}
