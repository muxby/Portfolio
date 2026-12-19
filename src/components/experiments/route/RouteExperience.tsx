import { useEffect, useRef, useState } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";
import "./route.css";

const stops = [
  { key:"city", name:"CityMind", label:"Transit Works", terrain:"City grid", num:"01", distance:24, field:"Simulation", cue:"Follow the traffic.", story:"A city is easy to draw and hard to run. CityMind puts agents on its streets and uses pathfinding, planning and optimization algorithms built from scratch to move them around.", look:"Follow one traveller, then zoom out: the route of a single agent and the flow of a city are different problems.", art:"Block by block", x:374, y:320, index:21, stamp:"CM" },
  { key:"market", name:"Pakistan CPI Network Analysis", label:"Market Arcade", terrain:"Market district", num:"02", distance:53, field:"Network analysis", cue:"Trace a price signal.", story:"When prices rise in one Pakistani city, do they move in step elsewhere? This project looks at links between city-level price trends rather than reading each market in isolation.", look:"Two places on opposite ends of a map can be close neighbours in a network of prices. A link describes co-movement, not a cause.", art:"Across the stalls", x:590, y:381, index:42, stamp:"CPI" },
  { key:"orbit", name:"HELIOS Orbital", label:"Orbit Station", terrain:"Observatory ridge", num:"03", distance:81, field:"Orbital visualization", cue:"Look above the horizon.", story:"HELIOS Orbital is an interactive 3D satellite tracker. It brings orbital paths and observer passes into one view so you can follow a satellite relative to a point on the ground.", look:"An orbit circles the planet, but a pass belongs to an observer. Change where you stand and the view above you changes.", art:"Skywatch", x:748, y:277, index:77, stamp:"HO" }
] as const;
const track = '161.8,269.6 167.9,269.7 175.9,273.4 185.5,279.4 196.4,280 208.2,286.8 220.8,292.8 233.9,297.7 248.6,302 265.7,304.1 283.9,304.1 302.2,302.9 319.5,301.6 334.7,300.9 346.7,301.2 355.2,302.3 361.3,303.8 365.4,305.9 368.2,308.4 370.1,311.6 371.8,315.4 373.7,319.9 374.6,325.6 373.6,332.5 371.8,340.1 370.2,347.7 370,354.7 372.3,360.7 378.2,365.6 388.3,369.7 401.7,373.4 417.6,376.6 435,379.3 452.8,381.5 470.3,383.3 486.5,384.7 502.4,385.8 519.3,386.6 536.4,387.1 552.9,387 567.9,386.1 580.6,384.3 590.2,381.4 596.2,377.4 599.1,372 599.8,365.6 598.9,358.8 597.3,351.7 595.6,344.8 594.7,338.6 593.9,333 592.2,327.6 590.1,322.4 588.1,317.6 586.4,313.3 585.4,309.5 585.7,306.2 586.8,303.3 588.4,300.8 590.5,298.7 593.4,296.8 597.3,295.2 602.1,293.9 608.2,292.8 616,292.1 625.4,291.7 635.9,291.5 647.2,291.3 658.7,291 669.9,290.5 680.4,289.7 690.7,288.8 701.2,287.9 711.8,286.7 722.1,285.1 731.8,282.8 740.6,280.1 748,277.1 754.3,274 759.5,271.2 763.9,269.4 767.5,267.6 770.5,264.9 773,262.2 775.1,260.2'.split(' ').map(p => p.split(',').map(Number) as [number,number]);
const vehicles = ["Survey van","Ridge rover"] as const;
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
const initialView = {x:0,y:-15,w:1000,h:545};
const picture = "/experiments/route/field-relief.webp";
function Truck({alt}:{alt:boolean}) {
  return <g transform="scale(.97)">
    <ellipse cx="1" cy="1.6" rx="17" ry="4.5" fill="#333e37" opacity=".28"/>
    <g stroke="#303b35" strokeWidth=".9" strokeLinejoin="round">
      {alt ? <><path d="m-16-5 3-6 10-2 4 1 4 6 7 2 2 4-5 3-22-3z" fill="#c5553d"/><path d="m-11-10 8-1 4 4-11-.1z" fill="#bcd8d0"/><path d="m2-11 3 1 3 4-4 .5z" fill="#719ba0"/><path d="m-14-5 18 2 9-2" fill="none"/></>:
      <><path d="m-18-4 .8-10 20-3 8 4 5 6 1 6-8 4-23-4z" fill="#eca948"/><path d="m-14-14 15-2 6 2-15 3z" fill="#e7dec6"/><path d="m-14-10 5 1v4l-5-1zm7 1 5 1v4l-5-1zm7 1 4 1 1 4-5-1z" fill="#537d83"/><path d="m7-9 5-2 3 4-7 2z" fill="#b7d7cf"/><path d="m-16-3 22 4 9-4" fill="none" stroke="#fbdda1"/><path d="m-7-15 12-2" strokeWidth="2"/></>}
      <ellipse cx="-10" cy="-.1" rx="2.7" ry="3.3" fill="#303a35"/><ellipse cx="6.6" cy="3.1" rx="2.8" ry="3.4" fill="#303a35"/><circle cx="-10" cy="-.1" r="1.1" fill="#dbd6b4"/><circle cx="6.6" cy="3.1" r="1.1" fill="#dbd6b4"/>
    </g>
  </g>;
}
function CornerArrow({back=false}:{back?:boolean}){return <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none"><g transform={back?"translate(16) scale(-1 1)":undefined}><path d="M3 13 13 3M5 3h8v8" stroke="currentColor" strokeWidth="1.5"/></g></svg>}
function Rose(){return <svg className="fd-rose" viewBox="0 0 49 58" aria-hidden="true"><text x="24.5" y="9" textAnchor="middle" fontSize="9" fill="currentColor">N</text><path d="M24.5 14 30 30l14 5-15 3-4.5 15-5-15-15-3 15-5Z" fill="none" stroke="currentColor"/><path d="m24.5 14-1 20 6.5-4zM4.5 35l19-1-4 4zM24.5 53l-1-19 5.5 4zM44 35l-20.5-1 6.5-4z" fill="currentColor"/></svg>}
export default function RouteExperience(){
  const [stop,setStop]=useState(-1),[vehicle,setVehicle]=useState(0),[marks,setMarks]=useState<string[]>([]);
  const [zoom,setZoom]=useState(false),[pan,setPan]=useState({x:0,y:0}),[turned,setTurned]=useState(false);
  const [ready,setReady]=useState(false);
  const map=useRef<SVGSVGElement>(null),car=useRef<SVGGElement>(null),playhead=useRef(0),camera=useRef(initialView);
  const drag=useRef<{id:number,x:number,y:number,start:{x:number,y:number},moved:boolean}|null>(null);
  const current=stop>=0?stops[stop]:null;
  useEffect(()=>{setReady(true);try{const v=JSON.parse(localStorage.getItem('mk.field-drive.stamps.1')||'[]');if(Array.isArray(v))setMarks(v.filter((s:unknown)=>typeof s==='string'&&stops.some(q=>q.key===s)).filter((s:string,i:number,a:string[])=>a.indexOf(s)===i));}catch{/* Storage can be disabled. */}},[]);
  function go(n:number){setStop(n);setPan({x:0,y:0});setZoom(n!==-1);setTurned(false);}
  function collect(){if(!current||marks.includes(current.key))return;const next=[...marks,current.key];setMarks(next);try{localStorage.setItem('mk.field-drive.stamps.1',JSON.stringify(next));}catch{/* Passport still works in memory. */}}
  useEffect(()=>{
    const o=playhead.current,t=stops[stop]?.index??0;
    const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
    const write=(n:number)=>{playhead.current=n;const i=Math.floor(n),[x1,y1]=track[i]??track[0]!,[x2,y2]=track[Math.min(i+1,track.length-1)]??track[0]!,f=n-i;car.current?.setAttribute('transform',`translate(${x1+(x2-x1)*f} ${y1+(y2-y1)*f})`);};
    if(reduce.matches||o===t){write(t);return}
    const start=performance.now(),duration=Math.min(1600,500+Math.abs(t-o)*18);let frame=0;
    const loop=(now:number)=>{const p=reduce.matches?1:clamp((now-start)/duration,0,1);write(o+(t-o)*(p*p*(3-2*p)));if(p<1)frame=requestAnimationFrame(loop);};
    frame=requestAnimationFrame(loop);return()=>cancelAnimationFrame(frame);
  },[stop]);
  const v=zoom?{x:clamp((current?.x||485)-280-pan.x,0,450),y:clamp((current?.y||285)-183-pan.y,-15,218),w:550,h:300}:initialView;
  useEffect(()=>{
    const o=camera.current,target={x:v.x,y:v.y,w:v.w,h:v.h};
    const draw=(p:number)=>{const ease=p*p*(3-2*p);const q={x:o.x+(target.x-o.x)*ease,y:o.y+(target.y-o.y)*ease,w:o.w+(target.w-o.w)*ease,h:o.h+(target.h-o.h)*ease};camera.current=q;map.current?.setAttribute('viewBox',[q.x,q.y,q.w,q.h].join(' '));};
    const pref=window.matchMedia('(prefers-reduced-motion: reduce)');
    if(drag.current||pref.matches||(o.x===v.x&&o.y===v.y&&o.w===v.w)){draw(1);return;}
    const start=performance.now();let frame=0;
    const loop=(now:number)=>{const p=pref.matches?1:clamp((now-start)/850,0,1);draw(p);if(p<1)frame=requestAnimationFrame(loop);};frame=requestAnimationFrame(loop);return()=>cancelAnimationFrame(frame);
  },[v.x,v.y,v.w,v.h]);
  function down(e:ReactPointerEvent<SVGSVGElement>){if(!zoom||e.button!==0||(e.target as Element).closest('a'))return;drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,start:pan,moved:false};e.currentTarget.setPointerCapture(e.pointerId);}
  function move(e:ReactPointerEvent<SVGSVGElement>){const d=drag.current;if(!d||d.id!==e.pointerId||!map.current)return;const rect=map.current.getBoundingClientRect(),factor=Math.max(v.w/rect.width,v.h/rect.height);const dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.abs(dx)+Math.abs(dy)<4&&!d.moved)return;d.moved=true;setPan({x:clamp(d.start.x+dx*factor,-600,600),y:clamp(d.start.y+dy*factor,-300,300)});}
  function done(){drag.current=null;}
  const note=(index:number)=>'fd-note-'+(stops[index]??stops[0]).key;
  return <main className="fd-experience">
    <a className="fd-skip" href="#fd-log">Skip the interactive map</a>
    <div className="fd-sheet">
      <header className="fd-bar"><a href="/experiments" aria-label="Back to the experiments index" className="fd-back"><CornerArrow back/> Experiments</a><span className="fd-mast"><b>MK</b> Field Office</span><a href="/projects" className="fd-indexlink">Project index <CornerArrow/></a></header>
      <section className="fd-hero" aria-labelledby="fd-title">
        <div className="fd-copy">
          <p className="fd-kicker"><i/> The field atlas <span>·</span> Survey 03</p>
          <h1 id="fd-title">Field<br/><em>Drive.</em></h1>
          <p className="fd-sub">{current?<><strong className="fd-now">Stop {current.num} / {current.name}</strong><a className="fd-stationcardlink" href="#fd-selected">Open station card <span aria-hidden="true">↓</span></a></>:<>Three stops through Mubeen Khalid’s work, charted as one miniature landscape.</>}</p>
          <div className="fd-enter">{ready?<button onClick={()=>go(stop<0?0:(stop+1)%3)}>{stop<0?'Start the drive':stop===2?'Drive again':'Drive to next stop'} <span aria-hidden="true">→</span></button>:<a href="#fd-log">Open the field notes <span aria-hidden="true">↓</span></a>}<a href="#fd-log">Read field notes <span aria-hidden="true">↓</span></a></div>
          <div className="fd-edition"><b>MK&nbsp; / &nbsp;FD—03</b><span>Illustrated field series<br/>Portfolio edition</span></div>
        </div>
        <div className="fd-mapcol">
          <div className="fd-maphead"><span>Fig. 03 &nbsp; / &nbsp; Relief atlas</span><span><i/> Terrain model</span></div>
          <div className={'fd-mapwrap'+(zoom?' fd-close':'')}>
          <svg ref={map} className="fd-map" viewBox="0 -15 1000 545" preserveAspectRatio="xMidYMid meet" aria-label="Interactive relief map of three project stops" role="group" tabIndex={zoom?0:-1} onKeyDown={e=>{if(!zoom||e.target!==e.currentTarget)return;const k=e.key;if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home"].includes(k))return;e.preventDefault();if(k==="Home"){setPan({x:0,y:0});return;}setPan(p=>({x:clamp(p.x+(k==="ArrowLeft"?45:k==="ArrowRight"?-45:0),-600,600),y:clamp(p.y+(k==="ArrowUp"?40:k==="ArrowDown"?-40:0),-300,300)}))}} onPointerDown={down} onPointerMove={move} onPointerUp={done} onPointerCancel={done} onLostPointerCapture={done}>
            <image x="0" y="-15" width="1000" height="545" href={picture} aria-hidden="true"/>
            {stops.map((s,i)=> <a key={s.key} className={'fd-marker'+(stop===i?' fd-current':'')} href={'#'+note(i)} aria-label={'Visit '+s.name} onClick={e=>{e.preventDefault();go(i)}}>
              <g transform={`translate(${s.x+(i===2?8:-10)} ${s.y-4})`}><path d="M0 0v-34" stroke="#253a34" strokeWidth="1.8"/><circle r="2.3" fill="#163a30"/><g transform="translate(0 -34)"><rect x="-20" y="-24" width="40" height="34" rx="11" fill="transparent"/><path d="M-13-16H13v16l-13 6L-13 0Z" className="fd-markerface"/><text textAnchor="middle" x="0" y="-.5" fontSize="13" fontWeight="900">{s.num}</text></g></g>
            </a>)}
            <g ref={car} transform="translate(161.8 269.6)" pointerEvents="none"><Truck alt={vehicle===1}/></g>
          </svg>
          <Rose/><span className="fd-coordinate" aria-hidden="true">{zoom?<>DRAG TO PAN<br/>OR ARROW KEYS</>:<>M / K<br/>CHART 03</>}</span>
          </div>
          <div className="fd-mapfoot"><span><i/> Project route</span><span className="fd-scale">0 ┝━━━━┥ 81 <small>FIELD KM</small></span><button type="button" disabled={!ready} aria-pressed={zoom} onClick={()=>{setZoom(!zoom);setPan({x:0,y:0})}}>{zoom?'− Map overview':'+ Zoom in'}</button></div>
        </div>
      </section>
      <section className="fd-console" aria-label="Expedition dashboard">
        <div className="fd-mile"><span>Odometer</span><b>{String(current?.distance||0).padStart(3,'0')}<small> km</small></b><p>Illustrative mileage</p></div>
        <div className="fd-stations"><h2>Choose your stop</h2><nav aria-label="Project stops">{stops.map((s,i)=><a key={s.key} href={'#'+note(i)} aria-current={stop===i?'step':undefined} onClick={e=>{e.preventDefault();go(i)}}><b>{s.num}</b>{s.label}</a>)}</nav></div>
        <div className="fd-garage"><span>Motor pool</span><button type="button" disabled={!ready} aria-label={'Switch vehicle, current vehicle: '+vehicles[vehicle]} onClick={()=>setVehicle(v=>(v+1)%2)}>{vehicles[vehicle]} <b aria-hidden="true">⇄</b></button></div>
      </section>
      {ready&&current&&<section id="fd-selected" className="fd-stopcard" aria-label="Selected project" aria-live="polite" aria-atomic="true"><div><span className="fd-overline">Stop {current.num} / {current.field}</span><h2>{current.name}</h2><p>{turned?current.look:current.story}</p></div><div className="fd-stoptools"><button onClick={()=>setTurned(q=>!q)}>{turned?'Project summary':'Read the detour'} <span aria-hidden="true">↻</span></button><button onClick={collect} disabled={marks.includes(current.key)}>{marks.includes(current.key)?'✓ Stamp collected':'+ Collect station stamp'}</button><button onClick={()=>go(-1)}>Return to trailhead</button></div></section>}
      <section id="fd-log" aria-labelledby="fd-log-title" className="fd-log"><div className="fd-loghead"><div><p className="fd-kicker"><i/> Expedition notebook</p><h2 id="fd-log-title">Field notes<span>.</span></h2></div><div className="fd-passport" aria-label={'Passport: '+marks.length+' of 3 station stamps collected'}><p>Field passport <b>{marks.length} / 3</b></p><div>{stops.map(s=><span key={s.key} className={marks.includes(s.key)?'fd-inked':''} title={s.label}>{s.stamp}</span>)}</div></div></div>
      <div className="fd-notes">{stops.map((s,i)=><article key={s.key} id={note(i)} style={{'--fd-note': ['#c95035','#b37a32','#4a7969'][i]} as CSSProperties}><header><span>STATION {s.num} / 03</span><b>{s.art}</b></header><h3>{s.name}</h3><p>{s.story}</p><details><summary>Field observation</summary><p>{s.look}</p></details></article>)}</div>
      <a className="fd-return" href="/projects">Explore the full project index <CornerArrow/></a></section>
    </div>
  </main>;
}
