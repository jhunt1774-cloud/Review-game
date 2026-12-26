// One attacker owns each strike. Release poses, contact, HP and recovery share a clock.
window.CombatTiming={
 wait(ms){return new Promise(resolve=>setTimeout(resolve,MotionPreference.reduced()?0:ms));},
 async release(renderer,state='attack'){if(renderer.holdPose&&HEROES.some(h=>h.id===renderer.config.id)){renderer.holdPose(state,0);await this.wait(160);renderer._held=null;}renderer.setState(state,true);const clip=renderer.config.states[state]||renderer.config.states.attack||renderer.config.states.idle;await this.wait((clip.releaseFrame??((clip.frames?.length||1)<=2?0:1))*1000/(clip.fps||8));},
 aggregate(steps){const multiplier=steps.reduce((sum,s)=>sum+s.multiplier,0)/Math.max(1,steps.length),grade=steps.every(s=>s.grade==='perfect')?'perfect':steps.every(s=>s.grade==='miss')?'miss':'guard';return {grade,multiplier,beats:steps.length,steps,label:grade==='perfect'?'Perfect defense sequence':grade==='miss'?'Defense sequence missed':'Partial defense sequence'};},
 cumulative(base,steps,total){if(!steps.length)return 0;const amount=steps.reduce((sum,s)=>sum+s.multiplier,0)/total;return amount>0&&base>0?Math.max(1,Math.round(base*amount)):0;},
 validSteps(p){return p.resolvedSteps===undefined||Array.isArray(p.resolvedSteps)&&p.resolvedSteps.length<=3&&p.resolvedSteps.every(s=>['guard','perfect','miss'].includes(s.grade)&&['block','jump','dodge','parry'].includes(s.action)&&[0,.25,.35,.4,1].includes(s.multiplier))&&Number.isInteger(p.actualLoss)&&p.actualLoss>=0&&p.actualLoss<=3996;},
 // Resolve at the point of contact. Direction is relative to the attacker.
 contactMark(layer,arena,enemy,defender,step,reduced){
  const box=arena.getBoundingClientRect(),d=defender.el.getBoundingClientRect();
  const from=enemy.getBoundingClientRect();
  const side=from.left+from.width/2>=d.left+d.width/2?1:-1;
  const span=Math.min(d.width,d.height),size=Math.min(70,Math.max(36,span*.52));
  const miss=step.grade==='miss',perfect=step.grade==='perfect';
  const color=miss?'#ff7143':perfect?'#ffcd54':'#5ddefa';
  const mark=document.createElement('div');
  mark.className='defense-contact';mark.dataset.grade=step.grade;
  mark.setAttribute('aria-hidden','true');
  mark.style.cssText='position:absolute;z-index:8;pointer-events:none;width:'+size+'px;height:'+size+'px;left:'+
   (d.left-box.left+d.width/2+side*span*(miss?.23:.39))+'px;top:'+(d.top-box.top+d.height*.61)+'px;transform:translate(-50%,-50%)';
  // Distinct silhouettes keep the result legible with color and audio disabled.
  const shape=miss?'M22 18 L45 39 53 13 57 40 86 30 65 50 88 69 58 60 48 89 44 62 13 70 33 51 9 37 39 42Z':
   perfect?'M48 2 Q53 40 82 46 Q54 51 48 91 Q42 52 14 46 Q42 41 48 2Z M78 8 L81 18 90 21 81 24 78 34 75 24 66 21 75 18Z':
   'M26 9 Q96 50 26 91 Q72 50 26 9Z M51 16 Q111 50 51 84 Q91 50 51 16Z';
  const accent=miss?'M9 19L26 32M77 8L67 26M70 73L82 91':
   perfect?'M32 13Q-2 46 32 79M64 13Q98 46 64 79M48 27L56 46 48 65 40 46Z':
   'M26 27L45 50 26 73';
  mark.innerHTML='<svg viewBox="0 0 96 96" style="width:100%;height:100%;transform:scaleX('+side+');filter:drop-shadow(0 1px 2px #201509)"><path fill="'+color+'" stroke="#fff7d1" stroke-width="1.6" d="'+shape+'"/><path stroke="'+(perfect?"#fffbea":color)+'" stroke-width="3" stroke-linecap="round" fill="none" d="'+accent+'"/></svg>';
  layer.append(mark);
  const motion=mark.animate(reduced?[{opacity:.88},{opacity:.88}]:[
   {transform:'translate(-50%,-50%) scale(.42)',opacity:.65},
   {transform:'translate(-50%,-50%) scale(.96)',opacity:1,offset:.22},
   {transform:'translate(-50%,-50%) scale(1)',opacity:.96,offset:.53},
   {transform:'translate(-50%,-50%) scale(1.14)',opacity:0}
  ],{duration:reduced?140:310,fill:'forwards'});
  return {mark,motion};
 },
 async enemyStrike({renderer,defenders,step,type,alternate,arena,layer,audio,onImpact,valid,prepared=null}){
  if(!defenders.length||!valid()){await prepared?.finish();return;}type=prepared?.type||renderer.config.attackEffects?.[alternate?1:0]||type;const motions=[],nodes=[],reactions=prepared?(prepared.defend(step),prepared.reactions):defenders.map(d=>DefenseAnimations.create(d,step)),actor=renderer.el,reduced=MotionPreference.reduced(),melee=type!=='enemy-spell',box=arena.getBoundingClientRect(),a=actor.getBoundingClientRect(),first=defenders[0].el.getBoundingClientRect(),origin={x:a.left+a.width*(renderer.config.releasePoint?.x??.5)-box.left,y:a.top+a.height*(renderer.config.releasePoint?.y??.55)-box.top},approach=melee?Math.min(0,document.body.hasAttribute('data-champion')?first.left+first.width/2-a.left-a.width/2+Math.min(first.height*.61,box.width*.108):first.left+first.width-a.left+45):0;
  const animate=async(el,frames,duration,fill)=>{const motion=el.animate(frames,{duration:reduced?0:duration,easing:'ease-out',...(fill?{fill}:{} )});motions.push(motion);await motion.finished;};
  try{
   if(!prepared)reactions.forEach(r=>r.prepare());if(!prepared&&melee&&!reduced){renderer.setState('walk');await animate(actor,[{translate:'0px'},{translate:approach+'px'}],160,'forwards');}if(!valid())return;
   const reacting=prepared?prepared.reacting:reactions.map(r=>r.react());if(!prepared)await this.release(renderer,alternate&&renderer.config.states.attackAlt?'attackAlt':'attack');if(!valid())return;if(!prepared)audio?.launch(type,.25);
   if(!prepared&&!melee){await Promise.all(defenders.map(async d=>{const r=d.el.getBoundingClientRect(),p=document.createElement('div');p.className='timed-projectile';if(renderer.config.projectileColor){const color=renderer.config.projectileColor;p.style.background='radial-gradient(circle,#fff 5%,'+color+' 50%,transparent 75%)';p.style.boxShadow='0 0 12px '+color;}p.style.left=origin.x+'px';p.style.top=origin.y+'px';layer.append(p);nodes.push(p);await animate(p,[{translate:'0px'},{translate:(r.left+r.width/2-box.left-origin.x)+'px '+(r.top+r.height*.5-box.top-origin.y)+'px'}],260);p.hidden=true;}));}
   if(!valid())return;if(step.grade!=='miss'&&audio?.defense)audio.defense(step);else audio?.impact(type,-.25);if(valid())prepared?.impact?.(step);await onImpact();if(valid())reactions.forEach(reaction=>reaction.contact?.());if(prepared)renderer.playTail?.(prepared.state,prepared.releaseIndex);
   if(!prepared?.contactVfx)for(const defender of defenders){
    const {mark,motion}=this.contactMark(layer,arena,actor,defender,step,reduced);
    nodes.push(mark);motions.push(motion);
   }
   await Promise.allSettled(reacting);await this.wait(step.grade==='perfect'&&window.HeartStage?.active()?275:180);if(valid())await prepared?.recover?.();if(!prepared&&melee&&!reduced&&valid()){renderer.setState('walk');await animate(actor,[{translate:approach+'px'},{translate:'0px'}],180);}
  }finally{if(prepared)await prepared.finish();else await Promise.allSettled(reactions.map(r=>r.finish()));motions.forEach(m=>m.cancel?.());nodes.forEach(n=>n.remove());if(valid()&&['walk','attack','attackAlt','recover'].includes(renderer.state))renderer.setState('idle');}
 }
};
