import { campuses, filterSites, origin, universities, type Campus } from "./sites";
import type { Move, start } from "./view";

const websites:Record<Campus["school"],string>={
  FAST:"www.nu.edu.pk",NUST:"nust.edu.pk",GIKI:"giki.edu.pk",Air:"www.au.edu.pk",
  Bahria:"www.bahria.edu.pk",LUMS:"lums.edu.pk",PU:"pu.edu.pk",GCU:"gcu.edu.pk",AKU:"www.aku.edu",ICP:"www.icp.edu.pk",
};
const key="portfolio.campus.visits.v1";
function saved(){
  try{
    const ids:unknown=JSON.parse(localStorage.getItem(key)??"[]");
    if(Array.isArray(ids))return new Set(campuses.filter(s=>ids.includes(s.id)).map(s=>s.id));
  }catch{/* Private windows can block storage. */}
  return new Set<string>();
}

const icon=(path:string)=>'<svg viewBox="0 0 24 24" height="22" width="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
const arrow=icon("M5 12h14M13 6l6 6-6 6");
const cross=icon("M6 6l12 12M6 18L18 6");
const globe='<span class="ca-orb" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
const controls=[["in","Zoom in","M5 12h14M12 5v14"],["left","Rotate left","M15 6l-6 6 6 6"],["right","Rotate right","M9 6l6 6-6 6"],["out","Zoom out","M5 12h14"]] as const;

// Only static catalogue data enters the markup, never search text or stored values.
const markup=`
  <div class="ca-pins">${campuses.slice(1,5).map(s=>`<button hidden class="ca-pin" aria-label="Visit ${s.title}"><span>${s.title}</span></button>`).join("")}</div>
  <select class="ca-lighting ca-glass" data-map aria-label="Campus lighting" title="Campus lighting" autocomplete="off">
    <option value="auto" selected>Real time</option>
    <option value="day">Day</option>
    <option value="gold">Golden Hour</option>
    <option value="night">Night</option>
  </select>
  <button class="ca-xp ca-glass" aria-label="View campus passport"><span>✦</span> <strong>0</strong> XP</button>
  <div class="ca-pan" data-map>
    <button class="ca-stick ca-glass" aria-label="Drag to pan. Press to reset view" title="Drag to pan · Click to reset"><span></span></button>
  </div>
  <div class="ca-pad" data-map>${controls.map(([id,label,path])=>`<button type="button" class="ca-glass ca-${id}" aria-label="${label}" title="${label}" data-move="${id}">${icon(path)}</button>`).join("")}</div>
  <section class="ca-card" aria-live="polite" hidden></section>
  <section class="ca-dock">
    <div class="ca-banner"><button class="ca-home" aria-label="Visit FAST Islamabad"><i></i>FAST Islamabad</button><button class="ca-tour">Start tour</button></div>
    <div class="ca-bar ca-glass">
      <button class="ca-reset" title="City overview" aria-label="City overview">${globe}</button>
      <button class="ca-browse" aria-haspopup="dialog">Explore campuses</button>
      <button class="ca-menu" aria-label="Campus directory" aria-haspopup="dialog">${icon("M5 8.5h14M5 15.5h14")}</button>
    </div>
  </section>
  <dialog class="ca-directory" aria-labelledby="ca-title" data-lenis-prevent>
    <div class="ca-list-top">
      <div class="ca-row"><span>PAKISTAN &nbsp; / &nbsp; CAMPUS ATLAS</span><button aria-label="Close directory">${cross}</button></div>
      <h1 id="ca-title">Campuses</h1>
      <p class="ca-about"></p>
      <label>${icon("M21 21l-5-5M18 10.5a7.5 7.5 0 1 0-15 0a7.5 7.5 0 1 0 15 0")}<input type="search" placeholder="Search university or city" aria-label="Search university or city"></label>
      <button class="ca-filter"></button>
    </div>
    <div class="ca-results"></div>
    <p class="ca-foot">A fictional city inspired by real institutions. Drag to pan, scroll or pinch to zoom. Use arrow keys to move and Home to reset.</p>
  </dialog>
  <span class="ca-progress" role="status">Building the city…</span>
`;

export function mount(host:HTMLElement,canvas:HTMLCanvasElement){
  host.innerHTML=markup;
  const abort=new AbortController(),options={signal:abort.signal};
  const el=<E extends HTMLElement=HTMLElement>(query:string)=>host.querySelector<E>(query)!;
  const all=(query:string)=>Array.from(host.querySelectorAll<HTMLButtonElement>(query));
  const modal=el<HTMLDialogElement>("dialog");
  const input=el<HTMLInputElement>("input");
  const results=el(".ca-results"),card=el(".ca-card"),stick=el(".ca-stick");
  const tour=el(".ca-tour"),progress=el(".ca-progress"),filter=el(".ca-filter");
  const pins=all(".ca-pin"),visited=saved();
  let view:ReturnType<typeof start>|undefined;
  let current=origin,onlyVisited=false,touring=false,temporary=false;
  let timer=0,panId=-1,dragged=false;
  function score(){
    el(".ca-xp strong").textContent=String(visited.size*100);
    el(".ca-xp").title=visited.size+" of "+campuses.length+" landmarks visited";
  }
  function stopTour(){
    window.clearTimeout(timer);touring=false;tour.textContent="Start tour";
  }
  function closeCard(){
    card.hidden=true;delete host.dataset["active"];stopTour();
  }
  function visit(site:Campus){
    if(modal.open)modal.close();
    current=site;
    visited.add(site.id);
    try{localStorage.setItem(key,JSON.stringify([...visited]));temporary=false;}catch{temporary=true;}
    score();view?.visit(site);
    const i=campuses.indexOf(site);
    host.dataset["active"]="true";
    card.hidden=false;
    card.innerHTML=`<div class="ca-row"><span>${touring?"GUIDED TOUR":"CAMPUS"} &nbsp; ${String(i+1).padStart(2,"0")} / ${campuses.length}</span><button aria-label="Close campus" data-action="close">${cross}</button></div>
      <h2>${site.title}</h2><p>${site.name}</p><small>${universities[site.school]}</small>
      <div class="ca-nav">
        <a href="https://${websites[site.school]}/" target="_blank" rel="noopener noreferrer">University ${icon("M6 18L18 6M6 6h12v12")}</a>
        <button data-action="previous" aria-label="Previous campus">${arrow}</button>
        <button data-action="next" aria-label="Next campus">${arrow}</button>
      </div>`;
    window.clearTimeout(timer);
    if(touring)timer=window.setTimeout(()=>{
      if(document.hidden){stopTour();return;}
      if(i===campuses.length-1){stopTour();visit(site);}
      else visit(campuses[i+1]!);
    },7700);
  }
  function choose(site:Campus){stopTour();visit(site);}
  function list(){
    const matches=filterSites(input.value).filter(s=>!onlyVisited||visited.has(s.id));
    el(".ca-about").textContent=visited.size+" of "+campuses.length+" landmarks visited"+(temporary?" · Saved for this session":"");
    filter.setAttribute("aria-pressed",String(onlyVisited));
    filter.textContent=onlyVisited?"✓ Visited · Show all":"Visited only";
    results.innerHTML=matches.map(s=>`<button data-campus="${s.id}">
      <span>${visited.has(s.id)?"✓":String(campuses.indexOf(s)+1).padStart(2,"0")}</span>
      <span><strong>${s.title}</strong><small>${s.name}</small></span>${arrow}
    </button>`).join("") || "<p>"+(onlyVisited&&!visited.size?"Visit a campus to earn your first 100 XP.":"No matching campuses.")+"</p>";
    results.scrollTop=0;
  }
  function directory(passport=false){
    if(touring)reset();
    onlyVisited=passport&&visited.size>0;
    el("#ca-title").textContent=passport?"Campus passport":"Campuses";
    input.value="";list();modal.showModal();
    if(matchMedia("(pointer:fine)").matches)input.focus();
  }
  function reset(){closeCard();view?.control("reset");}
  el(".ca-browse").onclick=el(".ca-menu").onclick=()=>directory();
  el(".ca-xp").onclick=()=>directory(true);
  el(".ca-reset").onclick=reset;
  el(".ca-home").onclick=()=>choose(origin);
  el(".ca-list-top button").onclick=()=>modal.close();
  modal.onclick=e=>{if(e.target===modal)modal.close();};
  input.oninput=list;
  input.onkeydown=e=>{
    if(e.key==="Enter"&&!e.isComposing)results.querySelector("button")?.click();
  };
  filter.onclick=()=>{onlyVisited=!onlyVisited;list();};
  results.onclick=e=>{
    const id=(e.target as Element).closest("button")?.dataset["campus"];
    const site=campuses.find(s=>s.id===id);
    if(site)choose(site);
  };
  tour.onclick=()=>{
    if(touring){stopTour();visit(current);return;}
    touring=true;tour.textContent="Stop tour";visit(card.hidden?origin:current);
  };
  card.onclick=e=>{
    const action=(e.target as Element).closest("button")?.dataset["action"];
    if(!action)return;
    if(action==="close"){reset();el(".ca-browse").focus();return;}
    const index=campuses.indexOf(current)+(action==="next"?1:-1);
    visit(campuses[(index+campuses.length)%campuses.length]!);
    el('[data-action="'+action+'"]').focus({preventScroll:true});
  };
  window.addEventListener("keydown",e=>{
    if(modal.open || e.target instanceof HTMLSelectElement)return;
    if(e.key==="Escape")reset();
    if(e.key==="/"&&!e.ctrlKey&&!e.metaKey&&e.target!==input){e.preventDefault();directory();}
  },options);
  all("[data-move]").forEach(button=>{
    button.onclick=()=>view?.control(button.dataset["move"] as Move);
  });
  pins.forEach((pin,i)=>{pin.onclick=()=>choose(campuses[i+1]!);});
  stick.onpointerdown=e=>{
    if(panId!==-1)return;
    panId=e.pointerId;dragged=false;stick.setPointerCapture(panId);
  };
  stick.onpointermove=e=>{
    if(panId!==e.pointerId)return;
    const rect=stick.getBoundingClientRect();
    const x=(e.clientX-rect.left)/rect.width*4-2,y=(e.clientY-rect.top)/rect.height*4-2;
    const d=Math.max(1,Math.hypot(x,y));
    if(Math.hypot(x,y)>.12)dragged=true;
    if(!dragged)return;
    el(".ca-stick span").style.transform="translate("+x/d*52+"%,"+y/d*52+"%)";
    view?.stick(x/d,y/d);
  };
  stick.onlostpointercapture=e=>{
    if(panId!==e.pointerId)return;
    panId=-1;view?.stick(0,0);el(".ca-stick span").style.transform="";
  };
  stick.onclick=e=>{if(!dragged||!e.detail)reset();};
  function fallback(){
    view?.dispose();view=undefined;stopTour();
    host.dataset["mode"]="still";
    progress.textContent="Still view · Campus directory available";
  }
  function setup(){
    if(abort.signal.aborted)return;
    import("./view").then(({start})=>{
      if(abort.signal.aborted)return;
      view=start(canvas,pins,el<HTMLSelectElement>(".ca-lighting"),choose,closeCard,()=>{
        host.dataset["mode"]="live";progress.textContent="";
      },fallback);
      if(!card.hidden)view.visit(current);
    }).catch(error=>{if(!abort.signal.aborted){console.error(error);fallback();}});
  }
  canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();fallback();},options);
  canvas.addEventListener("webglcontextrestored",setup,options);
  score();setup();
  return ()=>{abort.abort();stopTour();view?.dispose();host.replaceChildren();};
}
