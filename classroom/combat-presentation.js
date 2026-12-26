// Small scene-space effects, synchronized to contact. No camera movement or hit pause.
window.CombatPresentation={pending:new Set(),
 point(el,arena,y=.55){const r=el.getBoundingClientRect(),b=arena.getBoundingClientRect();return {x:r.left+r.width/2-b.left,y:r.top+r.height*y-b.top};},
 spellOrigin(renderer,arena,target){
  const projected=window.PartyMotion?.origin(renderer,arena);if(projected)return projected;
  const r=(renderer.portrait||renderer.el).getBoundingClientRect(),box=arena.getBoundingClientRect();
  const side=Math.min(r.width,r.height),center=r.left+r.width/2;
  const right=target.getBoundingClientRect().left+target.getBoundingClientRect().width/2>=center;
  const id=renderer.config.id||'';
  const height=String(id).includes('eldric')?.65:.57;
  return {x:center-box.left+(right?1:-1)*side*.39,y:r.bottom-box.top-side*height};
 },
 arrowOrigin(renderer,arena){
  const projected=window.PartyMotion?.origin(renderer,arena);if(projected)return projected;
  const portrait=renderer.portrait||renderer.el,r=portrait.getBoundingClientRect(),box=arena.getBoundingClientRect();
  const side=Math.min(r.width,r.height),x=r.left+(r.width-side)/2,y=r.bottom-side;
  return {x:x+side*.82-box.left,y:y+side*.46-box.top};
 },
 async contact({type,target,arena,layer,damage=null,label='',heavy=false}){
  const badge=window.HeartStage?.readout?.(target,damage,label);
  if(badge){
   this.pending.add(badge);
   try{await badge}finally{this.pending.delete(badge)}
   return
  }
  const nodes=[],motions=[],reduced=MotionPreference.reduced(),p=this.point(target,arena),colors={slash:'#ffe2a0',hammer:'#e4b47b',arrow:'#c3edaf',fireball:'#ffb75c',ice:'#a9eeff'},color=colors[type]||'#e2d1ff';
  const add=(kind,at=p)=>{const el=document.createElement('div');el.className='combat-fx '+kind;el.style.left=at.x+'px';el.style.top=at.y+'px';el.style.setProperty('--strike-color',color);layer.appendChild(el);nodes.push(el);return el;};
  const move=(el,frames,ms)=>{const m=el.animate(frames,{duration:reduced?80:ms,easing:'ease-out'});motions.push(m);return m.finished;};
  const work=(async()=>{try{
   const flash=add('contact-core '+type);const jobs=[move(flash,[{transform:'translate(-50%,-50%) scale(.35)',opacity:1},{transform:'translate(-50%,-50%) scale('+(heavy?1.8:1.2)+')',opacity:0}],240)];
   if(!reduced){
    if(type==='slash'){const arc=add('contact-cut');jobs.push(move(arc,[{transform:'translate(-50%,-50%) rotate(-40deg) scale(.4)',opacity:1},{transform:'translate(-50%,-50%) rotate(35deg) scale(1.25)',opacity:0}],260));}
    if(type==='hammer'){const wave=add('contact-ground',this.point(target,arena,.9));jobs.push(move(wave,[{transform:'translate(-50%,-50%) scale(.2)',opacity:1},{transform:'translate(-50%,-50%) scale(1.6)',opacity:0}],380));}
    const count=heavy?8:5;for(let i=0;i<count;i++){const chip=add('contact-chip '+type),angle=(i/count)*Math.PI*2;const radius=type==='hammer'?50:35;jobs.push(move(chip,[{translate:'0px',rotate:'0deg',opacity:1},{translate:Math.cos(angle)*radius+'px '+(Math.sin(angle)*radius+15)+'px',rotate:i*63+'deg',opacity:0}],300+i*12));}
    const reaction=target.animate([{translate:'0px',filter:'brightness(1.35)'},{translate:'7px 0px',filter:'brightness(1.08)',offset:.3},{translate:'0px',filter:'brightness(1)'}],{duration:heavy?270:190,easing:'ease-out'});motions.push(reaction);jobs.push(reaction.finished);
   }
   if(damage!==null){const number=add('contact-number');number.textContent='−'+damage+' HP';jobs.push(move(number,[{transform:'translate(-50%,-45px)',opacity:1},{transform:'translate(-50%,-65px)',opacity:1,offset:.8},{transform:'translate(-50%,-78px)',opacity:0}],700));}
   if(label){const text=add('contact-label');text.textContent=label;jobs.push(move(text,[{transform:'translate(-50%,-15px)',opacity:1},{transform:'translate(-50%,-25px)',opacity:1,offset:.8},{transform:'translate(-50%,-30px)',opacity:0}],700));}
   await Promise.allSettled(jobs);
  }finally{motions.forEach(m=>m.cancel?.());nodes.forEach(n=>n.remove());}})();this.pending.add(work);try{await work;}finally{this.pending.delete(work);}
 },
 async finish(){await Promise.allSettled([...this.pending]);},
 async basic({action,type,renderer,target,arena,layer,audio,onImpact,valid=()=>true}){
  if(action==='attack'&&type==='slash'&&await window.PaintedSwordPreview?.play({renderer,target,audio,onImpact,valid})){await this.finish();return;}
  if(!valid())return;
  const reduced=MotionPreference.reduced(),actor=renderer.el,melee=['slash','hammer'].includes(type),motions=[],nodes=[];let advance=0,landed=false;
  const move=async(el,frames,ms,fill)=>{const m=el.animate(frames,{duration:reduced?60:ms,easing:'ease-out',...(fill?{fill}:{} )});motions.push(m);await m.finished;};
  const strike=async()=>{if(landed)return;landed=true;audio?.impact(type,.25);await onImpact?.();};
  try{
   const start=this.point(actor,arena),end=this.point(target,arena);
   const staged=window.TwinVault?.profile.formation&&arena.classList.contains('sun-vault')&&!reduced;
   const dy=staged?end.y-start.y:0;
   let stride=210,takeoff=0;
   const pose=async(key,ms)=>{
    if(renderer.config.states[key])renderer.setState(key,true);
    await CombatTiming.wait(ms);
   };
   const travel=(x,y,back=false)=>{
    // Alternate the two foot plants with the passing frames of the walking clip.
    const marks=back?[1,.8,.51,.23,0]:[0,.15,.38,.68,1];
    const frames=marks.map((p,i)=>({translate:(x*p)+'px '+(y*p+(i%2?(back?-3:-6):0))+'px'}));
    const anim=actor.animate(frames,{duration:stride,easing:'linear',fill:'forwards'});
    motions.push(anim);return anim.finished;
   };
   const run=()=>{
    actor.dataset.runMs=String(stride);
    const base=renderer.config,walk=base.states.walk;
    if(!walk?.frames?.length){renderer.setState('walk',true);return}
    // Fit one foot cycle to this distance without changing exploration speed.
    const sprint={...walk,fps:Math.min(20,walk.frames.length*1000/stride)};
    const temp={...base,states:{...base.states,walk:sprint}};
    renderer.config=temp;
    try{renderer.setState('walk',true)}finally{if(renderer.config===temp)renderer.config=base}
   };
   if(melee&&!reduced){
    const reach=document.body.hasAttribute('data-champion')?Math.min(actor.getBoundingClientRect().height*.55,arena.clientWidth*.105):95;
    advance=Math.max(0,end.x-start.x-reach);
    if(staged)await pose('defend',type==='hammer'?135:95);
    if(!valid())return;
    actor.dataset.striding='out';
    if(staged)advance=Math.max(0,end.x-start.x-arena.clientWidth*(window.ActorClips?.thorin?.attack?.frames?.length ? .059 : .079));
    takeoff=Math.min(advance*.36,arena.clientWidth*.12);
    stride=Math.round(Math.min(305,Math.max(145,advance*.78)));
    run();
    await travel(advance-takeoff,dy*(advance?1-takeoff/advance:1));
   }else if(staged&&!melee){
    const bow=type==='arrow';
    await pose('defend',bow?105:160);
   }
   if(!valid())return;
   // Time the landing to the same painted contact frame that releases damage.
   if(melee&&!reduced&&takeoff>0){
    const clip=renderer.config.states.attack;
    const hold=staged?0:160;
    const ms=hold+(clip.releaseFrame??1)*1000/(clip.fps||8);
    const height=Math.min(arena.clientHeight*.105,takeoff*(type==='hammer'?.72:.54));
    const arc=Array.from({length:13},(_,i)=>{
     const u=i/12,x=advance-takeoff*(1-u);
     return {translate:x+'px '+(dy*x/advance-4*height*u*(1-u))+'px'};
    });
    motions.push(actor.animate(arc,{duration:Math.max(80,ms),easing:'linear',fill:'forwards'}));
   }
   if(staged)await TwinVault.release(renderer);
   else await CombatTiming.release(renderer);
   if(!valid())return;
   if(melee&&takeoff>0)motions.at(-1).finish();
   audio?.launch(type,-.25);
   if(!melee){const a=type==='arrow'?this.arrowOrigin(renderer,arena):this.spellOrigin(renderer,arena,target);
    const b=this.point(target,arena),dx=b.x-a.x,dy=b.y-a.y,angle=Math.atan2(dy,dx)*180/Math.PI,p=document.createElement('div');p.className='combat-fx combat-projectile '+type;p.style.left=a.x+'px';p.style.top=a.y+'px';
    if(type==='arrow')p.innerHTML='<svg viewBox="0 0 110 18"><path d="M2 9H101M88 2L106 9L88 16" fill="none" stroke="#ffeac4" stroke-width="3"/><path d="M2 2L15 9L2 16" fill="none" stroke="#b6d6a1" stroke-width="3"/></svg>';
    layer.appendChild(p);nodes.push(p);await move(p,StudioStrike.path(dx,dy,type,reduced),Math.max(220,Math.min(420,Math.hypot(dx,dy)*.65)));p.hidden=true;
   }
   if(!valid())return;
   await strike();await this.finish();
   if(!valid())return;
   if(staged&&renderer.state==='attack'){
    const clip=renderer.config.states.attack;
    const remaining=(clip.frames.length-1-(clip.releaseFrame??1))*1000/(clip.fps||8);
    if(melee&&renderer.frame!==clip.frames.at(-1))await CombatTiming.wait(remaining);
    if(!valid())return;
    if(melee)await pose('defend',type==='hammer'?145:90);
    else await pose('idle',80);
   }
   if(melee&&!reduced){actor.dataset.striding='back';run();
    if(staged)await travel(advance,dy,true);
    else await move(actor,[{translate:advance+'px'},{translate:'0px'}],stride);}
  }finally{motions.forEach(m=>m.cancel?.());nodes.forEach(n=>n.remove());delete actor.dataset.striding;delete actor.dataset.runMs;if(['walk','attack','defend'].includes(renderer.state)&&valid())renderer.setState('idle');}
 }
};