import { UV_BOARD } from "./continental-terrain";

export const WATER_IDLE_MS = 84;
const PHASE_CYCLE_MS = 17_400;

// Tight enough to stop the idle clock when the Project District's northern lake
// is panned away; sampled only after the existing wet palette/plate checks.
const lake = { west: -1, east: 31, north: -61, south: -31 } as const;

export function waterPhase(now: number) {
  return (now % PHASE_CYCLE_MS) * ((Math.PI * 2) / PHASE_CYCLE_MS);
}

export function lakeInFrame(
  project: (x: number, y: number, z: number) => [number, number],
  width: number,
  height: number,
) {
  const y = UV_BOARD.y;
  const a = project(lake.west, y, lake.north);
  const b = project(lake.east, y, lake.north);
  const c = project(lake.east, y, lake.south);
  const d = project(lake.west, y, lake.south);
  const left = Math.max(12, Math.min(a[0], b[0], c[0], d[0]));
  const right = Math.min(width - 12, Math.max(a[0], b[0], c[0], d[0]));
  const top = Math.max(64, Math.min(a[1], b[1], c[1], d[1]));
  const bottom = Math.min(height - 14, Math.max(a[1], b[1], c[1], d[1]));
  return right - left > 20 && bottom - top > 18;
}

// Sky reflection and near-shore color bounce on the existing atlas plate.
// Four bounded taps of the already-resident color texture, no extra render pass.
export const lakeFragment = `
uniform vec4 waterClock;
float atlasWaterMask(vec3 rgb) {
  return smoothstep(.015,.060,rgb.b-rgb.r)*smoothstep(.005,.030,rgb.b-rgb.g);
}
vec3 atlasLake(vec2 st, vec3 base) {
  vec2 size=vec2(${2 * UV_BOARD.halfX}.0,${2 * UV_BOARD.halfZ}.0);
  vec2 p=(st-.5)*size;
  float region=smoothstep(${lake.west - 4}.0,${lake.west + 1}.0,p.x)*
    (1.0-smoothstep(${lake.east - 4}.0,${lake.east + 2}.0,p.x))*
    smoothstep(${lake.north - 4}.0,${lake.north + 1}.0,p.y)*
    (1.0-smoothstep(${lake.south - 3}.0,${lake.south + 2}.0,p.y));
  if(region<.001) return base;
  float t=waterClock.x;
  float detail=smoothstep(.52,1.46,waterClock.y);
  vec2 fA=vec2(1.42,3.7), fB=vec2(-3.1,6.1), fC=vec2(6.7,9.3);
  float crossWind=sin(dot(p,vec2(.39,1.61))+t);
  vec2 warped=p+vec2(1.25*sin(dot(p,vec2(.31,.18))),
    .73*sin(dot(p,vec2(-.19,.46)))+.42*sin(p.x*.49));
  float a=dot(warped,fA)-t+crossWind*.59;
  float b=dot(warped,fB)+2.0*t+sin(dot(p,vec2(1.24,.53)))*.57;
  float c=dot(warped,fC)-3.0*t+crossWind*.73;
  float wind=.20+.80*smoothstep(.05,.88,.51+.25*sin(dot(p,vec2(.28,.31)))+
    .23*cos(dot(p,vec2(.56,-.23))));
  float gusts=smoothstep(-.60,.85,.56*sin(dot(p,vec2(.78,-.51))+.37*sin(p.y*.82))+
    .44*sin(dot(p,vec2(-.39,.97))));
  vec2 slope=wind*((.012+.007*gusts)*fA*cos(a)+
    (.012+.003*(1.0-gusts))*fB*cos(b)+(.004+.004*detail)*fC*cos(c));
  vec3 n=normalize(vec3(-slope.x,1.0,-slope.y));
  vec2 drift=clamp((waterClock.zw-p)*.008,vec2(-.26),vec2(.26));
  vec3 eye=normalize(rideView+vec3(drift.x,0.0,drift.y));
  vec3 reflected=reflect(-eye,n);
  float fresnel=pow(1.0-clamp(dot(eye,n),0.0,1.0),3.0);
  vec3 sky=mix(vec3(.65,.75,.77),vec3(.28,.49,.62),smoothstep(.15,.95,reflected.y));
  vec3 surfaceWater=mix(base*vec3(.68,.88,.91),sky,.25+.26*fresnel);
  float broadSky=smoothstep(.15,.82,.56+.27*sin(dot(p,vec2(.22,.24))+sin(p.y*.14))+
    .16*sin(dot(p,vec2(-.35,.17))));
  surfaceWater+=vec3(.050,.073,.081)*broadSky;
  float sun=max(0.0,dot(reflected,vec3(-.26,.698,-.667)));
  float crest=smoothstep(.02,.87,sin(b)*sin(c+a*.20));
  surfaceWater+=vec3(.10,.11,.105)*pow(sun,12.0);
  surfaceWater+=vec3(.30,.30,.27)*pow(sun,48.0)*(.15+.85*crest)*(.50+.50*detail)*wind;
  vec2 breeze=vec2(.30*sin(b),.17*sin(a));
  vec2 v=normalize(rideView.xz+vec2(.0001));
  vec2 side=vec2(-v.y,v.x);
  vec3 s0=texture2D(tex,st+(v*1.15+breeze)/size).rgb;
  vec3 s1=texture2D(tex,st+(-v*1.55+breeze)/size).rgb;
  vec3 s2=texture2D(tex,st+(side*1.25+breeze)/size).rgb;
  vec3 s3=texture2D(tex,st+(-side*1.25+breeze)/size).rgb;
  vec4 dry=vec4(1.0-atlasWaterMask(s0),1.0-atlasWaterMask(s1),1.0-atlasWaterMask(s2),1.0-atlasWaterMask(s3));
  float sum=dot(dry,vec4(1.0));
  float shelf=smoothstep(.12,3.12,sum);
  vec3 shoal=mix(surfaceWater,vec3(.21,.52,.50),.46);
  surfaceWater=mix(surfaceWater,shoal,shelf*.86);
  vec3 shore=(s0*dry.x+s1*dry.y+s2*dry.z+s3*dry.w)/max(sum,.001);
  vec3 reflectedShore=shore*vec3(.46,.58,.55)+vec3(.03,.16,.20);
  float weight=shelf*(.24+.13*sin(a+.41*sin(b)))*(.47+.53*dry.y);
  return mix(base,mix(surfaceWater,reflectedShore,weight),region);
}
`;
