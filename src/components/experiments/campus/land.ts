import * as T from "three";
import { Kit, paint, size, tau, ivory, glass } from "./kit";
import { buildCampus } from "./architecture";
import { campuses, coast } from "./sites";

type Point = {x:number;z:number};
export const distance = (p:Point,q:Point) => Math.hypot(p.x-q.x,p.z-q.z);

// Clip against neighbouring perpendicular bisectors. The road graph and all
// the planting strips then agree, even on the irregular waterfront parcels.
export function parcel(p:Point, sites:Point[]) {
  let poly = [[-34,-34],[34,-34],[34,34],[-34,34]].map(([x,z])=>({x:p.x+x!,z:p.z+z!}));
  for(const q of sites) {
    if(p===q||distance(p,q)>79)continue;
    const side=(a:Point)=>(a.x-(q.x+p.x)*.5)*(q.x-p.x)+(a.z-(q.z+p.z)*.5)*(q.z-p.z);
    const next:Point[]=[];
    poly.forEach((a,i)=>{
      const b=poly[(i+1)%poly.length]!,u=side(a),v=side(b);
      if(u<=0)next.push(a);
      if((u<=0)!==(v<=0))next.push({x:a.x+(b.x-a.x)*u/(u-v),z:a.z+(b.z-a.z)*u/(u-v)});
    });
    poly=next;
  }
  return poly;
}

function drawLots(k:Kit, lamps: T.Vector3[]) {
  const r=k.random,c=k.ground;
  const sites:Point[]=[...campuses,{x:1,z:-38},{x:1,z:-75}];
  for(let i=-7;i<=7;i++)for(let j=-7;j<=7;j++) {
    const pt={x:i*33+r()*12-6,z:j*33+r()*12-6};
    if(sites.every(p=>distance(p,pt)>29))sites.push(pt);
  }
  c.fillStyle="#868b62";c.fillRect(-260,-260,520,520);
  const lots=sites.map((p,i)=>({p,i,poly:parcel(p,sites)})).filter(l=>l.p.x<coast(l.p.z)+35);
  const trace=(poly:Point[])=>{
    c.beginPath();poly.forEach(p=>c.lineTo(p.x,p.z));c.closePath();
  };
  c.lineJoin="round";
  for(const {poly,i} of lots) {
    trace(poly);
    c.fillStyle=["#8c985d","#92945d","#738553","#899454","#83915e"][i%5]!;
    c.fill();c.save();c.clip();
    for(let j=0;j<poly.length;j++){
      const p=poly[j]!,q=poly[(j+1)%poly.length]!;
      c.strokeStyle="#d4cdb5";c.lineWidth=.62;
      c.beginPath();c.moveTo(p.x,p.z);c.lineTo(q.x*.42+sites[i]!.x*.58,q.z*.42+sites[i]!.z*.58);c.stroke();
    }
    // Curbed plots with a narrow walking loop around each garden.
    for(const [w,col] of [[11,"#c2bda5"],[9.7,"#889451"],[6.9,"#ded4bd"],[5.22,"#98948c"]] as const) {
      trace(poly);c.lineWidth=w;c.strokeStyle=col;c.stroke();
    }
    c.restore();
  }
  for(const [w,col] of [[4.82,"#f5e7cd"],[4.5,"#67686c"],[3.89,"#797a7c"],[.105,"#efe4be"]] as const) {
    c.lineWidth=w;c.strokeStyle=col;
    if(w<1)c.setLineDash([.92,.79]);
    for(const {poly} of lots){trace(poly);c.stroke();}
  }
  c.setLineDash([]);
  for(const {p,poly,i} of lots){
    if(i===36||i===37||p.x>coast(p.z)+9)continue;
    for(let j=0;j<poly.length;j++) {
      const a=poly[j]!,b=poly[(j+1)%poly.length]!,len=distance(a,b);
      if(len<5)continue;
      const dx=(b.x-a.x)/len,dz=(b.z-a.z)/len;
      const angle=-Math.atan2(dz,dx);
      for(let t=2;t<len-1;t+=1.2+r()*1.7) {
        const inset=3.64+r()*.84;
        const x=a.x+dx*t-dz*inset,z=a.z+dz*t+dx*inset;
        if(!(Math.abs(x+4)<10 && z<-17 && z>-101)&&x<coast(z)-7&&Math.abs(x)<185&&Math.abs(z)<150&&distance(p,{x,z})>(i===0?15.2:12.5)) {
          if(r()<.78)k.tree(x,z,1.18+r()*3.35,r()<.12);
          if(r()<.59)for(let n=0;n<4;n++)k.tree(x+r()*1.9-.95,z+r()*1.9-.95,.4+r()*1.32);
        }
      }
      if(a.x>b.x || len<8)continue;
      // Even spacing along each shared street edge, without changing the
      // seeded tree and car placement stream.
      const stops=Math.max(1,Math.round(len/8));
      for(let j=0;j<stops;j++){
        const t=(j+.5)*len/stops;
        const x=a.x+dx*t-dz*2.48,z=a.z+dz*t+dx*2.48;
        if(x>coast(z)-6 || Math.abs(x)>180 || Math.abs(z)>149 ||
          (Math.abs(x+4)<10 && z<-17 && z>-101))continue;
        lamps.push(new T.Vector3(x,1.53,z));
        k.box(x,.76,z,.073,1.52,.073,0x403b34);
      }
      c.save();c.translate(a.x,a.z);c.rotate(-angle);
      c.fillStyle="#fff4d0";
      if(len>12)for(let j=0;j<9;j++){
        c.fillRect(3.25,-1.96+.46*j,.77,.23);
        c.fillRect(len-4,-1.96+.46*j,.77,.23);
      }
      c.restore();
      for(let t=5;t<len-3;t+=3+r()*5) {
        const lane=r()<.5?-1:1;
        const x=a.x+dx*t-dz*lane,z=a.z+dz*t+dx*lane;
        if((Math.abs(x+4)<10&&z<-17&&z>-101)||x>coast(z)-5 || Math.abs(x)>180||Math.abs(z)>149)continue;
        const color=[0x363d44,ivory,0xb53c28,0xded8cc,0xbebdb1,0x637079,0x203042][Math.floor(r()*7)]!;
        k.shadow(x,z,1.66,.9,.67,angle);
        k.box(x,.26,z,1.25,.32,.56,color,angle);
        k.box(x,.5,z,.73,.2,.53,glass,angle);
        k.box(x,.63,z,.52,.08,.52,color,angle);
      }
    }
    if(i<campuses.length||p.x>coast(p.z)-19||Math.abs(p.x)>215||Math.abs(p.z)>201)continue;
    if(i%5===0||i%9===0){
      for(let f=0;f<36;f++) {
        const a=r()*tau,d=r()*10;
        const x=p.x+d*Math.sin(a),z=p.z+d*Math.cos(a);
        if(i%9===0)k.add("stone",x,.21,z,3+r()*5,(12-d)*(.5+r()*.9),4+r()*5,0x999486,r()*tau,r());
        else k.tree(x,z,2+r()*3);
      }
      continue;
    }
    for(let n=-1;n<=1;n+=2) {
      const w=5+4*r(),d=7+r()*6,h=2.9+r()*(i%3===1?17:6);
      const x=p.x+n*5.24,z=p.z+n*2.58,a=(i%6-3)*.16;
      k.shadow(x,z,w+1,d+1,.8,a);
      k.add(i%3?"tower":"hall",x,h/2,z,w,h,d,0xb8b6a9,a);
      k.box(x,h,z,w+.17,.18,d+.17,0xe3ddcd,a);
      k.box(x,h+.32,z,w*.61,.5,d*.59,0x898a87,a);
      k.box(x,h+.64,z,w*.27,.28,d*.38,ivory,a);
    }
  }
  parks(k);
  campuses.forEach((site,i)=>buildCampus(k,site,i));
}

function parks(k:Kit) {
  const r=k.random,c=k.ground;
  const center=(z:number)=>-4+3.3*Math.sin(z*.154);
  const width=(z:number)=>3.7+6.5*Math.exp(-Math.pow((z+34)/7,2))+4.1*Math.exp(-Math.pow((z+74)/9,2));
  const bank=(z:number,s:number)=>center(z)+s*width(z);
  c.save();
  c.beginPath();
  for(let z=-99;z<=-18;z+=.5)c.lineTo(bank(z,-1),z);
  for(let z=-18;z>=-99;z-=.5)c.lineTo(bank(z,1),z);
  c.closePath();
  for(const [w,col] of [[6,"#668037"],[3.5,"#decba6"],[2,"#586b38"],[.75,"#354933"]] as const) {
    c.lineWidth=w;c.strokeStyle=col;c.stroke();
  }
  c.fillStyle="#336266";c.fill();c.clip();
  for(let z=-100;z<-17;z+=.14){
    const grad=c.createLinearGradient(bank(z,-1),0,bank(z,1),0);
    grad.addColorStop(0,"#1b3935");grad.addColorStop(.43,"#397476");grad.addColorStop(.76,"#498683");grad.addColorStop(1,"#254a42");
    c.fillStyle=grad;c.fillRect(-18,z,35,.3);
    c.fillStyle="#b5e1d6";c.globalAlpha=.25;
    c.fillRect(center(z)+(r()-.5)*width(z),z,r()*.96,.12);c.globalAlpha=1;
  }
  c.restore();
  for(let z=-95;z<-20;z+=1.5){
    for(const s of [-1,1]){
      const x=bank(z,s)+s*(2.3+r()*2);
      if(x>-16 && x<14 && Math.abs(z+56)>3.1&&Math.abs(z+25)>2.1)k.tree(x,z,1.5+r()*2.56);
    }
  }
  for(const z of [-56,-25,-87]) {
    const x=center(z),w=width(z)*2+5;
    k.box(x,.47,z,w,.63,3.83,ivory);
    k.box(x,.812,z,w,.06,3.44,0x696b70);
    for(const s of [-1,1]){
      k.box(x,1.1,z+s*1.86,w,.11,.14,ivory);
      for(let j=0;j<14;j++) k.box(x+w*(j/14-.49),.95,z+s*1.86,.1,.47,.1,ivory);
    }
  }
  // A cluster on the eastern bank gives the promenade a tall skyline.
  for(let i=0;i<3;i++){
    const x=[6.3,10.9,9][i]!,z=[-65,-61,-70][i]!,h=[20,14,25][i]!;
    k.shadow(x,z,7,9);
    k.add("tower",x,h/2,z,4.3,h,5.2,0x6c8491);
    k.box(x,h+.02,z,4.67,.34,5.6,ivory);
    k.box(x,h+.34,z,3.91,.41,4.6,0x566574);
    for(let j=0;j<7;j++) k.box(x-2.1+j*.7,h/2,z+2.63,.104,h,.23,0xb5c2c3);
  }
  for(let i=0;i<75;i++){
    const t=tau*i/75,x=9.8+4.5*Math.sin(t),z=-42+7.4*Math.cos(t);
    const h=2.4+Math.sin(t*2);
    k.box(x,h/2,z,.74,h,2.56,0xd5d5c7,t);
    k.box(x,h,z,.75,.13,2.8,0x688e81,t);
  }
  // Wooded rock outcrops and paths behind the sports grounds.
  for(let j=0;j<144;j++) {
    const x=-83+r()*60,z=-105+Math.sin(x*.08)*9+r()*12;
    if(campuses.some(s=>distance({x,z},s)<14))continue;
    const w=2+r()*5;
    k.add("stone",x,1.3,z,w,w*(.72+r()*2),w*.9,0x887e6b,r()*tau,r()*.6);
    k.tree(x+1,z+3,2.8+r()*3.2);
  }
}

// The surf follows the same analytical coastline as the promenade.
// Its frequency is in world metres, independent of camera zoom.
function shore(k:Kit,scene:T.Scene,night:{value:number},gold:{value:number}){
  const c=k.ground,r=k.random;
  c.lineJoin="round";
  c.beginPath();
  for(let z=-260;z<=260;z+=.5)c.lineTo(coast(z),z);
  c.lineTo(470,260);c.lineTo(470,-260);c.closePath();
  for(const [width,col] of [[18,"#d5c7ac"],[16,"#807d7a"],[12,"#d7ceba"],[10,"#e9cfab"]] as const) {
    c.strokeStyle=col;c.lineWidth=width;c.stroke();
  }
  c.fillStyle="#edd6b5";c.fill();
  for(let z=-167;z<165;z+=1.8+r()*2.85){
    const x=coast(z)-8-r()*2;
    k.tree(x,z,1.9+r()*2.3,true);
    if(r()<.34)k.add("cone",x+7,.6,z,1.24,.41,1.24,r()<.4?0xe7914e:ivory);
  }
  for(const z of [-78,-12,52]) {
    const x=coast(z);
    k.box(x+6,.39,z,25,.33,1.54,0x9e8264);
    k.box(x+18,.39,z,3,.33,7,0xa58062);
    for(let i=0;i<11;i++) k.box(x+1+i*1.43,.54,z-.73,.14,.93,.14,ivory);
    for(let n=0;n<4;n++) {
      const tx=x+21+r()*12,tz=z+r()*13-6;
      k.add("dome",tx,.25,tz,1.54,.82,3.94,ivory,.27);
      k.box(tx,.53,tz,1.07,.4,2.66,glass,.27);
      k.box(tx,2.5,tz,.044,4.4,.044,0xe6e5d6);
    }
  }
  const water=new T.ShaderMaterial({
    uniforms:{night,gold},
    vertexShader:`
      varying vec2 p;
      void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}
    `,
    fragmentShader:`
      uniform float night,gold;
      varying vec2 p;
      float hash(vec2 p){vec3 f=fract(p.xyx*.1031);f+=dot(f,f.yzx+33.33);return fract((f.x+f.y)*f.z);}
      float n(vec2 p){vec2 i=floor(p),a=fract(p);a=a*a*(3.-2.*a);
        return mix(mix(hash(i),hash(i+vec2(1,0)),a.x),mix(hash(i+vec2(0,1)),hash(i+1.),a.x),a.y);}
      void main(){
        float t=0.,z=p.y;
        float d=(p.x-121.-z*.81-5.*sin(z*.069)-3.*sin(z*.13))*.74;
        float low=n(p*.064)+.4*n(p*.19)+.15*n(p*.55);
        float ripple=n(p*vec2(1.2,4.)+t*.72)+n(p*vec2(2.,7.)-t*.46);
        d+=low*1.47+.16*ripple+.34*sin(t*3.+p.y*.51);
        if(d<0.)discard;
        vec3 col=mix(vec3(.14,.42,.42),vec3(.036,.15,.27),smoothstep(0.,41.,d+6.*low));
        col+=.045*low+.028*(ripple-1.);
        col+=.29*pow(max(0.,ripple*.54),9.);
        float line=sin(d*2.38+t*5.+.54*ripple);
        col=mix(col,vec3(.87,.96,.95),clamp((1.-smoothstep(0.,1.13,d))*.75+
          smoothstep(.67,1.,line)*ripple*.58*exp(-d*.24),0.,1.));
        // Break the reflected sky into bands along the wave crests.
        float axis=p.x-p.y*.42-112.+ripple*7.;
        float streak=180./(180.+axis*axis);
        col*=mix(vec3(1.),vec3(.035,.081,.16),night);
        col=mix(col,col*vec3(1.3,.67,.39)+vec3(.12,.044,.015),gold);
        col+=(gold*vec3(1.,.54,.16)+night*vec3(.14,.25,.46))*streak*pow(ripple*.57,4.);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }
    `,
  });
  const sea=new T.Mesh(new T.PlaneGeometry(1250,1250),water);
  sea.rotation.x=-Math.PI/2;sea.position.y=.052;scene.add(sea);
}

export function makeLand(scene:T.Scene,night:{value:number},gold:{value:number}){
  const lamps:T.Vector3[]=[];
  const k=new Kit(),c=k.ground;
  drawLots(k,lamps);
  shore(k,scene,night,gold);
  // Permanent contact shadows, gravel and grass variation are baked once.
  const im=c.getImageData(0,0,4096,4096);
  let seed=728184;
  for(let i=0;i<im.data.length;i+=4) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const a=(seed>>>24)/255-.5;
    const green=im.data[i+1]!>im.data[i]!;
    const grain=a*(green?50:24);
    for(let j=0;j<3;j++)im.data[i+j]=im.data[i+j]!+grain;
  }
  c.putImageData(im,0,0);
  const plane=new T.Mesh(new T.PlaneGeometry(size,size),new T.MeshLambertMaterial({map:paint(c)}));
  plane.rotation.x=-Math.PI/2;plane.receiveShadow=true;scene.add(plane);
  k.build(scene,night);
  // Bake overlapping amber pools once in ground UV space. All street
  // fixtures share one geometry and one draw call.
  const bake=document.createElement("canvas");
  bake.width=bake.height=2048;
  const ctx=bake.getContext("2d")!;
  ctx.fillStyle="black";ctx.fillRect(0,0,2048,2048);
  ctx.translate(1024,1024);ctx.scale(2048/size,2048/size);
  ctx.globalCompositeOperation="lighter";
  const bulbs=new T.InstancedMesh(new T.SphereGeometry(.16,8,6),
    new T.MeshBasicMaterial({color:0xffce78}),lamps.length);
  const matrix=new T.Matrix4();
  lamps.forEach((position,i)=>{
    bulbs.setMatrixAt(i,matrix.makeTranslation(position.x,position.y,position.z));
    const {x,z}=position;
    const g=ctx.createRadialGradient(x,z,0,x,z,4.8);
    g.addColorStop(0,"#ffcb7a");g.addColorStop(.38,"#a86630");g.addColorStop(1,"black");
    ctx.fillStyle=g;ctx.fillRect(x-5,z-5,10,10);
  });
  scene.add(bulbs);
  plane.material.emissiveMap=paint(ctx);
  plane.material.emissive.set(0xffffff);
  return (strength:number)=>{
    bulbs.visible=strength>.01;
    bulbs.material.color.set(0xffd88b).multiplyScalar(strength*1.65);
    plane.material.emissiveIntensity=strength*.52;
  };
}
