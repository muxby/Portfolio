import {
  DepthTexture,
  DoubleSide,
  Group,
  LessEqualCompare,
  LinearFilter,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  HalfFloatType,
  SRGBColorSpace,
  Texture,
  Vector2,
  WebGLRenderTarget,
  type PerspectiveCamera,
  type WebGLRenderer,
  type Material,
} from "three";
import { smooth } from "./route";

// Orthographic sunlight projected along a fixed direction onto the trail.
// The same occluders determine both the direct light and the visible shafts.
const solarProjection = /* glsl */ `
  const vec3 toSun=vec3(.72,1.,-.59);
  vec3 sunCoords(vec3 p){
    return vec3((p.x-p.y*toSun.x)/44.+.5,(-p.z+p.y*toSun.z-118.)/92.+.5, .92-p.y*.024);
  }
`;
export const sunVisibility = /* glsl */ `
  ${solarProjection}
  uniform highp sampler2DShadow occlusion;
  float visibleSun(vec3 p){
    vec3 coord=sunCoords(p);
    if(any(lessThan(coord.xy,vec2(0.))) || any(greaterThan(coord.xy,vec2(1.))))return 0.;
    return texture(occlusion,coord);
  }
`;

function blocker(cutout?: Texture) {
  return new ShaderMaterial({
    defines: cutout ? { CUTOUT: 1 } : {},
    uniforms: { leaves: { value: cutout ?? null } },
    side: DoubleSide,
    colorWrite: false,
    vertexShader: /* glsl */ `
      ${solarProjection}
      varying vec2 tex;
      void main(){
        vec4 p=vec4(position,1.);
        #ifdef USE_INSTANCING
          p=instanceMatrix*p;
        #endif
        tex=uv;
        gl_Position=vec4(2.*sunCoords((modelMatrix*p).xyz)-1.,1.);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D leaves;varying vec2 tex;
      void main(){
        // Sparse upper needles transmit light. Bake the dense lower
        // foliage and woody limbs for stable shadows on the ground.
        #ifdef CUTOUT
          if(gl_FragCoord.z<.744 || texture2D(leaves,tex).a<.46)discard;
        #else
          if(gl_FragCoord.z<.56)discard;
        #endif
        gl_FragColor=vec4(1.);
      }`,
  });
}
export function sunlight(mobile: boolean) {
  const w = mobile ? 1024 : 2048;
  const depth = new DepthTexture(w, w * 2);
  depth.compareFunction = LessEqualCompare;
  depth.magFilter = depth.minFilter = LinearFilter;
  const target = new WebGLRenderTarget(w, 2 * w, { depthTexture: depth });
  const cam = new OrthographicCamera();
  let ready = false;
  function bake(renderer: WebGLRenderer, group: Group) {
    if (ready) return;
    group.children.forEach((section) => {
      section.visible = true;
    });
    const materials = new Map<Texture | undefined, ShaderMaterial>();
    const original = new Map<Mesh, Material>();
    const hidden: Mesh[] = [];
    group.traverse((obj) => {
      if (!(obj instanceof Mesh)) return;
      if (obj.material.transparent) {
        if (obj.visible) hidden.push(obj);
        obj.visible = false;
        return;
      }
      obj.visible = true;
      original.set(obj, obj.material);
      const mask = obj.material.userData["cutout"] as Texture | undefined;
      if (!materials.has(mask)) materials.set(mask, blocker(mask));
      obj.frustumCulled = false;
      obj.material = materials.get(mask)!;
    });
    const previous = renderer.getRenderTarget();
    try {
      renderer.setRenderTarget(target);
      renderer.render(group, cam);
      ready = true;
    } finally {
      renderer.setRenderTarget(previous);
      original.forEach((mat, obj) => {
        obj.material = mat;
        obj.frustumCulled = true;
      });
      hidden.forEach((obj) => {
        obj.visible = true;
      });
      materials.forEach((mat) => mat.dispose());
    }
  }
  return {
    depth,
    bake,
    reset() {
      ready = false;
    },
    dispose() {
      target.dispose();
    },
  };
}

// Integrate scattering along the actual view ray, stopping at the nearest
// surface. Jittering the sample locations prevents stepping in narrow beams.
const sampling = /* glsl */ `
  varying vec2 tex;
  uniform sampler2D distances;
  uniform vec2 clipPlanes, pixel;
  float depthAt(vec2 uv){
    float z=texture2D(distances,uv).r;
    return clipPlanes.x*clipPlanes.y / (clipPlanes.y-(clipPlanes.y-clipPlanes.x)*z);
  }
  float dither(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
`;
const volume = /* glsl */ `
  ${sampling}
  ${sunVisibility}
  uniform mat4 cameraWorld, invProjection;
  uniform float late;
  void main(){
    vec3 eye=cameraWorld[3].xyz;
    vec3 dir=mat3(cameraWorld)*(invProjection*vec4(2.*tex-1.,1.,1.)).xyz;
    float depth=depthAt(tex);
    float distanceToHit=depth*length(dir);
    dir=normalize(dir);
    float path=min(distanceToHit,30.);
    float dt=path/float(STEPS);
    float jitter=dither(gl_FragCoord.xy);
    vec3 delta=dir*dt;
    vec3 p=eye+delta*jitter;
    float lighting=0.;
    for(int i=0;i<STEPS;i++){
      float scatter=visibleSun(p);
      float layer=1.-smoothstep(2.,17.,p.y);
      lighting+=scatter*layer*exp(-.055*float(i)*dt);
      p+=delta;
    }
    float phase=.19+1.72*pow(max(0.,dot(dir,normalize(toSun))),3.8);
    float intensity=lighting*dt*.029*phase*(1.-late*.67);
    gl_FragColor=vec4(sqrt(intensity),min(depth/32.,1.),0.,1.);
  }
`;
// Reconstruct the low resolution light volume with depth-aware weights.
// Samples on the far side of a nearby leaf or trunk stay behind it.
const grade = /* glsl */ `
  ${sampling}
  uniform sampler2D frame, beams;
  uniform vec2 beamPixel;
  uniform float amount,woods,interior;
  #include <tonemapping_pars_fragment>
  void main(){
    vec4 sampleColor=texture2D(frame,tex);
    vec3 rgb=sampleColor.rgb;
    float depth=depthAt(tex);
    float jitter=dither(gl_FragCoord.xy);
    // Nearby depth differences darken crevices and contact points.
    float ao=0.;
    vec2 offset=vec2(.76,.65);
    if(depth<17.)for(int i=0;i<8;i++){
      float r=float(i)+1.;
      vec2 stepUV=pixel*offset*r*clamp(7./depth,.6,3.5);
      float a=depth-depthAt(tex+stepUV);
      float b=depth-depthAt(tex-stepUV);
      float gap=max(a,b);
      ao+=smoothstep(.003,.06,gap)*(1.-smoothstep(.09,.48,gap))*smoothstep(.001,.05,a+b);
      offset=mat2(-.737,.676,-.676,-.737)*offset;
    }
    float contact=1.-ao*.085*(1.-smoothstep(4.,17.,depth));
    vec2 edge=tex-.5;
    float corner=dot(edge,edge);
    // The two grades overlap only at the edge of the forest. Outside
    // that blend skip the unused texture reads and tone mapping.
    vec3 building=vec3(0.), forest=vec3(0.);
    if(woods<1.){
      building=rgb*contact*(1.-.47*corner);
      // Blend towards a filmic shoulder in the bright window bays. Keep
      // soft bounce light in the dark wood even under the deep overhang.
      building=mix(building/(1.+building*.4),ACESFilmicToneMapping(building*(.99+interior*.14)),.73);
    }
    if(woods>0.){
      float contribution=0., weight=0.;
      for(int y=-1;y<=1;y++){
        for(int x=-1;x<=1;x++){
          vec2 delta=vec2(float(x),float(y));
          vec2 beam=texture2D(beams,tex+delta*beamPixel*.86).rg;
          float dz=abs(beam.g*32.-min(32.,depth));
          float w=1./((1.+dot(delta,delta))*(1.+dz*dz));
          contribution+=w*beam.r*beam.r;
          weight+=w;
        }
      }
      vec3 sunlight=vec3(.975,1.,.67)*contribution/max(weight,.25);
      // A small circle of confusion softens fine distant branches.
      float blur=smoothstep(7.,25.,depth);
      vec2 radius=pixel*blur*1.24;
      vec2 diagonal=radius*vec2(-1.,1.);
      vec3 soft=texture2D(frame,tex+radius).rgb+texture2D(frame,tex-radius).rgb+
        texture2D(frame,tex+diagonal).rgb+texture2D(frame,tex-diagonal).rgb;
      vec3 focused=mix(rgb,soft*.25,blur*.72);
      // Match the original forest's jade shadows and yellow-green shafts.
      // Preserve the warm midtones of the track, timber and brass hardware.
      vec3 wood=focused*contact+sunlight;
      float luma=dot(wood,vec3(.2126,.7152,.0722));
      float moss=smoothstep(-.04,.28,(wood.g-wood.r)/(.02+luma));
      float lit=smoothstep(.09,.51,luma);
      vec3 tint=mix(vec3(.72,.92,.72),vec3(.714,1.025,.9),moss);
      wood*=mix(tint,vec3(.99,1.02,.86),lit);
      wood*=1.-.88*corner;
      forest=mix(wood/(1.+.59*wood),ACESFilmicToneMapping(wood*.9),.76);
      forest=mix(vec3(dot(forest,vec3(.213,.715,.072))),forest,.93);
    }
    vec3 color=mix(building,forest,woods);
    color+=vec3(.0007,.0015,.0009);
    color+=vec3(jitter-.5)*.012*sqrt(max(color,vec3(.005)));
    gl_FragColor=vec4(mix(rgb,color,amount),1.)*sampleColor.a;
    #include <colorspace_fragment>
  }
`;

export function atmosphere(
  renderer: WebGLRenderer,
  camera: PerspectiveCamera,
  depth: DepthTexture,
  mobile: boolean,
) {
  const buffer = new WebGLRenderTarget(1, 1, {
    depthTexture: new DepthTexture(1, 1),
    ...(renderer.extensions.has("EXT_color_buffer_float")
      ? { type: HalfFloatType }
      : { colorSpace: SRGBColorSpace }),
    samples: mobile ? 0 : 2,
  });
  const beams = new WebGLRenderTarget(1, 1, { depthBuffer: false });
  const quadCamera = new OrthographicCamera();
  const resolution = new Vector2();
  const uniforms = {
    beams: { value: beams.texture },
    beamPixel: { value: new Vector2() },
    frame: { value: buffer.texture },
    distances: { value: buffer.depthTexture },
    cameraWorld: { value: camera.matrixWorld },
    invProjection: { value: camera.projectionMatrixInverse },
    clipPlanes: { value: new Vector2(camera.near, camera.far) },
    pixel: { value: new Vector2() },
    occlusion: { value: depth },
    amount: { value: 0 },
    woods: { value: 0 },
    interior: { value: 0 },
    late: { value: 0 },
  };
  const quad = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms,
      defines: { STEPS: mobile ? 22 : 36 },
      vertexShader: "varying vec2 tex;void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: volume,
    }),
  );
  quad.frustumCulled = false;
  const scatter = quad.material;
  const finish = new ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms,
    vertexShader: scatter.vertexShader,
    fragmentShader: grade,
  });
  function render(scene: Scene, d: number, warming: boolean) {
    renderer.getDrawingBufferSize(resolution);
    if (buffer.width !== resolution.x || buffer.height !== resolution.y) {
      buffer.setSize(resolution.x, resolution.y);
      beams.setSize(Math.ceil(resolution.x / 3), Math.ceil(resolution.y / 3));
    }
    // Allocate the final-size targets once, but only shade a pixel during setup.
    buffer.scissorTest = beams.scissorTest = warming;
    if (warming) {
      buffer.scissor.set(0, 0, 1, 1);
      beams.scissor.set(0, 0, 1, 1);
    }
    uniforms.beamPixel.value.set(1 / beams.width, 1 / beams.height);
    uniforms.pixel.value.set(1 / resolution.x, 1 / resolution.y);
    uniforms.amount.value = smooth(d, 25, 36) * (1 - smooth(d, 148, 151));
    uniforms.woods.value = smooth(d, 80, 88);
    uniforms.interior.value = smooth(d, 62, 70) * (1 - smooth(d, 79, 85));
    uniforms.late.value = smooth(d, 100, 138);
    renderer.setRenderTarget(buffer);
    renderer.render(scene, camera);
    if (uniforms.woods.value > 0) {
      quad.material = scatter;
      renderer.setRenderTarget(beams);
      renderer.render(quad, quadCamera);
    }
    quad.material = finish;
    renderer.setRenderTarget(null);
    renderer.render(quad, quadCamera);
  }
  return {
    render,
    dispose() {
      buffer.dispose();
      beams.dispose();
      quad.geometry.dispose();
      scatter.dispose();
      finish.dispose();
    },
  };
}
