// The defense clock drives the visible attack. A press records input; contact resolves the beat.
(()=>{'use strict';
CharacterRenderer.prototype.holdPose=function(state,index=0){const original=this.config,clip=original.states[state]||original.states.idle,frames=clip.frames||[0],frame=frames[Math.min(frames.length-1,Math.max(0,index))];if(this._held===state+':'+frame)return;this._held=state+':'+frame;this.config={...original,states:{...original.states,_held:{...clip,frames:[frame],loop:false}}};this.setState('_held',true);this.config=original;this.state=state;this.el.dataset.state=state;this.finishedState=state;};
CharacterRenderer.prototype.playTail=function(state,releaseIndex){this._held=null;const original=this.config,clip=original.states[state]||original.states.idle,frames=clip.frames||[0],tail=frames.slice((releaseIndex??clip.releaseFrame??1)+1);this.config={...original,states:{...original.states,recover:{...clip,frames:tail.length?tail:[frames[frames.length-1]],loop:false}}};this.setState('recover',true);this.config=original;};
// Staging for full-quest duels.
// Sprite cells include transparent margins. Use visible character proportions for
// contact and keep the attacker in front of the heroes it moves past.
function stageDuel({arena,actor,a,box,target,defenders,tell,melee,valid}){
 if(!tell?.duration||!target||!window.VaultDefense?.choices?.()||
    !document.documentElement.hasAttribute('data-full-quest')||
    document.body.hasAttribute('data-champion')||arena.classList.contains('sun-vault'))return null;
 const still=MotionPreference.reduced(),single=defenders.length===1;
 const gap=a.x+a.width*.5-target.x-target.width*.5;
 const reach=Math.min(box.width*.108,target.height*.32+a.height*.31);
 const approach=Math.min(0,reach-gap);
 const depth=Math.min(box.height*.08,target.height*.3);
 const hero=defenders[0].el;
 if(single){
  arena.dataset.defending=melee?'melee':'spell';hero.dataset.focusTarget='true'
 }
 let retreat;
 return {
  approach(amount){
   if(still)return;
   if(window.HeartStage?.tellMove(actor,amount,approach,depth))return;
   const travel=amount*amount*(1.9-.9*amount);
   const y=depth*(Math.sin(Math.PI*amount)*.82+.54*amount);
   actor.style.translate=approach*travel+'px '+y+'px'
  },
  async recover(){
   if(still||!melee||!valid()||!actor.isConnected)return;
   const duration=Math.max(170,Math.min(340,Math.abs(approach)*.42));
   retreat=actor.animate([{translate:actor.style.translate},
     {translate:approach*.56+'px '+(depth*.96)+'px',offset:.46},{translate:'0px'}],
     {duration,easing:'cubic-bezier(.32,.06,.24,1)',fill:'forwards'});
   await retreat.finished.catch(()=>{})
  },
  close(){
   retreat?.cancel();
   if(single){delete hero.dataset.focusTarget;delete arena.dataset.defending}
  }
 }
}
// Keep a successful input locked, then put the evasive step or weapon sweep
// just before contact. The time left comes from the same clock as grading.
function duelReaction(renderer,step){
 const actor=renderer.el,kind=step.action;
 if(!actor.dataset.partyPose||step.grade==='miss'||!renderer.config.states.defend||
    MotionPreference.reduced()||renderer.config.paintedSwordPreview)return null;
 const dodge=kind==='dodge',parry=kind==='parry';
 const stride=Math.min(48,actor.getBoundingClientRect().width*.27);
 let motion,recovery,launched=false,landed=false;
 const move=(frames,ms)=>actor.animate(frames.map(translate=>({translate})),
   {duration:ms,fill:'forwards',easing:'cubic-bezier(.2,.7,.24,1)'});
 return {
  prepare(){
   actor.dataset.duelPose='true';actor.dataset.defense=parry?'block':kind;
   renderer.setState('defend',true)
  },
  async react(){},
  approach(ms){
   if(launched||landed||ms>(dodge?235:parry?250:130))return;
   launched=true;
   if(dodge){
    renderer.setState('walk',true);
    motion=move(['0px',(-stride*.56)+'px -11px',-stride+'px -5px'],Math.max(70,ms))
   }else if(parry){
    actor.dataset.defense='parry';
    renderer.setState('defend',true);
    motion=move(['0px','4px 2px','13px -2px'],Math.max(70,ms))
   }
  },
  contact(){
   if(!launched)this.approach(0);
   landed=true;
   if(renderer.state==='defeat')return;
   if(!dodge&&!parry)motion=move(['0px','-9px 3px','-5px 1px'],145)
  },
  async finish(){
   try{
    if(landed&&motion&&actor.isConnected&&renderer.state!=='defeat'){
     recovery=move([getComputedStyle(actor).translate,'0px'],dodge?165:105);
     await recovery.finished.catch(()=>{})
    }
   }finally{
    recovery?.cancel();motion?.cancel();delete actor.dataset.defense;delete actor.dataset.duelPose;
    if(['defend','walk'].includes(renderer.state))renderer.setState('idle',true)
   }
  }
 }
}
window.CombatTelegraph={active:new Set(),
 create({renderer,defenders,type,alternate,arena,layer,audio,valid,warning={},tell=null}){const stroke=window.HeartStage?.active()&&window.HeartTactics?.stroke(warning);if(stroke){type=stroke.effect;alternate=stroke.alternate}else if(!window.HeartStage?.active()||!warning?.boss||!type)type=renderer.config.attackEffects?.[alternate?1:0]||type;const state=alternate&&renderer.config.states.attackAlt?'attackAlt':'attack',clip=renderer.config.states[state]||renderer.config.states.attack,release=Math.min((clip.frames?.length||1)-1,clip.releaseFrame??((clip.frames?.length||1)<=2?0:1)),melee=type!=='enemy-spell',nodes=[],actor=renderer.el,originalTranslate=actor.style.translate||'',box=arena.getBoundingClientRect(),a=actor.getBoundingClientRect(),target=defenders[0]?.el.getBoundingClientRect();let approach=target?Math.min(0,target.left+target.width-a.left+45):0;
 // A strike at the rear rank must not carry the keeper through a front-line hero.
 if(target&&window.TwinVault?.profile.formation&&arena.classList.contains('sun-vault')){
  const gap=a.left+a.width/2-target.left-target.width/2;
  approach=Math.min(0,Math.max(-box.width*.049,box.width*.081-gap));
 }
 if(melee&&target&&document.body.hasAttribute('data-champion')){
  const gap=a.left+a.width/2-target.left-target.width/2;
  approach=Math.min(0,Math.min(target.height*.61,box.width*.108)-gap);
 }
 const stage=stageDuel({arena,actor,a,box,target,defenders,tell,melee,valid});
 const heart=window.HeartStage?.telegraph({defenders,renderer,alternate,tell,melee,valid,warning});
 let launched=false,closed=false;
 const t={renderer,defenders,type,state,get contactVfx(){return !!heart?.contactVfx},releaseIndex:release,reactions:null,reacting:null,
  progress(p){if(closed||!valid())return;heart?.progress(p);
    if(stage&&this.reactions)for(const r of this.reactions)r.approach?.((1-p)*tell.duration);
    const commit=tell?.commit??.68,releaseAt=melee?1:.82;actor.dataset.attackPhase=p<commit?'tell':p<releaseAt?'strike':'release';if(p<commit){if(tell?.pose){tell.pose(renderer,p);return;}renderer.holdPose?.(renderer.config.states.windup?'windup':'idle',p<.38?0:1);window.BattleBodyMotion?.telegraph(renderer,p,releaseAt,stage?commit:.68);return;}const amount=Math.max(0,Math.min(1,(p-commit)/(releaseAt-commit)));if(release===0&&p<releaseAt)renderer.holdPose?.(renderer.config.states.windup?'windup':'idle',1);else if(tell?.strike)tell.strike(renderer,amount);else renderer.holdPose?.(state,MotionPreference.reduced()?(p>=releaseAt?release:0):Math.min(release,Math.floor(amount*release)));window.BattleBodyMotion?.telegraph(renderer,p,releaseAt,stage?commit:.68);if(melee&&!MotionPreference.reduced()){
     if(stage)stage.approach(amount);else actor.style.translate=(approach*amount)+'px'
    }if(p>=(melee?commit:releaseAt)&&!launched){launched=true;audio?.launch(type,.25);if(!melee&&!heart?.projectile){for(const d of defenders){const r=d.el.getBoundingClientRect(),node=document.createElement('div');node.className='timed-projectile';const color=renderer.config.projectileColor||'#da9cff';node.style.background='radial-gradient(circle,#fff 5%,'+color+' 50%,transparent 75%)';node.style.boxShadow='0 0 12px '+color;layer.appendChild(node);nodes.push({node,x:a.left+a.width*(renderer.config.releasePoint?.x??.5)-box.left,y:a.top+a.height*(renderer.config.releasePoint?.y??.55)-box.top,tx:r.left+r.width/2-box.left,ty:r.top+r.height*.5-box.top});}}}for(const shot of nodes){const flight=Math.max(0,Math.min(1,(p-releaseAt)/(1-releaseAt)));shot.node.style.display=MotionPreference.reduced()&&p<1?'none':'';shot.node.style.left=(shot.x+(shot.tx-shot.x)*flight)+'px';shot.node.style.top=(shot.y+(shot.ty-shot.y)*flight)+'px';}},
  defend(step){if(closed||this.reactions)return;heart?.choose(step);this.reactions=defenders.map(d=>(stage&&duelReaction(d,step))||DefenseAnimations.create(d,step));this.reactions.forEach(r=>r.prepare());this.reacting=this.reactions.map(r=>r.react().catch(()=>{}));},
  impact(step){heart?.impact(step)},
  async recover(){if(!closed){await Promise.all([heart?.recover(),stage?.recover()]);}},
  async finish(){if(closed)return;closed=true;heart?.finish();stage?.close();window.BattleBodyMotion?.stop(renderer);nodes.forEach(s=>s.node.remove());actor.style.translate=originalTranslate;delete actor.dataset.attackPhase;renderer._held=null;CombatTelegraph.active.delete(this);await Promise.allSettled((this.reactions||[]).map(r=>r.finish()));}
 };this.active.add(t);if(valid())audio?.warning({...warning,effect:type});t.progress(0);return t;
 },
 clear(){for(const t of [...this.active])void t.finish();}
};
})();
