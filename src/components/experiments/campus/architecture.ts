import { Kit, tau, rad, ivory, glass, roof, tile, gold } from "./kit";
import type { Campus } from "./sites";

const sandstone=0xd7b88d, red=0xb56648, limestone=0xe9daca, slate=0x455361, patina=0x298b87;

// Campus-local coordinates. The façade faces +Z, with the tower and rear
// wings to the north. Each block gets a service roof, cornice and footings.
export function buildCampus(k: Kit, site: Campus, index:number) {
  const r=k.random;
  const b=k.box.bind(k), disc=k.round.bind(k);
  const c=k.ground, id=site.id;
  const level=index===0?1.19:1;
  k.locate(site.x,site.z,site.yaw*rad,level);
  c.save();c.translate(site.x,site.z);c.rotate(-site.yaw*rad);c.scale(level,level);
  c.fillStyle="#c7bda9";c.fillRect(-10,-7,20,13);
  c.fillRect(-1.55,5,3.1,8);
  for(const side of [-1,1]) {
    c.fillStyle="#828b46";c.fillRect(side*5-3,6,6,4.3);
    if(index%2===0 && !["cae","mce","fast-mux","air-mux","ceme","pnec","bahria-h11"].includes(id))for(let j=0;j<6;j++)b(side*(2.4+j*.92),.19,10,.92,.39,.44,0x3c5422);
    for(let j=0;j<6;j++)k.tree(side*(10.7+r()),j*3.4-8.9,1.5+r()*2.5,j%3===0);
    if(!["cae","kamra","mce","fast-mux","air-mux","ceme","pnec","bahria-h11"].includes(id))for(let j=0;j<3;j++)k.tree(side*(3.4+j*2.35),8.78,1.6+r(),index%2===0);
  }
  function hall(x:number,z:number,w:number,h:number,d:number,color:number,a=0,modern=false) {
    k.shadow(x,z,w+2,d+2,.87,a);
    k.add(modern?"tower":"hall",x,h/2,z,w,h,d,color,a);
    b(x,.21,z,w+.35,.42,d+.35,slate,a);
    b(x,h+.025,z,w+.36,.17,d+.36,modern?ivory:color,a);
    b(x,h+.14,z,w-.31,.11,d-.31,modern?slate:roof,a);
    const n=Math.floor(w/3);
    for(let j=0;j<n;j++) {
      const dx=(r()-.5)*(w-1.9),dz=(r()-.5)*(d-1.6);
      const x1=x+dx*Math.cos(a)+dz*Math.sin(a),z1=z-dx*Math.sin(a)+dz*Math.cos(a);
      b(x1,h+.33,z1,1.3,.29,.75,0x868982,a);
      b(x1,h+.49,z1,1.22,.09,.71,0xe4dfcc,a);
      b(x1,h+.55,z1,.45,.04,.48,slate,a);
    }
    if(modern)for(let i=1.2;i<h;i+=1.2)b(x,i,z,w+.18,.1,d+.18,limestone,a);
  }
  function mast(x:number,z:number,h:number) {
    k.add("pillar",x,h/2,z,.063,h,.063,ivory);
    b(x+.55,h-.36,z,1.1,.69,.04,0x095236);
    b(x+.1,h-.36,z,.22,.69,.045,ivory);
    k.add("dome",x+.62,h-.36,z+.02,.37,.37,.035,ivory);
    k.add("dome",x+.68,h-.32,z+.045,.32,.32,.03,0x095236);
  }
  function dome(x:number,y:number,z:number,d:number,color:number) {
    disc(x,y+.22,z,d,.45,d,limestone);
    k.add("dome",x,y+.39,z,d,d*.77,d,color);
    for(let j=0;j<12;j++){
      const a=tau*j/12;
      k.add("dome",x+.02*Math.sin(a),y+.41,z+.02*Math.cos(a),d+.015,d*.77,.055,ivory,a);
    }
    k.add("cone",x,y+d*.42+.66,z,.24,1.34,.24,gold);
  }
  function drive(steps:number,width:number,z:number) {
    for(let i=0;i<steps;i++)b(0,(steps-i)*.075,z+i*.31,width+i*.18,(steps-i)*.15,.33,limestone);
  }
  function clock(h:number,style:number) {
    const w=style===0?3:3.65;
    b(0,h*.48,0,w,h*.96,w,style?red:sandstone);
    for(let a=0;a<4;a++) {
      const t=a*Math.PI*.5, sx=Math.sin(t),sz=Math.cos(t);
      b(sx*(w*.5+.03),h*.34,sz*(w*.5+.03),w*.38,h*.61,.16,slate,t);
      b(sx*(w*.5+.16),h-1.8,sz*(w*.5+.16),w*.91,2.8,.38,style?tile:slate,t);
      k.sign("clock",sx*(w*.5+.36),h-1.8,sz*(w*.5+.36),2.28,2.28,t);
      for(const edge of [-1,1]) {
        b(sx*(w*.5+.14)+edge*sz*(w*.44),h*.49,sz*(w*.5+.14)-sx*edge*(w*.44),.25,h,.23,ivory,t);
      }
    }
    for(const y of [h-3.31,h-.3,h])b(0,y,0,w+.7,.24,w+.7,limestone);
    if(style===1)k.add("spire",0,h+3,0,w+.6,6,w+.6,slate);
    if(style===2)dome(0,h,0,w,ivory);
    if(!style) {
      b(0,h+.34,0,w,.62,w,tile);
      b(0,h+.75,0,w+.28,.2,w+.28,sandstone);
      mast(0,0,h+3);
    }
  }
  function portico(w:number,h:number,z:number,color:number,pediment:boolean) {
    b(0,h*.48,z-1,w,h*.96,1,glass);
    b(0,h,z,w+.62,.43,2.8,color);
    for(let j=0;j<6;j++) {
      const x=w*(j-2.5)/5.7;
      k.add("pillar",x,h/2,z+.81,.44,h,.44,ivory);
      b(x,h-.42,z+.81,.58,.28,.61,ivory);
      b(x,.57,z+.81,.62,1.14,.66,limestone);
    }
    if(pediment)k.add("spire",0,h+1,z,w+1.1,1.62,3.3,tile);
    drive(5,w+.65,z+1.15);
    b(0,h-.1,z+1.47,w,.98,.16,0x394754);
    k.sign(site.school.toUpperCase(),0,h-.05,z+1.57,w*.83,.83);
  }
  function ring(x:number,z:number,w:number,h:number,color:number,inner=.61) {
    k.shadow(x,z,w+1,w+1,.68);
    k.add("drum",x,h/2,z,w,h,w,color);
    disc(x,h,z,w+.42,.24,w+.42,color);
    disc(x,h+.14,z,w*inner,.1,w*inner,slate);
    k.add("dome",x,h+.18,z,w*inner*.8,1.36,w*inner*.8,0x57989e);
    for(let i=1;i<h;i+=1.23)disc(x,i,z,w+.15,.14,w+.15,ivory);
  }
  if(id==="fast-isb"){
    hall(0,-5.48,18.2,5.65,3.7,sandstone);
    for(const side of [-1,1]){
      hall(side*7.85,-.55,3.78,4.86,9,sandstone);
      hall(side*5,2.9,5.5,4.86,2.76,sandstone);
      for(let j=0;j<6;j++)b(side*(2.7+j*1.29),2.56,4.32,.26,5.14,.42,ivory);
      b(side*7.75,5.15,-.93,2.94,.11,5.1,0x345471);
      for(let j=0;j<6;j++)b(side*7.75,5.24,-3.43+j,.025+2.95,.05,.05,0x93b1bf);
    }
    for(let i=0;i<11;i++)k.add("pillar",i*1.48-7.4,2.95,-3.37,.32,5.9,.32,ivory);
    b(0,3.24,3.22,5.78,6.48,3.51,0xe5c899);
    b(0,2.68,5,3.59,5.4,.18,glass);
    for(const s of [-1,1])b(s*1.96,3.09,5.1,.4,6.2,.52,ivory);
    for(let i=1;i<6;i++)b(0,i*.78,5.13,3.2,.055,.1,0x7aa7ab);
    b(0,5.83,5.17,4.47,1.23,.2,0x105443);
    k.sign("FAST",0,5.83,5.29,3.98,1.09);
    k.sign("NUCES",0,4.84,-3.12,5.15,1.33);
    drive(5,4.8,5.2);
    dome(0,6.45,3.15,4.3,0x139479);
    disc(0,.14,8.9,4.72,.28,4.72,ivory);
    disc(0,.28,8.9,4.34,.12,4.34,0x427238);
    mast(0,8.9,4.4);
    c.fillStyle="#849444";c.fillRect(-5.7,-2.83,11.4,4);
  } else if(id==="mce"||id==="air-mux"||id==="fast-mux"){
    // Track, athletics pavilion and floodlit grandstands.
    const grass=id==="fast-mux"?"#64915d":"#759849";
    c.fillStyle="#af5e40";c.beginPath();c.roundRect(-11,-1,22,13,6.5);c.fill();
    c.lineWidth=.083;
    for(let i=0;i<6;i++){
      const inset=i*.32;
      c.strokeStyle="#f9e7d3";c.beginPath();
      c.roundRect(-11+inset,-1+inset,22-inset*2,13-inset*2,6.5-inset);c.stroke();
    }
    c.fillStyle=grass;c.beginPath();c.roundRect(-9.33,.67,18.66,9.66,4.83);c.fill();
    c.strokeRect(-6,2,12,7);c.beginPath();c.arc(0,5.5,1.3,0,tau);c.stroke();
    c.beginPath();c.moveTo(0,2);c.lineTo(0,9);c.stroke();
    hall(0,-4.7,17,4.9,5.5,id==="mce"?red:limestone,0,true);
    b(0,5,-1,19,.33,4,ivory,0,0,-.18);
    k.sign(site.school.toUpperCase(),0,3.2,-1.86,5.37,1.32);
    for(const s of [-1,1]){
      for(const z of [-1.4,11.5]){
        k.add("pillar",10*s,3.2,z,.12,6.4,.12,slate);
        b(10*s,6.36,z,1.45,.7,.27,ivory,-.73*s);
      }
    }
  } else if(id==="cae"||id==="kamra"){
    const tall=id==="kamra";
    hall(0,-4,17,tall?7:4.8,6.56,tall?limestone:red,0,true);
    hall(-7,.95,4,7,6.2,limestone);
    k.add("pillar",7,4,1,2.41,8,2.41,limestone);
    disc(7,8,1,4,1.62,4,glass);disc(7,9,1,4.3,.38,4.3,ivory);
    mast(7,1,12);
    const z=5;
    disc(0,.11,z,8,.22,8,slate);disc(0,.24,z,7.53,.16,7.53,0x9eaaac);
    k.add("pillar",0,1.53,z,1.2,3,1.2,slate);
    k.add("dome",0,3.5,z,1.18,1.15,10,ivory,0,0,-.22);
    k.add("dome",0,4.56,z+2.47,.89,.74,2.45,glass,0,0,-.22);
    for(const s of [-1,1]){
      b(2.35*s,3.46,z-.91,5.4,.18,1.95,ivory,.48*s);
      b(s,2.88,z-3.75,2.42,.14,1.12,ivory,s*.39);
      b(s*4.4,3.46,z-1.96,.42,.27,1.91,0x1c6354,.48*s);
    }
    b(0,3.57,z-3.93,.19,2.28,1.54,patina,0,0,-.4);
    k.sign(site.school.toUpperCase(),-7,5.44,4.15,3.82,.95);
  } else if(id==="fast-khi"||id==="air-khi"||id==="bahria-hs"){
    const col=id==="fast-khi"?sandstone:ivory;
    for(let j=0;j<3;j++){
      const x=-6+j*6,h=[7,11,5.5][j]!+index%3,z=j===1?-3:0;
      hall(x,z,5.73,h,8,col,0,true);
      for(let f=0;f<5;f++)b(x-2.53+f*1.26,h/2,z+4.2,.22,h+.8,.7,col);
    }
    b(0,4.9,4.5,8,2,.54,id==="fast-khi"?0x256055:slate);
    k.sign(site.school.toUpperCase(),0,4.92,4.82,6.8,1.48);
    drive(6,5,5.1);
  } else if(id==="ceme"||id==="pnec"||id==="bahria-h11"){
    // Split annulus with a sunken garden and radial façade fins.
    const radius=id==="pnec"?6.6:7.85;
    for(let j=-12;j<=12;j++) {
      const a=j*tau/28;
      const h=5.8+Math.cos(2*a+index)*1.7;
      const x=radius*Math.sin(a),z=-radius*Math.cos(a);
      k.add("tower",x,h/2,z,2.31,h,4.6,limestone,-a);
      b(x,h,z,2.42,.35,4.92,id==="ceme"?0xa64432:ivory,-a);
      for(let y=1;y<h;y+=1.1)b(x,y,z,2.4,.13,4.77,limestone,-a);
    }
    disc(0,.18,0,8,.36,8,limestone);disc(0,.38,0,7.3,.08,7.3,patina);
    b(0,4.66,8.56,6.3,1.48,2.52,slate);k.sign(site.school,0,4.66,9.86,5.9,1.2);
  } else if(id==="nbc"||id==="fast-psh"||id==="bahria-lhr"){
    const col=id==="nbc"?0xbd8355:limestone;
    for(let j=-2;j<=2;j++){
      const x=j*4.23,z=Math.sin(j*1.6+index)*2;
      const h=4.6+Math.cos(j*1.26+index)*1.6;
      hall(x,z-2,4.29,h,9,col);
      b(x,h+.27,z-2,4.25,.17,9.1,id==="nbc"?sandstone:tile);
      for(let z1=0;z1<5;z1++)b(x,h+.41,z-5+z1*1.44,3.2,.16,1.21,0x415369,0,0,.12);
    }
    portico(4.6,4.4,5,col,false);mast(4,6,6);
  } else if(id==="air-h11"||id==="mcs"||id==="bahria-khs"){
    const high=id==="air-h11"?16:12;
    hall(-4.1,-1,8.5,6.1,10,limestone,0,true);
    hall(1,-5,9.7,6.1,4.6,limestone,0,true);
    ring(4,.6,8.98,high,id==="air-h11"?0x73919b:sandstone);
    for(let i=0;i<20;i++){
      const a=i*tau/20;
      b(4+4.52*Math.sin(a),high*.5,.6+4.52*Math.cos(a),.115,high+.3,.3,ivory,a);
    }
    b(4,high-.86,5.23,5.78,1.4,.38,slate);
    k.sign(site.school.toUpperCase(),4,high-.86,5.44,5.13,1.12);
    if(id==="mcs")mast(4,.6,22);
  } else if(id==="nust"||id==="lums"){
    const color=red;
    for(let j=-3;j<=3;j++){
      const a=-j*.26;
      hall(-Math.sin(a)*13.2,9.9-Math.cos(a)*13.2,3.86,j===0?6.8:5.23,4.16,color,a);
    }
    if(id==="nust") {
      portico(6.7,6.46,1.43,color,false);
      dome(0,6.9,-1,6.9,slate);
    } else {
      ring(0,1.5,8.2,6.35,color);
      b(0,5.2,5.65,5.48,1.41,.36,slate);
      k.sign(site.school.toUpperCase(),0,5.2,5.86,4.95,1.15);
    }
    mast(-3.5,5,4.55);
  } else if(id==="giki"||id==="gcu"||id==="islamia"){
    const style=id==="giki"?0:id==="gcu"?1:2;
    for(const s of [-1,1]){
      hall(s*5.4,style?-1:-4,8.2,style?4.78:3.44,3.9,red);
      hall(s*9.41,-.51,3.5,5.53,6.01,red);
      if(style) {
        for(let j=0;j<5;j++){
          b(s*(2.68+j*1.22),2.3,1.12,.23,4.6,.8,limestone);
          k.add("spire",s*(2.68+j*1.22),5.52,-1,1.3,1.35,4.4,red);
        }
        if(style===2)dome(s*9.41,5.7,-.35,3.64,ivory);
        else k.add("spire",s*9.41,7,-.51,3.8,3,6.5,slate);
      } else hall(s*7.8,2.9,5,3.5,2.5,red);
    }
    disc(0,.19,0,7.5,.38,7.5,ivory);
    clock(style===0?14:style===1?10:8,style);
    b(0,2.1,2.01,3.56,1,.36,slate); k.sign(site.school,0,2.1,2.22,3,.82);
    drive(4,4,2.7);
  } else if(["air","nit"].includes(id)){
    hall(0,-4,16,5.84,4.32,limestone,0,true);
    for(const s of [-1,1]){
      const a=s*(id==="air"?.42:.67);
      hall(6*s,-.1,8.6,3.8,6,glass,a,true);
      b(5.14*s,5.6,-.7,10.86,.46,8.41,ivory,a,s*(id==="air"?.38:.24));
      for(let j=0;j<5;j++)b(s*(4.21+j*.96),3.1+j*.23,4-j*.44,.18,6+j*.46,.33,limestone,a);
    }
    k.add("spire",0,3.23,1.32,8.2,5.39,6.79,glass);
    drive(9,10,4);
    b(0,2.4,4.55,5.6,1.28,.22,slate);k.sign(site.school.toUpperCase(),0,2.4,4.68,5,1);
  } else if(["bahria","punjab","nipcons"].includes(id)){
    const warm=site.school==="Bahria"?0xffd9af:0xcb9a76;
    hall(0,-2,19.22,5.63,5.5,warm);
    for(const s of [-1,1]){
      hall(s*8.6,1,4.43,5,6.12,warm);
      k.add("spire",s*8.6,5.86,1,4.77,1.37,6.47,tile);
      b(s*5.35,5.84,-2,4.84,.35,5.85,tile);
    }
    portico(7.46,6.12,2.5,warm,true);
    mast(0,-1,9.5);
  } else if(["fast-city","bahria-khi"].includes(id)){
    const h=10+index%6;
    hall(0,-1,16,3.5,8,limestone,0,true);
    for(const s of [-1,1]){
      const top=s>0?h:h*.7;
      const x=s*4.1,z=s*1.5-1;
      hall(x,z,6,top,6.8,roof,.21*s,true);
      for(let j=0;j<6;j++)b(x-2.66+j*1.11,top/2,z+3.58, .19,top+.9,1.42,ivory);
    }
    b(4.1,h-.61,4.91,6,1.62,.24,slate);
    k.sign(site.school.toUpperCase(),4.1,h-.6,5.06,5.63,1.46);
    drive(4,6.9,4.4);
  } else if(["ipp","kharian","fast-fsd"].includes(id)){
    const w=9+(index%4);
    ring(-3,0,w,6+index%4,site.school==="Bahria"?limestone:red);
    ring(5,-4,7.4,4.39,ivory);
    hall(5,2.74,5,5,5.39,sandstone,.56,true);
    portico(4.83,4,4.5,limestone,false);
  } else {
    const col=site.school==="FAST"?sandstone:id==="aku"?red:limestone;
    const h=4.63+index%4;
    hall(0,-4.26,18.59,h,4.3,col);
    for(const s of [-1,1]){
      hall(s*7.6,0,4.75,h-1,10.4,col);
      hall(s*4.62,4.4,5.89,h-1.2,2.56,col);
      for(let j=0;j<5;j++)b(s*(2+j*1.8),(h-1)/2,5.72,.27,h-1,.43,ivory);
    }
    if(id==="aku"){
      b(0,3.6,4.3,9,1.34,2.2,patina);
      for(let j=-4;j<=4;j++)b(j,3.6,5.44,.16,1.44,.24,ivory);
    }else if(site.school==="FAST")dome(0,h+.13,-4,3.23,patina);
    k.sign(site.school.toUpperCase(),0,h-.97,-2.04,5.37,1.2);
    drive(3,3,5.17);
    mast(3,6.5,5.24);
  }
  c.restore();k.locate(0,0);
}
