// The classroom practice panel uses the active defense clock and the real enemy tell.
// It never advances a turn, applies damage, changes an answer or grants rewards.
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const labels={block:'Block',dodge:'Dodge',parry:'Parry'};
 const keys={block:'Space',dodge:'Shift',parry:'E'};
 const seconds=ms=>ms<5?'<0.01 s':(ms/1000).toFixed(2)+' s';
 let session;
 function practiceTarget(trial){
  if(!session)return;
  session.trial=trial;
  $('arena')?.toggleAttribute('data-solo-drill',!!trial);
  window.HeartBattle?.targets?.();window.HeartTactics?.refresh?.()
 }
 function ready(panel){return !!(session&&session.panel===panel&&!panel.hidden)}
 // A rehearsal has its own beat cursor. Never offer a party switch here.
 function preview(){
  if(!session)return;
  return {plan:session.plan,index:session.index,teaching:session.coach,course:session.course}
 }
 function close(panel){
  if(!session||session.panel!==panel)return;
  if(session.trial)practiceTarget(null);
  session=null;panel.removeAttribute('data-practice');panel.querySelector('strong').textContent='Defense practice';
  window.HeartBattle?.targets?.();window.HeartTactics?.refresh?.();
  for(const node of panel.querySelectorAll('.hd-extra'))node.remove()
 }
 function open(panel,note,mode){
  close(panel);
  const plan=window.HeartBattle?.practice?.(),miss=window.HeartBattle?.practice?.(true);
  if(!plan||!window.HeartStage?.active())return false;
  const nav=panel.querySelector('nav'),exit=panel.querySelector(':scope>button');
  const tool=document.createElement('div');
  tool.className='hd-extra hd-tools';
  tool.innerHTML='<button type="button" class="hd-real"></button><button type="button" class="hd-coach" aria-pressed="false">Step by step</button><button type="button" class="hd-speed" aria-pressed="false">½ speed</button>';
  const real=tool.firstChild,pace=tool.lastChild,coach=tool.querySelector('.hd-coach');
  const alternate=document.createElement('button'),hint=document.createElement('b');
  alternate.type='button';alternate.className='hd-other';
  if(miss)tool.prepend(alternate);
  real.after(hint);hint.hidden=true;
  coach.setAttribute('aria-description','Pause each hit at the right time and wait for your input. This only affects practice.');
  const recap=document.createElement('ol');
  recap.className='hd-extra hd-recap';recap.hidden=true;
  recap.setAttribute('aria-label','Timing of your last defenses');
  nav.before(tool,recap);
  panel.dataset.practice='yes';
  const state=session={panel,plan,speed:1,coach:false,real,pace,exit,mode};
  real.onclick=()=>document.dispatchEvent(new CustomEvent('vault-practice',{detail:'sequence'}));
  const guide=()=>{
   const intro=mode.value==='assisted'?'Practice is manual. Auto block stays on in battle.':
    mode.value==='timed'?'Champion · one chance per hit.':'Adventurer · you can retry an early press.';
   note.textContent=state.coach?'Choose a drill. The attack pauses when it’s time to press. No HP at risk.':
    'No HP lost. '+intro+' Hold Space or time Shift or E.'
  };
  coach.onclick=()=>{
   state.coach=!state.coach;
   coach.setAttribute('aria-pressed',String(state.coach));
   recap.hidden=true;
   guide();
   window.HeartTactics?.refresh?.()
  };
  pace.onclick=()=>{
   state.speed=state.speed===1?.5:1;
   pace.setAttribute('aria-pressed',String(state.speed===.5));
   if(recap.hidden)guide();
  };
  function choose(next){
   state.plan=next;
   const review=!!next.receipt,n=next.actions.length;
   panel.querySelector('strong').textContent=review?'Last attack':'Defense practice';
   alternate.textContent=review?'Up next':'Review miss';
   alternate.setAttribute('aria-description',review?'Switch to the upcoming attack.':'Show the timing of your last battle and try that attack again.');
   if(!n)real.remove();
   else{
    if(!real.isConnected)hint.before(real);
    const hits=n+(n===1?' hit':' hits');
    real.textContent=(miss?'Try ':'Rehearse ')+next.pending.name+' · '+hits;
    real.setAttribute('aria-description',review?'Practice the attack you missed without losing any HP.':'Try the attack shown now. A change of phase can change it after you answer.')
   }
   hint.hidden=!!n;
   if(!n)hint.textContent=next.pending.charging?'Charging this turn · choose a drill':'Attack stopped · choose a drill';
   recap.hidden=true;
   if(review){
    const {receipt:r}=next;
    showResult(state,r.steps,'sequence',r.reports,r,note,null,true)
   }else guide();
   window.HeartBattle?.targets?.();window.HeartTactics?.refresh?.()
  }
  alternate.onclick=()=>{if(panel.closest('[data-drill=ready]'))choose(state.plan===miss?plan:miss)};
  choose(miss||plan);
  const start=state.plan.actions.length?real:nav.querySelector('button');
  start.focus({preventScroll:true});
  return true
 }
 function showResult(state,steps,drill,reports,timing,note,reply,history=false){
  const recap=state.panel.querySelector('.hd-recap'),goal=labels[drill]?drill:null;
  const {duration,windows}=timing;
  const pct=left=>(100*Math.max(0,Math.min(1,1-left/duration))).toFixed(2)+'%';
  // Summarize the final press plus the most recent early attempt.
  const rows=steps.map((step,i)=>{
   const list=reports[i]||[],pick=list.at(-1),miss=step.grade==='miss';
   const action=pick?.action||goal||'block',label=labels[action],key=keys[action];
   const early=pick&&pick.remaining>windows[action]&&action!=='block';
   const text=!history&&state.coach?label+' · At pause':!pick?'No press':early?key+' · '+seconds(pick.remaining-windows[action])+' early':
    action==='block'&&i>0&&pick.remaining>=duration?'Held block':label+' · '+seconds(pick.remaining)+' left';
   const li=document.createElement('li');
   li.dataset.grade=miss?'miss':action;
   const title=document.createElement('b');
   title.textContent=(steps.length>1?(i+1)+'. ':'')+text;
   const line=document.createElement('div');
   line.className='hd-rail';line.setAttribute('aria-hidden','true');
   // Keep the visual order and windows in sync with the live controller.
   const moves=['block','dodge','parry'];
   for(const k of moves){
    const bar=document.createElement('span');
    bar.dataset.name=labels[k];bar.dataset.key=k;
    bar.style.setProperty('--hd-from',k==='block'?'0%':pct(windows[k]));
    line.append(bar)
   }
   const mark=(press,cls)=>{
    if(!press)return;
    const m=document.createElement('i');
    m.style.left=pct(press.remaining);m.className=cls;
    m.dataset.key=press.action;m.style.setProperty('--hd-row',moves.indexOf(press.action));
    line.append(m)
   };
   mark(list.at(-2),'hd-retry');mark(pick,'hd-press');
   li.append(title,line);
   let tip;
   if(miss){
    if(!pick)tip=goal&&goal!=='block'?'Press '+key+' when '+label+' lights up.':'Hold Space before the enemy hits.';
    else tip='Press '+key+' when '+label+' lights up in the last '+seconds(windows[action])+' on the clock.'
   }else if(goal&&goal!==action)tip='Try '+labels[goal]+' next. '+(goal==='block'?'Hold Space.':'Press '+keys[goal]+' when it lights up.');
   return {li,tip,miss,retried:list.length>1}
  });
  recap.replaceChildren(...rows.map(r=>r.li));recap.hidden=false;
  const first=rows.find(r=>r.tip),ok=rows.filter(r=>!r.miss).length;
  if(history){
   const i=rows.findIndex(r=>r.miss);
   const move=steps.length>1?'Hit '+(i+1)+' of '+steps.length+' missed. ':'Missed. ';
   const wasTimed=windows.parry===150;
   const changed=wasTimed!==(state.mode.value==='timed');
   const clue=changed?'Practice uses your new timing setting.':state.coach?'Try it with pauses.':first?.tip;
   note.textContent=move+clue+' No HP at risk.';
   recap.setAttribute('aria-label','Last battle · '+(wasTimed?'Champion':'Adventurer')+' · timing of each hit');
   return
  }
  const count=steps.length>1?ok+' of '+steps.length+' defended. ':ok?
   ({parry:'Perfect parry! ',dodge:'Dodged! ',block:'Blocked! '})[steps[0].action]:'Missed. ';
  const best=drill==='sequence'&&state.plan.answer;
  const last=steps.at(-1),used=best&&last.grade!=='miss'&&last.action===best;
  const bonus=window.HeartBosses?.bonus?.(state.plan.pending)||'weaken the next attack';
  const cue=best&&labels[best]&&((used?'In battle, use ':'Try ')+labels[best]+
    (steps.length>1?' on the last hit':'')+' to '+bonus+'.');
  const held=steps.length>1&&last.action==='block'&&best&&best!=='block'&&reports.at(-1)?.at(-1)?.remaining>=duration-1;
  const hint=first?.tip||(held?'Release Space after hit '+(steps.length-1)+' locks in. Press '+keys[best]+' when '+labels[best]+' lights up.':reply?.partner?'Two parries in a row earned a team counter.':
    cue|| (rows.some(r=>r.retried)?'Good recovery. The small mark shows your earlier press.':
    steps.length===1&&steps[0].action==='block'?'Block stops 75% of the damage. Hold Space through a combo.':
    steps.length===1&&steps[0].action==='parry'?'Two parries in a row earn a stronger counter.':
    state.speed===.5?'Try again at full speed when you feel ready.':'You can rehearse again or return to your turn.'));
  note.textContent=count+(state.coach?'Ready for a live try? Turn off “Step by step” and repeat the same move.':hint);
  recap.setAttribute('aria-label','Time left on the attack clock at '+(state.speed===.5?'half':'full')+' speed')
 }
 async function play({panel,arena,note,mode,controller,foe,index,cast,audio,valid,action,lesson,counter}){
  if(!ready(panel))return;
  const state=session,{plan,speed}=state;
  const sequence=action==='sequence';
  if(sequence?!plan.actions.length:!['block','parry','dodge','jump'].includes(action))return;
  const current=()=>valid()&&session===state&&!panel.hidden;
  const ids=sequence?plan.targets:[plan.alive.includes(index)?index:plan.alive[0]];
  const defenders=ids.map(i=>cast[i]),guard=ids[0];
  const pending=sequence?{...plan.pending,resolvedSteps:[]}:null;
  const charged=!!(sequence&&plan.charged),actions=sequence?plan.actions:[action];
  const reports=[],record=p=>{
   if(!current())return;
   const row=reports[p.beat]??=[];
   row.push(p);if(row.length>2)row.shift()
  };
  // One input per pause. In a combo the last input is the actual bonus.
  // Include a block early, then a dodge if there is a middle hit.
  const last=plan.answer||'parry';
  const course=!state.coach?null:!sequence?[labels[action]?action:'free']:actions.map((_,j)=>
    j===actions.length-1?last:j||last==='block'&&actions.length===2?'dodge':'block');
  state.course=course;
  const timing=lesson(guard,sequence?plan.turn:0,{sequence,speed,record,course},pending,charged);
  const attack={renderer:foe,defenders,type:pending?.effect||'claw',arena,layer:$('effects'),audio,valid:current,warning:pending||{}};
  const start=sequence?state.real:panel.querySelector('[data-drill="'+action+'"]');
  let prepared,reply;
  window.preloadReply?.(cast[guard]);
  arena.dataset.drill='playing';
  if(sequence){state.index=0;window.HeartTactics?.refresh?.()}
  else practiceTarget({i:guard,title:(labels[action]||'Free choice')+' practice',
   tip:action==='block'?'Hold Space · No HP at risk':action==='jump'?'Choose any defense · No HP at risk':'Wait for '+labels[action]+' · Press '+keys[action]+' when lit'});
  state.exit.textContent=speed===.5?'½ speed · Return to battle':'Return to battle';
  try{
   const result=await controller.begin({mode:mode.value==='assisted'?'guided':mode.value,lesson:timing,
    contactTiming:true,sequence:actions,target:'Practice',enemy:$('enemy-name').textContent,
    onProgress:(p,i)=>{
     if(!prepared){
      const tell=timing.tell(actions[i]);
      prepared=CombatTelegraph.create({...attack,tell,alternate:tell.alternate})
     }
     prepared.progress(p)
    },
    onInput:step=>prepared?.defend(step),
    onBeat:async step=>{
     await CombatTiming.enemyStrike({...attack,prepared,step,onImpact:()=>{}});
     prepared=null;
     if(current()&&pending){
      pending.resolvedSteps.push({...step});
      state.index=pending.resolvedSteps.length;
      window.HeartTactics?.refresh?.()
     }
    }});
   if(!current()||result.cancelled)return;
   const steps=result.steps;
   if(steps.some(s=>s.grade==='perfect'&&s.action==='parry')){
    const combo=VaultDefense.charge(charged?1:0,steps);
    const buddy=combo.burst?[1,2,3].map(n=>(guard+n)%4).find(i=>plan.alive.includes(i)):undefined;
    reply={burst:combo.burst,partner:cast[buddy]};
    if(!await window.HeartStage?.counter(guard,reply,()=>{},current)&&current())
     await counter(cast[guard],foe,audio,current,()=>null,reply)
   }
   if(current())showResult(state,steps,action,reports,timing,note,reply)
  }finally{
   await prepared?.finish();
   if(valid()){
    foe._held=null;foe.setState('idle',true);
    for(const target of defenders)target.setState('idle',true)
   }
   if(state===session)delete state.course;
   if(state===session&&state.trial)practiceTarget(null);
   if(current()&&sequence){delete state.index;window.HeartTactics?.refresh?.()}
   state.exit.textContent='Return to battle';
   if(current()){
    arena.dataset.drill='ready';
    start?.focus({preventScroll:true})
   }
  }
 }
 window.HeartDrills={ready,open,close,play,preview,trial:()=>session?.trial,manual:()=>session?.mode.value==='assisted'}
})();
