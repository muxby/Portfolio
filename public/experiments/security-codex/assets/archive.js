(() => {
  'use strict';
  const root = document.documentElement;
  const stage = document.querySelector('[data-stage]');
  const panel = document.querySelector('[data-hero-panel]');
  const masthead = document.querySelector('[data-masthead]');
  const rail = document.querySelector('.chapter-rail');
  const railLinks = [...document.querySelectorAll('[data-rail]')];
  const chapters = [...document.querySelectorAll('[data-chapter]')];
  const surfaces = [...document.querySelectorAll('[data-tone]:not([data-masthead])')];
  const plates = [...document.querySelectorAll('.folio-art')];
  const reels = [...document.querySelectorAll('[data-reel]')];
  const micro = document.querySelector('[data-micro-mast]');
  const picker = document.querySelector('[data-picker]');
  const indexAction = masthead.querySelector('.mast-cta');
  const dossier = document.querySelector('[data-dossier-dialog]');
  const judgment = document.querySelector('[data-judgment]');
  const judgmentArt = judgment?.querySelector('[data-judgment-art]');
  const judgmentRange = judgment?.querySelector('[data-judgment-range]');
  const judgmentPinned = judgment?.querySelector('[data-judgment-pinned]');
  const judgmentContent = judgment?.querySelector('[data-judgment-content]');
  const stories = [...document.querySelectorAll('[data-story]')].map(node=>({
    node, control:node.querySelector('[data-story-control]'), hold:false, live:false, progress:NaN
  }));
  const judgmentControls = judgment?.querySelector('[data-judgment-controls]');
  const judgmentSummary = judgment?.querySelector('[data-judgment-summary]');
  const judgmentButtons = judgment ? [...judgment.querySelectorAll('[data-judgment-step]')] : [];
  const designCopy = {
    gather: 'Related telemetry gathers into a compact record the analyst can inspect.',
    carry: 'A summary of the evidence passes from the analyst to a separate reviewer.',
    review: 'The reviewer receives the packet. A consequential decision still requires human approval.'
  };
  const stepPosition = {gather:.30,carry:.63,review:.98};
  const briefTargets = [stage,...reels].map(element => [element,element.querySelector('.pinned-brief'),element.querySelector('[data-open-detail]')]);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const enoughHeight = matchMedia('(min-height: 531px)');
  const wide = matchMedia('(min-width: 753px)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const depth = stage.querySelector('[data-depth-stage]');
  const controls = document.querySelector('[data-motion-controls]');
  const motionToggle = document.querySelector('[data-motion-toggle]');
  const motionStatus = document.querySelector('[data-motion-status]');
  const quietKey = 'security-codex:quiet-motion';
  let quiet = false;
  try { quiet = localStorage.getItem(quietKey) === 'yes'; } catch { /* visit only */ }
  let lenis = null;
  let queued = false;
  let geometryDirty = true, layout = null, renderPending = true, snapPending = true;
  let frameTime = 0, paintedScroll = NaN, lastActual = NaN;
  let pendingFocus=null,pendingScrollControl=null;
  let coldHash=performance.getEntriesByType('navigation')[0]?.type==='navigate'?location.hash:'';
  let reviewChoice=null,reviewProgress=0,reviewStage='';
  let judgmentStarted=false,judgmentReady=false;
  let stageVisible = true;
  let depthStarted = false;
  let depthReady = false;
  let pointerX = 0, pointerY = 0, targetX = 0, targetY = 0;
  let lastBlend = -1, lastDepthX = 2, lastDepthY = 2;
  let active = '';
  let lastTone = '';
  let lastRailTone = '';
  let lastScene = -1;
  let lastPanelState = false;
  let revealObserver=null;
  const briefState=[];
  const decodeCache=new Map();

  const clamp = (n) => Math.min(1, Math.max(0, n));
  const eased = (n) => n * n * (3 - 2 * n);
  function motion() { return !quiet && !reduce.matches && enoughHeight.matches; }
  function settleWheel() {
    if (lenis?.isScrolling === 'smooth') lenis.reset();
  }
  function configureWheel() {
    const wanted=motion() && finePointer.matches && typeof window.Lenis==='function';
    if (!wanted && lenis) { lenis.destroy(); lenis=null; }
    if (wanted && !lenis) {
      lenis=new window.Lenis({
        autoRaf:false, smoothWheel:true, syncTouch:false, anchors:false,
        allowNestedScroll:true, duration:.86, wheelMultiplier:.94,
        easing: t => 1 - (1-t)**3,
        prevent: node => node.matches('dialog,.edition-picker nav'),
        virtualScroll: ({deltaX,deltaY,event}) => {
          if (event.type!=='wheel' || event.ctrlKey || event.shiftKey || Math.abs(deltaX)>Math.abs(deltaY)) return false;
          // This archive and the wheel integrator share one scroll frame.
          nextFrame();
        }
      });
    }
  }
  function measureLayout() {
    const view=Math.max(1,innerHeight);
    const baseInset=(parseFloat(getComputedStyle(root).getPropertyValue('--top'))||52)+9;
    let inset=baseInset;
    if(judgmentRange && judgmentContent) {
      const height=judgmentContent.offsetHeight;
      const fits=height+baseInset+12<=view;
      const sticky=motion() && fits && CSS.supports('position','sticky');
      inset=Math.round(Math.max(baseInset,Math.min(view*.31,view-height-95)));
      judgmentRange.toggleAttribute('data-stick',sticky);
      write(judgmentRange,'--handoff-top',inset,'px');
    }
    const y=scrollY;
    const measure=(node)=>{
      const rect=node.getBoundingClientRect();
      return {top:rect.top+y,bottom:rect.bottom+y,height:rect.height};
    };
    const range=judgmentRange?.hasAttribute('data-stick')?measure(judgmentRange):null;
    const pin=range?{start:range.top-inset,end:range.bottom-inset-judgmentPinned.offsetHeight,range}:null;
    layout={
      view,width:root.clientWidth,
      boxes:new Map(surfaces.map(node=>[node,measure(node)])),
      chapterRows:chapters.map(node=>[node.id,measure(node).top]),
      artRows:plates.map(node=>[node,measure(node)]),
      storyRows:stories.map(story=>[story,measure(story.node)]),
      review:judgmentArt?measure(judgmentArt):null,
      reviewSection:judgment?measure(judgment):null,
      reviewPin:pin && pin.end>pin.start ? pin : null
    };
    geometryDirty=false;
  }
  function nextFrame() {
    if (queued || document.hidden) return;
    queued=true;
    requestAnimationFrame(frame);
  }
  function queue() {
    renderPending=true;
    nextFrame();
  }
  function invalidate() {
    geometryDirty=true;
    queue();
  }
  function jumpFrame() {
    snapPending=true;
    queue();
  }
  function frame(now) {
    queued=false;
    if(document.hidden) {frameTime=0; return;}
    lenis?.raf(now);
    const wheelMoving=lenis?.isScrolling==='smooth';
    const dt=frameTime? Math.min(56,Math.max(1,now-frameTime)):16.7;
    frameTime=now;
    if(pendingScrollControl) {
      pendingScrollControl.scrollIntoView({block:'nearest'});
      pendingScrollControl=null;
      geometryDirty=true;
    }
    if(geometryDirty || !layout) measureLayout();
    if(coldHash) {
      const fragment=coldHash; coldHash='';
      if(fragment==='#catalog'||fragment==='#top') scrollTo(0,0);
      else document.getElementById(fragment.slice(1))?.scrollIntoView({block:'start'});
    }
    const y=scrollY, on=motion();
    const first=snapPending || !Number.isFinite(paintedScroll);
    snapPending=false;
    const before=paintedScroll;
    if(first || !on || wheelMoving) paintedScroll=y;
    else paintedScroll+=(y-paintedScroll)*(1-Math.exp(-dt/100));
    if(Math.abs(y-paintedScroll)<.45) paintedScroll=y;
    if(renderPending || y!==lastActual || paintedScroll!==before) {
      renderPending=false;
      update(paintedScroll,y);
      lastActual=y;
    }
    if(pendingFocus) {
      pendingFocus.focus({preventScroll:true});
      pendingFocus=null;
    }
    const pointerTurning=animateDepth(dt);
    const reviewTurning=animateJudgment(dt,y,paintedScroll,first);
    const episodeTurning=animateStories(dt,y,paintedScroll,first);
    if(wheelMoving || (on && paintedScroll!==y) || pointerTurning || reviewTurning || episodeTurning) nextFrame();
    else frameTime=0;
  }
  function resetPointer() {
    targetX = targetY = 0;
    nextFrame();
  }
  function animateDepth(dt) {
    if (!depth || !depthReady || !motion() || !stageVisible) {
      if (depth && !depth.hidden) depth.hidden = true;
      pointerX = pointerY = 0;
      if (lastDepthX !== 0) stage.style.setProperty('--depth-x','0');
      if (lastDepthY !== 0) stage.style.setProperty('--depth-y','0');
      lastDepthX = lastDepthY = 0;
      lastBlend = -1;
      return false;
    }
    if (depth.hidden) depth.hidden = false;
    // No viewport or DOM measurements here: fine-pointer input only updates
    // these targets; layout is read separately on actual scroll/resize.
    const weight=1-Math.exp(-dt/75);
    pointerX+=(targetX-pointerX)*weight;
    pointerY+=(targetY-pointerY)*weight;
    const activeMotion = Math.abs(targetX - pointerX) > .0015 || Math.abs(targetY - pointerY) > .0015;
    if (!activeMotion) {
      pointerX = targetX;
      pointerY = targetY;
    }
    const scrollPart = Math.max(0, lastScene);
    const blend = eased(clamp(Math.max(Math.abs(pointerX), Math.abs(pointerY), scrollPart * 2.1) / .45)) *
      (1 - eased(clamp((scrollPart - .60) / .21)));
    if (Math.abs(pointerX - lastDepthX) > .0014 || pointerX === 0 && lastDepthX !== 0) {
      stage.style.setProperty('--depth-x', pointerX.toFixed(4));
      lastDepthX = pointerX;
    }
    if (Math.abs(pointerY - lastDepthY) > .0014 || pointerY === 0 && lastDepthY !== 0) {
      stage.style.setProperty('--depth-y', pointerY.toFixed(4));
      lastDepthY = pointerY;
    }
    if (Math.abs(blend - lastBlend) > .0014 || blend === 0 && lastBlend !== 0) {
      depth.style.setProperty('--depth-blend', blend.toFixed(4));
      lastBlend = blend;
    }
    return activeMotion;
  }
  function allowsMasks() {
    return motion() && !navigator.connection?.saveData &&
      (CSS.supports('mask-image','url("x")') || CSS.supports('-webkit-mask-image','url("x")'));
  }
  function decodeLocal(url) {
    if(!decodeCache.has(url)) {
      const image=new Image();
      image.src=url;
      decodeCache.set(url,image.decode());
    }
    return decodeCache.get(url);
  }
  function launchDepth() {
    if(!depth || depthStarted || !allowsMasks()) return;
    depthStarted=true;
    const poster=stage.querySelector('.art-opening-paint');
    const paths=['depth-mask-woodland.svg','depth-mask-figures.svg','depth-mask-drapery.svg','depth-air.svg'];
    const prepare=()=>Promise.all(paths.map(path=>decodeLocal(new URL(path,poster.src).href))).then(()=>{
      depthReady=true;
      depth.dataset.depthReady='true';
      queue();
    }).catch(()=>{depthReady=false;});
    const startIdle=()=>{
      if('requestIdleCallback' in window) requestIdleCallback(prepare,{timeout:900});
      else setTimeout(prepare,32);
    };
    poster.decode().then(startIdle).catch(()=>{ /* Original still remains independent. */ });
  }
  function launchJudgment() {
    if(!judgmentArt || judgmentStarted || !allowsMasks()) return;
    judgmentStarted=true;
    const poster=judgmentArt.querySelector('.judgment-poster');
    // This scene has its own gate; an optional cover sky/air asset failure
    // does not prevent the two independently verified figure masks loading.
    Promise.all([poster.decode(),...[...judgmentArt.querySelectorAll('.judgment-cutout')].map(image=>image.decode()),...['judgment-mask-analyst.svg','judgment-mask-reviewer.svg']
      .map(path=>decodeLocal(new URL(path,poster.src).href))]).then(()=>{
      judgmentReady=true;
      queue();
    }).catch(()=>{judgmentReady=false;});
  }
  if (depth) {
    stage.addEventListener('pointermove', (event) => {
      if (!motion() || !stageVisible || !finePointer.matches || event.pointerType !== 'mouse') return;
      if (document.querySelector('[data-search-dialog]').open) return;
      targetX=clamp(event.clientX/Math.max(1,layout?.width||innerWidth))*2-1;
      targetY=clamp(event.clientY/(layout?.view||innerHeight))*2-1;
      nextFrame();
    }, {passive:true});
    stage.addEventListener('pointerleave', resetPointer, {passive:true});
    window.addEventListener('blur', resetPointer);
    finePointer.addEventListener('change', resetPointer);
  }
  const phase=(value,a,b)=>eased(clamp((value-a)/(b-a)));
  const lastStyle=new WeakMap();
  function write(node,key,value,unit='') {
    const text=Number(value).toFixed(4)+unit;
    let state=lastStyle.get(node);
    if(!state) {state=new Map();lastStyle.set(node,state);}
    if(state.get(key)===text) return;
    state.set(key,text); node.style.setProperty(key,text);
  }
  function updateReviewStage(key) {
    if(key===reviewStage) return;
    reviewStage=key;
    judgment.dataset.judgmentState=key;
    judgmentSummary.textContent=designCopy[key];
    for(const button of judgmentButtons) button.setAttribute('aria-pressed',String(button.dataset.judgmentStep===key));
  }
  function animateJudgment(dt,actual,painted,jumped) {
    if(!judgmentArt || !layout.review) return false;
    const {review,view,reviewPin}=layout;
    const targetBounds=reviewPin?.range||review;
    const visible=targetBounds.top-actual<view+22 && targetBounds.bottom-actual>-22;
    if(targetBounds.top-actual<view+460 && targetBounds.bottom-actual>-460) launchJudgment();
    const enhanced=motion() && judgmentReady;
    judgmentArt.toggleAttribute('data-enhanced',enhanced);
    if(reviewChoice && Math.abs(actual-reviewChoice.y)>Math.max(28,view*.042)) reviewChoice=null;
    const first=review.top-view*.78, span=Math.max(1,review.bottom-view*.22-first);
    const room=reviewPin?reviewPin.end-reviewPin.start:1;
    const pinPhase=reviewPin?clamp((painted-reviewPin.start)/room):null;
    const inDwell=Boolean(reviewPin && actual>=reviewPin.start+room*.765 && actual<=reviewPin.end+8);
    if(reviewPin) {
      const state=actual<reviewPin.start?'enter':actual>=reviewPin.end?'released':inDwell?'dwell':'hold';
      if(judgmentRange.dataset.pinState!==state) judgmentRange.dataset.pinState=state;
      write(judgmentRange,'--handoff-pin',pinPhase);
    } else judgmentRange?.removeAttribute('data-pin-state');
    // Finish and hold the review while sticky; the following text sits
    // in normal flow and can enter under the finished plate without a gap.
    const target=reviewChoice?stepPosition[reviewChoice.key]:reviewPin?clamp(pinPhase/.735):clamp((painted-first)/span);
    const live=enhanced && visible && !jumped && !(!reviewChoice && inDwell);
    if(!live) reviewProgress=(!reviewChoice && inDwell)?1:target;
    else reviewProgress+=(target-reviewProgress)*(1-Math.exp(-dt/(reviewChoice?148:78)));
    if(Math.abs(target-reviewProgress)<.0017 || (!reviewChoice && inDwell)) reviewProgress=(!reviewChoice && inDwell)?1:target;
    if(visible || reviewChoice) {
      const key=reviewChoice?.key || (reviewProgress<.41?'gather':reviewProgress<.82?'carry':'review');
      updateReviewStage(key);
    }
    if(!enhanced || !visible) return false;
    const gather=phase(reviewProgress,.04,.40);
    const handoff=phase(reviewProgress,.35,.80);
    const ack=phase(reviewProgress,.78,.97);
    write(judgmentArt,'--j-gather',gather);
    write(judgmentArt,'--j-handoff',handoff);
    write(judgmentArt,'--j-ack',ack);
    write(judgmentArt,'--j-lift',Math.sin(Math.PI*handoff));
    write(judgmentArt,'--j-progress',reviewProgress);
    return reviewProgress!==target;
  }
  function animateStories(dt,actual,painted,jumped) {
    if(!layout.storyRows.length || !motion()) return false;
    const view=layout.view;
    let turning=false;
    for(const [story,rect] of layout.storyRows) {
      const inView=rect.top-actual<view+32 && rect.bottom-actual>-32;
      if(!inView) {
        story.live=false;
        story.progress=NaN;
        continue;
      }
      const a=rect.top-view*.89;
      const travel=Math.max(320,rect.height+view*.61);
      const wanted=story.hold?1:clamp((painted-a)/travel);
      if(!story.live || jumped || !Number.isFinite(story.progress)) story.progress=wanted;
      else story.progress+=(wanted-story.progress)*(1-Math.exp(-dt/92));
      story.live=true;
      if(Math.abs(wanted-story.progress)<.0023) story.progress=wanted;
      if(story.progress!==wanted) turning=true;
      write(story.node,'--episode-progress',story.progress);
      const stage=story.progress>=.995?'resolved':story.progress>.015?'playing':'entry';
      if(story.node.dataset.storyState!==stage) story.node.dataset.storyState=stage;
    }
    return turning;
  }
  for(const story of stories) story.control?.addEventListener('click',()=>{
    story.hold=!story.hold;
    story.control.setAttribute('aria-pressed',String(story.hold));
    story.control.textContent=story.hold?'Return to scroll':'Hold the final plate';
    nextFrame();
  });
  if(judgmentControls) {
    judgmentControls.hidden=false;
    updateReviewStage('gather');
    for(const button of judgmentButtons) button.addEventListener('click',()=>{
      reviewChoice={key:button.dataset.judgmentStep,y:scrollY};
      updateReviewStage(reviewChoice.key);
      nextFrame();
    });
  }
  function setBrief(i,amount) {
    const [,brief,link]=briefTargets[i];
    const canFocus=amount>.75 || brief.contains(document.activeElement);
    if(briefState[i]===canFocus) return;
    briefState[i]=canFocus;
    brief.toggleAttribute('data-brief-live',canFocus);
    brief.toggleAttribute('inert',!canFocus);
    link.tabIndex=canFocus?0:-1;
    if(canFocus) brief.removeAttribute('aria-hidden');
    else brief.setAttribute('aria-hidden','true');
  }

  function update(pos,actual) {
    const on=motion(),{view,width,boxes,chapterRows,artRows}=layout;
    const stageBox=boxes.get(stage);
    stageVisible=stageBox.bottom-actual>0 && stageBox.top-actual<view;
    if(!stageVisible) targetX=targetY=0;
    const ratio=on?Math.max(0,(pos-stageBox.top)/view):0;
    const timeline = wide.matches ? ratio : ratio * 1.22;
    const scene = on ? clamp(timeline / 1.52) : 0;
    if (Math.abs(scene-lastScene)>.0005) {
      lastScene=scene; write(stage,'--scene',scene);
    }

    // Independent native-scroll tracks: cover navigation travels to fixed
    // corners first; artwork, headline, media, reading wash, and dossiers
    // each occupy their own later beats measured in actual viewport heights.
    const panelW=wide.matches ? 340 : Math.min(300,width-36);
    const panelH=wide.matches ? 464 : Math.min(500,view*.81);
    const tx0=(width-panelW)*.5+(wide.matches?20:19);
    const ty0=(view-panelH)*.5+(wide.matches?20:19);
    const iy0=(view-panelH)*.5+(wide.matches?242:panelH*.45);
    const u=clamp(ratio/.68);
    const titleTravel=1-Math.pow(1-u,2.50);
    const listTravel=1-Math.pow(1-u,2.15);
    if (wide.matches) {
      write(stage,'--title-dx',(12-tx0)*titleTravel,'px');
      write(stage,'--title-dy',(62-ty0)*titleTravel,'px');
      write(stage,'--title-scale',1-titleTravel*.65);
      write(stage,'--links-dx',(12-tx0)*listTravel,'px');
      write(stage,'--links-dy',(view*.697-iy0)*titleTravel,'px');
      write(stage,'--links-width',300-155*titleTravel,'px');
    } else {
      write(stage,'--title-dx',-28*titleTravel,'px');
      write(stage,'--title-dy',-118*titleTravel,'px');
      write(stage,'--title-scale',1-titleTravel*.21);
      write(stage,'--links-dx',-14*listTravel,'px');
      write(stage,'--links-dy',-82*titleTravel,'px');
      write(stage,'--links-width',panelW-38,'px');
    }
    write(stage,'--frame-opacity',1-phase(ratio,.025,.49));
    write(stage,'--moving-index-opacity',1-phase(ratio,.62,.79));
    const fixedOpacity=on?phase(ratio,.62,.79):1;
    write(rail,'--fixed-index-opacity',fixedOpacity);
    write(micro,'--fixed-index-opacity',fixedOpacity);
    write(stage,'--subtitle-opacity',1-phase(ratio,.12,.47));
    write(stage,'--portrait-opacity',phase(timeline,.99,2.02));
    write(stage,'--chapter-opacity',phase(timeline,1.13,1.56)*(1-phase(timeline,1.84,2.38)));
    const wash=on ? phase(timeline,2.68,4.03) : 0;
    write(stage,'--wash',wash*.94);
    stage.dataset.tone=wash>.58?'light':'dark';
    const brief=on ? phase(timeline,1.94,2.54)*(1-phase(timeline,2.63,3.30)) : 0;
    write(stage,'--brief',brief); write(stage,'--brief-rise',phase(timeline,2.60,3.40));
    write(stage,'--rubric',phase(timeline,2.28,2.59));
    write(stage,'--collage',phase(timeline,2.48,3.46));
    write(stage,'--bridge',phase(timeline,3.43,4.11));
    write(stage,'--bridge-text',phase(timeline,3.53,4.07));
    write(stage,'--dossier-ink',phase(timeline,2.50,2.92));
    write(stage,'--dossier-signal',phase(timeline,2.63,3.68));
    write(stage,'--dossier-evidence',phase(timeline,2.82,3.83));
    write(stage,'--dossier-review',phase(timeline,3.04,4.00));
    setBrief(0,brief);

    for (let i=0;i<reels.length;i++) {
      const reel=reels[i],box=boxes.get(reel),len=Math.max(1,box.height-view);
      const rp=on?clamp((pos-box.top)/len):0;
      const b=on?phase(rp,.20,.56)*(1-phase(rp,.61,.95)):0;
      const paper=on?phase(rp,.63,.99):0;
      reel.dataset.tone=paper>.58?'light':'dark';
      write(reel,'--reel',rp);write(reel,'--reel-title-opacity',1-phase(rp,.19,.54));
      write(reel,'--brief',b);write(reel,'--brief-rise',phase(rp,.65,.98));write(reel,'--rubric',phase(rp,.46,.62));write(reel,'--wash',paper*.94);
      write(reel,'--collage',phase(rp,.51,.97));
      setBrief(i+1,b);
    }

    // The index action focuses this panel. Never leave that focus on controls
    // after the cover has handed navigation over to the fixed masthead.
    const hidePanel=on && ratio>.793;
    if(hidePanel && panel.contains(document.activeElement)) indexAction.focus({preventScroll:true});
    if (hidePanel!==lastPanelState) {
      lastPanelState=hidePanel;
      panel.toggleAttribute('data-index-gone',hidePanel);
      panel.toggleAttribute('inert',hidePanel);
      if(hidePanel) panel.setAttribute('aria-hidden','true');
      else panel.removeAttribute('aria-hidden');
    }
    const line=Math.max(40,view*.32);
    const current=chapterRows.findLast(([,top])=>top-actual<=line)?.[0] || (ratio>.682?'defense':'');
    const hiddenRail=!wide.matches || (on?ratio<=.615:actual<view*.78);
    if(rail.hidden!==hiddenRail) rail.hidden=hiddenRail;
    if(micro.hidden!==hiddenRail) micro.hidden=hiddenRail;
    rail.toggleAttribute('inert',on&&ratio<.692);
    const toneAt=(point)=>surfaces.find(el=>{const box=boxes.get(el); return box.top-actual<=point && box.bottom-actual>point})?.dataset.tone || 'light';
    const tone=toneAt(23);
    const section=layout.reviewSection;
    masthead.toggleAttribute('data-handoff',Boolean(section && section.top-actual<=Math.min(220,view*.22) && section.bottom>actual));
    masthead.toggleAttribute('data-mixed',toneAt(8)!==toneAt(43));
    if (lastTone!==tone) {lastTone=tone;masthead.dataset.tone=tone}
    if(!root.hasAttribute('data-ui-ready')) root.setAttribute('data-ui-ready','')
    if (!hiddenRail) {
      const railTone=toneAt(view*.75);
      if(lastRailTone!==railTone){lastRailTone=railTone;rail.dataset.tone=railTone}
    }
    if(current!==active) {
      active=current;
      for(const link of railLinks) {
        if(link.hash==='#'+current) link.setAttribute('aria-current','location');
        else link.removeAttribute('aria-current');
      }
    }
    if(on) for(const [plate,rect] of artRows) {
      if(rect.bottom-actual<-32 || rect.top-actual>view+32) continue;
      const t=clamp((pos+view-rect.top)/(view+rect.height));
      write(plate,'--paper-progress',t);
      write(plate,'--dossier-ink',phase(t,.08,.33));
      write(plate,'--dossier-signal',phase(t,.15,.66));
      write(plate,'--dossier-evidence',phase(t,.24,.81));
      write(plate,'--dossier-review',phase(t,.36,.92));
    }
  }

  function configureMotion() {
    root.classList.toggle('motion', motion());
    configureWheel();
    for(const story of stories) {
      if(story.control) story.control.hidden=!motion();
      if(!motion()) {
        story.node.style.removeProperty('--episode-progress');
        lastStyle.get(story.node)?.delete('--episode-progress');
        story.node.removeAttribute('data-story-state');
        story.live=false;
        story.progress=NaN;
      }
    }
    controls.hidden = false;
    motionToggle.disabled = reduce.matches;
    motionToggle.setAttribute('aria-pressed', String(quiet || reduce.matches));
    motionStatus.textContent = reduce.matches ? 'Your system already asks for reduced motion.' : quiet
      ? 'Scroll and pointer effects are paused.'
      : 'Suppresses scroll and pointer effects.';
    if (!motion()) targetX = targetY = 0;
    else launchDepth();
    revealObserver?.disconnect();
    for (const el of document.querySelectorAll('[data-reveal]')) el.removeAttribute('data-pending');
    if (motion() && 'IntersectionObserver' in window) {
      revealObserver = new IntersectionObserver((items, observer) => {
        for (const {isIntersecting, target} of items) {
          if (!isIntersecting) continue;
          target.removeAttribute('data-pending');
          observer.unobserve(target);
        }
      }, {rootMargin:'0px 0px -1.5% 0px', threshold:.08});
      for (const el of document.querySelectorAll('[data-reveal]')) {
        if (el.getBoundingClientRect().top < innerHeight) continue;
        el.setAttribute('data-pending','');
        revealObserver.observe(el);
      }
    }
    geometryDirty=true;
    jumpFrame();
  }
  // History and bookmarks keep the first usable view tied to native anchors.
  stage.addEventListener('focusout', queue);
  panel.addEventListener('focusin', queue);
  for (const media of [reduce, enoughHeight, wide, finePointer]) media.addEventListener('change', configureMotion);
  motionToggle.addEventListener('click', () => {
    if (reduce.matches) return;
    quiet = !quiet;
    try { localStorage.setItem(quietKey, quiet ? 'yes' : 'no'); } catch { /* visit only */ }
    pendingScrollControl=motionToggle;
    configureMotion();
  });
  // A scroll inside a tall chapter list belongs to that list, not the page.
  let pickerY=0;
  const pickerSummary=picker.querySelector('summary');
  function closePicker() {
    if(!picker.open) return;
    if(picker.contains(document.activeElement)) pickerSummary.focus({preventScroll:true});
    picker.open=false;
  }
  picker.addEventListener('toggle',()=>{if(picker.open) pickerY=scrollY;});
  picker.addEventListener('keydown',event=>{
    if(event.key==='Escape' && picker.open){event.preventDefault();closePicker();}
  });
  addEventListener('scroll',()=>{
    if(picker.open && Math.abs(scrollY-pickerY)>8) closePicker();
    nextFrame();
  },{passive:true});
  addEventListener('resize',invalidate,{passive:true});
  addEventListener('hashchange',()=>{settleWheel();jumpFrame();},{passive:true});
  // Keyboard, scrollbar dragging, browser history and native anchors should
  // never have to fight against residual mouse-wheel inertia.
  addEventListener('pointerdown',settleWheel,{passive:true,capture:true});
  addEventListener('keydown',event=>{
    if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(event.key)) settleWheel();
  },{passive:true,capture:true});
  addEventListener('pageshow',()=>{geometryDirty=true;jumpFrame();},{passive:true});
  addEventListener('popstate',()=>{settleWheel();jumpFrame();},{passive:true});
  document.addEventListener('visibilitychange',()=>{frameTime=0;if(!document.hidden) jumpFrame();});
  if('ResizeObserver' in window) {
    const observer=new ResizeObserver(invalidate);
    observer.observe(document.querySelector('main'));
    if(judgmentArt) observer.observe(judgmentArt);
  }
  document.fonts?.ready.then(invalidate);
  configureMotion();

  const dialog = document.querySelector('[data-search-dialog]');
  const open = document.querySelector('[data-open-search]');
  const close = document.querySelector('[data-close-search]');
  const query = document.querySelector('[data-query]');
  const results = document.querySelector('[data-results]');
  const resultStatus = document.querySelector('[data-results-status]');
  const projects = [...document.querySelectorAll('[data-search]')].map((project) => ({
    id: project.id,
    label: project.dataset.name,
    text: project.querySelector('.project-copy').textContent.trim(),
    search: [project.dataset.name, project.dataset.slug, project.querySelector('.project-copy').textContent, project.dataset.section].join(' ').toLowerCase(),
    section: project.dataset.section
  }));
  let lastFocus = null;
  let nextTarget = null;
  let lock = '';

  function showResults() {
    const words = query.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const matches = projects.filter((p) => words.every((word) => p.search.includes(word)));
    const frag = document.createDocumentFragment();
    for (const project of matches) {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = '#' + project.id;
      a.dataset.projectResult = project.id;
      const title = document.createElement('strong'), detail = document.createElement('span');
      title.textContent = project.label;
      detail.textContent = project.section + ' · ' + project.text;
      a.append(title, detail);
      li.append(a);
      frag.append(li);
    }
    results.replaceChildren(frag);
    resultStatus.textContent = matches.length
      ? matches.length + (matches.length === 1 ? ' project' : ' projects')
      : 'No projects found. Try another search.';
  }
  function showSearch() {
    if (dialog.open) return;
    settleWheel();
    const current = document.activeElement;
    lastFocus = current instanceof HTMLElement && current !== document.body ? current : open;
    nextTarget = null;
    if (depth) resetPointer();
    lock = root.style.overflow;
    root.style.overflow = 'hidden';
    query.value = '';
    showResults();
    dialog.showModal();
    query.focus();
  }
  if (typeof dialog.showModal === 'function') {
    open.hidden = false;
    open.addEventListener('click', showSearch);
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (e) => {
      if (e.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dialog.close();
    });
    dialog.addEventListener('close', () => {
      root.style.overflow = lock;
      if (nextTarget) {
        const target = nextTarget;
        nextTarget = null;
        const h = '#' + target.id;
        if (location.hash !== h) history.pushState(null, '', h);
        target.focus({preventScroll:true});
        target.scrollIntoView({block:'start'});
        jumpFrame();
      } else if (lastFocus?.isConnected) lastFocus.focus({preventScroll:true});
    });
    query.addEventListener('input', showResults);
    results.addEventListener('click', (event) => {
      const link = event.target.closest?.('a[data-project-result]');
      if (!link || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      const target = document.getElementById(link.dataset.projectResult);
      if (!target) return;
      event.preventDefault();
      nextTarget = target;
      dialog.close();
    });
    dialog.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && event.target === query) {
        if (results.querySelectorAll('a').length === 1) {
          event.preventDefault();
          results.querySelector('a').click();
        }
      }
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      const links = [...results.querySelectorAll('a')];
      if (!links.length) return;
      const current = links.indexOf(document.activeElement);
      if (current < 0 && event.key === 'ArrowUp') return;
      event.preventDefault();
      const next = current < 0 ? 0 : event.key === 'ArrowDown' ? Math.min(current + 1, links.length - 1) : current - 1;
      (links[next] || query).focus();
    });
    document.addEventListener('keydown', (event) => {
      if (dialog.open || event.repeat || event.altKey || event.shiftKey) return;
      if (event.target instanceof Element && event.target.closest('input,textarea,select,[contenteditable],dialog')) return;
      if ((event.key === '/' && !event.metaKey && !event.ctrlKey) || (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey))) {
        event.preventDefault();
        showSearch();
      }
    });
  }
  let priorDossier=null;
  let dossierJump='';
  const dossierLink=dossier.querySelector('[data-dossier-link]');
  const dossierImage=dossier.querySelector('[data-dossier-image]');
  const dossierText=dossier.querySelector('[data-dossier-text]');
  function followHash(hash) {
    const dest=document.getElementById(hash.replace(/^#/,''));
    if (!dest) return;
    settleWheel();
    if(location.hash!==hash) history.pushState(null,'',hash);
    if(hash==='#catalog'||hash==='#top') {
      scrollTo(0,0);
      pendingFocus=hash==='#catalog'?panel:dest;
      jumpFrame();
      return;
    }
    dest.scrollIntoView({block:'start'});
    const named=dest.dataset.focus && document.getElementById(dest.dataset.focus);
    (named || dest.querySelector('h2[tabindex],h3[tabindex]') || dest).focus({preventScroll:true});
    jumpFrame();
  }
  dossier.querySelector('[data-close-dossier]').addEventListener('click',()=>dossier.close());
  dossierLink.addEventListener('click',event=>{
    event.preventDefault(); dossierJump=dossierLink.hash; dossier.close();
  });
  dossier.addEventListener('close',()=>{
    if(dossierJump){const current=dossierJump;dossierJump='';followHash(current);}
    else priorDossier?.focus({preventScroll:true});
  });
  document.addEventListener('click',(event)=>{
    if (picker.open && !picker.contains(event.target)) picker.open=false;
    if(event.defaultPrevented||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey) return;
    const anchor=event.target.closest?.('a[href^="#"]');
    if(!anchor) return;
    if(anchor.dataset.openDetail && typeof dossier.showModal==='function') {
      event.preventDefault();
      const name=anchor.dataset.openDetail[0].toUpperCase()+anchor.dataset.openDetail.slice(1);
      const entry=projects.find(project=>project.section===name);
      priorDossier=anchor;
      dossierJump='';
      dossier.querySelector('#dossier-title').textContent=name+' illustrated dossier';
      dossierImage.src=anchor.querySelector('img').src;
      dossierText.textContent=entry?.text || '';
      dossierLink.href=anchor.getAttribute('href');
      dossier.showModal();
      return;
    }
    event.preventDefault();
    if(picker.open) picker.open=false;
    followHash(anchor.hash);
  });
})();
