import * as T from "three";
import { campuses, origin, type Campus } from "./sites";
import { makeLand } from "./land";
import { lighting } from "./light";

export type Move = "in"|"out"|"left"|"right"|"reset";
const clamp=(x:number,lo:number,hi:number)=>Math.min(Math.max(x,lo),hi);
const distance=335;

export function start(canvas:HTMLCanvasElement,pins:HTMLElement[],lightingMode:HTMLSelectElement,select:(site:Campus)=>void,onFree:()=>void,onReady:()=>void,onFailure:()=>void) {
  const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:"high-performance"});
  const scene=new T.Scene();
  const cam=new T.PerspectiveCamera(22,1,18,1024);
  const fx=lighting(renderer,scene,cam);
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  const events=new AbortController();
  const signal=events.signal;
  const target={x:0,z:-13,angle:0,zoom:1};
  const pose={...target};
  let timer=0;
  let width=0,height=0,span=0,tilt=0,dpr=0;
  let intro=motion.matches?1:0,elapsed=0,dirty=true,ready=false;
  let last=0,request=0,dead=false,focus=origin;
  let stickX=0,stickY=0;
  const keys=new Set<string>();
  const pointers=new Map<number,{x:number;y:number}>();
  let moved=false,startX=0,startY=0;

  function schedule(){
    if(!dead&&!request&&!document.hidden)request=requestAnimationFrame(frame);
  }
  function resize(){
    width=canvas.clientWidth;height=canvas.clientHeight;
    if(!width||!height)return;
    // Keep the drawing buffer inside WebGL texture limits on large displays.
    dpr=Math.min(devicePixelRatio||1,renderer.capabilities.maxTextureSize/Math.max(width,height));
    renderer.setPixelRatio(dpr);renderer.setSize(width,height,false);
    fx.resize(canvas.width,canvas.height);
    cam.aspect=width/height;
    span=Math.min(245/cam.aspect,Math.max(125,88/cam.aspect),184);
    tilt=cam.aspect<.84?.79:.59;
    dirty=true;schedule();
  }
  function place(){
    const fade=(1-intro)**3;
    const elevation=tilt+fade*.23;
    const radius=distance*Math.cos(elevation);
    const heading=pose.angle-.16*fade;
    const view=span/pose.zoom*(1+fade*.19);
    cam.fov=2*Math.atan(view/(2*distance))*180/Math.PI;
    cam.position.set(pose.x+radius*Math.sin(heading),distance*Math.sin(elevation),pose.z+radius*Math.cos(heading));
    cam.lookAt(pose.x,0,pose.z);cam.updateProjectionMatrix();cam.updateMatrixWorld();
    const pt=new T.Vector3();
    pins.forEach((el,i)=>{
      const site=campuses[i+1]!;
      pt.set(site.x-(cam.aspect<.7?Math.sign(site.x)*5.4:0),1.2,site.z+6.2).project(cam);
      const x=(1+pt.x)*width/2,y=(1-pt.y)*height/2;
      el.hidden=focus===site||x<20||y<36||x>width-20||y>height-54||intro<.72;
      el.style.transform="translate3d("+x+"px,"+y+"px,0) translate(-50%,-50%)";
    });
  }
  function limit(){
    const wide=span*cam.aspect/target.zoom;
    const tall=span/target.zoom/Math.sin(tilt);
    const margin=Math.min(157,Math.max(wide,tall)*.53);
    target.x=clamp(target.x,Math.max(-138,-253+margin),114);
    target.z=clamp(target.z,Math.max(-115,-253+margin),Math.min(94,253-margin));
  }
  function pan(dx:number,dy:number){
    const a=target.angle,c=Math.cos(a),s=Math.sin(a),scale=span/height/target.zoom;
    target.x+=scale*(dx*c+dy*s/Math.sin(tilt));
    target.z+=scale*(-dx*s+dy*c/Math.sin(tilt));
    limit();schedule();
  }
  function interaction(){
    if(intro<1){intro=1;dirty=true;}
    onFree();schedule();
  }
  function zoom(factor:number){
    target.zoom=clamp(target.zoom*factor,.94,4.7);limit();schedule();
  }
  function control(move:Move){
    interaction();
    if(move==="reset"){
      Object.assign(target,{x:0,z:-13,angle:Math.round(target.angle/(2*Math.PI))*2*Math.PI,zoom:1});
      focus=origin;dirty=true;
    }else if(move==="left"||move==="right")target.angle+=(move==="left"?-1:1)*Math.PI/6;
    else zoom(move==="in"?1.3:1/1.3);
  }
  function visit(site:Campus){
    focus=site;intro=1;
    const end=site.yaw*Math.PI/180+.29;
    target.angle=end+Math.round((target.angle-end)/(Math.PI*2))*Math.PI*2;
    target.zoom=clamp(Math.min(span/37,span*cam.aspect/47),1.38,3.9);
    const offset=cam.aspect<.9?4.3:-3.15;
    target.x=site.x+Math.sin(end)*offset;target.z=site.z+Math.cos(end)*offset;
    limit();dirty=true;schedule();
  }
  function frame(now:number) {
    try { drawFrame(now); } catch(error) { console.error(error); onFailure(); }
  }
  function drawFrame(now:number) {
    request=0;
    if(dead||document.hidden||!width||!height)return;
    const deltaTime=last?Math.max(0,(now-last)*.001):.0167;
    const dt=Math.min(.067,deltaTime);last=now;
    if(!motion.matches)elapsed+=dt;
    if(intro<1){intro=motion.matches?1:Math.min(1,intro+deltaTime/1.98);dirty=true;}
    const dx=stickX+Number(keys.has("ArrowRight"))-Number(keys.has("ArrowLeft"));
    const dy=stickY+Number(keys.has("ArrowDown"))-Number(keys.has("ArrowUp"));
    if(dx||dy)pan(dx*height*dt*.47,dy*height*dt*.47);
    let moving=false;
    for(const key of ["x","z","angle","zoom"] as const) {
      const delta=target[key]-pose[key];
      if(!delta)continue;
      dirty=true;
      if(motion.matches||Math.abs(delta)<.0005)pose[key]=target[key];
      else {pose[key]+=delta*(1-Math.exp(-deltaTime*7.4));moving=true;}
    }
    if(dirty)place();
    fx.draw(dirty,Math.atan2(cam.position.x,cam.position.z),elapsed,intro,focus.x,focus.z);
    dirty=false;
    if(!ready){ready=true;onReady();}
    if(!motion.matches||moving)schedule();
  }
  function pick(x:number,y:number){
    const rect=canvas.getBoundingClientRect();
    const v=new T.Vector3();
    const ray=new T.Raycaster();
    ray.setFromCamera(new T.Vector2((x-rect.left)*2/width-1,1-(y-rect.top)*2/height),cam);
    if(!ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-3.2),v))return;
    let nearest:Campus|undefined,dist=14;
    for(const site of campuses){
      const d=Math.hypot(site.x-v.x,site.z-v.z);
      if(d<dist){nearest=site;dist=d;}
    }
    return nearest;
  }
  function gap(){
    const [a,b]=Array.from(pointers.values());
    return a&&b?Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)):1;
  }
  canvas.addEventListener("pointerdown",e=>{
    if(e.button!==0&&e.button!==2)return;
    canvas.setPointerCapture(e.pointerId);startX=e.clientX;startY=e.clientY;
    pointers.set(e.pointerId,{x:startX,y:startY});
    moved=pointers.size>1;
  },{signal});
  canvas.addEventListener("contextmenu",e=>e.preventDefault(),{signal});
  canvas.addEventListener("pointermove",e=>{
    const last=pointers.get(e.pointerId);
    if(!last){
      if(e.pointerType==="mouse"){
        const site=pick(e.clientX,e.clientY);
        canvas.style.cursor=site?"pointer":"grab";
        canvas.title=site?site.title+" · "+site.name:"";
      }
      return;
    }
    if(!moved&&Math.hypot(e.clientX-startX,e.clientY-startY)<5)return;
    moved=true;interaction();canvas.style.cursor="grabbing";
    const prev=gap(),dx=last.x-e.clientX,dy=last.y-e.clientY;
    last.x=e.clientX;last.y=e.clientY;
    if(pointers.size>1){zoom(gap()/prev);pan(dx/2,dy/2);}
    else if(e.buttons===2||e.shiftKey)target.angle+=dx*.007;
    else pan(dx,dy);
  },{signal});
  canvas.addEventListener("pointerup",e=>{
    if(!pointers.delete(e.pointerId))return;
    canvas.style.cursor="grab";
    if(!moved&&pointers.size===0){
      const site=pick(e.clientX,e.clientY);
      if(site)select(site);else interaction();
    }
  },{signal});
  canvas.addEventListener("lostpointercapture",e=>{pointers.delete(e.pointerId);},{signal});
  canvas.addEventListener("wheel",e=>{
    e.preventDefault();interaction();
    zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode?15:1)*.00155,-.32,.32)));
  },{signal,passive:false});
  function stopInput(){keys.clear();stickX=stickY=0;}
  window.addEventListener("blur",stopInput,{signal});
  window.addEventListener("keydown",e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||document.querySelector("dialog[open]")||e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)return;
    if(e.key.startsWith("Arrow")){e.preventDefault();keys.add(e.key);interaction();}
    if(e.key==="+"||e.key==="=")control("in");
    if(e.key==="-")control("out");
    if(e.key==="Home"){e.preventDefault();control("reset");}
  },{signal});
  window.addEventListener("keyup",e=>keys.delete(e.key),{signal});
  motion.addEventListener("change",schedule,{signal});
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden){cancelAnimationFrame(request);request=0;last=0;stopInput();}
    else {dirty=true;schedule();}
  },{signal});
  const observer=new ResizeObserver(resize);
  function dispose(){
    dead=true;window.clearTimeout(timer);cancelAnimationFrame(request);observer.disconnect();events.abort();
    fx.dispose();
    scene.traverse(o=>{
      if(!(o instanceof T.Mesh))return;
      if(o instanceof T.InstancedMesh)o.dispose();
      o.geometry.dispose();
      o.material.emissiveMap?.dispose();
      o.material.map?.dispose();
      o.material.dispose();
    });
    renderer.dispose();
  }
  try{
    const illuminate=makeLand(scene,fx.night,fx.gold);
    function refresh(){
      window.clearTimeout(timer);
      if(dead||document.hidden)return;
      const date=new Date();
      const mode=lightingMode.value;
      const localHour=date.getHours()+date.getMinutes()/60+date.getSeconds()/3600;
      const hour=mode==="day"?12:mode==="gold"?17.5:mode==="night"?22:localHour;
      fx.updateClock(hour);
      illuminate(fx.night.value);
      dirty=true;schedule();
      // A sleeping or reduced-motion view also follows wall time.
      if(mode==="auto")timer=window.setTimeout(refresh,30000-date.getTime()%30000);
    }
    lightingMode.addEventListener("change",refresh,{signal});
    document.addEventListener("visibilitychange",refresh,{signal});
    refresh();
    resize();observer.observe(canvas);
  }catch(error){dispose();throw error;}
  return {control,visit,dispose,stick(x:number,y:number){
    stickX=x;stickY=y;
    if(x||y)interaction();
  }};
}
