import { sceneTexture } from "./sceneTexture";
import {
  DoubleSide,
  RepeatWrapping,
  ShaderMaterial,
  type Texture,
  type DepthTexture,
} from "three";
import { sunVisibility } from "./forestLight";
import type { Surfaces } from "./materials";

const vertex = /* glsl */ `
  varying vec2 tex;
  varying vec3 point, N, tint;
  varying float height;
  uniform float time;
  void main(){
    tex=uv;
    vec4 v=vec4(position,1.);
    N=normal;
    tint=color;
    height=0.;
    #ifdef USE_INSTANCING
      v=instanceMatrix*v;
      N=normalize(mat3(instanceMatrix)*normal);
      tint=instanceColor;
      height=v.y-instanceMatrix[3].y;
      #ifdef SMALL
        v.xyz=mix(v.xyz,instanceMatrix[3].xyz,smoothstep(12.,17.,distance(cameraPosition,instanceMatrix[3].xyz)));
      #endif
      #ifdef HERB
        v.x+=.017*max(height,0.)*sin(time*1.8+v.z*1.3+v.x*1.7);
      #endif
      #ifdef CANOPY
        v.x+=.034*uv.y*sin(time*1.3+v.z*.45+v.x);
      #endif
    #endif
    point=(modelMatrix*v).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
  }
`;
const fragment = /* glsl */ `
  uniform sampler2D albedo,relief,litter,litterNormals,lichen;
  uniform vec3 mist;
  varying vec2 tex;
  varying vec3 point,N,tint;
  varying float height;
  ${sunVisibility}

  float hash(vec2 p){
    vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
  }
  float noise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  // Tangent frame from the actual triangle. This also works on fluted
  // trunks, exposed roots and the sloped path with no extra tangent buffers.
  vec3 detail(vec3 n,vec2 coords,vec3 map,float power){
    vec3 dx=dFdx(point),dy=dFdy(point);
    vec3 px=cross(dy,n),py=cross(n,dx);
    vec2 u=dFdx(coords),v=dFdy(coords);
    vec3 T=px*u.x+py*v.x, B=px*u.y+py*v.y;
    float scale=inversesqrt(max(1.e-14,max(dot(T,T),dot(B,B))));
    return normalize(n+power*scale*(map.x*T+map.y*B));
  }
  void main(){
    float d=-point.z;
    vec3 toEye=cameraPosition-point;
    float dist=length(toEye);
    if(dist>34. || (cameraPosition.z>-70. && point.y>12. && dist>28.))discard;
    vec3 V=toEye/dist;
    vec3 L=normalize(toSun);
    vec3 n=normalize(N);
    float age=smoothstep(91.,142.,d);
    float ao=1.;
    float sheen=.025;
    float transmission=0.;
    vec3 pigment;
    #ifdef GROUND
      if(n.y<0.)n=-n;
      vec2 p=point.xz;
      vec2 uv=p/2.17;
      float cluster=noise(p*1.05);
      vec2 drift=vec2(noise(p*.49),noise(p*.76+.4))*.079;
      vec2 debrisUV=p/2.82+drift;
      vec3 earth=texture2D(albedo,uv).rgb;
      vec3 leaves=texture2D(litter,debrisUV).rgb;
      float edge=tint.r+.34*(cluster-.5)+.23*(noise(p*4.)-.5)+.48*(leaves.r-.41);
      float lane=smoothstep(.23,1.21,edge);
      float cover=mix(.16+.5*smoothstep(.57,.89,cluster),1.,lane);
      vec3 stones=texture2D(lichen,p*.94).rgb;
      pigment=mix(earth*1.74,leaves*vec3(.94,.99,1.04),cover);
      pigment=mix(pigment,stones*vec3(.61,.88,.45),smoothstep(1.,1.65,edge)*smoothstep(.08,.71,cluster));
      vec3 bump=mix(texture2D(relief,uv).xyz,texture2D(litterNormals,debrisUV).xyz,cover);
      n=detail(n,uv,2.*bump-1.,.89);
      sheen=.095*(1.-cover)+.024;
      ao=mix(1.,.65,lane)*(.66+.42*noise(p*.65));
      float ballast=smoothstep(91.5,92.2,d)*(1.-smoothstep(132.8,133.5,d))*(1.-smoothstep(.61,1.22,edge));
      pigment=mix(pigment,stones*.69,ballast*.63);
      ao*=1.-ballast*.42;
    #elif defined(BARK)
      vec2 u=tex*vec2(1.,1.27);
      vec3 bark=texture2D(albedo,u).rgb;
      vec3 silver=texture2D(litter,u*1.21).rgb;
      bark=mix(bark,silver,smoothstep(.35,.88,noise(point.xz*.23+point.y*.03))*.79);
      float cluster=noise(vec2(point.x+point.z*.65,point.y)*.84);
      vec3 mottling=texture2D(lichen,u*1.45).rgb;
      float moss=smoothstep(.43,.97,cluster*.6+mottling.g*.65+max(n.y,0.)*.47);
      float stain=smoothstep(.1,.46,tint.g-tint.r);
      pigment=mix(bark*vec3(.91,.91,.93),mottling*vec3(.57,.77,.46),moss*(.52+.45*stain));
      pigment*=clamp(tint.r*.82+tint.g*.18,.59,1.26);
      n=detail(n,u,texture2D(relief,u).xyz*2.-1.,1.08);
      ao=.72+.28*smoothstep(1.4,4.,point.y);
      #ifdef ELDER
        pigment*=vec3(.96,.9,.89);
      #endif
    #else
      vec4 base=texture2D(albedo,tex);
      #if defined(HERB) || defined(CANOPY)
        if(base.a<.51)discard;
        if(!gl_FrontFacing)n=-n;
        transmission=.55;
        ao=.7+.35*smoothstep(-.1,.21,height);
        sheen=.048;
      #else
        float luma=dot(base.rgb,vec3(.22,.65,.13));
        vec2 grad=vec2(dFdx(luma),dFdy(luma));
        n=normalize(n+.08*(grad.x*viewMatrix[0].xyz+grad.y*viewMatrix[1].xyz));
        ao=.68+.35*smoothstep(-.11,.24,height);
      #endif
      pigment=base.rgb*tint;
      #ifdef MOSS
        vec3 matting=texture2D(lichen,point.xz*1.74).rgb;
        float coat=smoothstep(.52,1.12,noise(point.xz*.96)+.4*n.y+.28*matting.g);
        pigment=mix(pigment,matting*vec3(.65,.8,.47),coat*.85);
      #endif
      #ifdef HERB
        pigment*=vec3(1.18,1.36,1.12);
      #elif defined(CANOPY)
        pigment*=vec3(.86,.91,.82);
        ao*=.84;
      #endif
    #endif

    vec3 albedoLinear=pow(max(pigment,vec3(0.)),vec3(2.2));
    vec3 test=point+n*.044+vec3(0.,.019,0.);
    float radius=.037+.032*smoothstep(3.,15.,dist);
    float direct=.25*(visibleSun(test+vec3(.73,0.,.42)*radius)+
      visibleSun(test+vec3(-.42,0.,.73)*radius)+
      visibleSun(test-vec3(.73,0.,.42)*radius)+visibleSun(test-vec3(-.42,0.,.73)*radius));
    float incident=mix(max(0.,dot(n,L)),abs(dot(n,L))*.69+.28,transmission);
    vec3 ambient=mix(vec3(.21,.366,.321),vec3(.122,.225,.205),age);
    vec3 floorBounce=vec3(.052,.062,.031)*(1.-age*.45);
    vec3 diffuse=mix(floorBounce,ambient,.53+.47*n.y);
    vec3 key=mix(vec3(3.36,2.77,2.19),vec3(1.54,1.33,.985),age);
    #ifdef CANOPY
      direct*=.6;
    #endif
    #ifdef ELDER
      direct*=.47;
    #endif
    vec3 radiance=albedoLinear*(diffuse*ao+key*(incident+.025)*direct);
    vec3 H=normalize(V+L);
    float fresnel=pow(1.-clamp(dot(n,V),0.,1.),4.);
    float spec=pow(max(0.,dot(H,n)),28.);
    radiance+=sheen*(spec*direct*key+ambient*fresnel*.39);
    radiance+=albedoLinear*transmission*direct*pow(max(0.,dot(-V,L)),3.)*vec3(1.7,1.59,.99);
    #ifdef ELDER
      radiance+=albedoLinear*vec3(.93,.55,.22)*(1.-smoothstep(1.,5.,distance(point,vec3(0.,4.1,-155.))));
    #endif
    // Cooler skylight hangs in the low ground. Preserve the silhouette
    // of distant trees beyond the first band of mist.
    float low=1.-smoothstep(.6,7.5,point.y);
    float density=.007+.004*age+.005*low;
    float haze=1.-exp(-density*max(dist-1.5,0.)*smoothstep(1.,16.,dist));
    float vanish=smoothstep(21.,34.,dist);
    vec3 fog=pow(mist,vec3(2.2));
    float glow=pow(max(0.,dot(-V,L)),4.);
    vec3 air=fog*(.69+.24*low)+vec3(.083,.12,.061)*glow;
    vec3 lit=mix(mix(radiance,air,haze),fog,vanish);
    gl_FragColor=vec4(lit,1.);
    #include <colorspace_fragment>
  }
`;

const names = [
  "bank",
  "shrub02",
  "shrub03",
  "fern",
  "grass",
  "sorrel",
  "bough",
  "twig",
  "stone",
  "roots",
  "log",
  "stump",
  "branch",
  "soil",
  "soil-n",
  "litter",
  "litter-n",
  "pine",
  "pine-n",
] as const;
type Name = (typeof names)[number];
export const forestMapCount = names.length;
export async function loadForestMaps(loadedOne: () => void) {
  const maps = {} as Record<Name, Texture>;
  await Promise.all(
    names.map(async (name) => {
      const map = await sceneTexture(
        "/meadow/woods/" + name + ".webp",
        [
          "bough",
          "twig",
          "fern",
          "grass",
          "shrub02",
          "shrub03",
          "sorrel",
        ].includes(name)
          ? "/meadow/foliage.webp"
          : undefined,
      );
      const tiled = [
        "soil",
        "soil-n",
        "litter",
        "litter-n",
        "pine",
        "pine-n",
      ].includes(name);
      map.flipY = tiled;
      if (name === "fern") map.anisotropy = 4;
      if (tiled) {
        map.wrapS = map.wrapT = RepeatWrapping;
        map.anisotropy = 2;
      }
      maps[name] = map;
      loadedOne();
    }),
  );
  return maps;
}

export function forestMaterials(
  s: Surfaces,
  shadow: DepthTexture,
  maps: Awaited<ReturnType<typeof loadForestMaps>>,
) {
  const all: ShaderMaterial[] = [];
  function make(name: Name, ...flags: string[]) {
    const material = new ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      vertexColors: true,
      side: DoubleSide,
      uniforms: {
        time: s.time,
        mist: { value: s.mist },
        occlusion: { value: shadow },
        albedo: { value: maps[name] },
        relief: { value: maps[name === "soil" ? "soil-n" : "pine-n"] },
        litter: flags.includes("BARK")
          ? s.bark.uniforms["picture"]!
          : { value: maps.litter },
        litterNormals: { value: maps["litter-n"] },
        lichen: s.stone.uniforms["picture"]!,
      },
      defines: Object.fromEntries(flags.map((f) => [f, 1])),
    });
    if (flags.includes("HERB") || flags.includes("CANOPY"))
      material.userData["cutout"] = maps[name];
    all.push(material);
    return material;
  }
  const crown = make("bough", "CANOPY");
  crown.uniforms["albedo"] = s.plant.uniforms["picture"]!;
  crown.userData["cutout"] = s.plant.uniforms["picture"]!.value;
  return {
    crown,
    bark: make("pine", "BARK"),
    elder: make("pine", "BARK", "ELDER"),
    ground: make("soil", "GROUND"),
    bank: make("bank", "MOSS"),
    stone: make("stone", "MOSS"),
    roots: make("roots"),
    log: make("log"),
    stump: make("stump"),
    branch: make("branch", "SMALL"),
    shrub02: make("shrub02", "HERB"),
    shrub03: make("shrub03", "HERB"),
    fern: make("fern", "HERB"),
    grass: make("grass", "HERB", "SMALL"),
    sorrel: make("sorrel", "HERB", "SMALL"),
    bough: make("bough", "CANOPY"),
    twig: make("twig", "CANOPY", "SMALL"),
    dispose() {
      Object.values(maps).forEach((m) => m.dispose());
      all.forEach((m) => m.dispose());
    },
  };
}
export type ForestMaterials = Awaited<ReturnType<typeof forestMaterials>>;
