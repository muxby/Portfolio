import { useId, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import './sweet.css'

const editions = [
  { name: 'CityMind', tag: 'Civic systems', color: '#baff32', dark: '#609a21', accent: '#ff7941', no: '01', code: 'CITY / PLAN', title: 'A city that thinks.', desc: 'A multi-agent city simulation built around pathfinding, planning and optimization algorithms written from scratch.', mark: 'Watch the routes cross', shape: 'city' },
  { name: 'Ball Possession Tracking', tag: 'Sports analytics', color: '#ffb8d3', dark: '#cb6b95', accent: '#e9fb69', no: '02', code: 'BALL / TRACE', title: 'Follow the ball.', desc: 'A team project that uses football tracking data to estimate which side holds possession.', mark: 'Trace a change of play', shape: 'ball' },
  { name: 'SkySight-XAI', tag: 'Explainable vision', color: '#91cfff', dark: '#5891ba', accent: '#ffab4a', no: '03', code: 'AIR / VIEW', title: 'Look from above.', desc: 'An aerial-image study comparing how a CNN and a Vision Transformer classify the same scene and explain their predictions.', mark: 'Compare two viewpoints', shape: 'sky' },
] as const

type Edition = typeof editions[number]
const cssProps = (data: Record<string, string | number>) => data as CSSProperties

/** An original vector still life: curled paper, printed ticking, a wound roll and an open cardboard core. */
function Spool({ edition, amount = 0, hero = false }: { edition: Edition; amount?: number; hero?: boolean }) {
  const id = 'sp' + useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const ink = '#193614'
  return <svg className="stx-spool" viewBox="0 0 640 480" aria-hidden="true" focusable="false">
    <defs>
      <pattern id={id+'dots'} patternUnits="userSpaceOnUse" width="6" height="6"><circle cx="1" cy="1" r="1" fill={ink} opacity=".28"/></pattern>
      <pattern id={id+'rib'} patternUnits="userSpaceOnUse" width="8" height="6" patternTransform="rotate(21)"><path d="M0 0V6" stroke={ink} opacity=".2" strokeWidth="2"/></pattern>
      <linearGradient id={id+'side'} x2=".8" y2="1"><stop stopColor={edition.dark}/><stop offset=".36" stopColor={edition.color}/><stop offset=".63" stopColor={edition.dark}/><stop offset="1" stopColor={ink}/></linearGradient>
      <linearGradient id={id+'paper'} x1="0" y1="0" x2=".9" y2="1"><stop stopColor="#fffacb"/><stop offset=".44" stopColor="#eadfa9"/><stop offset="1" stopColor="#b69d63"/></linearGradient>
      <path id={id+'arc'} d="M-104 9a104 104 0 1 1 205 17"/>
    </defs>
    <g fill="none" stroke={ink} strokeWidth="2" opacity=".7" strokeLinecap="round">
      <path d="M130 78l-18-16m32 11-4-25m-13 44-25-3M481 375l22 6m-16-21 23-6"/>
      <path d="M509 103l5-15 5 15 14 5-14 4-5 16-5-16-14-4z" fill="#fff5be"/>
    </g>
    <ellipse cx="299" cy="390" rx="185" ry="21" fill={ink} opacity=".11"/>
    <g style={{ transform: 'translate('+amount*.13+'px,'+(-amount*.025)+'px)' }}>
      <path d="M269 266c42 36 88 67 165 44 65-19 118-34 160-17l-6 37 9 13-11 7 4 13-12 5 4 13-15 3c-41-10-79-3-129 13-76 26-143 9-219-41z" fill={edition.color} stroke={ink} strokeWidth="3"/>
      <path d="M269 266c42 36 88 67 165 44 65-19 118-34 160-17l-6 37 9 13-11 7 4 13-12 5 4 13-15 3c-41-10-79-3-129 13-76 26-143 9-219-41z" fill={'url(#'+id+'rib)'}/>
      <path d="M375 341c69 6 118-46 188-26m-178 57c60 8 111-34 154-22" stroke={ink} fill="none" strokeWidth="2" strokeDasharray="13 6"/>
      <path d="M453 340l10-3 3 12 8-3 7 5-16 6-7-3z" fill={ink}/>
    </g>
    <g transform={'translate(303 228) rotate('+(-21+amount*.08)+')'}>
      <g transform="scale(1 .94)">
        <path fill={'url(#'+id+'side)'} stroke={ink} strokeWidth="4" d="M-166 0a166 166 0 0 1 332 0l-22 46a166 166 0 0 1-332 0z"/>
        <path fill={'url(#'+id+'rib)'} d="M-166 0a166 166 0 0 1 332 0l-22 46a166 166 0 0 1-332 0z"/>
        <circle r="166" fill={edition.color} stroke={ink} strokeWidth="4"/>
        {[161,156,151,146,141,136,131,126,121,116,111,106,101,96,91,86,81].map((r,i)=><circle key={r} r={r} fill="none" stroke={ink} strokeWidth={i%5===0?1.7:.8} opacity={i%5===0?.5:.28}/>)}
        <g transform={'rotate('+(-12+amount*1.4)+')'}>
          <path d="M-115-45v-34h63l11 13-10 21z" fill={ink}/><text x="-87" y="-57" textAnchor="middle" fill="#fffae7" fontFamily="monospace" fontSize="13" fontWeight="bold">NO. {edition.no}</text>
          <text fill={ink} fontSize="17" fontWeight="800" letterSpacing="3" fontFamily="Arial,sans-serif"><textPath href={'#'+id+'arc'} startOffset="36%">FIELD SUPPLY</textPath></text>
          <g transform="rotate(-15) translate(10 120)"><path d="M-51-12h103v25H-51z" fill="#fff5c6" stroke={ink} strokeWidth="1.5"/><text textAnchor="middle" y="5" fill={ink} fontFamily="monospace" fontSize="12" fontWeight="bold">{edition.code}</text></g>
          <g fill={ink} transform="rotate(34) translate(120 26)">{[1,4,2,5,2,3,1,2].map((w,i)=><rect key={i} width={w} height="20" x={i*4-14} y="0"/>)}</g>
        </g>
        <circle r="73" fill="#b79a64" stroke={ink} strokeWidth="3"/>
        <circle r="70" fill={'url(#'+id+'paper)'}/>
        <path d="M-69-6c11-39 51-63 86-47 26 12 41 33 45 59-9 37-43 64-79 57-32-6-52-31-52-69z" fill={ink}/>
        <path d="M-58 22c2-29 25-52 54-54 28-3 53 13 60 34-9 34-35 56-65 53-23-2-39-13-49-33z" fill="#ff9047"/>
        <path d="M-47 26 38 26m-87 16 66 1m-42-53v59m20-77v81m20-77v63m20-54v36" stroke={ink} opacity=".1" strokeWidth="1" fill="none"/>
        <path d="M-58-21c18-26 49-38 76-27" stroke="#612" strokeWidth="2" fill="none" opacity=".52"/>
        <path d="M-41-59c31-19 68-11 90 13m8 11 6 9" stroke="#fff8cc" fill="none" strokeWidth="2"/>
        <circle r="165" fill={'url(#'+id+'dots)'} opacity=".24" pointerEvents="none"/>
      </g>
    </g>
    {hero && <g transform="translate(75 331) rotate(-12)" stroke={ink} strokeWidth="2">
      <path fill="#fff3b0" d="M-13 2 1-5l-1-13 16 1 6-12 13 7 10-10 10 10 14-6 4 14 16 1-4 14 10 9-11 9 1 14-14 3-4 13-15-4-12 8-9-10-15 4-3-14-14-5 4-13z"/>
      <text x="39" y="10" textAnchor="middle" stroke="none" fill={ink} fontSize="18" fontWeight="900" fontFamily="Arial,sans-serif">ISSUE</text><text x="39" y="26" textAnchor="middle" stroke="none" fill={ink} fontSize="14" fontFamily="monospace">Nº 01</text>
    </g>}
  </svg>
}

function ProjectPrint({ edition }: { edition: Edition }) {
  const uid='pr'+useId().replace(/[^a-zA-Z0-9_-]/g,'')
  return <svg className="stx-print" viewBox="0 0 360 230" preserveAspectRatio="xMidYMid meet" role="img" aria-label={edition.mark}>
    <defs><pattern id={uid+'p'} width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".9" fill="#183514" opacity=".4"/></pattern></defs>
    <rect width="360" height="230" fill={edition.color}/><rect width="360" height="230" fill={'url(#'+uid+'p)'}/>
    {edition.shape==='city' ? <g stroke="#193614" strokeWidth="2" strokeLinejoin="round">
      <path d="M-20 167 151 73l240 90M-10 205 174 110l184 72M46 230 213 146l173 70M60 119l235 112" fill="none" stroke="#fff5c3" strokeWidth="13"/>
      {([[30,115,35],[69,96,47],[106,139,58],[143,87,71],[182,113,54],[220,91,41],[245,145,57],[281,112,34],[78,177,34]] as const).map(([x,y,h],i)=><g key={x} transform={'translate('+x+' '+y+')'}><path d={'M0 0l22 11v-'+h+'l-22-11z'} fill="#f7f1bc"/><path d={'M22 11l16-9v-'+h+'l-16 9z'} fill={i%3===0?'#fe8850':'#8eba65'}/><path d={'M0 -'+h+'l16-9 22 11-16 9z'} fill="#fcdfa1"/><path d={'M6 -'+(h-13)+'l10 5m-10 3 10 5'} fill="none"/></g>)}
      <path d="M20 184 85 149l65 27 54-29 77 23 56-28" fill="none" stroke="#f06a2e" strokeWidth="5"/>{[[20,184],[150,176],[281,170],[337,142]].map(([cx,cy])=><circle key={cx} cx={cx} cy={cy} r="5" fill="#fff6c1"/>)}
    </g>:edition.shape==='ball'?<g stroke="#193614" fill="none" strokeWidth="2">
      <path fill="#1f663b" d="M25 40 323 25l18 158-299 25z"/><path stroke="#eeffd3" d="m41 52 266-14 16 133-267 22zm134-7 12 136m-141-90 41-2 6 69-42 5m259-93-38 2 6 61 38-4"/><ellipse cx="179" cy="112" rx="25" ry="26" stroke="#eeffd3"/>
      <path d="m87 133 52-50 49 49 54-65 45 13" stroke="#ffb8d3" strokeDasharray="6 4" strokeWidth="3"/>
      {[[87,133],[139,83],[188,132],[242,67],[287,80]].map(([cx,cy],i)=><g key={cx}><circle cx={cx} cy={cy} r="9" fill={i%2?'#ffb8d3':'#effb78'}/><circle cx={cx} cy={cy} r="3" fill="#183514"/></g>)}
    </g>:<g stroke="#193614" strokeWidth="2" fill="none">
      <path d="m29 44 256-11 45 147-273 22z" fill="#fbe8a3"/><path d="m41 54 72-4 7 43-70 9zm84-5 61-3 9 38-60 7zm75-4 79-4 14 41-82 2zm-144 66 69-8 12 71-70 9zm84-11 60-7 17 74-63 6zm74-7 81-4 22 73-86 4z" fill="#8db86a"/><path d="M100 44c114 93 13 86 144 144" stroke="#519ebd" strokeWidth="12"/><path d="m113 89 62-3 17 53-66 4z" stroke="#ed6433" strokeWidth="5" strokeDasharray="7 3"/><g transform="translate(249 48) rotate(-14)"><path d="M-28 0h56M0-21v42" strokeWidth="4"/><path d="m-18-10-13-12-8 5 14 13zm36 0 13-12 8 5-14 13zm-36 20-13 12-8-5 14-13zm36 0 13 12 8-5-14-13z" fill="#fff1ac"/><rect x="-9" y="-12" width="18" height="24" rx="4" fill="#ff9741"/></g>
    </g>}
  </svg>
}

export default function SweetExperience() {
  const [pull,setPull]=useState(0)
  const [active,setActive]=useState(0)
  const tabRefs=useRef<(HTMLButtonElement|null)[]>([])
  const project=editions[active] ?? editions[0]
  const select=(i:number) => setActive((i+editions.length)%editions.length)
  const onKey=(e:KeyboardEvent<HTMLButtonElement>,i:number)=>{
    let n=i
    if(e.key==='ArrowRight')n=(i+1)%editions.length
    else if(e.key==='ArrowLeft')n=(i+editions.length-1)%editions.length
    else if(e.key==='Home')n=0
    else if(e.key==='End')n=editions.length-1
    else return
    e.preventDefault();select(n);tabRefs.current[n]?.focus()
  }
  return <main className="stx" aria-label="Mubeen’s Field Supply print shop">
    <a className="stx-skip" href="#stx-collection">Skip to project rolls</a>
    <header className="stx-nav"><a href="/experiments">← Experiments</a><span className="stx-brand"><span aria-hidden="true">✳</span> FIELD SUPPLY</span><a href="/projects">All projects ↗</a></header>
    <section className="stx-hero" aria-labelledby="stx-hero-title" style={cssProps({'--unroll':pull+'%'})}>
      <div className="stx-hero-grid">
        <div className="stx-copy"><p className="stx-eye"><i/> Mubeen Khalid’s project press</p>
          <h1 id="stx-hero-title">Made<br/><span>to roll<span className="stx-dot">.</span></span></h1>
          <p className="stx-deck">Three computing projects, printed on imaginary rolls. Peel back a label and take one for a spin.</p>
          <a className="stx-jump" href="#stx-collection"><span aria-hidden="true">↓</span> Meet the rolls</a>
        </div>
        <div className="stx-board"><div className="stx-registration" aria-hidden="true">FIG. A <span>• • •</span> FRONT / 01</div>
          <Spool edition={editions[0]} amount={pull} hero/>
          <div className="stx-board-caption"><span>01 / 03</span> <span>HAND-ROLLED IDEAS</span></div>
        </div>
      </div>
      <div className="stx-peel-box">
        <div className="stx-peel-caption"><span>01 / LABEL TEST</span><b>{pull===100?'Edition revealed':'Pull the orange tab'}</b></div>
        <div className="stx-track-wrap"><div className="stx-rail" aria-hidden="true"><span>CityMind · field edition 01</span><i style={{left:'calc('+pull+'% - '+pull*.38+'px)'}}/></div>
          <input type="range" min="0" max="100" step="1" value={pull} aria-label="Peel the project label" aria-valuetext={pull===100?'Fully peeled, CityMind field edition revealed':pull+' percent peeled'} onChange={e=>setPull(Number(e.target.value))}/>
        </div>
        <button type="button" className="stx-peel-button" onClick={()=>setPull(pull===100?0:100)}>{pull===100?'Rewind ↺':'Peel it →'}</button>
      </div>
    </section>
    <div className="stx-band" aria-hidden="true"><div>{Array.from({length:8},(_,i)=><span key={i}> PRINTED CIRCUITS <b>✳</b> FIELD NOTES <b>✳</b></span>)}</div></div>
    <section id="stx-collection" className="stx-collection" aria-labelledby="stx-family-title">
      <div className="stx-kicker"><span>FIELD SUPPLY / CATALOGUE</span><span>THREE EDITIONS</span></div>
      <h2 id="stx-family-title">Pick a roll<span>.</span></h2>
      <div className="stx-tabs" role="tablist" aria-label="Project editions">{editions.map((ed,i)=><button type="button" key={ed.no} id={'stx-tab-'+i} aria-controls="stx-project" role="tab" aria-selected={active===i} tabIndex={active===i?0:-1} ref={el=>{tabRefs.current[i]=el}} onKeyDown={e=>onKey(e,i)} onClick={()=>select(i)} style={cssProps({'--ed-color':ed.color})}><i/>{ed.no} <strong>{['CityMind','Possession','SkySight'][i]}</strong></button>)}</div>
      <article className="stx-edition" id="stx-project" role="tabpanel" aria-labelledby={'stx-tab-'+active} tabIndex={0} style={cssProps({'--ed-color':project.color})}>
        <div className="stx-art-frame" key={project.code}><div className="stx-art-meta"><span>FIG. B / {project.no}</span><span>REG. MARK +</span></div><ProjectPrint edition={project}/><div className="stx-art-meta"><span>{project.code}</span><span>✳ FIELD PRESS</span></div></div>
        <div className="stx-ed-copy"><span className="stx-tag">{project.tag} / {project.no}</span><h3>{project.title}</h3><strong>{project.name}</strong><p>{project.desc}</p><button type="button" onClick={()=>select(active+1)}>Turn the roll <span aria-hidden="true">↻</span></button></div>
      </article>
      <p className="stx-colophon"><span aria-hidden="true">✳</span> End of this print run. <a href="/projects">Visit the project archive ↗</a></p>
    </section>
  </main>
}
