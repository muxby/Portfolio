import * as T from "three";
import { randomStream } from "./sites";

export const tau = 2 * Math.PI;
export const rad = Math.PI / 180;
export const size = 520;
export const ivory = 0xfff2d9;
export const roof = 0xb7b5aa;
export const glass = 0x354e5b;
export const gold = 0xc48b4a;
export const tile = 0x97442e;

export function sheet(width: number, height = width) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext("2d")!;
}

export function paint(ctx: CanvasRenderingContext2D) {
  const texture = new T.CanvasTexture(ctx.canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

// One draw per primitive family. Façade coordinates use physical dimensions
// so window bays, floor heights and stone joints survive changes of scale.
function finish(kind: string, night: {value:number}) {
  const m = new T.MeshLambertMaterial({ color: 0xffffff });
  const wall = kind === "hall" || kind === "tower" || kind === "drum";
  const leaves = kind === "leaf" || kind === "shrub";
  m.customProgramCacheKey = () => "atlas-" + kind;
  m.onBeforeCompile = s => {
    s.uniforms["atlasNight"] = night;
    const header = "varying vec3 vSize,vObj,vAxis,vWorld;\n";
    s.vertexShader = header + s.vertexShader.replace("#include <begin_vertex>", `
      #include <begin_vertex>
      vSize=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vObj=position; vAxis=normal;
      vWorld=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
    `);
    s.fragmentShader = header + `
      uniform float atlasNight;
      float grain(vec2 v) {
        vec3 p=fract(vec3(v.xyx)*vec3(.1031,.103,.0973));
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
    ` + s.fragmentShader.replace("#include <color_fragment>", `
      #include <color_fragment>
      float altitude=vWorld.y;
      vec2 k=vWorld.xz+vWorld.y*vec2(.38,1.74);
      float dust=grain(floor(k*14.));
      diffuseColor.rgb*=mix(.60,1.,smoothstep(-.1,1.6,altitude))*(.91+.18*dust);
      ${leaves ? `
        // Break the canopy edge into clusters locked to world coordinates.
        float cluster=grain(floor(k*5.));
        float speckle=grain(floor(k*19.));
        float rim=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));
        if(cluster*.56+speckle*.44 < .12+.48*rim*rim)discard;
        diffuseColor.rgb*=mix(.34,1.46,vObj.y+.48)*(.38+.91*cluster+.44*speckle);
      ` : ""}
      ${wall ? `
        if(abs(vAxis.y)<.55){
          float width=abs(vAxis.x)>.5?vSize.z:vSize.x;
          float along=(abs(vAxis.x)>.5?vObj.z:vObj.x)+.5;
          ${kind === "drum" ? "width=vSize.x*3.14159; along=atan(vObj.x,vObj.z)/6.28318+.5;" : ""}
          vec2 cells=vec2(max(1.,floor(width/.94+.5)),max(1.,floor(vSize.y/1.16+.5)));
          vec2 uv=vec2(along,vObj.y+.5)*cells;
          vec2 f=fract(uv);
          float shade=grain(floor(uv)+floor(vWorld.xz*.02));
          vec3 sky=mix(vec3(.012,.028,.043),vec3(.18,.29,.35),f.y*.66+shade*.32);
          sky*=.42+.53*shade+.22*sin(k.x*.28+k.y*.42);
          if(shade>.89) sky=vec3(.45,.36,.24)*(.58+.42*dust);
          sky*=.44+.56*smoothstep(.01,.19,1.-f.y);
          float edge=min(f.x,1.-f.x);
          float pane=smoothstep(.0,.026,edge-${kind==="tower"?".034":".19"})*smoothstep(.0,.02,min(f.y-${kind==="tower"?".12":".27"},.89-f.y));
          diffuseColor.rgb*=.72+.28*step(.08,f.y);
          if(f.y>.89)diffuseColor.rgb*=.55;
          sky*=.66+.34*smoothstep(.012,.026,abs(f.x-.5));
          // Stable occupancy per window. Leave the mullions and blinds dark.
          float occupied=smoothstep(.57,.63,shade);
          vec3 lamp=mix(vec3(1.,.42,.12),vec3(.71,.84,1.),step(.927,shade));
          totalEmissiveRadiance+=atlasNight*lamp*occupied*pane*
            (.38+.53*f.y)*(.48+.52*smoothstep(.01,.04,abs(f.x-.5)));
          diffuseColor.rgb=mix(diffuseColor.rgb,sky,pane);
          diffuseColor.rgb*=.52+.48*smoothstep(0.,.65,(.5-vObj.y)*vSize.y);
        } else {
          vec2 cap=(.5-abs(vObj.xz))*vSize.xz;
          float rim=min(cap.x,cap.y);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.47,.45,.42),.72);
          diffuseColor.rgb*=(.52+.48*smoothstep(.0,.45,rim))*(.90+.1*step(.06,fract(k.x*.77)));
        }
      ` : ""}
    `);
  };
  return m;
}

type Piece = { matrix: T.Matrix4; color: T.Color };
type Kind = "box" | "hall" | "tower" | "drum" | "pillar" | "cone" | "spire" | "dome" | "leaf" | "stone" | "disc" | "shrub";
export class Kit {
  parts = new Map<Kind, Piece[]>();
  random = randomStream(24361);
  ground = sheet(4096);
  signs = sheet(2048, 1024);
  labelCount = 0;
  positions: number[] = [];
  uv: number[] = [];
  frame = new T.Matrix4();
  anchor = new T.Object3D();
  temp = new T.Object3D();
  constructor() {
    const c = this.ground;
    c.translate(2048,2048);
    c.scale(4096/size,4096/size);
  }
  locate(x: number,z: number,angle = 0,scale = 1) {
    const a = this.anchor;
    a.rotation.y=angle;
    a.position.set(x,0,z);
    a.scale.setScalar(scale);
    a.updateMatrix();
    this.frame.copy(a.matrix);
  }
  add(kind: Kind,x:number,y:number,z:number,w:number,h:number,d:number,color:number,yaw=0,tilt=0,pitch=0) {
    const t=this.temp;
    t.position.set(x,y,z);
    t.rotation.set(pitch,yaw,tilt,"YXZ");
    t.scale.set(w,h,d);
    t.updateMatrix();
    if(!this.parts.has(kind)) this.parts.set(kind,[]);
    this.parts.get(kind)!.push({matrix:new T.Matrix4().multiplyMatrices(this.frame,t.matrix),color:new T.Color(color)});
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,color:number,yaw=0,tilt=0,pitch=0) {
    this.add("box",x,y,z,w,h,d,color,yaw,tilt,pitch);
  }
  round(x:number,y:number,z:number,w:number,h:number,d:number,color:number) {
    this.add("disc",x,y,z,w,h,d,color);
  }
  shadow(x:number,z:number,w:number,d:number,alpha=.55,angle=0) {
    const c=this.ground;
    c.save(); c.translate(x,z);c.rotate(-angle);
    c.scale(w,d);
    const g=c.createRadialGradient(0,0,0,0,0,.75);
    g.addColorStop(0,"rgba(13,19,27,"+alpha+")");
    g.addColorStop(.53,"rgba(16,21,30,"+(alpha*.58)+")");g.addColorStop(1,"rgba(16,21,30,0)");
    c.fillStyle=g; c.fillRect(-.75,-.75,1.5,1.5);c.restore();
  }
  tree(x:number,z:number,h=2.6,poplar=false) {
    const r=this.random;
    const c=[0x547338,0x315c40,0x76873a,0x496832,0x27604a,0x8b913f,0x30573b][Math.floor(r()*7)]!;
    const w=h*(poplar?.32:.64+r()*.21);
    this.shadow(x,z,w*1.7,w*1.66,.62);
    this.add("pillar",x,h*.25,z,h*.061,h*.51,h*.061,0x59432b);
    this.add(h<1.95?"shrub":"leaf",x,h*.64,z,w*.87,h*(poplar?.86:.69),w*.88,c,r()*tau);
    if(poplar && h>1.9){
      this.add("shrub",x,h*.89,z,w*.64,h*.52,w*.64,c);
      this.add("shrub",x,h*.47,z,w,.41*h,w,c);
    }
    if(!poplar && h>2.2) {
      for(let i=0;i<3;i++){
        const a=i*tau/3+r();
        const y=h*(.46+r()*.32);
        this.add("shrub",x+Math.cos(a)*w*.33,y,z+Math.sin(a)*w*.33,w*.62,h*.46,w*.56,c,a);
        this.add("pillar",x+Math.cos(a)*w*.14,h*.38,z+Math.sin(a)*w*.14,
          h*.028,h*.38,h*.028,0x654d35,-a,-.76);
      }
    }
  }
  palm(x:number,z:number,h:number) {
    this.shadow(x,z,h*.7,h*.7);
    this.add("pillar",x,h*.46,z,.17,h*.92,.17,0x926445);
    for(let j=0;j<12;j++){
      const a=j*2.4, tilt=.51-(j%4)*.25;
      this.add("shrub",x+Math.cos(a)*h*.19,h*(.9+tilt*.2),z+Math.sin(a)*h*.19,
        h*.51,h*.065,h*.11,j%3===0?0x799537:0x416332,-a,tilt);
    }
  }
  // The signage atlas is shared by every building and clock face.
  sign(text:string,x:number,y:number,z:number,w:number,h:number,angle=0,flat=false) {
    const i=this.labelCount++,c=this.signs;
    const u=(i%8)*256, v=Math.floor(i/8)*64;
    c.save();c.translate(u+128,v+32);
    if(text==="clock") {
      c.scale(4,1);c.fillStyle="#fffae1";c.beginPath();c.arc(0,0,31,0,tau);c.fill();
      c.fillStyle="#131d25";
      for(let j=0;j<12;j++){c.fillRect(-1.4,-28,2.8,5);c.rotate(tau/12);}
      c.rotate(-.9);c.fillRect(-2,-16,4,18);c.rotate(2);c.fillRect(-1.5,-21,3,23);
    } else {
      c.font="900 55px Arial,sans-serif";c.textAlign="center";c.textBaseline="middle";
      c.shadowColor="#0a1523";c.shadowBlur=5;c.shadowOffsetY=3;c.fillStyle="#fffdf2";
      c.fillText(text,0,2,247);
    }
    c.restore();
    for(const [sx,sy] of [[-1,1],[-1,-1],[1,1],[-1,-1],[1,-1],[1,1]] as const){
      const p=new T.Vector3(sx*w/2,flat?0:sy*h/2,flat?-sy*h/2:0);
      p.applyAxisAngle(new T.Vector3(0,1,0),angle).add(new T.Vector3(x,y,z)).applyMatrix4(this.frame);
      this.positions.push(...p.toArray());
      this.uv.push((u+128+sx*127)/2048,1-(v+32-sy*31)/1024);
    }
  }
  build(scene:T.Scene,night:{value:number}) {
    const b=new T.BoxGeometry();
    const tube=new T.CylinderGeometry(.5,.5,1,36);
    const ball=new T.SphereGeometry(.5,22,12);
    const leaf=new T.IcosahedronGeometry(.5,1);
    const a=leaf.getAttribute("position");
    for(let i=0;i<a.count;i++){
      const x=a.getX(i),y=a.getY(i),z=a.getZ(i);
      const f=1+.18*Math.sin(x*41+y*82+z*63);
      a.setXYZ(i,x*f,y*f,z*f);
    }
    leaf.computeVertexNormals();
    const shrub=new T.IcosahedronGeometry(.5,0);
    const points=shrub.getAttribute("position");
    for(let i=0;i<points.count;i++){
      const x=points.getX(i),y=points.getY(i),z=points.getZ(i);
      const f=1+.12*Math.sin(26*x+19*y+44*z);
      points.setXYZ(i,x*f,y*f,z*f);
    }
    shrub.computeVertexNormals();
    const shapes: Record<Kind,T.BufferGeometry> = {
      box:b,hall:b,tower:b,disc:tube,drum:tube,leaf,shrub,dome:ball,
      pillar:new T.CylinderGeometry(.48,.5,1,8),cone:new T.ConeGeometry(.5,1,20),
      spire:new T.ConeGeometry(.707,1,4).rotateY(Math.PI/4),stone:new T.DodecahedronGeometry(.5),
    };
    for(const [kind,all] of this.parts){
      const groups = new Map<number, Piece[]>();
      for(const p of all){
        const m=p.matrix.elements;
        const key=all.length<1800 ? 0 : Math.floor(m[12]/85)*100+Math.floor(m[14]/85);
        if(!groups.has(key))groups.set(key,[]);
        groups.get(key)!.push(p);
      }
      for(const parts of groups.values()){
      const mesh=new T.InstancedMesh(shapes[kind],finish(kind,night),parts.length);
      parts.forEach((p,i)=>{mesh.setMatrixAt(i,p.matrix);mesh.setColorAt(i,p.color);});
      mesh.castShadow=mesh.receiveShadow=true;
      scene.add(mesh);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(this.positions,3));
    g.setAttribute("uv",new T.Float32BufferAttribute(this.uv,2));
    scene.add(new T.Mesh(g,new T.MeshBasicMaterial({map:paint(this.signs),transparent:true,depthWrite:false})));
    this.parts.clear();
  }
}
