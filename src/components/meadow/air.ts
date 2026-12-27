import {
  AdditiveBlending,
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  Texture,
  Vector2,
  Vector3,
} from "three";
import { random, type Surfaces } from "./materials";
import { trail, altitude } from "./route";

export function sky(image: Texture) {
  const mat = new ShaderMaterial({
    depthWrite: false,
    uniforms: {
      sceneMap: { value: image },
      lens: { value: new Vector2() },
      haze: { value: 0 },
      mist: { value: new Vector3() },
      shift: { value: 0 },
    },
    vertexShader: `
   varying vec2 v;
   void main(){v=position.xy; gl_Position=vec4(v,1.,1.);}`,
    fragmentShader: `
   varying vec2 v;
   uniform sampler2D sceneMap;
   uniform vec2 lens;
   uniform float haze,shift;
   uniform vec3 mist;
   void main(){
     vec3 dir=normalize(vec3(lens*v,-1.)*mat3(viewMatrix));
     float azimuth=atan(dir.x,-dir.z);
     vec2 uv=vec2(.5+azimuth*.8, .448+asin(dir.y)*1.28+shift);
     uv.x=1.-abs(mod(uv.x,2.)-1.);
     vec3 sky=texture2D(sceneMap,uv).rgb;
     sky=mix(sky,vec3(.48,.7,.92),smoothstep(.92,1.17,uv.y));
     float trees=smoothstep(56.,78.,-cameraPosition.z)*smoothstep(.08,.83,-dir.z);
     // A break in the canopy at the footbridge reveals the distant slopes.
     float gap=smoothstep(29.,40.,-cameraPosition.z)*(1.-smoothstep(48.,59.,-cameraPosition.z));
     float light=smoothstep(-.12,.28,dir.y)*gap;
     vec3 horizon=mix(mist,vec3(.94,.90,.72),.58*light);
     gl_FragColor=sRGBTransferEOTF(vec4(mix(sky,horizon,max(haze-.31*gap,trees)),1.));
     #include <colorspace_fragment>
   }`,
  });
  const mesh = new Mesh(new PlaneGeometry(2, 2), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return mesh;
}

export function air(s: Surfaces) {
  const rng = random(849),
    group = new Group();
  const points = new BufferGeometry();
  const coords: number[] = [],
    sizes: number[] = [];
  for (let i = 0; i < 2000; i++) {
    const d = 19 + 135 * rng();
    if (d > 63 && d < 85) continue;
    coords.push(trail(d) + (rng() - 0.5) * 14, rng() * 9, -d);
    sizes.push((0.02 + rng() ** 5 * 0.047) * (d > 84 ? 0.53 : 1));
  }
  points.setAttribute("position", new Float32BufferAttribute(coords, 3));
  points.setAttribute("size", new Float32BufferAttribute(sizes, 1));
  const dust = new Points(
    points,
    new ShaderMaterial({
      uniforms: { time: s.time },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: `
    attribute float size; varying float alpha;
    uniform float time;
    void main(){
      vec3 p=position;
      p+=vec3(.41*sin(time*.56+p.z),.23*cos(time*.84+p.x),.13*cos(time*.6+p.y));
      vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mv;
      gl_PointSize=clamp(size*550./max(1.,-mv.z),1.,17.);
      alpha=smoothstep(.28,2.,-mv.z)*(1.-smoothstep(7.,18.,-mv.z))*(.38+.34*sin(time*1.65+p.z*7.));
    }`,
      fragmentShader: `varying float alpha;
   void main(){
    float r=length(gl_PointCoord-.5);
    gl_FragColor=vec4(1.,.83,.42,alpha*(1.-smoothstep(0.,.5,r)));
   }`,
    }),
  );
  group.add(dust);
  const flyGeometry = new BufferGeometry();
  const flies: number[] = [],
    phases: number[] = [];
  for (let i = 0; i < 94; i++) {
    const d = 87 + rng() * 65;
    const side = rng() < 0.5 ? -1 : 1;
    flies.push(
      trail(d) + side * (1.8 + rng() * 5),
      altitude(d) + 0.55 + rng() * 2.6,
      -d,
    );
    phases.push(rng() * 6.283);
  }
  flyGeometry.setAttribute("position", new Float32BufferAttribute(flies, 3));
  flyGeometry.setAttribute("phase", new Float32BufferAttribute(phases, 1));
  const fireflies = new Points(
    flyGeometry,
    new ShaderMaterial({
      uniforms: { time: s.time },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: `
      uniform float time; attribute float phase; varying float glow;
      void main(){
        vec3 p=position+vec3(sin(time*.73+phase)*.42,sin(time*.9+phase*2.)*.25,cos(time*.51+phase)*.31);
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(82./max(1.,-v.z),1.5,12.);
        glow=pow(max(0.,sin(time*1.15+phase)),4.)*smoothstep(.7,2.,-v.z)*(1.-smoothstep(12.,26.,-v.z));
      }`,
      fragmentShader: `
      varying float glow;
      void main(){float r=length(gl_PointCoord-.5);float core=1.-smoothstep(.02,.15,r);
        float halo=(1.-smoothstep(.07,.5,r))*.24;gl_FragColor=vec4(vec3(.81,1.,.46),glow*(core+halo));}`,
    }),
  );
  group.add(fireflies);
  const geometry = new PlaneGeometry(1, 1);
  const shaft = new ShaderMaterial({
    side: DoubleSide,
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
    vertexShader: `
  varying vec2 tex;varying float depth;
  void main(){
    tex=uv;vec3 pos=position;
    pos.x*=1.55-uv.y;
    vec4 mv=modelViewMatrix*vec4(pos,1.);
    gl_Position=projectionMatrix*mv;depth=-mv.z;
  }`,
    fragmentShader: `
  varying vec2 tex;varying float depth;
  void main(){
    float feather=smoothstep(0.,.35,tex.y)*(1.-smoothstep(.67,1.,tex.y));
    float falloff=smoothstep(1.,6.,depth)*(1.-smoothstep(16.,27.,depth));
    float width=1.-smoothstep(.01,.5,abs(tex.x-.5));
    gl_FragColor=vec4(1.,.88,.54,.049*feather*width*falloff);
  }`,
  });
  for (const d of [33, 40, 51]) {
    const x = trail(d);
    for (let i = 0; i < 6; i++) {
      const ray = new Mesh(geometry, shaft);
      ray.scale.set(i === 0 ? 4.5 : 0.15 + rng() * 1.1, 14 + rng() * 6, 1);
      ray.position.set(x + 1 + rng() * 4, 6, -d - rng() * 2);
      ray.rotation.z = -0.4 - rng() * 0.21;
      group.add(ray);
    }
  }
  return group;
}
