import { retryAsset, retryUrl } from "./assetRetry";
import { projection } from "./alpine";
import {
  CanvasTexture,
  DoubleSide,
  RepeatWrapping,
  ShaderMaterial,
  Texture,
  TextureLoader,
  Vector2,
  Vector3,
} from "three";

export function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
}
export const mapNames = [
  "grass_ground",
  "forest_ground_04",
  "stony_dirt_path",
  "bark_brown_02",
  "mossy_rock",
  "foliage",
  "medieval_wood",
  "door",
] as const;
export type MapName = (typeof mapNames)[number];
export type Maps = Record<MapName, Texture>;
export const mapCount = mapNames.length;
export async function loadMaps(loadedOne: () => void) {
  const loader = new TextureLoader();
  const result = {} as Maps;
  await Promise.all(
    mapNames.map(async (name) => {
      const texture = await retryAsset((attempt) =>
        loader.loadAsync(retryUrl("/meadow/" + name + ".webp", attempt)),
      );
      if (name !== "foliage" && name !== "door")
        texture.wrapS = texture.wrapT = RepeatWrapping;
      texture.anisotropy = name === "foliage" ? 1 : 2;
      result[name] = texture;
      loadedOne();
    }),
  );
  return result;
}

// A shared world-space light map. Small patches of canopy shade and large
// pools of sunlight continue across the ground, rock faces, roots and trunks.
function woodlandShadows() {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 3072;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fafafa";
  ctx.fillRect(0, 0, 768, 3072);
  const rng = random(82);
  function pool(x: number, d: number, r: number, a: number, bright = false) {
    const color = bright ? "255,255,255" : "0,0,0";
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    gradient.addColorStop(0, "rgba(" + color + "," + a + ")");
    gradient.addColorStop(1, "rgba(" + color + ",0)");
    ctx.save();
    ctx.translate((24 + x) * 16, d * 16);
    ctx.rotate(-0.54);
    ctx.scale(r * 22, r * 12);
    ctx.fillStyle = gradient;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  for (let i = 0; i < 3600; i++) {
    const d = 26 + rng() * 148,
      x = rng() * 48 - 24;
    if (d > 54 && d < 84) continue;
    pool(x, d, rng() * 3 + 0.5, 0.74);
    for (let j = 0; j < 9; j++)
      pool(x + rng() * 2 - 1, d + rng() * 2 - 1, rng() * 0.82, 0.65);
  }
  for (const d of [33, 42, 50, 88, 96, 106, 119, 135, 144, 152]) {
    pool(0, d, 5, 0.86, true);
    for (let i = 0; i < 480; i++)
      pool(rng() * 13 - 6, d + rng() * 6 - 3, rng() * 0.47, 0.74, rng() > 0.43);
  }
  const texture = new CanvasTexture(canvas);
  texture.flipY = false;
  return { texture, pool };
}

const vertex = /* glsl */ `
 varying vec2 tex;
 varying vec3 pos,base,n;
 varying float depth;
 uniform float time;
 #ifdef DOOR_FRINGE
   uniform float swing,doorRadius;
 #endif
 void main(){
   vec4 p=vec4(position,1.);
   tex=uv;
   base=color;
   n=normal;
   #ifdef USE_INSTANCING
    p=instanceMatrix*p;
    n=normalize(mat3(instanceMatrix)*normal);
   #endif
   #ifdef LEAF
    tex=atlas.xy+uv*atlas.zw;
    #ifdef DOOR_FRINGE
      vec3 anchor=instanceMatrix[3].xyz;
      // Signed distance swept by the panel at this leaf. Opening and
      // closing follow the same arc, even after a scroll jump.
      float sweep=sin(swing)*max(.0,anchor.x+doorRadius);
      float lift=smoothstep(0.,.36,sweep)*(1.-smoothstep(.69,1.16,sweep));
      float flutter=sin(13.*swing+anchor.x*8.+1.5*time)*.06;
      float bend=lift*(1.36+flutter);
      vec2 tip=p.yz-anchor.yz;
      p.yz=anchor.yz+mat2(cos(bend),-sin(bend),sin(bend),cos(bend))*tip;
    #endif
    p.x+=uv.y*(.036*sin(time*1.63+p.z*1.36)+.019*sin(time*2.46+p.x*2.));
   #endif
   pos=(modelMatrix*p).xyz;
   vec4 mv=viewMatrix*vec4(pos,1.);
   depth=-mv.z;
   gl_Position=projectionMatrix*mv;
 }
`;
const fragment = /* glsl */ `
 ${projection}
 varying vec2 tex;
 varying vec3 pos,base,n;
 varying float depth;
 uniform sampler2D picture, pathMap, litter, shadeMap;
 uniform vec3 mist;
 uniform sampler2D panorama;
 uniform float clearSky, shift;
 uniform vec2 range;
 uniform float time;
 void main(){
   if(depth>range.y+.1)discard;
   vec4 sampleColor=texture2D(picture,tex);
   vec3 raw=sampleColor.rgb;
   float d=-pos.z;
   float woods=smoothstep(22.,36.,d)*(1.-smoothstep(48.,61.,d))+smoothstep(84.,95.,d);
   float old=smoothstep(92.,148.,d);
   float light=texture2D(shadeMap,vec2(.5+(pos.x-.56*pos.y)/48.,(d+.31*pos.y)/192.)).r;
   float sun=smoothstep(.21,.79,light);
   vec3 normal=normalize(n);
   #ifdef GROUND
   if(normal.y<0.)normal=-normal;
   #endif
   float direct=max(0.,dot(normal,normalize(vec3(.64,.77,-.26))));
   #ifdef LEAF
     if(sampleColor.a<.43)discard;
     direct=.67;
     raw*=base;
   #elif defined(GROUND)
     vec3 earth=texture2D(pathMap,tex*.82).rgb;
     vec3 floorColor=texture2D(litter,tex*1.48).rgb;
     float lane=1.-smoothstep(.64,1.18,base.r+(raw.g-.4)*1.15+.135*sin(pos.x*5.+d*2.));
     raw=vec3(.73,1.11,.51)*raw;
     raw=mix(raw,floorColor*vec3(.85,.94,.8),woods*.87);
     raw=mix(raw,mix(earth*vec3(1.27,1.21,1.13),floorColor*1.26,woods*.8),lane*base.g);
     raw*=base.b;
   #else
     raw*=base;
   #endif
   vec3 sky=mix(vec3(.59,.67,.69),vec3(.3,.44,.49),woods);
   vec3 lighting=sky*(.77+.23*normal.y)+vec3(1.12,.94,.64)*(.15+.92*direct)*sun;
   vec3 col=raw*lighting;
   #ifdef GROUND
     // Occlusion at the stone sill and under the projecting eaves.
     vec2 apron=abs(vec2(pos.x,d-75.))-vec2(9.28,9.99);
     float foundation=length(max(apron,0.));
     col*=.49+.51*smoothstep(0.,1.23,foundation);
   #endif
   #ifdef STONE
     col=mix(col,vec3(dot(col,vec3(.3,.55,.15)))*vec3(1.,.95,.86),.4);
   #endif
   col*=mix(vec3(1.),vec3(.69,.84,.91),old);
   // Mist accumulates both with distance and along the low stream banks.
   float fog=smoothstep(range.x,range.y,depth);
   float haze=clamp(depth/range.y,0.,1.)*.28*(1.-smoothstep(.1,4.,pos.y));
   vec3 horizon=mist;
   if(clearSky>.001){
     vec3 dir=normalize(pos-cameraPosition);
     vec2 uv=vec2(.5+atan(dir.x,-dir.z)*.8,.448+asin(dir.y)*1.28+shift);
     uv.x=1.-abs(mod(uv.x,2.)-1.);
     // Project distant fog back onto the opening lens so there is
     // no second horizon at the silhouettes of shrubs or boulders.
     vec3 origin=cameraPosition-vec3(0.,3.06,min(0.,cameraPosition.z+6.));
     vec2 ridge=alpineUV(origin+dir*(mix(24.,78.,smoothstep(-.075,.035,dir.y))+origin.z)/max(.1,-dir.z));
     uv=mix(ridge,uv,smoothstep(21.,24.,-cameraPosition.z));
     vec3 sky=texture2D(panorama,uv).rgb;
     sky=mix(sky,vec3(.48,.7,.92),smoothstep(.92,1.17,uv.y));
     horizon=mix(mist,sky,clearSky);
   }
   vec3 result=mix(horizon,col,1.-max(fog,haze));
   #ifdef GROUND
    if(d<7.57){
      vec2 uv=alpineUV(pos-vec3(0.,3.06,0.));
      vec3 turf=texture2D(panorama,uv).rgb;
      float crest=(1.-smoothstep(5.25,7.57,d))*
        smoothstep(.65,3.5,depth);
      // World scale micro-detail stays sharp over the lip of the meadow.
      turf*=.74+.53*sampleColor.g;
      float shade=.97+.035*sin(pos.x*2.+d-time*1.6);
      result=mix(result,turf*shade,crest);
    }
   #endif
   gl_FragColor=sRGBTransferEOTF(vec4(result,1.));
   #include <colorspace_fragment>
 }
`;

export function surfaces(maps: Maps, panorama: Texture) {
  const shadows = woodlandShadows();
  const range = new Vector2(12, 37),
    mist = new Vector3(0.75, 0.84, 0.87);
  const time = { value: 0 },
    shift = { value: 0 },
    clearSky = { value: 1 };
  function material(name: MapName, option = "") {
    return new ShaderMaterial({
      uniforms: {
        shift,
        clearSky,
        panorama: { value: panorama },
        picture: { value: maps[name] },
        pathMap: { value: maps.forest_ground_04 },
        litter: { value: maps.stony_dirt_path },
        shadeMap: { value: shadows.texture },
        range: { value: range },
        mist: { value: mist },
        time,
      },
      defines: option ? { [option]: 1 } : {},
      vertexColors: true,
      side: DoubleSide,
      vertexShader:
        (option === "LEAF" ? "attribute vec4 atlas;\n" : "") + vertex,
      fragmentShader: fragment,
    });
  }
  return {
    range,
    mist,
    time,
    shadows,
    shift,
    clearSky,
    bark: material("bark_brown_02"),
    stone: material("mossy_rock", "STONE"),
    plant: material("foliage", "LEAF"),
    crown: material("foliage", "LEAF"),
    land: material("grass_ground", "GROUND"),
  };
}
export type Surfaces = ReturnType<typeof surfaces>;
