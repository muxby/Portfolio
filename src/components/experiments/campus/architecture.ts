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
    for(let j=0;j<6;j++)k.tree(side*(10.7+r()),j*3.4-8.9,1.5+r()*2.5,j%3===0);
    if(!["giki","bahria","air","aku","pnec"].includes(id))for(let j=0;j<3;j++)k.tree(side*(3.4+j*2.35),8.78,1.6+r(),index%2===0);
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
    const w=style===0?2.65:3.65;
    b(0,h*.48,0,w,h*.96,w,style?red:0xd6d6ce);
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
      for(let j=-3;j<=3;j++)for(const side of [-1,1]){
        b(j*.49,h+.36,side*1.53,.29,.68,.25,ivory);
        b(side*1.53,h+.36,j*.49,.25,.68,.29,ivory);
      }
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
  const sides=[-1,1];
  function pool(z:number){
    b(0,.12,z,3.3,.24,2.6,limestone);
    b(0,.25,z,3,.06,2.3,0x377a85);
    for(let i=0;i<3;i++)disc(0,.42+i*.36,z,1.4-i*.42,.14,1.4-i*.42,slate);
    disc(0,.77,z,.21,1,.21,slate);
  }
  function frame(x:number,z:number,w:number,h:number,col:number){
    b(x,h*.49,z-.3,w,h*.98,.15,glass);
    for(const side of sides)b(x+side*w*.47,h/2,z,.17*w,h,.7,col);
    b(x,h,z,w*1.11,.53,.71,col);
  }
  function fins(x:number,z:number,width:number,count:number,h:number,col:number){
    for(let j=0;j<count;j++)b(x+width*(j/(count-1)-.5),h/2,z,.17,h,.37,col);
  }
  function name(z:number,h:number,w=4){
    b(0,h,z,w,.96,.16,slate);
    k.sign(site.school.toUpperCase(),0,h,z+.1,w*.9,.8);
  }
  if(id==="fast-isb"){
    // H-11. Four levels of recessed windows, a stepped stone portal and
    // a low lantern above the court. Keep the fountain axis unobstructed.
    hall(0,-5.7,18.8,4.52,3.4,sandstone);
    for(const s of sides){
      hall(s*8.15,-1.5,3.1,4.52,6.4,sandstone);
      hall(s*6,2.7,7.5,4.84,3.6,0xe6c298);
      b(s*8.23,4.84,-1.31,2.48,.11,4.35,0x395978);
      for(let j=0;j<5;j++)b(s*8.23,4.91,-3.3+j,2.49,.045,.05,0x95b1bf);
      for(let j=0;j<4;j++)b(s*6,j*1.2+.16,4.58,7.6,.11,.22,0xa37c56);
      for(let j=0;j<3;j++)b(s*(2.43+j*3.52),2.48,4.57,.16,4.97,.31,limestone);
      b(s*9.82,2.75,3.98,.25,4.85,.85,glass);
    }
    hall(0,2.51,5.4,5.24,3.83,0xf1d3ab);
    frame(0,4.93,4.05,3.93,0xc79669);
    frame(0,5.24,2.92,3.51,0xeac89f);
    frame(0,5.45,2.14,3.06,0x87644b);
    name(5.61,3.69,2.79);
    drive(4,4.4,5.84);
    disc(0,5.52,2.6,3.3,.52,3.3,0x43676c);
    k.add("dome",0,5.78,2.6,3.45,2.44,3.45,0x226f79);
    for(let j=0;j<16;j++){
      const a=j*tau/16;
      b(1.65*Math.sin(a),5.54,2.6+1.65*Math.cos(a),.09,.58,.09,ivory);
    }
    pool(8.78);
    for(const s of sides)for(let i=0;i<3;i++){
      const z=7.65+i*1.54;
      disc(2.15*s,.56,z,.072,1.12,.072,slate);
      k.add("dome",2.15*s,1.18,z,.35,.35,.35,ivory);
    }
    c.fillStyle="#849444";c.fillRect(-5.7,-3.83,11.4,4.5);
  } else if(id==="nust"){
    for(const s of sides){
      hall(s*5.35,-1.76,5.1,5.23,6.2,red);
      hall(s*8.44,-2.1,3.7,4.78,5.3,red,s*.28);
      fins(s*5.47,1.45,4.32,5,5.36,0x994d37);
      b(s*2.86,2.72,2.2,1.2,5.43,3.13,red);
    }
    hall(0,-2,6.4,5.53,5.44,red);
    disc(0,5.95,1,7.33,2.21,7.33,red);
    disc(0,7.14,1,7.49,.19,7.49,limestone);
    k.add("dome",0,7.23,1,6.78,4.55,6.78,0x536361);
    for(let j=-4;j<=4;j++){
      const a=j*.31;
      b(3.65*Math.sin(a),6,1+3.65*Math.cos(a),.46,.74,.12,glass,a);
    }
    for(const x of [-2.12,-.78,.78,2.12])disc(x,2.47,3.44,.32,4.94,.32,limestone);
    name(4.68,5.35);drive(6,6.3,4.05);mast(-5,5,6);
  } else if(id==="giki"){
    c.fillStyle="#637f43";c.fillRect(-10,-8,20,17);
    c.fillStyle="#bcb1a0";c.fillRect(-2,0,4,12);
    for(const s of sides)for(let j=0;j<6;j++)k.tree(6.8*s,j*3-7,4+j%3,true);
    disc(0,.14,0,6,.28,6,ivory);
    disc(0,.37,0,4.5,.21,4.5,slate);
    clock(16,0);
  } else if(id==="air"){
    hall(0,-3,16,5.72,6.8,limestone);
    b(-2,3.91,.57,12,3.93,1.39,0x203140);
    b(-2,6,.56,12.45,.28,1.63,ivory);
    frame(5.4,1.75,5.7,7.53,limestone);
    k.sign("AIR UNIVERSITY",5.4,7.55,2.13,4.79,.68);
    for(let j=0;j<22;j++){
      const h=1.3+j*.216;
      b(-8+j*.59,h/2,2.55,.6,h,.63,0xdddeda);
    }
    b(-1.8,3.68,2.55,13.94,.19,.82,ivory,0,.35);
    drive(13,16,3);
    k.add("spire",2,2.41,6.3,6.42,3.53,5.4,0x517981,0);
    for(let j=0;j<4;j++){
      const a=j*Math.PI*.5;
      const dx=Math.sin(a),dz=Math.cos(a);
      b(2+dx*1.63,2.41,6.3+dz*1.63,.1,4.83,.1,ivory,a,0,-.735);
      for(let i=0;i<6;i++){
        const offset=3.18-i*.53;
        b(2+dx*offset, .69+i*.588,6.3+dz*offset,offset*2,.075,.13,ivory,a);
      }
    }
    k.sign("AUDITORIUM",-3.5,2.35,2.91,4,.62);
  } else if(id==="bahria"){
    hall(0,-1,19,3.65,6.9,0xffce93);
    b(0,3.93,-1,19.68,.26,7.6,tile);
    for(const s of sides){
      hall(s*8,-4.8,4,4.5,5,sandstone);
      for(let j=0;j<3;j++)k.palm(s*(5.6+j*1.7),4+j,4+j*.53);
      for(let j=0;j<2;j++)disc(s*2.49,1.56,3+j*2.3,.43,3.12,.43,ivory);
      b(s*1.63,3.82,4.02,3.74,.26,4.7,tile,0,-s*.36);
    }
    b(0,3.17,4,6.6,.3,4.54,ivory);
    name(6.31,3.59,3.42);drive(3,6,5.63);
    for(let j=0;j<6;j++)mast(-8+j*1.13,7,3.5);
  } else if(site.school==="FAST"){
    const multan=id==="fast-mux", lahore=id==="fast-lhr", peshawar=id==="fast-psh";
    const fsd=id==="fast-fsd", city=id==="fast-city";
    const h=peshawar?5.2:multan?5.9:lahore?4.5:city?4.15:3.86;
    const col=lahore||peshawar?red:multan||fsd?limestone:sandstone;
    const axis=fsd?4.7:0;
    hall(0,-2.6,19.6,h,7.2,col);
    for(const s of sides){
      const x=s*6.14;
      if(fsd||multan){
        b(x,h*.49,1.07,7,h*.98,.18,0x254358);
        fins(x,1.31,6.7,6,h,col);
        b(x,h*.6,1.35,7.2,.31,.51,col);
      }else{
        fins(x,1.19,7.32,10,h,col);
        if(!peshawar)for(let j=0;j<11;j++)b(s*(2.7+j*.69),h+.3,1,.42,.42,.53,col);
      }
      if(peshawar)frame(s*8.86,1.43,2.38,h+.4,red);
      if(lahore||city)hall(s*8.84,3.4,2.45,3.69,5.1,col);
      if(multan)hall(s*3,1.45,1.95,h+.51,2.76,ivory);
    }
    frame(axis,1.73,4.65,h+.83,fsd?sandstone:col);
    frame(axis,2.12,3.18,h+.11,lahore?limestone:0x967953);
    b(axis,h*.52,2.19,2.49,.16,.19,limestone);
    k.sign("FAST",axis,h+.76,2.11,3.45,.58);
    if(!fsd)drive(7,5.4,2.6);
    if(lahore||multan||id==="fast-khi"){
      dome(0,h+.31,-1.4,multan?4.3:3.7,multan?0xd77c32:ivory);
      if(lahore)for(const s of sides)dome(s*3.95,h+.18,-1,2.1,ivory);
    }
    if(fsd){dome(8,4.2,2,2.84,ivory);frame(8,2.81,3.82,3.9,sandstone);}
    if(peshawar)pool(7.5);
  } else if(id==="gcu"||id==="islamia"){
    const style=id==="gcu"?1:2;
    for(const s of sides){
      hall(s*5.4,-1,8.2,4.78,3.9,red);
      hall(s*9.41,-.51,3.5,5.53,6.01,red);
      for(let j=0;j<5;j++){
        b(s*(2.68+j*1.22),2.3,1.12,.23,4.6,.8,limestone);
        k.add("spire",s*(2.68+j*1.22),5.52,-1,1.3,1.35,4.4,red);
      }
      if(style===2){
        dome(s*9.41,5.7,-.35,3.64,sandstone);
        hall(s*3.45,1,2.9,7,3,red);
        dome(s*3.45,7.12,1,2.45,sandstone);
      }else{
        k.add("spire",s*9.41,7,-.51,3.8,3,6.5,slate);
        k.palm(s*4.3,5,5.78);
      }
    }
    clock(style===1?10:9.4,style);
    drive(4,4,2.7);
  } else if(id==="air-h11"){
    hall(3,-2,13,4,7,sandstone);
    hall(-5.3,.2,6.6,14.5,7.3,limestone,0,true);
    for(let j=0;j<8;j++)b(-5.3,1.2+j*1.39,4,6.61,.94,.31,ivory,0,.095);
    b(-5.3,14.84,.2,7.6,.23,8.12,slate);
    k.sign("AIR UNIVERSITY",3,3.29,1.61,6.4,.91);
  } else if(id==="kamra"){
    hall(0,-1,14.2,5.9,7.4,sandstone,0,true);
    for(const s of sides){
      k.add("drum",s*7,2.86,-1,6,5.72,7,ivory);
      for(let j=1;j<=5;j++)disc(s*7,j*1.14,-1,6.13,.31,7.12,ivory);
    }
    for(let j=1;j<6;j++)b(0,j*1.16,2.84,14.3,.55,.46,sandstone);
    name(3.12,3.43);mast(0,6,7);
  } else if(id==="bahria-h11"||id==="bahria-khs"||id==="ipp"){
    const h=id==="ipp"?8.12:id==="bahria-h11"?9.33:11;
    const col=id==="ipp"?sandstone:limestone;
    hall(0,-3,17,h,5.7,col);
    for(const s of sides){
      const z=id==="bahria-khs"?-1:s*1.5;
      hall(s*6.73,z,5.62,h-1,8,col);
      fins(s*6.73,z+4.12,5.35,6,h-1,col);
      if(id==="bahria-h11")for(let j=1;j<6;j++)b(s*6.73,j*1.17,z+4.07,5.6,.21,.18,0x27425c);
    }
    frame(0,.51,3.31,2.4,slate);name(.06,h-.47,5);
  } else if(id==="bahria-hs"){
    hall(0,-2,18,7,7,red);
    b(-5,3.7,1.73,8,7.4,.47,0x184583);
    b(-5,6.72,2,8.5,2.6,.24,ivory,0,.31);
    b(4.3,7.42,1.78,10.4,.53,5,ivory);
    for(const x of [-.45,9])b(x,3.61,4,.48,7.22,.54,ivory);
    k.sign("BAHRIA",-5,1.33,2.02,4,.71);
  } else if(id==="bahria-khi"){
    hall(0,-2,17,4.45,6,limestone);
    for(const s of sides){
      hall(s*7.11,1,4.72,4.83,5.1,limestone,s*.32);
      k.palm(5*s,6,4.66);
    }
    portico(6,3.48,2.73,sandstone,false);pool(7);
  } else if(id==="lums"||id==="bahria-lhr"){
    hall(0,-3,17,5.42,5,red);
    for(const s of sides)hall(s*6.28,0,5.54,s>0?5.1:6.46,7,red);
    if(id==="lums"){
      frame(0,3,4.17,5.5,red);
      for(const s of sides) b(s*2.09,2.77,1.11,.68,5.55,4.27,red);
      b(0,5.64,1.11,4.94,.39,4.52,red);
      drive(6,4,3.48);name(3.39,5.1);
    }else{
      disc(-5,4.49,3.88,5,8.98,5,0x983d34);
      k.sign("BAHRIA",-5,6.78,6.41,3.6,.84);
      frame(2,2,4,4,red);
    }
  } else if(id==="nipcons"){
    for(let i=-3;i<=3;i++)hall(i*2.91,-2+i*i*.23,3.1,5.5,5,sandstone,-i*.13);
    frame(0,1.37,3.7,4.8,limestone);dome(0,5.6,-2,4.31,slate);
  } else if(id==="aku"){
    hall(0,-3,17,5.1,6,0xcf926d);
    for(const s of sides){
      hall(s*6.7,1.3,4.1,3.89,6.6,0xd19575);
      b(s*5.1,1.47,5.5,7.3,2.94,.45,0xdb9f79,s*.16);
      k.palm(8*s,7,4.57);
    }
    k.sign("AKU",-5.1,1.56,5.8,3,.88,-.16);
    pool(1.86);
  } else {
    // Low-rise academic blocks, with campus-specific entrances and grounds.
    const profiles:Record<string,[number,number,number]>={
      punjab:[17,4.64,red],mcs:[20,3.1,limestone],ceme:[19,3.2,ivory],
      nbc:[19.5,3.7,0xb3a088],kharian:[19,2.3,limestone],"air-khi":[17,3.26,0xf4da9e],
      bahu:[17,2.35,red],nit:[15,3.1,limestone],pnec:[19.8,3.35,ivory],
      cae:[18,4.6,sandstone],mce:[16,4.33,red],"air-mux":[19,3.25,0xb04a35],
    };
    const [width,h,col]=profiles[id]!;
    hall(0,-2,width,h,6,col);
    if(id==="punjab"){
      portico(4.3,2.73,2,ivory,false);
      dome(0,2.95,2,2.65,patina);
      for(const s of sides)b(s*4.1,2.3,1.14,7.93,.18,.26,ivory);
    }else if(id==="bahu"){
      b(0,1.29,1.29,16.8,2.58,.48,red);
      frame(0,2,5.47,3.83,roof);
      for(const s of sides)k.add("dome",4.27*s,1.33,1.58,1.23,1.23,.1,glass);
      name(2.43,3.91);
    }else if(id==="air-mux"){
      frame(0,1.72,5.3,2.58,0x4092b9);
      for(const s of sides)fins(5.37*s,1.14,4.72,4,h,red);
    }else if(id==="kharian"){
      hall(6,2,5.1,2.69,5,ivory);
      for(const x of [-6,-1,4])b(x,1.31,1.29,2,2.62,.55,slate);
      k.sign("AIR",-6,1.7,1.61,1.87,.62);
    }else if(id==="nit"){
      for(const x of [-5.41,0,5.41])hall(x,.91,3.81,x?3.32:4.27,1.18,0xb99980);
      frame(0,2.5,3.58,1.89,slate);name(1.65,3.58,3);pool(6.23);
    }else if(id==="nbc"){
      frame(0,1.83,4.34,4.48,sandstone);
      dome(0,4.69,.13,3.45,slate);name(2.29,4.15);
      for(const s of sides)fins(6*s,1.21,6,5,h,slate);
    }else if(id==="mce"){
      for(let i=-4;i<=4;i++){
        frame(i*1.71,1.71,1.63,1.85,red);
        b(i*1.71,3.13,1.6,.21,2.44,.22,red);
      }
      b(0,2.15,1.63,16,.46,.95,red);
      k.add("spire",0,4.94,-2,17,1.46,7.5,tile);
      k.add("spire",0,5,1.03,5,2,2,red);
    }else{
      const piers=id==="cae"?sandstone:col;
      fins(0,1.82,width-.5,id==="cae"?9:15,h,piers);
      b(0,h,1.51,width+.31,.23,1.72,piers);
      if(id==="mcs"||id==="air-khi")frame(0,2.49,4.69,h+.19,piers);
      if(id==="pnec")for(const s of sides)for(let j=0;j<4;j++)k.palm(s*4.25,3+j*2.34,4.38+j*.26);
      if(id==="ceme")for(const s of sides)k.tree(6*s,3.47,4.1,true);
      name(2.95,h-.42);
    }
  }
  c.restore();k.locate(0,0);
}
