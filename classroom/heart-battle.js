// Forest Path. Reading and reporting live in game.js. This module never submits an answer.
(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const basics=['Axe Strike','Hammer Strike','Quick Arrow','Magic Bolt'];
 const colors=['#ffb65d','#99ceff','#aeef94','#c6abff'];
 const icons=[
  'M5 22 17 4m-6 5 4-6 6 4 1 8-6-4-6 1z',
  'M6 22 15 8m-6-4 3-2 10 6-3 5-10-6zM3 18l5 4',
  'M3 21 20 4m-6 1 7-2-2 7m-8 7H6v-5M3 5Q21 2 20 21L3 5',
  'M3 22 14 10m-4-5 6-3 6 5-3 6-7-1zM4 8v4m-2-2h4m13 5v6m-3-3h6'
 ];
 const extras=['M4 12h16m-6-6 6 6-6 6','M4 9a9 9 0 1 1 0 7m0-13v6h6M9 12h6','M3 4l6 5 3-7 3 7 6-5-3 14H6zM7 22h10'];
 const glyph=path=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';
 const cost=[0,2,3],multipliers=[[1,1.56,2.23],[1,1.50,2.13],[1,1.62,2.28],[1,1.52,2.18]];
 let session,bar,meter,pick=0,buttons,wasOpen=false,lastActor,lastTurn,reviewBox,previous,maxHealth,threat,series,lastMiss;
 function enabled(s){return !!(s&&session===s&&s.campaign&&!s.champions&&document.documentElement.hasAttribute('data-full-quest'))}
 function fight(s){
  const c=s.campaign,key=c.battleNode+'/'+s.encounter;
  if(c.heartFight?.key!==key||c.heartFight.turn>s.turn||!Number.isInteger(c.heartFight?.stagger)||!(c.heartFight.stagger>=0&&c.heartFight.stagger<=3)){
   c.heartFight={key,stagger:0,turn:s.turn};
  }
  return c.heartFight
 }
 function widget(){
  if(bar)return;
  bar=document.createElement('section');bar.id='combat-arts';bar.hidden=true;
  bar.setAttribute('aria-label','Choose a move, then answer correctly to use it');
  bar.innerHTML='<div class="ha-power"><b></b><span><i></i><i></i><i></i><em></em></span></div>'+
    [0,1,2].map(i=>'<button type="button" data-art="'+i+'" aria-pressed="false"><span class="ha-symbol"></span><span><b></b><small></small></span></button>').join('')+
    '<div id="ha-hint" role="status"></div>';
  $('arena').append(bar);
  buttons=Array.from(bar.querySelectorAll('button'));
  buttons.forEach((b,i)=>b.onclick=()=>{
   if(!enabled(session)||bar.hidden||b.disabled||$('arena').dataset.question!=='visible')return;
   $('combat-action').value='attack';pick=i;paint(session);
   window.HeartStage?.prime(session.actor,i)
  });
  meter=$('life-meter');
  if(!meter){meter=document.createElement('div');meter.id='life-meter';$('enemy-hp').after(meter)}
  meter.setAttribute('role','status');
  meter.title='Heavy strikes and weaknesses add extra stagger. A perfect parry adds one. Fill all three to set up a team attack.';
  reviewBox=document.createElement('div');reviewBox.id='ha-retry';reviewBox.hidden=true;
  reviewBox.setAttribute('role','group');reviewBox.setAttribute('aria-label','Optional practice after a missed question');
  for(const box of [bar,reviewBox])box.addEventListener('keydown',e=>{
   if(e.code==='Enter'||e.code==='Space'||e.code==='NumpadEnter')e.stopPropagation();
   if(box===reviewBox&&/^[1-4]$/.test(e.key)){
    e.stopPropagation();if(!e.repeat)box.querySelectorAll('.ha-options button')[Number(e.key)-1]?.click()
   }
  });
  $('arena').append(reviewBox);
  new ResizeObserver(()=>layout()).observe($('question-panel'));
  new ResizeObserver(()=>layout()).observe($('arena'));
  for(const type of ['animationend','transitionend'])$('question-panel').addEventListener(type,layout);
 }
 function layout(){
  if(!bar||bar.hidden)return;
  const a=$('arena').getBoundingClientRect(),q=$('question-panel').getBoundingClientRect();
  if(!a.height||!q.height)return;
  const pos=Math.min((q.top-a.top)*$('arena').clientHeight/a.height,$('arena').clientHeight-12-$('question-panel').offsetHeight);
  const high=pos<.695*$('arena').clientHeight;
  bar.dataset.high=String(high);
  bar.style.setProperty('--art-y',Math.round(pos-8)+'px')
 }
 function enter(s,actors,foe,hp,sound){
  exit();
  if(s.champions||!document.documentElement.hasAttribute('data-full-quest'))return;
  session=s;pick=0;lastTurn=null;lastActor=null;previous=null;maxHealth=hp;
  $('arena').dataset.heart='on';
  widget();const f=fight(s);
  window.HeartStage?.enter(s,actors,foe,hp,sound,f.stagger===3&&!f.stood);
  paint(s)
 }
 function exit(){
  if(!session)return;
  session=null;threat=null;series=null;wasOpen=false;
  lastMiss=null;offerReview(false);
  if(bar)bar.hidden=true;
  if(reviewBox)reviewBox.hidden=true;
  $('arena').removeAttribute('data-heart');
  if(meter){meter.removeAttribute('data-break');meter.hidden=true}
  window.HeartTactics?.clear();
  window.HeartStage?.leave()
 }
 function visible(open){
  wasOpen=open;
  if(!enabled(session))return;
  if(open){reviewBox.hidden=true;paint(session)}
  else bar.hidden=true
 }
 function targets(s=session){
  if(!enabled(s))return;
  const valid=s.phase==='battle'&&s.enemyHp>0,drill=window.HeartDrills?.trial?.();
  const forecast=window.HeartDrills?.preview?.()?.plan.pending||threat;
  document.querySelectorAll('#party .party-card').forEach((e,i)=>{
   const marked=drill?drill.i===i:forecast?forecast.damage>0&&!forecast.charging&&(forecast.targets||[forecast.target]).includes(i):$('hero-'+i)?.dataset.bossTarget==='true';
   e.toggleAttribute('data-threat',valid&&s.hp[i]>0&&marked&&s.pendingEnemy?.damage!==0)
  });
 }
 function paint(s){
  if(!enabled(s))return;
  const f=fight(s),actor=s.actor,energy=s.campaign.focus;
  const valid=s.phase==='battle'&&s.enemyHp>0;
  const combo=f.stagger===3,selected=$('combat-action').value;
  targets(s);
  const active=selected==='attack'||!selected;
  meter.hidden=!valid;
  if(valid){
   const boss=!!window.BossRules?.active(s),panel=$('boss-status');
   const phase=boss&&!panel?.offsetWidth?'Phase '+(BossRules.phase(s.enemyHp,maxHealth)+1)+'/3 · ':'';
   meter.dataset.break=String(f.stagger);meter.dataset.ready=String(combo);
   meter.innerHTML='<span>'+phase+(combo?(f.stood?'Team attack ready':'Staggered · Team attack ready'):'Stagger '+f.stagger+'/3')+'</span><span class="ha-stones" aria-hidden="true">'+
      [0,1,2].map(i=>'<i class="'+(i<f.stagger?'lit':'')+'"></i>').join('')+'</span>'+(!phase&&!combo?'<span>→ Team attack</span>':'')
  }
  if(lastTurn!==s.turn||actor!==lastActor||cost[pick]>energy||!active)pick=0;
  lastTurn=s.turn;lastActor=actor;
  bar.hidden=!valid||!wasOpen||!!s.pendingEnemy||!$('hero-command-menu').hidden;
  if(bar.hidden)return;
  bar.style.setProperty('--art',colors[actor]);bar.dataset.combo=String(combo);
  const name=HEROES[actor].name,art=HeartArts.technique(s,actor);
  bar.querySelector('.ha-power b').textContent=name;
  bar.querySelector('.ha-power em').textContent=energy+'/3';
  bar.querySelector('.ha-power').title='Shared Focus energy. Two correct basic attacks in a row fill it.';
  bar.querySelectorAll('i').forEach((e,i)=>e.classList.toggle('lit',i<energy));
  const gain=Math.min(3-energy,1+Number(s.campaign.streak%2===1));
  buttons.forEach((b,i)=>{
   const title=i===0&&combo?'Team attack':i?art.names[i]:basics[actor];
   b.querySelector('.ha-symbol').innerHTML=glyph(i?extras[i]:icons[actor]);
   b.querySelector('b').textContent=title;
   const subtitle=i?cost[i]+' energy · '+art.short:!gain?'Basic · free':gain===2?'Streak · +2 energy':'Basic · +1 energy';
   b.querySelector('small').textContent=subtitle;
   b.setAttribute('aria-pressed',String(active&&i===pick));
   b.disabled=cost[i]>energy;
   const power=i?Math.round(multipliers[actor][i]*100)+'% power. '+art.hints[i]:gain?'Gain '+gain+' energy':'Energy full';
   b.title=title+' · '+(b.disabled?'Requires '+cost[i]+' energy. ':'')+power+(combo?' · Allies join your attack':'');
   b.setAttribute('aria-label',title+'. '+(i?(i===1?'Special. ':'Ultimate. ')+cost[i]+' energy. ':'')+power+(combo?' Allies join your attack.':''))
  });
  const current=$('combat-action').selectedOptions[0]?.textContent;
  $('ha-hint').textContent=!active?'Answer to use '+current:pick?art.hints[pick]:combo?'Answer to strike together':energy>=2?'Choose a move, then answer':'Answer to build energy';
  layout()
 }
 function commit(s,actor,good,action){
  if(!enabled(s))return null;
  const f=fight(s),custom=action==='attack';
  const tier=custom&&cost[pick]<=s.campaign.focus?pick:action==='special'?1:0;
  const cast={actor,action,tier,custom,good,combo:f.stagger===3&&['attack','special'].includes(action),
      name:tier?HeartArts.technique(s,actor).names[tier]:basics[actor],scale:custom?multipliers[actor][tier]:1,heavy:tier>0};
  if(f.stagger===3&&(!cast.combo||!good)){
   f.stood=true;
   window.HeartStage?.stand()
  }
  if(good&&custom){
   const c=s.campaign;
   if(tier===0)c.focus=Math.min(3,c.focus+1+Number((c.streak+1)%2===0));
   else c.focus-=cost[tier];
  }
  f.turn=s.turn;previous=cast;return cast
 }
 function hit(s,cast,damage,labels,weak,skill){
  const f=fight(s),c=s.campaign;
  if(!damage)return damage;
  damage=HeartArts.resolve(s,cast,damage,labels,weak,maxHealth);
  if(cast.combo){
   const living=s.hp.filter(x=>x>0).length;
   const extra=6+living*4;
   damage+=extra;labels.push((living===1?'Finisher':'Team attack')+' +'+extra);
   f.stagger=0;c.stagger=0;f.stood=false;
   if(s.hp[1]>0)c.shield=1;
   if(s.hp[3]>0)for(const h of ForestAdventure.health(s).heroes)if(h.hp>0)s.hp[h.index]=Math.min(h.max,h.hp+5)
  }else if(f.stagger!==3){
   f.stagger=Math.min(3,f.stagger+1+Number(weak||cast.heavy||skill));
   if(f.stagger===3){f.stood=false;c.stagger=3;labels.push('Staggered')}
  }
  window.HeartBosses?.stop(s,cast,weak,labels);
  if(cast.custom&&cast.tier)labels.push(cast.name);
  cast.staggered=f.stagger===3;f.turn=s.turn;
  return damage
 }
 function parry(s,pending,steps,pattern,report){
  if(enabled(s)){
   lastMiss=null;
   if(report&&steps.length===pattern?.actions?.length&&steps.some(x=>x.grade==='miss')){
    const {name,target,damage,effect,boss,bossId,kind,phase,behavior,signature,attackVariant}=pending;
    const targets=boss?[...pending.targets]:[target];
    // Keep only the instruction and the attack. No card, question, answer history,
    // save object, actors or game-state references survive a live turn here.
    const warning={name,target,targets,damage,effect,boss,bossId,kind,phase,attackVariant,
     behavior:behavior&&{strokes:behavior.strokes,answer:behavior.answer},
     signature:signature&&{strokes:signature.strokes},resolvedSteps:[]};
    lastMiss={turn:s.turn,targets,charged:report.charged,pending:warning,actions:[...pattern.actions],
     answer:behavior?.answer||window.HeartBosses?.response?.(pending),
     receipt:{...report,steps:steps.map(({action,grade})=>({action,grade}))}}
   }
   window.HeartTactics?.remember(s,pending,steps);
   window.HeartBosses?.remember(s,pending,steps)
  }
  if(!enabled(s)||pending.heartParried||!steps.some(v=>v.action==='parry'&&v.grade==='perfect'))return;
  pending.heartParried=true;
  const f=fight(s);
  f.stagger=Math.min(3,f.stagger+1);
  if(f.stagger===3&&!f.stood)window.HeartStage?.breakGuard()
 }
 function pending(s,next){
  if(!enabled(s))return next;
  // Forecast uses health before the hit. A blow that breaks the shell
  // cancels its windup instead of silently charging the next phase's move.
  const changed=next.charging&&next.signature&&s.enemyHp>0&&
    next.phase!==BossRules.phase(s.enemyHp,maxHealth);
  if(!changed&&(fight(s).stagger!==3||!previous?.good||!previous?.staggered))return next;
  const stopped={...next,name:changed?'Interrupted · phase change':'Staggered',damage:0,charging:false};
  if(next.signature)Object.assign(stopped,{kind:'interrupted',signature:{...next.signature,strokes:''}});
  return stopped
 }
 // Rehearse the current forecast. Damage, turn and charge changes stay inside the actual battle.
 function canReview(s){
   return !!(lastMiss&&lastMiss.turn===s.turn&&!s.pendingEnemy&&s.phase==='battle'&&
    s.enemyHp>0&&lastMiss.targets.every(i=>s.hp[i]>0))
 }
 function offerReview(available){
  const b=$('vault-practice');if(!b)return;
  const label=available?'Review last hit':'Practice defense';
  if(b.textContent!==label)b.textContent=label;
  if(available)b.title='Practice defense · See when you pressed and try '+lastMiss.pending.name+' again without losing HP.';
  else b.removeAttribute('title')
 }
 function practice(review=false){
  if(!enabled(session)||!threat||session.pendingEnemy||session.phase!=='battle')return null;
  const alive=session.hp.map((hp,i)=>hp>0?i:-1).filter(i=>i>=0);
  if(review)return canReview(session)?{...lastMiss,alive}:null;
  const targets=(threat.boss?threat.targets:[threat.target]).filter(i=>alive.includes(i));
  const safe=threat.damage>0&&!threat.charging&&targets.length;
  // enemyTurn reads the incremented turn when choosing the rhythm.
  return {turn:session.turn+1,charged:session.campaign.replyCharge?.ready===1,
   alive,targets,answer:threat.behavior?.answer||window.HeartBosses?.book?.(session)?.counter,actions:safe?[...(series?.actions||[])]:[],
   pending:{...threat,targets:[...targets],resolvedSteps:[]}}
 }
 function sync(s,forecast,pattern){
  if(!enabled(s))return;
  threat=forecast;series=pattern;
  if(lastMiss&&lastMiss.turn!==s.turn)lastMiss=null;
  offerReview(canReview(s));
  paint(s);
  const traits=$('enemy-traits');
  if(traits)traits.textContent=traits.textContent.replace(/ · Break \d+\/3.*$/, ' · Stagger '+fight(s).stagger+'/3 · Fill the meter with strikes, weaknesses and parries.');
  window.HeartTactics?.present(s,forecast);
  window.HeartStage?.sync(s)
 }
 function review(s,q,corrected){
  if(!enabled(s)||!s.pendingEnemy)return false;
  reviewBox.hidden=true;
  const f=fight(s);
  if(s.pendingEnemy.correct){
   const title=previous?.combo?'Team attack':previous?.custom?previous.name:'';
   if(title&&$('feedback').textContent==='Correct!')$('feedback').textContent='Correct! · '+title+(f.stagger===3?' · Enemy staggered':'');
   if(s.pendingEnemy.name==='Interrupted · phase change'){
    $('feedback').textContent='Correct! The new phase stopped the charge.'
   }
   return false
  }
  const label=$('next-question');
  label.textContent=s.pendingEnemy.damage?'Continue to defense':'Next turn';
  const correct=q.answers[q.correct];
  // Leave a single next step while practice is open. Skipping preserves the original result.
  label.hidden=true;
  const resume=()=>{label.hidden=false;reviewBox.hidden=true;label.focus()};
  const reason=q.explanation||'Look for the answer above when you try again.';
  const show=(el,t)=>{el.textContent=t;return el};
  const btn=(txt,click)=>{const b=show(document.createElement('button'),txt);b.type='button';b.onclick=click;return b};
  reviewBox.replaceChildren();reviewBox.hidden=false;
  const title=show(document.createElement('strong'),'Practice · no grade');
  const extra=show(document.createElement('span'),s.lesson?'Only your first answer counts.':'Your energy is safe.');
  extra.setAttribute('role','status');
  const body=document.createElement('div');
  const choose=()=>{
   body.replaceChildren(show(document.createElement('p'),q.text));
   const opts=document.createElement('div');opts.className='ha-options';
    const model=window.MathModels?.render(q);
    if(model)body.append(model);
   q.answers.forEach((a,i)=>opts.append(btn(a,()=>{
    if(i===q.correct){corrected?.();show(extra,'You got it!');show(body,q.explanation||correct);$('feedback').textContent='Practice complete · '+correct;resume()}
    else{show(extra,'Try another choice.');opts.children[i].disabled=true;opts.querySelector('button:enabled')?.focus()}
   })));
   [...opts.children].forEach((b,i)=>{
    if(i<4){b.setAttribute('aria-keyshortcuts',String(i+1));b.dataset.choice=i+1}
   });
   body.append(opts);
   $('feedback').textContent='Practice only · continue whenever you are ready.';
   opts.firstChild.focus()
  };
  reviewBox.append(title,extra,body,btn('Skip retry',resume));
  body.append(show(document.createElement('p'),reason),btn('Try again',choose));body.querySelector('button').focus();
  $('feedback').textContent='Correct answer · '+correct;
  return true
 }
 function clearReview(){if(reviewBox)reviewBox.hidden=true}
 // Intent previews carry the HP from before the hit. They share this
 // campaign and turn, but only the live session can spend energy or act.
 function sameTurn(s){return enabled(session)&&s?.campaign===session.campaign&&s.turn===session.turn}
 window.HeartBattle={practice,targets,enter,exit,enabled,sameTurn,visible,paint,sync,commit,hit,parry,pending,review,clearReview};
})();
