// One readable enemy turn per answered question; no attacks while reading.
window.DefenseRules={
 pattern(encounter,turn,effect){const chapter=Math.floor(encounter/4),boss=encounter%4===3;const patterns=effect==='enemy-spell'?[['dodge'],['dodge','parry'],['parry','dodge','block']]:effect==='hammer'?[['block'],['parry','block'],['dodge','parry','block']]:[['block'],['dodge','block'],['parry','dodge','block']];const index=chapter===0&&!boss?0:chapter===0?1:chapter===1?(turn%2?1:0):turn%3===0?2:1;return {actions:patterns[index].map(a=>a==='block'&&effect==='hammer'?'jump':a),name:index===2?'Relentless flurry':effect==='enemy-spell'?'Arcane volley':effect==='hammer'?'Crushing blow':index===1?'Double strike':'Quick strike',duration:Math.max(1150,1900-chapter*200-(boss?100:0))};},
 reward(c,result){c.defenseChain=result.grade==='perfect'?(c.defenseChain||0)+1:0;if(result.grade==='perfect'&&((result.beats||1)>=2||c.defenseChain>=3)){c.powerStrike=1;c.defenseChain=0;return true;}return false;},
 grade(progress,mode='timed'){
  if(mode==='guided'){if(progress>=.86&&progress<=.96)return {grade:'perfect',multiplier:0,label:'Perfect defense'};if(progress>=.68&&progress<=.99)return {grade:'guard',multiplier:.35,label:'Successful defense'};return {grade:'miss',multiplier:1,label:progress<.68?'Too early · wait for the ring':'Too late · the ring passed the target'};}
  if(mode==='assisted')return {grade:'guard',multiplier:.4,label:'Assisted block · 60% damage prevented'};
  if(progress>=.90&&progress<=.96)return {grade:'perfect',multiplier:0,label:'Perfect block · no damage'};
  if(progress>=.78&&progress<=.99)return {grade:'guard',multiplier:.35,label:'Block · 65% damage prevented'};
  return {grade:'miss',multiplier:1,label:progress<.78?'Too early · the strike gets through':'Too late · the strike gets through'};
 },
 damage(base,correct,multiplier=1){return Math.max(0,Math.round(base*.65*(correct?1:1.6)*multiplier));},
 validPending(p){return p&&p.version===1&&Number.isInteger(p.target)&&p.target>=0&&p.target<4&&Number.isInteger(p.damage)&&p.damage>=0&&p.damage<=999&&typeof p.correct==='boolean'&&typeof p.name==='string'&&p.name.length<=100&&['claw','hammer','enemy-spell'].includes(p.effect);}
};
DefenseRules.label=action=>({block:'↓ DUCK',jump:'↑ JUMP',dodge:'← DODGE',parry:'→ PARRY'}[action]||action);
window.BlockController=class{
 constructor(elements,options={}){this.ui=elements;this.now=options.now||(()=>Date.now());this.startTimer=options.setInterval||((callback,delay)=>window.setInterval(callback,delay));this.stopTimer=options.clearInterval||(timer=>window.clearInterval(timer));this.hidden=options.hidden||(()=>document.hidden);this.random=options.random||Math.random;this.ui.block.onclick=()=>this.attempt('block');if(this.ui.dodge)this.ui.dodge.onclick=()=>this.attempt('dodge');if(this.ui.parry)this.ui.parry.onclick=()=>this.attempt('parry');if(this.ui.jump)this.ui.jump.onclick=()=>this.attempt('jump');if(this.ui.cue)this.ui.cue.onclick=()=>this.attempt(this.sequence[this.beat]);this.ui.skip.onclick=()=>{if(this.contactTiming){this.input={grade:'miss',multiplier:1,label:'You take the strike',action:this.sequence[this.beat]};return;}while(this.active)this.completeBeat({grade:'miss',multiplier:1,label:'You take the strike'});};}
 begin({mode='timed',duration=1800,enemy,target,charged=false,sequence=['block'],onBeat=null,contactTiming=false,onProgress=null,onInput=null,lesson=null}){
  this.cancel();this.lesson=lesson;this.serial=(this.serial||0)+1;this.contactTiming=contactTiming&&(!!lesson||mode!=='assisted');this.onProgress=onProgress;this.onInput=onInput;this.input=null;this.resolving=false;this.onBeat=onBeat;this.acceptAfter=0;this.sequence=sequence;this.beat=0;this.results=[];if(this.ui.history)this.ui.history.textContent='Sequence: '+sequence.map(DefenseRules.label).join(' · ');this.mode=mode;this.ui.panel.dataset.mode=mode;if(mode==='guided')duration=Math.max(2100,duration*1.15);this.baseDuration=lesson?.duration??duration;this.duration=lesson?lesson.duration:duration*(.9+this.random()*.2);this.elapsed=0;this.last=this.now();this.active=true;this.ui.panel.hidden=false;this.ui.block.disabled=false;this.ui.skip.hidden=mode!=='assisted';this.ui.title.textContent=enemy+' is attacking '+target+'!';this.ui.message.textContent=mode==='assisted'?'Press the matching arrow key when ready. There is no timer.':'Watch the enemy windup. Press the matching defense when the attack flashes.';this.ui.meter.hidden=true;this.ui.panel.dataset.result='charging';this.ui.block.textContent='↓ Duck';this.ui.mode.disabled=true;this.paint();
  const promise=new Promise(resolve=>this.resolve=resolve);
  if(lesson?.choice&&window.HeartStage?.active())this.startFrames();else if(lesson||mode!=='assisted')this.timer=this.startTimer(()=>this.tick(),16);
  this.prompt();return promise;
 }
 // Give input the same sample as the painted prompt. In particular, do not take
 // a second time sample inside a key or touch handler on a slow last frame.
 // A slow frame can cross an opening by as much as 67 ms. Show the
 // opening first and discard that excess. Never pay it back on a later
 // frame. This guarantees each lit action its entire visible window.
 advanceDefense(delta){
  const {windows,speed=1,automatic,pauseAt}=this.lesson;
  const from=this.elapsed;
  let to=Math.min(this.duration,from+Math.min(delta,67)*speed);
  if(!this.input&&!automatic){
   if(pauseAt)to=Math.min(to,pauseAt(this.beat));
   else if(windows){
    const dodge=this.duration-windows.dodge,parry=this.duration-windows.parry;
    if(from<dodge&&to>dodge)to=dodge;
    else if(from<parry&&to>parry)to=parry
   }
  }
  return to
 }
 startFrames(){
  const serial=this.serial;
  let id,previous=-1;
  const current=()=>this.active&&this.serial===serial;
  const sample=stamp=>{
   if(!current()||stamp===previous)return;
   previous=stamp;
   if(this.waitingToReturn&&!this.input){
    this.last=this.now();
    return
   }
   this.tick()
  };
  // Synchronize before the pose is drawn. The controller also schedules its
  // own frame so a missing canvas or disposed scene can never hang a lesson.
  // Both callbacks get the same RAF timestamp and only the first samples it.
  // Chrome can lose focus before the tab reports itself hidden. If this
  // hit has already been answered, carry the pause to the next hit only.
  const pause=()=>{
   if(!current()||this.waitingToReturn||this.lesson.automatic||this.lesson.pauseAt)return;
   this.waitingToReturn=true;
   if(!this.resolving&&!this.input)this.paint()
  };
  const hide=()=>{if(this.hidden())pause()};
  const blur=()=>{if(!document.hasFocus())pause()};
  window.addEventListener('blur',blur);
  document.addEventListener('visibilitychange',hide);
  document.addEventListener('freeze',pause);
  this.continueBeat=()=>{
   if(!current()||!this.waitingToReturn||this.resolving||this.hidden()||this.input)return;
   this.waitingToReturn=false;
   this.last=this.now();
   this.paint();this.ui.panel.focus?.({preventScroll:true})
  };
  hide();
  const off=window.HeartStage.listenFrame?.(sample);
  const frame=stamp=>{
   if(!current())return;
   id=requestAnimationFrame(frame);
   sample(stamp)
  };
  id=requestAnimationFrame(frame);
  this.stopFrames=()=>{
   cancelAnimationFrame(id);off?.();
   window.removeEventListener('blur',blur);
   document.removeEventListener('visibilitychange',hide);
   document.removeEventListener('freeze',pause);
   this.waitingToReturn=false;this.continueBeat=null;this.stopFrames=null
  }
 }
 tick(){if(!this.active||this.resolving||(!this.lesson&&this.mode==='assisted'))return;const now=this.now(),delta=Math.max(0,now-this.last);this.last=now;if(this.hidden())return;this.elapsed=this.lesson?.choice&&window.HeartStage?.active()?this.advanceDefense(delta):this.elapsed+delta;this.paint();if(this.elapsed>=this.duration)this.completeBeat(this.input||{grade:'miss',multiplier:1,label:this.lesson?.choice?(this.lesson.missLabel?.()||'Too late'):'Missed defense'});}
 paint(){
  const progress=Math.max(0,Math.min(1,this.elapsed/this.duration));
  if(this.lesson?.choice){
   if(this.contactTiming)this.onProgress?.(progress,this.beat);
   this.lesson.paint(this,progress,this.sequence[this.beat]);return
  }
  const phase=this.mode==='assisted'?'practice':progress>=(this.mode==='guided'?.68:.78)?'strike':'windup',action=this.sequence[this.beat];this.ui.panel.dataset.cue=phase;const timing=progress>=(this.mode==='guided'?.86:.90)&&progress<=.96?'perfect':phase;this.ui.panel.dataset.timing=timing;for(const name of ['block','jump','dodge','parry'])if(this.ui[name])this.ui[name].dataset.required=String(name===action);if(this.ui.cue)this.ui.cue.dataset.timing=timing;if(this.ui.cue){this.ui.cue.dataset.phase=phase;this.ui.cue.dataset.action=action;}if(this.ui.cueAction)this.ui.cueAction.textContent=({block:'↓',jump:'↑',dodge:'←',parry:'→'})[action];if(this.ui.cuePhase)this.ui.cuePhase.textContent=timing==='perfect'?'PERFECT — PRESS!':phase==='strike'?'PRESS NOW — while lit':phase==='practice'?'Choose the matching defense':'Watch the windup…';if(this.ui.cue){const band=this.ui.cue.querySelector?.('[data-ring=target]'),ring=this.ui.cue.querySelector?.('[data-ring=moving]'),perfect=this.ui.cue.querySelector?.('[data-ring=perfect]'),start=this.mode==='guided'?.68:.78,ps=this.mode==='guided'?.86:.90;band?.setAttribute('r',String((64-40*start+64-40*.99)/2));band?.setAttribute('stroke-width',String(40*(.99-start)));perfect?.setAttribute('r',String((64-40*ps+64-40*.96)/2));perfect?.setAttribute('stroke-width',String(40*(.96-ps)));ring?.setAttribute('r',String(64-40*progress));this.ui.cue.dataset.chosen=this.input?(this.input.grade==='miss'?'miss':'ready'):'false';this.ui.cue.setAttribute('aria-label',DefenseRules.label(action)+(this.input?' selected':this.mode==='assisted'?' when ready':' · press when the moving ring enters the gold band'));}const enemy=this.ui.enemy;if(enemy){enemy.dataset.telegraph=phase;enemy.dataset.timing=timing;enemy.style.setProperty?.('--windup-scale',String(1.65-progress*.7));enemy.dataset.defenseAction=action;}if(this.contactTiming)this.onProgress?.(progress,this.beat);this.lesson?.paint(this,progress,action);}

 visibility(){this.last=this.now();}
 prompt(){if(this.lesson?.choice){this.ui.message.textContent=this.lesson.automatic?'Automatic block':'Hold Space to block, Shift to dodge or E to parry.';this.ui.panel.setAttribute('tabindex','-1');this.ui.panel.focus?.({preventScroll:true});return}if(this.ui.block)this.ui.block.disabled=false;const action=this.sequence[this.beat];this.ui.message.textContent='Beat '+(this.beat+1)+' of '+this.sequence.length+' · '+DefenseRules.label(action)+(this.mode==='assisted'?' when ready (no timer).':' · press WHILE the cue is lit. Gold = defend; green = perfect.');this.ui.block.textContent='↓ Duck';if(this.ui.jump)this.ui.jump.disabled=false;if(this.ui.dodge)this.ui.dodge.disabled=false;if(this.ui.parry)this.ui.parry.disabled=false;this.ui.panel.setAttribute('tabindex','-1');(this.mode==='assisted'?this.ui.panel:this.ui.cue||this.ui.panel).focus?.();}
 handleKey(event){
  if(this.active&&this.lesson?.choice){
   if(this.waitingToReturn&&event.key==='Enter'&&!event.repeat&&!event.ctrlKey&&!event.altKey&&!event.metaKey&&
      !event.target?.closest?.('input,textarea,select,button,a,[contenteditable]')){
    event.preventDefault();event.stopImmediatePropagation?.();this.continueBeat?.();return true
   }
   const key=event.key?.toLowerCase(),action=({' ':'block',shift:'dodge',e:'parry'})[key];
   if(!action||event.ctrlKey||event.altKey||event.metaKey||['INPUT','TEXTAREA','SELECT'].includes(event.target?.tagName))return false;
   event.preventDefault();event.stopImmediatePropagation?.();if(action==='block'&&!event.repeat)this.holdKey=true;if(!event.repeat)this.attempt(action);return true
  }
  const key=event.key?.toLowerCase(),action=({arrowup:'jump',arrowdown:'block',arrowleft:'dodge',arrowright:'parry'})[key]||(key==='enter'?{'block-button':'block','jump-button':'jump','dodge-button':'dodge','parry-button':'parry'}[event.target?.id]:null);if(!this.active||!action||['INPUT','TEXTAREA','SELECT'].includes(event.target?.tagName))return false;event.preventDefault();event.stopImmediatePropagation?.();if(!event.repeat)this.attempt(action);return true;}
 attempt(action='block'){if(!this.active||this.resolving||this.input||this.lesson?.automatic)return;if(this.mode!=='assisted'&&this.now()<(this.acceptAfter||0))return;const beat=this.beat;if(!this.stopFrames)this.tick();
  if(this.lesson?.choice){
   if(!this.active||this.resolving||this.input||this.beat!==beat||!['block','dodge','parry'].includes(action))return;
   if(this.waitingToReturn&&(this.hidden()||(action!=='block'&&this.duration-this.elapsed>this.lesson.windows[action])))return;
   const decision=this.lesson.choice(action,this.duration-this.elapsed);
   if(!decision){this.paint();return}
   if(this.waitingToReturn){this.waitingToReturn=false;this.last=this.now()}
   this.input=decision;
   this.onInput?.({...this.input},beat);this.paint();return
  }
  if(this.active&&!this.resolving&&this.beat===beat){if(this.mode==='guided'&&action===this.sequence[this.beat]&&this.elapsed/this.duration<(this.lesson?.early??.68)){this.ui.panel.dataset.early='true';return;}delete this.ui.panel.dataset.early;const result=action===this.sequence[this.beat]?DefenseRules.grade(this.lesson?this.lesson.buffer(this.elapsed/this.duration):this.elapsed/this.duration,this.mode):{grade:'miss',multiplier:1,label:'Wrong defense · use '+DefenseRules.label(this.sequence[this.beat])};if(this.contactTiming){result.action=this.sequence[this.beat];this.input=result;this.onInput?.({...result},this.beat);this.ui.message.textContent='Defense chosen · watch the strike land';}else this.completeBeat(result);}}
 completeBeat(result){if(this.contactTiming)return this.contactBeat(result);result.action=this.sequence[this.beat];if(result.grade!=='miss')result.label=(result.grade==='perfect'?'Perfect ':'Successful ')+(result.action==='block'?'duck':result.action)+(result.grade==='perfect'?' · no damage':' · reduced damage');this.results.push(result);this.onBeat?.({...result});this.acceptAfter=this.now()+180;if(this.ui.history)this.ui.history.textContent=this.results.map(r=>(r.grade==='perfect'?'✓ perfect ':r.grade==='miss'?'× '+r.label+' · ':'◐ guarded ')+r.action).join(' · ');if(this.beat+1<this.sequence.length){this.beat++;this.duration=this.baseDuration*(.9+this.random()*.2);this.elapsed=0;this.last=this.now();this.paint();this.prompt();return;}const multiplier=this.results.reduce((n,r)=>n+r.multiplier,0)/this.results.length,grade=this.results.every(r=>r.grade==='perfect')?'perfect':this.results.every(r=>r.grade==='miss')?'miss':'guard';this.finish({grade,multiplier,beats:this.results.length,steps:this.results.map(r=>({...r})),label:grade==='perfect'?'Perfect defense sequence':grade==='miss'?'Defense sequence missed':'Partial defense sequence'});}
 contactBeat(result){if(!this.active||this.resolving)return;this.resolving=true;const serial=this.serial;if(this.lesson?.choice){result.action??='block'}else result.action=this.sequence[this.beat];if(!this.lesson?.choice&&result.grade!=='miss')result.label=(result.grade==='perfect'?'Perfect ':'Successful ')+(result.action==='block'?'duck':result.action);this.results.push(result);for(const name of ['block','jump','dodge','parry'])if(this.ui[name])this.ui[name].disabled=true;let task;try{task=this.onBeat?.({...result});}catch(error){this.finish({cancelled:true});return;}Promise.resolve(task).then(outcome=>{if(!this.active||serial!==this.serial)return;this.input=null;this.resolving=false;if(!outcome?.noDefenders&&this.beat+1<this.sequence.length){this.beat++;this.duration=this.lesson?.duration??this.baseDuration*(.9+this.random()*.2);this.elapsed=0;this.last=this.now();this.paint();this.prompt();return;}const multiplier=this.results.reduce((n,r)=>n+r.multiplier,0)/this.results.length,grade=this.results.every(r=>r.grade==='perfect')?'perfect':this.results.every(r=>r.grade==='miss')?'miss':'guard';this.finish({grade,multiplier,beats:this.results.length,steps:this.results.map(r=>({...r})),label:grade==='perfect'?'Perfect defense sequence':grade==='miss'?'Defense sequence missed':'Partial defense sequence'});},()=>this.finish({cancelled:true}));}
 finish(result){if(!this.active)return;this.active=false;this.stopFrames?.();this.lesson?.clear();this.lesson=null;this.stopTimer(this.timer);this.timer=null;this.ui.block.disabled=true;if(this.ui.jump)this.ui.jump.disabled=true;if(this.ui.dodge)this.ui.dodge.disabled=true;if(this.ui.parry)this.ui.parry.disabled=true;this.ui.skip.hidden=true;this.ui.message.textContent=result.label;this.ui.panel.dataset.result=result.grade;if(this.ui.cue){this.ui.cue.dataset.phase='result';this.ui.cue.dataset.timing=result.grade;}if(this.ui.cuePhase)this.ui.cuePhase.textContent=result.steps?.length===1?result.steps[0].label:result.label;const enemy=this.ui.enemy;if(enemy){delete enemy.dataset.telegraph;delete enemy.dataset.timing;}const resolve=this.resolve;this.resolve=null;resolve?.(result);}
 cancel(){this.serial=(this.serial||0)+1;if(this.active)this.finish({cancelled:true});this.stopTimer(this.timer);this.timer=null;this.ui.panel.hidden=true;this.ui.mode.disabled=false;}
 dismiss(){this.ui.panel.hidden=true;this.ui.mode.disabled=false;}
};

// A single millisecond clock drives the guide, the optional ring and the grade.
window.createDefenseClock=function({arena,trio,mode}){
 const guide=document.createElement('section');
 guide.id='defense-clock';guide.hidden=true;guide.setAttribute('aria-label','Enemy attack timing');
 guide.innerHTML='<div class="dc-top"><span class="dc-beat"></span><strong role="status" aria-live="polite" aria-atomic="true"></strong><span class="dc-end"><span class="dc-history" role="img" hidden></span><span class="dc-count" aria-hidden="true"></span><button type="button" class="dc-resume" aria-keyshortcuts="Enter" hidden>Resume <kbd>Enter</kbd></button></span></div>'+
  '<div class="dc-track dc-lanes" aria-hidden="true"><span><b>Block <em>Space</em></b></span><span><b>Dodge <em>Shift</em></b></span><span><b>Parry <em>E</em></b></span><i></i></div>';
 arena.append(guide);
 const beat=guide.querySelector('.dc-beat'),word=guide.querySelector('strong'),count=guide.querySelector('.dc-count'),track=guide.querySelector('.dc-track');
 const history=guide.querySelector('.dc-history');
 function hits(index,total,past,current){
  history.hidden=total<2;
  if(history.hidden){history.replaceChildren();history.removeAttribute('aria-label');return}
  const names=[];
  const dots=Array.from({length:total},(_,i)=>{
   const dot=document.createElement('b'),result=i===index?current:past[i];
   const missed=result?.grade==='miss';
   dot.setAttribute('aria-hidden','true');
   dot.dataset.result=result?missed?'miss':'safe':i===index?'next':'future';
   names.push('Hit '+(i+1)+' '+(result?missed?'missed':result.label||'defended':i===index?'now':'coming up'));
   return dot
  });
  history.replaceChildren(...dots);history.setAttribute('aria-label',names.join('. '))
 }
 const labels={block:'Block',dodge:'Dodge',parry:'Parry'};
 const keys={block:'Space',dodge:'Shift',parry:'E'};
 const tips={block:'−75% damage',dodge:'No damage',parry:'Counter'};
 const show=(el,text)=>{if(el.textContent!==text)el.textContent=text};
 const buttons=[...trio.children].map(b=>({b,id:b.dataset.choice,desc:b.querySelector('small')}));
 let owner=null;
 const resume=guide.querySelector('.dc-resume');
 resume.onclick=()=>owner?.continueBeat?.();
 const releasePointer=e=>{if(owner&&owner.holdPointer===e.pointerId)owner.holdPointer=null};
 window.addEventListener('keyup',e=>{if(owner&&e.key===' ')owner.holdKey=false},true);
 for(const type of ['pointerup','pointercancel'])window.addEventListener(type,releasePointer,true);
 function release(){if(owner){owner.holdKey=false;owner.holdPointer=null}}
 window.addEventListener('blur',release);document.addEventListener('visibilitychange',release);
 for(const {b,id} of buttons){
  // Take the time of first contact. A pointer click on release must not count twice.
  b.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0||!owner)return;
   e.preventDefault();if(id==='block')owner.holdPointer=e.pointerId;
   try{b.setPointerCapture(e.pointerId)}catch{}
   owner.attempt(id)
  };
  b.onclick=e=>{if(!e.detail||!window.PointerEvent)owner?.attempt(id)};
  b.setAttribute('aria-keyshortcuts',keys[id])
 }
 return {
  drillLabel(id){return keys[id]?labels[id]+' · '+keys[id]:'Free choice'},
  feedback(goal,r){
   const target=keys[goal]?goal:'block';
   const tip=target==='block'?'Hold Space while the enemy prepares.':'Press '+keys[target]+' when '+labels[target]+' lights up.';
   if(r.grade==='miss')return (r.label==='Too early'?'Too early. ':'Missed. ')+tip;
   const result=r.action==='parry'?'Perfect parry! You countered the attack.':r.action==='block'?'Blocked! You prevented 75% of the damage.':'Dodged! You avoided all damage.';
   return result+' '+(keys[goal]&&goal!==r.action?tip:r.action==='parry'?'Two in a row earn a stronger counter in battle.':'Try another move.')
  },
  begin({training,offset,charged,pending}){
   const auto=!training&&mode.value==='assisted',wide=mode.value!=='timed';
   const duration=training&&!training.sequence?(wide?2650:2200):(wide?2440:1750)+offset;
   const windows=wide?{block:1100,dodge:730,parry:400}:{block:650,dodge:340,parry:150};
   const commit=1-windows.block/duration;
   const base=training?0:pending?.resolvedSteps?.length||0;
   const past=(pending?.resolvedSteps||[]).slice(0,base);
   // The opening is optional. Only the last contact can weaken another turn.
   const answer=auto?null:pending?.behavior?.strokes?pending.behavior.answer:window.HeartBosses?.response?.(pending);
   const course=training?.course;
   const pauseAt=course?i=>duration-windows[course[i]==='free'?'parry':course[i]]*.84:null;
   let early=null,last=-1,goal,team,bonus,step,reminder;
   const sounded=new Set();
   // Only unbroken, manual turns can be rehearsed from their first hit.
   // Retain the same two markers per beat as practice. Never attach them to a save.
   const report=!training&&!auto&&pending&&!base?{duration,windows,charged,reports:[]}:null;
   function grade(action,remaining){
    if(course&&(last<0||remaining>duration-pauseAt(last)+.01||step!=='free'&&step!==action)){
     reminder=last<0||remaining>duration-pauseAt(last)+.01?'wait':'again';
     return null
    }
    if(training?.record)training.record({action,remaining,duration,windows,beat:last});
    if(report&&last>=0){
     const row=report.reports[last]??=[];
     row.push({action,remaining});if(row.length>2)row.shift()
    }
    const hit=remaining>0&&(action==='block'||remaining<=windows[action]);
    if(wide&&!hit&&remaining>windows[action]){early={action,until:remaining-820};return null}
    return {action,grade:!hit?'miss':action==='parry'?'perfect':'guard',
     multiplier:!hit?1:action==='block'?.25:0,
     label:!hit?(remaining>0?'Too early':'Too late'):action==='parry'?'Perfect parry':action==='block'?'Blocked 75%':'Dodged'}
   }
   function paint(c,p){
    const left=Math.max(0,duration-c.elapsed);
    if(c.beat!==last){
     sounded.clear();last=c.beat;early=reminder=null;step=course?.[last];owner=c;guide.hidden=false;guide.dataset.auto=String(auto);
     guide.dataset.still=String(!!window.MotionPreference?.reduced());
     goal=course?(keys[step]?step:null):training&&!training.sequence&&keys[c.sequence[c.beat]]?c.sequence[c.beat]:null;
     const prior=[...past,...c.results];
     team=!!window.VaultDefense.charge(charged?1:0,prior).ready;
     bonus=(!goal||training?.sequence)&&c.beat===c.sequence.length-1&&keys[answer]?answer:null;
     hits(base+c.beat,c.sequence.length+base,prior);
     guide.dataset.bonus=bonus||'';
     for(const {b,id} of buttons){
      b.dataset.bonus=String(id===bonus);
      const opens=id==='block'?'Available now':('Last '+windows[id]/1000+' seconds');
      const reward=id==='parry'&&team?'Team counter':tips[id];
      const help=labels[id]+', '+keys[id]+'. '+opens+'. '+reward+'.'+(bonus===id?' Optional bonus on this hit.':'');
      b.title=help;b.setAttribute('aria-label',help)
     }
     // Actions overlap. The gold bar covers the entire turn, and both
     // timed defenses remain valid all the way to the right edge.
     track.style.setProperty('--dc-dodge',100*windows.dodge/duration+'%');
     track.style.setProperty('--dc-parry',100*windows.parry/duration+'%');
    }
    if(!course&&!auto&&!c.input&&!c.resolving&&p<1&&(c.holdKey||c.holdPointer!=null)&&c.beat>0){c.input=grade('block',left);c.onInput?.({...c.input},c.beat)}
    const picked=c.input,done=p>=1;
    const paused=!!(course&&!picked&&c.elapsed>=pauseAt(c.beat)-.01);
    if(course){
     const label=picked?'accepted':paused?'paused':'watch';
     if(guide.dataset.coach!==label)guide.dataset.coach=label
    }else if(guide.dataset.coach)delete guide.dataset.coach;
    const phase=left<=windows.parry?'parry':left<=windows.dodge?'dodge':left<=windows.block?'block':'wait';
    const retry=early&&!picked&&left>early.until&&left>windows[early.action];
    const state=picked?picked.grade==='miss'?'miss':'chosen':done?'miss':retry?'retry':phase;
    if(guide.dataset.state!==state)guide.dataset.state=state;
    if(done)hits(base+c.beat,c.sequence.length+base,[...past,...c.results],picked||{grade:'miss'});
    const beatPhase=done?'Impact':left<=windows.parry?'Impact soon':left<=windows.dodge?'Release':left<=windows.block?'Windup':'Prepare';
    guide.dataset.phase=beatPhase;const total=c.sequence.length+base;
    show(beat,total>1?(base+c.beat+1)+'/'+total+' · '+beatPhase:beatPhase);
    const tell=window.HeartStage?.readCue?.();
    let title;
    if(goal)title=goal==='block'?'Hold Space to block':left>windows[goal]?'Wait for '+labels[goal]+' · '+keys[goal]:labels[goal]+' now · '+keys[goal];
    else if(phase==='wait'){
     const instruction=total>1?'Hold Space to block':'Block anytime';
     title=tell?tell+' · '+instruction:'Hold Space to block anytime'
    }
    else if(phase==='block')title=bonus==='block'?'Hold Space for a bonus':bonus==='parry'?'Block now or wait for Parry':'Block now or wait for Dodge';
    else if(phase==='dodge')title=bonus==='parry'?'Dodge Shift or wait for Parry':'Dodge now · Shift';
    else title=bonus==='dodge'?'Parry E · Dodge Shift for bonus':'Parry E or any lit move';
    if(retry)title='Too soon for '+labels[early.action]+' · try again';
    if(done)title=early?'Too early · wait for '+labels[early.action]:'Missed · hold Space next time';
    if(picked)title=picked.grade==='miss'?'Too early · Move used':picked.action==='block'?'Blocked · 75% less damage':picked.action==='dodge'?'Dodged · no damage':team?'Perfect parry · team counter!':'Perfect parry · counter!';
    if(auto)title=picked?'Auto block · 75% less damage':'Auto block is on';
    if(picked&&!done&&picked.grade!=='miss'){
     const ready=auto?'Auto block':labels[picked.action]+' locked in';
     title=tell&&!goal?tell+' · '+ready:ready;
    }
    if(course){
     const blockDown=c.holdKey||c.holdPointer!=null;
     if(!picked){
      const ask=goal?labels[goal]+' · '+keys[goal]:'any lit move';
      if(paused){
       title=goal?(reminder==='again'?'Try ':'Press ')+keys[goal]+' or tap '+labels[goal]:'Choose a lit move';
       if(blockDown&&goal&&goal!=='block')title=(c.holdKey?'Release Space':'Lift your finger')+' then '+keys[goal]
      }else title=reminder==='wait'?'Wait for the pause':goal?'Watch for '+ask:'Watch for the pause'
     }else if(!done&&picked.action==='block'&&c.beat+1<course.length&&blockDown)
      title=c.holdKey?'Block set · Release Space':'Block set · Let go'
    }
    const away=!!(c.waitingToReturn&&!picked&&!done&&!auto&&!course);
    if(away){
     guide.dataset.away='true';
     show(beat,(total>1?(base+c.beat+1)+'/'+total+' · ':'')+(Math.ceil(left/100)/10).toFixed(1)+' s');
     title='Paused · Choose a lit move'
    }else if(guide.dataset.away)delete guide.dataset.away;
    resume.hidden=!away;
    show(word,title);
    show(count,paused?'Paused':auto?'Auto':done?'Hit':(Math.ceil(left/100)/10).toFixed(1)+' s');
    if(!auto&&guide.dataset.still!=='true')track.style.setProperty('--dc-progress',100*p+'%');
    const cue=c.ui.cue,timing=phase==='parry'?'perfect':phase==='wait'?'windup':'strike';
    if(cue&&!cue.hidden){
     cue.dataset.phase=phase==='wait'?'windup':'strike';cue.dataset.timing=timing;
     cue.dataset.chosen=picked?(picked.grade==='miss'?'miss':'ready'):'false';
     cue.querySelector('[data-ring=moving]')?.setAttribute('r',String(64-40*p))
    }
    if(c.ui.enemy){
     c.ui.enemy.dataset.telegraph=phase==='wait'?'windup':'strike';
     c.ui.enemy.dataset.timing=timing;
     c.ui.enemy.style.setProperty('--windup-scale',String(1.65-p*.7))
    }
    for(const {b,id,desc} of buttons){
     const selected=picked?.action===id,open=course?paused&&(!goal||goal===id):!picked&&!done&&(id==='block'||left<=windows[id]);
     b.disabled=!!picked||done||(away&&!open);
     const label=id==='parry'&&team?'Team counter':tips[id];
     const target=goal===id;
     if(b.dataset.target!==String(target))b.dataset.target=String(target);
     const waiting=!open&&!done&&!auto&&!picked&&left>windows[id];
     // Ticks never enter an aria-live node. The accessible name gives the fixed window.
     const caption=selected?(picked.grade==='miss'?'Too early':'Locked in'):open?(paused?'Press · ':'NOW · ')+label:
      course?(target?'Wait for pause':label):
      waiting?'Wait '+(Math.ceil((left-windows[id])/100)/10).toFixed(1)+' s · '+label:label;
     show(desc,caption);
     const bar=track.children[id==='block'?0:id==='dodge'?1:2];
     const lighting=selected?(picked.grade==='miss'?'miss':'used'):picked||done?'dim':open?'ready':'wait';
     if(bar.dataset.lit!==lighting)bar.dataset.lit=lighting;
     // Consume on the first lit frame, even when muted or away. No stale
     // timing cue should play if a tab regains focus or sound is enabled later.
     if(open&&id!=='block'&&!sounded.has(id)){
      sounded.add(id);
      const audio=window.StudioAmbience;
      if(!away&&!document.hidden&&!auto&&!picked&&!done&&(!course||goal===id)&&
         audio?.enabled&&audio.timing!==false&&audio.volume>0)audio.cue?.('open-'+id)
     }
     if(b.dataset.selected!==String(selected))b.dataset.selected=String(selected);
     if(b.dataset.open!==String(open))b.dataset.open=String(open);
     if(b.dataset.missed!==String(selected&&picked.grade==='miss'))b.dataset.missed=String(selected&&picked.grade==='miss')
    }
   }
   return {duration,windows,commit,grade,paint,auto,pauseAt,report,missLabel:()=>early?'Too early':'Too late'}
  },
  clear(){release();owner=null;guide.hidden=true;word.textContent='';delete guide.dataset.state;delete guide.dataset.coach;delete guide.dataset.away;resume.hidden=true}
 }
};

window.setupDefenseOptions=function(mode,ringLabel){
 const settings=mode.closest('label'),help=settings.nextElementSibling;
 const panel=settings.closest('.audio-panel');
 const box=document.createElement('section');
 box.id='battle-options';box.setAttribute('aria-label','Battle settings');
 panel.prepend(box);box.append(settings,help,ringLabel);
 ringLabel.classList.add('audio-check');
 const signal=document.createElement('label'),choice=document.createElement('input');
 signal.className='audio-check';
 choice.id='timing-sounds';choice.type='checkbox';choice.checked=window.StudioAmbience?.timing!==false;
 signal.append(choice,' Sounds · tap for Dodge, ping for Parry');
 choice.onchange=()=>{const audio=window.StudioAmbience;if(audio){audio.timing=choice.checked;audio.remember()}};
 box.append(signal);
 const review=document.getElementById('review-mode')?.closest('label');
 if(review)box.append(review);
 const titles={guided:'Adventurer',timed:'Champion',assisted:'Explorer'};
 for(const option of mode.options)if(titles[option.value])option.textContent=titles[option.value];
 help.id='defense-help';mode.setAttribute('aria-describedby',help.id);
 const tips={
  guided:'Hold Space to block any hit. Try Shift or E when lit. An early attempt can be retried.',
  timed:'Hold Space to guard, or time Shift or E precisely. An early dodge or parry uses your chance.',
  assisted:'Block automatically for 75% less damage. You can still try all three moves in practice.'
 };
 function update(){
  const auto=mode.value==='assisted';
  help.textContent=tips[mode.value]||tips.guided;
  ringLabel.hidden=auto;
  const hint=document.getElementById('forest-defense-sequence'),s=window.ForestEnemyTells?.state;
  if(hint&&!hint.hidden&&s&&/^(Automatic block|Parry for|Hold Space|Wait for a lit move)/.test(hint.textContent)){
   hint.textContent=auto?'Automatic block · 75% less damage':s.campaign.replyCharge?.ready?'Parry for a stronger counter':'Hold Space · Shift or E when lit'
  }
 }
 mode.addEventListener('change',update);update()
};
