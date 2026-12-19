import { useEffect, useId, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import './zero.css'

const stations = [
  { name: 'SkySight-XAI', label: 'The image lab', title: 'What did the model see?', description: 'Two classifiers can give an aerial image the same label for different reasons. SkySight-XAI compares a CNN with a Vision Transformer and makes the evidence behind their predictions visible.', output: 'Aerial imagery / visual explanations', caption: 'An illustrative scan of the basin, not a model prediction.' },
  { name: 'Pakistan CPI Network Analysis', label: 'The price observatory', title: 'Which cities move together?', description: 'A single price series hides its neighbours. This analysis asks how price trends across Pakistani cities move together, treating a market as part of a network rather than an isolated line.', output: 'City price series / network analysis', caption: 'An illustrative network; no price values are plotted here.' },
  { name: 'CityMind', label: 'The movement lab', title: 'Where does a city go next?', description: 'A city becomes more interesting when each agent has somewhere to be. CityMind builds pathfinding, planning, and optimisation from scratch to explore how individual choices become collective movement.', output: 'Multi-agent simulation / pathfinding', caption: 'A schematic city, not a simulation run.' },
] as const
const cityPlots = Array.from({ length: 64 }, (_, i) => {
  const u = i % 8, v = Math.floor(i / 8)
  return { u, v, h: 5 + ((u * 79 + v * 41 + u * v * 23) % 52) }
}).filter(({u,v}) => u !== 3 && v !== 4 && !(u === 0 && v < 2)).sort((a,b) => a.u+a.v-b.u-b.v)
const cities = [[56,141],[111,86],[148,185],[190,112],[216,56],[259,163],[302,99],[341,180],[364,65],[421,115]]
const edges = [[0,1],[0,2],[1,3],[1,4],[2,3],[2,5],[3,4],[3,5],[3,6],[4,6],[5,6],[5,7],[6,7],[6,8],[6,9],[7,9],[8,9]] as const

function City({ selected = 2 }: { selected?: number }) {
  return <svg viewBox="0 0 540 265" fill="none" aria-hidden="true" className="fz-city">
    <g transform="translate(270 65)">
      <path d="M0 -9 217 82 0 175 -217 82Z" fill="#283832" stroke="#779488" strokeWidth=".75" />
      {Array.from({length: 10},(_,i) => <g key={i} stroke="#718779" strokeWidth=".7" opacity=".54"><path d={`M${i*23-207} ${87-i*10}l207 90`} /><path d={`M${207-i*23} ${87-i*10}l-207 90`} /></g>)}
      {cityPlots.map(({u,v,h}) => {
        const x=(u-v)*24,y=(u+v)*10.4, shade=(u*3+v*7)%4
        return <g key={u+'-'+v} transform={`translate(${x} ${y})`} stroke="#1e332a" strokeWidth=".65">
          <path d={`M-17 0 0 7v${-h}l-17 -7Z`} fill={['#50675c','#5b7166','#809288','#9aa79b'][shade]} />
          <path d={`M17 0 0 7v${-h}l17 -7Z`} fill={['#344e43','#465c50','#536458','#627970'][shade]} />
          <path d={`M0 ${-h-7}l17 7 -17 7 -17 -7Z`} fill={['#b9c5b9','#b3bfa8','#90a192','#d1d2b6'][shade]} />
          {h>30 && <path d={`M-13 ${4-h}l9 4m-9 2 9 4m9 -1 8 -3m-8 9 8 -3`} stroke="#a8ba9d" opacity=".65" strokeWidth="1" />}
        </g>
      })}
      {[[0,30],[38,101],[-79,71]].map(([x,y],i)=><g key={i} transform={`translate(${x} ${y})`} opacity={selected===i?1:.52}><ellipse rx="11" ry="5" fill="#d6ff81" opacity=".5"/><path d="M0 0v-34" stroke="#d9ff99"/><circle cy="-35" r={selected===i?4:2} fill="#dcff85"/></g>)}
    </g>
  </svg>
}

function Plate({ index }: { index: number }) {
  const maskId = useId()
  if (index === 2) return <City />
  if (index === 1) return <svg viewBox="0 0 480 245" aria-hidden="true" className="fz-plate-svg">
    <g fill="none" stroke="#bbfbbc" opacity=".56">{edges.map(([a,b],i) => <path key={i} strokeWidth={i%4===0?2:.7} d={'M'+cities[a]!.join(' ')+' L'+cities[b]!.join(' ')} />)}</g>
    {cities.map(([x,y],i)=><g key={i}><circle cx={x} cy={y} r={6+(i%3)*3} fill="none" stroke="#bdf9b8" strokeOpacity=".36"/><circle cx={x} cy={y} r="2.8" fill="#deffab"/></g>)}
  </svg>
  return <svg viewBox="0 0 480 245" aria-hidden="true" className="fz-plate-svg">
    <defs><clipPath id={maskId}><path d="M67 121 255 34l162 90 -185 93Z"/></clipPath></defs>
    <g clipPath={`url(#${maskId})`}><image href="/experiments/zero/basin.webp" x="42" y="0" width="400" height="259"/>{Array.from({length:17},(_,i)=><path key={i} d={`M34 ${i*16+5}l430 -50`} stroke="#e3ffbb" strokeOpacity=".48" strokeWidth=".7"/>)}
      <g fill="none" stroke="#f4fc9a" strokeWidth="2"><path d="m198 97 29 -12 16 8m-49 21 25 13 18 -8m43 -22 13 -6 -21 -11"/><ellipse cx="240" cy="108" rx="44" ry="15" strokeDasharray="2 5"/></g></g>
    <path d="M67 121 255 34l162 90 -185 93Z" stroke="#efffc8" strokeWidth="1" fill="none"/>
  </svg>
}

export default function ZeroExperience() {
  const page = useRef<HTMLElement>(null)
  const chapterEls = useRef<Array<HTMLElement | null>>([])
  const hero = useRef<HTMLElement>(null)
  const trace = useRef<{ id: number; buckets: Set<number>; start: [number,number]; points: Array<[number,number]> } | null>(null)
  const line = useRef<SVGPolylineElement>(null)
  const [chapter,setChapter] = useState(0)
  const [station,setStation] = useState(0)
  const [opened,setOpened] = useState(false)
  const [miss,setMiss] = useState(false)
  const [drawing,setDrawing] = useState(false)
  const [rail,setRail] = useState(0)
  const [activeSection,setActiveSection] = useState(0)
  useEffect(()=>{
    const root=page.current
    if(!root) return
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame=0
    function measure(){
      frame=0
      if(!root) return
      const vh=window.innerHeight, top=root.getBoundingClientRect().top
      const q=Math.max(0,Math.min(1,-top/(root.offsetHeight-vh||1)))
      const sceneTop=chapterEls.current[0]?.getBoundingClientRect().top??vh
      const finaleTop=root.querySelector('#zero-atlas')?.getBoundingClientRect().top??vh
      setRail(Math.round(q*100));setActiveSection(finaleTop<.55*vh?2:sceneTop<.72*vh?1:0)
      const nearest=chapterEls.current.reduce((chosen,n,i)=>n && n.getBoundingClientRect().top<vh*.58?i:chosen,0)
      setChapter(nearest)
      const h=hero.current
      if(h) h.style.setProperty('--fz-depth',reduced.matches?'0':String(Math.max(0,Math.min(1,-h.getBoundingClientRect().top/h.offsetHeight))))
    }
    const listen=()=>{if(!frame) frame=window.requestAnimationFrame(measure)}
    measure();window.addEventListener('scroll',listen,{passive:true});window.addEventListener('resize',listen);reduced.addEventListener('change',listen)
    return ()=>{if(frame)window.cancelAnimationFrame(frame);window.removeEventListener('scroll',listen);window.removeEventListener('resize',listen);reduced.removeEventListener('change',listen)}
  },[])
  function position(e: ReactPointerEvent<SVGSVGElement>):[number,number]{const r=e.currentTarget.getBoundingClientRect();return [(e.clientX-r.left)*100/r.width,(e.clientY-r.top)*100/r.height]}
  function advance(){setOpened(true);setMiss(false)}
  function sample(p:[number,number]){
    const t=trace.current;if(!t)return
    const [x,y]=p,angle=Math.atan2(y-50,x-50),radius=Math.hypot(x-50,y-50)
    if(radius>19&&radius<51)t.buckets.add(Math.floor(((angle+Math.PI)/(Math.PI*2))*16)%16)
    if(t.points.length<900)t.points.push(p)
    line.current?.setAttribute('points',t.points.map(v=>v.map(n=>n.toFixed(1)).join(',')).join(' '))
  }
  function start(e: ReactPointerEvent<SVGSVGElement>){
    if(opened||trace.current||e.button!==0)return
    // Suppress browser drag-and-drop and text selection in this dedicated gesture area.
    if(e.cancelable)e.preventDefault()
    const p=position(e);trace.current={id:e.pointerId,buckets:new Set(),start:p,points:[]}
    e.currentTarget.setPointerCapture(e.pointerId);setDrawing(true);setMiss(false);sample(p)
  }
  function end(e:ReactPointerEvent<SVGSVGElement>){
    const t=trace.current;if(!t||t.id!==e.pointerId)return
    const p=position(e);sample(p);trace.current=null;setDrawing(false)
    if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId)
    if(t.buckets.size>=12&&Math.hypot(p[0]-t.start[0],p[1]-t.start[1])<28){
      advance()
      const next=document.getElementById('zero-descent')
      next?.focus({preventScroll:true});next?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
    }else{setMiss(true);line.current?.setAttribute('points','')}
  }
  function cancel(){trace.current=null;setDrawing(false);line.current?.setAttribute('points','')}
  const activePlate=stations[chapter]??stations[0], activeStation=stations[station]??stations[0]
  return <main ref={page} className="field-zero" aria-label="Field Zero portfolio experiment">
    <nav className="fz-nav" aria-label="Field Zero navigation"><a href="/experiments"><span aria-hidden="true">↖</span> Experiments</a>
      <span className="fz-nav-mark" aria-hidden="true"><i/>MK / FIELD UNIT</span>
      <a href="#zero-atlas" className="fz-nav-map">Station atlas <span aria-hidden="true">↘</span></a></nav>
    <div className="fz-ruler" aria-hidden="true"><span>FZ</span><i/><b>{String(rail).padStart(3,'0')}</b></div>
    <section className="fz-hero" ref={hero} id="zero-surface" aria-labelledby="zero-title">
      <div className="fz-environment" aria-hidden="true"/><div className="fz-vignette" aria-hidden="true"/>
      <div className="fz-hero-info"><p className="fz-kicker"><i/> FIELD RESEARCH / EXP. 01</p><h1 id="zero-title">Field<br/><em>Zero.</em></h1>
        <p className="fz-deck">An expedition through the systems beneath the surface.</p>
        <a href="#zero-descent" className="fz-enter" onClick={advance}>Enter without drawing <span aria-hidden="true">↓</span></a>
      </div>
      <div className={'fz-artifact'+(opened?' fz-opened':'')+(drawing?' fz-drawing':'')}>
        <span className="fz-art-tag fz-art-tag-a">FIG. A<sub>01</sub></span><img src="/experiments/zero/instrument.webp" draggable={false} width="850" height="601" alt="" fetchPriority="high"/>
        <svg className="fz-trace" viewBox="0 0 100 100" aria-hidden="true" onDragStart={e=>e.preventDefault()} onPointerDown={start} onPointerMove={e=>{if(trace.current?.id===e.pointerId)sample(position(e))}} onPointerUp={end} onPointerCancel={cancel} onLostPointerCapture={()=>{if(trace.current)cancel()}}>
          <circle cx="50" cy="50" r="35" fill="transparent" stroke="currentColor" strokeWidth=".45" strokeDasharray="1 2.4"/><path d="M48 50h4m-2 -2v4" stroke="currentColor" strokeWidth=".55"/><polyline ref={line} points="" fill="none" stroke="#edffb0" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"/></svg>
        <p className="fz-instruction" aria-live="polite">{opened?'Contour recorded':miss?'Try a closed loop, or use Enter without drawing.':drawing?'Close the loop':'Trace a loop around the crosshair'}</p>
      </div>
      <div className="fz-hero-base"><span><i/> LIVE TRANSECT</span><span>PLATE A / SURFACE</span></div>
    </section>
    <section id="zero-descent" className="fz-descent" tabIndex={-1} aria-labelledby="zero-descent-title">
      <div className="fz-section-head"><p className="fz-kicker"><i/> 02 / THE DESCENT</p><h2 id="zero-descent-title">From pattern<br/>to <em>evidence.</em></h2><p>Three research stations. Three ways to make an invisible system legible.</p></div>
      <div className="fz-labgrid">
        <div className="fz-chapters">{stations.map((p,i)=><article ref={n=>{chapterEls.current[i]=n}} key={p.name} className={'fz-chapter'+(chapter===i?' fz-current':'')}><p className="fz-kicker">LOG 0{i+1} / {p.label}</p><h3>{p.title}</h3><p>{p.description}</p><a href="#zero-atlas" onClick={()=>setStation(i)}>Locate station <span aria-hidden="true">↘</span></a><div className="fz-inline-plate"><Plate index={i}/></div></article>)}</div>
        <figure className="fz-sticky"><div className="fz-display"><div className="fz-display-head"><i/> INSTRUMENT VIEW <span>FZ—0{chapter+1}</span></div><div className="fz-plate" key={chapter}><Plate index={chapter}/></div><figcaption><span>{activePlate.output}</span>{activePlate.caption}</figcaption></div></figure>
      </div>
    </section>
    <section className="fz-atlas" id="zero-atlas" aria-labelledby="zero-atlas-title"><div className="fz-section-head"><p className="fz-kicker"><i/> 03 / THE ATLAS</p><h2 id="zero-atlas-title">Station <em>atlas.</em></h2><p>Choose a research station to read its field record.</p></div>
      <div className="fz-atlas-layout"><div className="fz-city-field"><span className="fz-map-note">ISOMETRIC / STUDY MODEL</span><div className="fz-map-canvas"><City selected={station}/>{stations.map((s,i)=><button className={`fz-map-pin fz-pin-${i}`} key={s.name} aria-label={`Map marker 0${i+1}: ${s.name}`} aria-pressed={station===i} onClick={()=>setStation(i)}>0{i+1}</button>)}</div><span className="fz-map-scale">N ↑ &nbsp; · &nbsp; NOT TO SCALE</span></div>
      <div className="fz-record"><div className="fz-station-list" aria-label="Research stations">{stations.map((s,i)=><button aria-pressed={station===i} key={s.name} onClick={()=>setStation(i)}><small aria-hidden="true">0{i+1}</small>{s.name}<b aria-hidden="true">{station===i?'●':'○'}</b></button>)}</div>
      <div className="fz-entry" aria-live="polite" aria-atomic="true"><p className="fz-kicker">FIELD RECORD 0{station+1}</p><h3>{activeStation.label}</h3><p>{activeStation.description}</p></div></div></div>
      <a className="fz-all" href="/projects">View all projects <span aria-hidden="true">↗</span></a>
    </section>
    <nav className="fz-chapter-nav" aria-label="Jump to chapter">{[['#zero-surface','Surface'],['#zero-descent','Descent'],['#zero-atlas','Atlas']].map(([id,name],i)=><a key={id} href={id} aria-current={activeSection===i?'location':undefined}><span>0{i+1}</span> {name}</a>)}</nav>
  </main>
}
