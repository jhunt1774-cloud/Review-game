// The defense clock drives the visible attack. A press records input; contact resolves the beat.
(()=>{'use strict';
CharacterRenderer.prototype.holdPose=function(state,index=0){const original=this.config,clip=original.states[state]||original.states.idle,frames=clip.frames||[0],frame=frames[Math.min(frames.length-1,Math.max(0,index))];if(this._held===state+':'+frame)return;this._held=state+':'+frame;this.config={...original,states:{...original.states,_held:{...clip,frames:[frame],loop:false}}};this.setState('_held',true);this.config=original;this.state=state;this.el.dataset.state=state;this.finishedState=state;};
CharacterRenderer.prototype.playTail=function(state,releaseIndex){this._held=null;const original=this.config,clip=original.states[state]||original.states.idle,frames=clip.frames||[0],tail=frames.slice((releaseIndex??clip.releaseFrame??1)+1);this.config={...original,states:{...original.states,recover:{...clip,frames:tail.length?tail:[frames[frames.length-1]],loop:false}}};this.setState('recover',true);this.config=original;};
window.CombatTelegraph={active:new Set(),
 create({renderer,defenders,type,alternate,arena,layer,audio,valid,warning={},tell=null}){type=renderer.config.attackEffects?.[alternate?1:0]||type;const state=alternate&&renderer.config.states.attackAlt?'attackAlt':'attack',clip=renderer.config.states[state]||renderer.config.states.attack,release=Math.min((clip.frames?.length||1)-1,clip.releaseFrame??((clip.frames?.length||1)<=2?0:1)),melee=type!=='enemy-spell',nodes=[],actor=renderer.el,originalTranslate=actor.style.translate||'',box=arena.getBoundingClientRect(),a=actor.getBoundingClientRect(),target=defenders[0]?.el.getBoundingClientRect();let approach=target?Math.min(0,target.left+target.width-a.left+45):0;
 // A strike at the rear rank must not carry the keeper through a front-line hero.
 if(target&&window.TwinVault?.profile.formation&&arena.classList.contains('sun-vault')){
  const gap=a.left+a.width/2-target.left-target.width/2;
  approach=Math.min(0,Math.max(-box.width*.049,box.width*.081-gap));
 }
 if(melee&&target&&document.body.hasAttribute('data-champion')){
  const gap=a.left+a.width/2-target.left-target.width/2;
  approach=Math.min(0,Math.min(target.height*.61,box.width*.108)-gap);
 }
 let launched=false,closed=false;
 const t={renderer,defenders,type,state,releaseIndex:release,reactions:null,reacting:null,
  progress(p){if(closed||!valid())return;const commit=tell?.commit??.68,releaseAt=melee?1:.82;actor.dataset.attackPhase=p<commit?'tell':p<releaseAt?'strike':'release';if(p<commit){if(tell?.pose){tell.pose(renderer,p);return;}renderer.holdPose?.(renderer.config.states.windup?'windup':'idle',p<.38?0:1);window.BattleBodyMotion?.telegraph(renderer,p,releaseAt);return;}const amount=Math.max(0,Math.min(1,(p-commit)/(releaseAt-commit)));if(release===0&&p<releaseAt)renderer.holdPose?.(renderer.config.states.windup?'windup':'idle',1);else if(tell?.strike)tell.strike(renderer,amount);else renderer.holdPose?.(state,MotionPreference.reduced()?(p>=releaseAt?release:0):Math.min(release,Math.floor(amount*release)));window.BattleBodyMotion?.telegraph(renderer,p,releaseAt);if(melee&&!MotionPreference.reduced())actor.style.translate=(approach*amount)+'px';if(p>=(melee?commit:releaseAt)&&!launched){launched=true;audio?.launch(type,.25);if(!melee){for(const d of defenders){const r=d.el.getBoundingClientRect(),node=document.createElement('div');node.className='timed-projectile';const color=renderer.config.projectileColor||'#da9cff';node.style.background='radial-gradient(circle,#fff 5%,'+color+' 50%,transparent 75%)';node.style.boxShadow='0 0 12px '+color;layer.appendChild(node);nodes.push({node,x:a.left+a.width*(renderer.config.releasePoint?.x??.5)-box.left,y:a.top+a.height*(renderer.config.releasePoint?.y??.55)-box.top,tx:r.left+r.width/2-box.left,ty:r.top+r.height*.5-box.top});}}}for(const shot of nodes){const flight=Math.max(0,Math.min(1,(p-releaseAt)/(1-releaseAt)));shot.node.style.display=MotionPreference.reduced()&&p<1?'none':'';shot.node.style.left=(shot.x+(shot.tx-shot.x)*flight)+'px';shot.node.style.top=(shot.y+(shot.ty-shot.y)*flight)+'px';}},
  defend(step){if(closed||this.reactions)return;this.reactions=defenders.map(d=>DefenseAnimations.create(d,step));this.reactions.forEach(r=>r.prepare());this.reacting=this.reactions.map(r=>r.react().catch(()=>{}));},
  async finish(){if(closed)return;closed=true;window.BattleBodyMotion?.stop(renderer);nodes.forEach(s=>s.node.remove());actor.style.translate=originalTranslate;delete actor.dataset.attackPhase;renderer._held=null;CombatTelegraph.active.delete(this);await Promise.allSettled((this.reactions||[]).map(r=>r.finish()));}
 };this.active.add(t);if(valid())audio?.warning({...warning,effect:type});t.progress(0);return t;
 },
 clear(){for(const t of [...this.active])void t.finish();}
};
})();
