// Defense is acted by the hero, without a shield icon covering the character.
window.DefenseAnimations={create(renderer,step={action:'block',grade:'guard'}){if(window.TwinVault?.profile.formation&&window.TwinVault.inBattle&&step.grade!=='miss'&&!MotionPreference.reduced()&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
 const actor=renderer.el,kind=step.action,clips=renderer.config.states;
 const pose=k=>renderer.setState(clips[k]?k:'defend',true);
 let motion;
 return {
  prepare(){actor.dataset.defense=kind;pose((kind==='block'&&!window.VaultDefense?.choices?.())||kind==='jump'?'duck':'defend')},
  async react(){
   const jump=kind==='jump',evade=kind==='dodge';
   if(evade)pose('walk');
   const frames=jump?[[0,2],[-3,-32],[-6,-45],[-8,-32],[-9,0]]:
    evade?[[0,0],[-24,3],[-46,0]]:kind==='parry'?(actor.id==='hero-2'?[[0,0],[-38,7],[-24,4]]:[[0,0],[15,-3],[5,0]]):[[0,0],[-5,3],[-9,3]];
   if(jump)pose('defend');
   motion=actor.animate(frames.map(([x,y])=>({translate:x+'px '+y+'px'})),{duration:jump?320:220,fill:'forwards'});
   await motion.finished;
   if(jump&&renderer.state==='defend')pose('duck');
  },
  async finish(){
   try{if(motion){const r=actor.animate([{translate:getComputedStyle(actor).translate},{translate:'0px'}],{duration:kind==='dodge'?210:125,fill:'forwards'});try{await r.finished}finally{r.cancel()}}}
   finally{motion?.cancel();delete actor.dataset.defense;if(['defend','duck','walk'].includes(renderer.state))renderer.setState('idle')}
  }
 };
}
const painted=window.PaintedSwordPreview?.defense(renderer,step);if(painted)return painted;const actor=renderer.el,kind=step.action||'block',success=step.grade!=='miss',animations=[],reduced=MotionPreference.reduced();const play=(target,frames,options)=>{const animation=target.animate(frames,options);animations.push(animation);return animation;};return {prepare(){actor.dataset.defense=success?kind:'miss';if(!success||reduced)return;if(kind!=='dodge'){const attack=renderer.config.states.attack||renderer.config.states.idle;if(!renderer.config.states.defend)renderer.config.states.defend={...attack,frames:[attack.frames[Math.min(1,attack.frames.length-1)]],loop:false};renderer.setState(kind==='block'&&renderer.config.states.duck?'duck':'defend',true);play(actor,[{translate:'0px',rotate:'0deg'},{translate:'-5px',rotate:'-5deg'}],{duration:140,easing:'ease-out',fill:'forwards'});}},async react(){if(!success||reduced)return;const svg=renderer.svg||actor;if(kind==='jump'){await play(actor,[{translate:'0px'},{translate:'0px -65px',offset:.45},{translate:'0px -40px'}],{duration:240,easing:'ease-out',fill:'forwards'}).finished;}else if(kind==='block'){await play(actor,[{scale:'1 1',translate:'0px'},{scale:'1 .68',translate:'0px 14px'}],{duration:170,easing:'ease-out',fill:'forwards'}).finished;}else if(kind==='dodge'){renderer.setState('walk');await play(actor,[{translate:'0px',rotate:'0deg',opacity:1},{translate:'-38px 5px',rotate:'-8deg',opacity:.8,offset:.5},{translate:'-42px 3px',rotate:'-5deg',opacity:1}],{duration:240,easing:'ease-out',fill:'forwards'}).finished;}else if(kind==='parry'){await play(svg,[{translate:'0px',rotate:'-8deg'},{translate:'12px',rotate:'15deg',offset:.4},{translate:'0px',rotate:'0deg'}],{duration:220,easing:'ease-out'}).finished;}else{await play(svg,[{translate:'0px'},{translate:'-7px',offset:.35},{translate:'0px'}],{duration:190,easing:'ease-out'}).finished;}},async finish(){try{if(kind==='dodge'&&success&&!reduced)await play(actor,[{translate:'-42px 3px',rotate:'-5deg'},{translate:'0px',rotate:'0deg'}],{duration:190,easing:'ease-in-out'}).finished;}finally{animations.forEach(a=>a.cancel?.());delete actor.dataset.defense;if(['defend','duck','walk'].includes(renderer.state))renderer.setState('idle');}}};}};
