import {
  Group,
  Frustum,
  Plane,
  Vector4,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  DoubleSide,
  Vector3,
  Matrix4,
  PerspectiveCamera,
  WebGLRenderTarget,
  type Scene,
  type WebGLRenderer,
  type Texture,
} from "three";
import { workshop, coating, type Finishes } from "./joinery";
import { ground } from "./valley";
import { altitude, stream, trail } from "./route";
import { random } from "./materials";

export function bridge(maps: Finishes, moss: Texture, canopy: Texture) {
  const { box, post, black, brass, finish, round, line, shade } = workshop(maps);
  const rand = random(711);
  const bolt = coating(maps, "steel", 0xd2b99a, 0.88, 0.79, 0.39);
  // End grain and the portions sheltered by the handrail retain moisture.
  const weather = post.onBeforeCompile;
  post.onBeforeCompile = (shader, renderer) => {
    weather.call(post, shader, renderer);
    shader.uniforms["moss"] = { value: moss };
    shader.uniforms["canopy"] = { value: canopy };
    shader.vertexShader =
      "varying vec3 plank;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nplank=position;",
      );
    shader.fragmentShader =
      "varying vec3 plank;uniform sampler2D moss,canopy;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
    #include <map_fragment>
    vec3 lichen=texture2D(moss,vMapUv*4.1).rgb;
    float shade=texture2D(canopy,vec2(.5+(plank.x+.61*plank.y)/48.,(-plank.z+.34*plank.y)/192.)).r;
    diffuseColor.rgb*=.53+.72*smoothstep(.07,.88,shade);
    float rail=smoothstep(.62,1.22,abs(plank.x)+lichen.g*.2);
    float wet=1.-smoothstep(-.06,.32,plank.y);
    float growth=clamp(rail*(.61+.37*sin(2.6*plank.z+3.*plank.y))+wet,0.,1.);
    diffuseColor.rgb*=1.-.26*rail-.4*wet;
    diffuseColor.rgb=mix(diffuseColor.rgb,lichen*lichen*vec3(.26,.37,.145),growth*smoothstep(.27,.63,lichen.g));`,
      );
  };
  for (let i = 0; i < 43; i++) {
    const d = 39.84 + i * 0.2;
    const top = altitude(d) + 0.009 * (rand() - 0.5);
    const thickness = 0.115 + 0.025 * rand();
    const yaw = (rand() - 0.5) * 0.004;
    const board = box(
      post,
      (rand() - 0.5) * 0.016,
      top - thickness / 2,
      d,
      2.41 + rand() * 0.056,
      thickness,
      0.181 + 0.008 * rand(),
      yaw,
      0.006,
    );
    board.rotation.x = (altitude(d + 0.1) - altitude(d - 0.1)) * 5;
    for (const side of [-1, 1]) {
      const x = (0.842 + rand() * 0.04) * side;
      const pos = d + yaw * x;
      round(bolt, x, top + 0.002, pos, 0.019, 0.004, 0.018, 12);
      round(black, x, top + 0.006, pos, 0.011, 0.008, 0.011, 6);
    }
  }
  for (const side of [-1, 1]) {
    const x = side * 1.09;
    for (let i = 0; i <= 8; i++) {
      const d = 40 + i,
        y = altitude(d);
      box(post, x, y + 0.195, d, 0.146, 1.76, 0.146);
      box(black, x, y + 1.08, d, 0.158, 0.055, 0.158);
      box(brass, x, y + 1.056, d, 0.16, 0.008, 0.16);
      for (const q of [0.13, 0.86]) {
        const b = box(black, x, y + q, d, 0.16, 0.067, 0.16);
        b.rotation.y = 0.008 * side;
        round(brass, x - 0.082 * side, y + q, d, 0.032, 0.006, 0.032, 20).rotation.z = Math.PI / 2;
        round(bolt, x - 0.093 * side, y + q, d, 0.022, 0.018, 0.021, 6).rotation.z = Math.PI / 2;
      }
      shade(x, y + 0.004, d, 0.48, 0.54);
      if (i % 2 === 0) {
        box(post, 0, y - 0.35, d, 2.48, 0.18, 0.2);
        box(black, x * 0.8, y - 0.35, d, 0.27, 0.25, 0.23);
        box(post, x * 0.8, (y - 1.07) / 2, d, 0.21, y + 0.59, 0.22);
        line(black, 0.052, [x * 0.8, -0.39, d], [x * 0.28, y - 0.25, d]);
      }
      if (i === 8) break;
      const mid = altitude(d + 0.5),
        angle = Math.atan(altitude(d + 1) - y);
      for (const height of [-0.213, 1.016]) {
        box(
          post,
          height < 0 ? x * 0.78 : x,
          mid + height,
          d + 0.5,
          0.16,
          height < 0 ? 0.19 : 0.103,
          1.007,
          0,
          0.014,
        ).rotation.x = angle;
      }
      for (const h of [0.36, 0.681]) {
        line(
          black,
          0.014,
          [x, y + h, d],
          [x, mid + h - 0.029, d + 0.5],
          [x, altitude(d + 1) + h, d + 1],
        );
        for (const t of [0.11, 0.89]) {
          round(bolt, x, altitude(d + t) + h - 0.009, d + t, 0.022, 0.092, 0.022, 10).rotation.x =
            Math.PI / 2 + angle;
        }
      }
    }
  }
  const crossing = new Group();
  const planks = finish();
  planks.userData = { start: 17, end: 51 };
  crossing.add(planks);
  for (const [x, d] of [
    [-1, 16],
    [1, 24],
    [1, 38],
    [-1, 56],
  ] as const) {
    const px = trail(d) + Math.sign(x) * 1.82;
    const y = ground(px, d);
    const signpost = workshop(maps);
    signpost.box(signpost.post, px, y + 0.6, d, 0.14, 1.9, 0.14);
    signpost.box(signpost.post, px + 0.15, y + 1.31, d - 0.1, 1.27, 0.34, 0.087, -0.23);
    for (const sign of [-1, 1])
      signpost.box(
        signpost.brass,
        px + 0.43,
        y + 1.31 + 0.052 * sign,
        d - 0.24,
        0.17,
        0.032,
        0.024,
      ).rotation.z = sign * -0.62;
    const marker = signpost.finish();
    marker.userData = { start: Math.max(5.5, d - 16), end: d + 2, marker: true };
    signpost.post.transparent = true;
    signpost.brass.transparent = true;
    crossing.add(marker);
  }
  return crossing;
}

const level = -0.123;
const waterPlane = new Plane(new Vector3(0, 1, 0), -level);
export function river(maps: Finishes) {
  const geo = new PlaneGeometry(44, 1, 128, 16);
  const pos = geo.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      bank = pos.getY(i) * 8;
    pos.setXYZ(i, x, level, -stream(x) - bank);
  }
  const reflection = new WebGLRenderTarget(1, 1);
  const mirror = new PerspectiveCamera();
  const projection = new Matrix4();
  const target = new Vector3();
  const material = new ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      reflected: { value: reflection.texture },
      projection: { value: projection },
      gravel: { value: maps.bed.map },
      bedNormal: { value: maps.bed.normalMap },
      rough: { value: maps.bed.roughnessMap },
      occlusion: { value: maps.bed.aoMap },
    },
    vertexShader: `
    varying vec3 world;
    uniform float time;
    void main(){
      world=position;
      world.y+=.009*sin(world.x*4.5-time*3.+world.z)*sin(world.z*5.2+time);
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,
    fragmentShader: `
    varying vec3 world;
    uniform float time;
    uniform mat4 projection;
    uniform sampler2D reflected,gravel,bedNormal,rough,occlusion;
    void main(){
      vec2 p=world.xz;
      float bank=abs(p.y+44.+2.4*sin(p.x*.38)+1.1*sin(p.x*.76));
      float depth=.57-.51*smoothstep(1.25,2.74,bank);
      vec2 a=texture2D(bedNormal,p*vec2(.24,.51)-vec2(time*.13,.0)).xy-.5;
      vec2 b=texture2D(bedNormal,p.yx*vec2(.82,.36)-vec2(.0,time*.24)).yx-.5;
      vec2 slope=a*.26+b*.136+.023*vec2(sin(p.x*12.+p.y*9.-time*6.),cos(p.x*8.-p.y*13.-time*4.));
      vec3 N=normalize(vec3(slope.x,1.,slope.y));
      vec3 V=normalize(cameraPosition-world);
      vec3 L=normalize(vec3(-.75,.7,.42));
      float f=.028+.85*pow(1.-clamp(dot(V,N),0.,1.),4.);
      vec4 clip=projection*vec4(world,1.);
      vec2 uv=clip.xy/clip.w*.5+.5+slope*.16;
      vec3 surface=texture2D(reflected,clamp(uv,.004,.996)).rgb;
      vec2 bed=(p+depth*refract(-V,N,.75).xz)*.64;
      vec3 pebbles=texture2D(gravel,bed).rgb*texture2D(occlusion,bed).r;
      float caustic=1.+.68*pow(max(0.,1.-6.*abs(a.x+b.y)),3.);
      vec3 tint=exp(-depth*vec3(3.61,1.96,1.69));
      float shade=.28+.72*smoothstep(.94,1.84,abs(p.x-.46));
      vec3 body=shade*(pebbles*caustic*tint+vec3(.008,.069,.062)*(1.-tint));
      float glare=pow(max(dot(reflect(-L,N),V),0.),195.);
      vec3 water=mix(body,surface,f+.185)+vec3(1.,.82,.53)*glare*shade*2.7;
      float flecks=texture2D(rough,p*.91-vec2(time*.41,.0)).r;
      vec2 pier=vec2(abs(p.x)-.87,mod(p.y+1.,2.)-1.);
      float curl=length(pier+1.42*slope)-.167;
      float wake=1.-smoothstep(0.,.145,abs(curl));
      float ripple=smoothstep(1.73,2.48,bank+2.3*slope.y);
      float current=sin(6.*p.x+9.*bank-3.1*time+2.6*a.x);
      float eddy=1.-smoothstep(.04,.29,abs(current+b.x*.49));
      float foam=clamp(wake+ripple+.59*eddy*smoothstep(.67,.93,flecks),0.,1.)*smoothstep(.73,.96,flecks+a.y*.38);
      gl_FragColor=vec4(mix(water,vec3(.68,.79,.73)*shade,foam*.86),1.);
      #include <colorspace_fragment>
    }`,
    side: DoubleSide,
  });
  const mesh = new Mesh(geo, material);
  // Reflect the real bridge, foliage and sky at the water plane. Render
  // just the crossing, omitting submerged terrain that would hide the sky.
  const reflectedView = new Frustum();
  function prepare(camera: PerspectiveCamera) {
    mirror.projectionMatrix.copy(camera.projectionMatrix);
    mirror.position.copy(camera.position);
    mirror.position.y = 2 * level - camera.position.y;
    camera.getWorldDirection(target);
    target.y *= -1;
    mirror.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
    mirror.up.y *= -1;
    mirror.lookAt(target.add(mirror.position));
    mirror.updateMatrixWorld();
    projection.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse);
    // Oblique near plane clips everything below the surface.
    const clip = waterPlane.clone().applyMatrix4(mirror.matrixWorldInverse);
    const plane = new Vector4(clip.normal.x, clip.normal.y, clip.normal.z, clip.constant);
    const corners = new Vector4(Math.sign(plane.x), Math.sign(plane.y), 1, 1).applyMatrix4(
      camera.projectionMatrixInverse,
    );
    plane.multiplyScalar(2 / plane.dot(corners));
    const e = mirror.projectionMatrix.elements;
    e[2] = plane.x;
    e[6] = plane.y;
    e[10] = plane.z + 1;
    e[14] = plane.w;
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
    return reflectedView.setFromProjectionMatrix(projection);
  }
  function update(renderer: WebGLRenderer, scene: Scene, time: number) {
    material.uniforms["time"]!.value = time;
    reflection.setSize(
      Math.min(640, Math.ceil(renderer.domElement.width * 0.45)),
      Math.min(480, Math.ceil(renderer.domElement.height * 0.45)),
    );
    mesh.visible = false;
    const previous = renderer.getRenderTarget();
    try {
      renderer.setRenderTarget(reflection);
      renderer.render(scene, mirror);
    } finally {
      renderer.setRenderTarget(previous);
      mesh.visible = true;
    }
  }
  return { mesh, prepare, update, dispose: () => reflection.dispose() };
}
