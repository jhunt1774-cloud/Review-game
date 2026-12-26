// Pose sheets supply the silhouette and equipment. A bounded canvas pass adds
// squash, lean and follow-through without decoding another atlas per fighter.
(() => {
 'use strict';
 const active = new WeakMap();
 const step = 1000 / 30;
 const slices = 18;
 const attacks = /^(attack(?:Alt)?|windup|recover|hurt)$/;
 // [upper-body travel, body compression, reach]. Values are fractions of the portrait.
 const styles = {
  axe:[.17,.073,.085], hammer:[.13,.115,.080], bow:[.076,.036,.105], magic:[.091,.049,.091],
  claw:[.15,.085,.082], beast:[.14,.10,.095], heavy:[.096,.066,.064], flight:[.12,.068,.124],
  specter:[.115,.050,.119]
 };
 const enemyStyles = {
  'briar-imp':'claw', thornfang:'beast', runebark:'heavy', 'forest-guardian':'heavy',
  'ridge-bandit':'axe', 'frost-wolf':'beast', 'stone-warden':'heavy', 'storm-drake':'flight',
  'thorn-knight':'axe', 'shadow-specter':'specter', 'ember-sentinel':'magic', nightroot:'specter',
  amberwood:'claw', glasswarden:'axe', tidewarden:'heavy'
 };
 const enabled = renderer => !MotionPreference.reduced() && renderer.el.matches('#arena #heroes .hero, #arena #enemy-art, #victory-party .victory-actor');
 const smooth = t => t*t*(3-2*t);
 const sample = (p, a, b) => smooth(Math.max(0,Math.min(1,(p-a)/(b-a))));

 function create(renderer) {
  const source = document.createElement('canvas');
  const context = source.getContext('2d');
  if (!context) return null;
  const enemy = renderer.el.id === 'enemy-art';
  const role = ['axe','hammer','bow','magic'].find((_,i) => renderer.el.classList.contains('hero-'+i));
  const kind = enemy ? enemyStyles[renderer.config.key] ||
   (renderer.config.projectileColor ? 'magic' : 'claw') : role || 'axe';
  const facing = Number(getComputedStyle(renderer.el).getPropertyValue('--battle-facing-x')) || 1;
  const direction = enemy ? -facing : facing;
  const motion = {source,context,direction,style:styles[kind],loaded:false,lean:0,compression:0,reach:0};
  active.set(renderer,motion);
  return motion;
 }

 function paint(renderer,motion) {
  if(playback.has(renderer))return;
  const canvas = renderer.portrait;
  if (!canvas || !motion.loaded || !canvas.isConnected || canvas.width !== motion.width || canvas.height !== motion.height) return;
  const ctx = canvas.getContext('2d');
  const {source,lean,compression,reach,direction} = motion;
  const {width,height} = canvas;
  ctx.save();
  ctx.setTransform(1,0,0,1,0,0);
  ctx.clearRect(0,0,width,height);
  ctx.imageSmoothingQuality = 'low';
  if(!lean && !compression && !reach){
   ctx.drawImage(source,0,0,width,height);
   ctx.restore();
   return;
  }
  for(let row=0;row<slices;row++){
   const start = row / slices;
   const end = (row + 1) / slices;
   const weight = (1-(start+end)/2)**1.7;
   const widthDelta = width * reach * weight;
   const x = direction * (width * lean * weight + widthDelta * .35) - widthDelta/2;
   const y = height * (start + compression * (1-start));
   const rowHeight = height * (end-start);
   ctx.drawImage(source,0,source.height*start,source.width,source.height*(end-start),
    x,y,width+widthDelta,Math.ceil(rowHeight*(1-compression)));
  }
  ctx.restore();
 }

 function pose(renderer,motion,windup,drive,release,recoil=0) {
  const [travel,compress,extend] = motion.style;
  motion.lean = travel * (drive - windup*.64 - recoil*.74);
  motion.compression = compress * (windup*.88 + recoil*.74 - release*.46);
  motion.reach = extend * (drive - windup*.55);
  paint(renderer,motion);
 }

 function stop(renderer,restore=true) {
  const motion = active.get(renderer);
  if (!motion) return;
  cancelAnimationFrame(motion.request);
  if (restore) {
   endClip(renderer);
   pose(renderer,motion,0,0,0);
  }
  active.delete(renderer);
 }

 function run(renderer,state) {
  if (!enabled(renderer)) return;
  const clip = renderer.config.states[state] || renderer.config.states.idle;
  const frameDuration = 1000/(clip.fps||8);
  const duration = Math.max(frameDuration, (clip.frames?.length||1)*frameDuration);
  const contact = Math.min(.9,Math.max(.12,(clip.releaseFrame??1)*frameDuration/duration));
  const motion = create(renderer);
  if (!motion) return;
  const started=performance.now();
  let last=-Infinity;
  function tick(now){
   if (!enabled(renderer) || !renderer.el.isConnected || active.get(renderer)!==motion) {
    if (active.get(renderer)===motion) stop(renderer);
    return;
   }
   const p=Math.max(0,Math.min(1,(now-started)/duration));
   if(now-last>=step-1 || p===1){
    last=now;
    const spring=1-sample(p,0,1);
    if(state==='hurt') pose(renderer,motion,0,0,0,spring);
    else if(state==='recover') pose(renderer,motion,0,spring,spring*.5);
    else if(state==='windup') pose(renderer,motion,sample(p,0,1),0,0);
    else {
     const loaded=sample(p,0,contact*.62);
     const swing=sample(p,contact*.62,contact);
     pose(renderer,motion,loaded*(1-swing),swing*(1-sample(p,contact,1)),swing*(1-sample(p,contact,.98)));
    }
   }
   if(p<1) motion.request=requestAnimationFrame(tick);
   else if(state!=='windup') stop(renderer);
  }
  motion.request=requestAnimationFrame(tick);
 }

 window.BattleBodyMotion = {
  capture(renderer,canvas) {
   const motion=active.get(renderer);
   if(!motion) return;
   const scale=Math.min(1,320/Math.max(canvas.width,canvas.height));
   const width=Math.round(canvas.width*scale),height=Math.round(canvas.height*scale);
   if(motion.source.width!==width||motion.source.height!==height){
    motion.source.width=width;
    motion.source.height=height;
   }
   motion.context.clearRect(0,0,width,height);
   motion.context.drawImage(canvas,0,0,width,height);
   motion.width=canvas.width;
   motion.height=canvas.height;
   motion.loaded=true;
   paint(renderer,motion);
  },
  telegraph(renderer,progress,releaseAt,commit=.68) {
   if(!enabled(renderer)) {stop(renderer);return;}
   let motion=active.get(renderer);
   if(!motion){
    motion=create(renderer);
    if(!motion)return;
    if(renderer.portrait)this.capture(renderer,renderer.portrait);
   }
   const clip=playback.get(renderer);
   if(clip){
    const release=renderer.config.states[renderer.state]?.releaseFrame??1;
    let phase=progress;
    if(renderer.state==='windup'){
     const end=renderer.config.states.attack?.releaseFrame===0?releaseAt:commit;
     phase=progress<.38?progress/.38:(progress-.38)/(end-.38);
    }else if(progress>=commit){
     const at=(progress-commit)/(releaseAt-commit)*Math.max(1,release);
     phase=progress>=releaseAt?1:at-Math.floor(at);
    }
    clip.seek(phase);
    return;
   }
   const now=performance.now();
   if(progress<1 && now-(motion.last??-Infinity)<step-1)return;
   motion.last=now;
   const windup=sample(progress,0,commit),swing=sample(progress,commit,releaseAt);
   const follow=releaseAt<1 ? sample(progress,releaseAt,1) : 0;
   pose(renderer,motion,windup*(1-swing),swing*(1-follow*.7),swing*(1-follow*.6));
  },
  stop
 };

 const prototype=CharacterRenderer.prototype;
 // Each painted key has three baked samples. The game's renderer still owns
 // the frame index, contact callback, defense clock and equipment changes.
 const sheets=new Map(), playback=new WeakMap();
 function sheet(entry){
  const name=entry[0];
  let image=sheets.get(name);
  if(!image){
   image=new Image();
   image.onerror=()=>console.warn('Using original combat poses for',name);
   image.decoding='async';
   image.onload=async()=>{
    try{
     const bitmap=await window.createImageBitmap?.(image);
     if(bitmap&&sheets.get(name)===image)image.poseBitmap=bitmap;
     else if(bitmap)bitmap.close();
     else await image.decode?.()
    }catch{}
   };
   image.src='assets/combat-poses/'+name+'.webp';
  }
  sheets.delete(name);sheets.set(name,image);
  if(sheets.size>2){
   const first=sheets.keys().next().value,old=sheets.get(first);
   old.poseBitmap?.close();delete old.poseBitmap;sheets.delete(first)
  }
  return image;
 }
 function endClip(actor){
  const play=playback.get(actor);
  if(play?.rig&&actor.portrait){actor.portrait.style.scale="";actor.portrait.style.transformOrigin="";delete actor.el.dataset.armature;delete actor.el.dataset.partyPose}
  if(play){cancelAnimationFrame(play.request);playback.delete(actor);delete actor.el.dataset.baked}
 }
 // The equipment compositor creates local PNGs. Never sample the game canvas
 // or read external artwork. Keep just one working frame per live renderer.
 const dressed=new WeakMap();
 function equipped(actor,config,frame){
  const member=config.motionMember,grid=window.EquipmentMotion?.[member]?.[frame];
  if(!grid||!config.image.startsWith('data:image/png;'))return;
  let item=dressed.get(actor);
  if(!item||item.url!==config.image){
   const paint=new Image(),buffer=document.createElement('canvas');
   buffer.width=buffer.height=256;
   item={paint,url:config.image,buffer,g:buffer.getContext('2d',{willReadFrequently:true})};
   dressed.set(actor,item);
   paint.onload=()=>{
    if(dressed.get(actor)===item&&actor.config.image===item.url&&actor.portrait?.isConnected&&
       actor.config.states[actor.state]?.frames?.includes(actor.frame)&&!actor.config.states[actor.state].image)
     actor.drawIsolated(actor.config,actor.frame);
   };
   paint.src=config.image;
  }
  if(!item.paint.naturalWidth)return;
  if(frame!==item.key){
   const r=config.frameRects[frame],g=item.g;
   g.clearRect(0,0,256,256);
   g.drawImage(item.paint,r.x,r.y,r.w,r.h,0,0,256,256);
   item.input=g.getImageData(0,0,256,256).data;
   item.output=g.createImageData(256,256);
   item.grid=atob(grid);item.key=frame;item.last=-1;
  }
  return item;
 }
 function outfitPose(item,sample){
  if(item.last===sample)return item.buffer;
  const src=item.input,dst=item.output.data,delta=item.grid;
  for(let y=0;y<256;y++){
   const v=y*12/256,row=Math.floor(v),t=v-row;
   for(let x=0;x<256;x++){
    const u=x*12/256,col=Math.floor(u),f=u-col;
    const n=2*(sample*169+row*13+col);
    let sx=x,sy=y;
    for(let k=n;k<n+2;k++){
     const a=delta.charCodeAt(k)*(1-f)+delta.charCodeAt(k+2)*f;
     const b=delta.charCodeAt(k+26)*(1-f)+delta.charCodeAt(k+28)*f;
     const d=(a*(1-t)+b*t-128)*(256/448);
     if(k===n)sx-=d;else sy-=d;
    }
    const i=4*(256*y+x);
    if(sx<0||sy<0||sx>=255||sy>=255){dst[i+3]=0;continue}
    const px=Math.floor(sx),py=Math.floor(sy),s=4*(256*py+px);
    const fx=sx-px,fy=sy-py;
    for(let k=0;k<4;k++){
     const j=s+k;
     dst[i+k]=(src[j]*(1-fx)+src[j+4]*fx)*(1-fy)+(src[j+1024]*(1-fx)+src[j+900]*fx)*fy;
    }
   }
  }
  item.g.putImageData(item.output,0,0);item.last=sample;
  return item.buffer;
 }
 // Baked full-body clips use the existing controller's frame changes as
 // synchronization points. No gameplay timer or damage event is owned here.
 const performers=new WeakMap(),recent=new Map();

 // Thorin's split mantle sits behind both baked poses and equipped outfits.
 // Draw on pose changes only, in the same 510-unit space as the rig.
﻿ // Hammered bronze and enamel. Cache the painted plate once for every scale.
﻿ // Original heraldry, rendered once at double resolution.
 const arms=new Map();
 function regalia(g,id,x,y,size,angle=0){
  let img=arms.get(id);
  if(!img){
   img=document.createElement('canvas');img.width=224;img.height=180;arms.set(id,img);
   const p=img.getContext('2d');p.scale(2,2);p.translate(56,45);
   function path(d,fill,edge='#281c20',w=2){
    const a=new Path2D(d);p.lineJoin='round';if(fill){p.fillStyle=fill;p.fill(a)}
    if(edge){p.strokeStyle=edge;p.lineWidth=w;p.stroke(a)}
   }
   function ramp(...colors){let l=p.createLinearGradient(-26,-28,19,25);colors.forEach((c,i)=>l.addColorStop(i/(colors.length-1),c));return l}
   const gold=ramp('#78411f','#ffecaf','#c78a3c','#fff1a1','#99532e'),silver=ramp('#546582','#eafaff','#8697ae','#fffbdd','#697ca2');
   const ice=ramp('#56d7ff','#205980','#122447'),jade=ramp('#cde272','#3f864f','#13392b');
   if(id==='brom'){
    path('M-46 14 Q-39 -26 -9 -34 L17 -31 43 -1 39 18 12 32 -14 20 -43 27Z',silver);
    path('M-44 11 Q-36 -32 -4 -37 Q25 -38 44 1 L13 23 -13 12 -44 19Z',gold);
    path('M-37 10 Q-26 -29 -3 -30 Q21 -31 36 0 L12 16 -11 5Z',ice);
    path('M-25 3 L-14 -16 -4 -4 6 -24 25 -1 9 -12 -1 5 -14 -7Z',silver,'#193354',1);
    path('M-10 -9 L0 -18 10 -7 0 7Z',gold);
    path('M-5 -8 L0 -13 5 -7 0 2Z','#69eeff','#103653',1);
    for(const [u,v] of [[-35,16],[14,23],[36,8]]){p.fillStyle='#583621';p.beginPath();p.arc(u,v,3.5,0,7);p.fill();p.fillStyle='#ffea9b';p.beginPath();p.arc(u-1,v-1,2,0,7);p.fill()}
   }else if(id==='lira'){
    for(let j=0;j<3;j++){
     p.save();p.rotate((j-1)*.43);p.translate(0,j===1?-6:4);
     path('M16 -10 Q-11 -30 -47 18 Q-25 11 -22 19 Q4 22 16 -10Z',gold);
     path('M10 -9 Q-12 -20 -38 13 Q-19 5 -20 14 Q-2 16 10 -9Z',jade,'#183627',1);
     path('M-32 11 Q-5 -2 9 -8',null,'#e5df85',1.8);p.restore()
    }
    path('M-3 -8 L9 -21 20 -7 7 8Z',gold);
    path('M2 -8 L9 -15 15 -7 7 2Z','#ec8625','#723519',1)
   }else if(id==='seren'){
    path('M-37 8 Q-26 -17 0 -20 L27 -8 5 20 -7 12 -30 26Z',silver);
    path('M-30 7 Q-21 -11 1 -16 L21 -7 3 13 -7 7 -23 19Z','#253870','#39355b',1);
    path('M-8 -23 Q-32 5 9 13 Q-16 15 -20 1 Q-24 -14 -8 -23Z',gold);
    path('M1 -25 L7 -8 21 -4 7 1 1 20 -5 1 -15 -4 -5 -9Z',silver,'#193055',1.4);
    path('M1 -13 L6 -4 1 7 -4 -4Z','#67f2ff','#006498',1)
   }else if(id==='frost'){
    path('M-20 -19 L19 -19 19 18 -19 18Z',gold);
    path('M-15 -14 L14 -14 14 13 -15 13Z',ice);
    path('M-11 0 L-3 -8 0 -12 10 0 0 11Z','#77eaff','#edfaff',1.5);
    path('M-8 0 L0 0 0 9Z','#158cc3',null)
   }else{
    const l=p.createRadialGradient(0,0,1,0,0,42);l.addColorStop(0,'#ffffff');l.addColorStop(.23,'#62efffbd');l.addColorStop(1,'#279fee00');p.fillStyle=l;p.fillRect(-42,-42,84,84);
    path('M0 -19 L3 -2 17 0 3 3 0 18 -3 3 -17 0 -3 -2Z','#e4ffff',null)
   }
  }
  g.save();g.translate(x,y);g.rotate(angle);g.scale(size,size);g.drawImage(img,-56,-45,112,90);g.restore()
 }
 function adorn(g,id,key,i,x,y,size){
  if(!window.ActorOutfits)window.BattleArt?.rigs();
  const rig=window.ActorOutfits?.[id],times=window.ActorTimes?.[key],seq=rig?.frames[times?.[0]];
  if(!seq||!Number.isFinite(times[1][i])||!['brom','lira','seren'].includes(id))return;
  const rect=PARTY_V3[id].frameRects[0],scale=Math.min(1.16,273/rect.h);
  const n=Math.min(1,times[1][i]/seq.ms)*(seq.frames.length-1);
  const a=seq.frames[Math.floor(n)],b=seq.frames[Math.ceil(n)],v=n%1;
  const at=(j,k)=>a[j][k]+(b[j][k]-a[j][k])*v;
  const base=key==='hurt'?0:at(0,0)-Object.values(rig.piv)[0][0];
  const X=j=>x+(at(j,0)-50-base)*rect.w*scale*size/100,Y=j=>y+(at(j,1)-100)*rect.h*scale*size/100;
  regalia(g,id,X(11),Y(11),size*(id==='brom'?1:.8),at(11,2));
  if(id==='lira'||!a[17])return;
  g.save();g.translate(X(17),Y(17));g.rotate(at(17,2));g.scale(size,size);
  if(id==='brom')regalia(g,'frost',23,-74,.9,.31);
  else regalia(g,'star',20,-104,.86+.1*Math.sin(i*.55));
  g.restore()
 }
 window.PartyHeraldry=regalia;


 let oakPlate;
 function oakGuard(g,x,y,scale,angle=0){
  if(!oakPlate){
   oakPlate=document.createElement('canvas');oakPlate.width=200;oakPlate.height=156;
   const p=oakPlate.getContext('2d');p.scale(2,2);p.translate(50,42);
   function enamel(d,fill,edge='#321912',width=2){
    const a=new Path2D(d);p.fillStyle=fill;p.fill(a);p.strokeStyle=edge;p.lineWidth=width;p.lineJoin='round';p.stroke(a)
   }
   const gold=p.createLinearGradient(-29,-28,20,21);
   ['#965325','#ffe69a','#bc7533','#ffe096','#74401e'].forEach((v,i)=>gold.addColorStop(i/4,v));
   const steel=p.createRadialGradient(-16,-17,2,-8,1,47);
   ['#7aa49c','#265655','#123538','#0d1923'].forEach((v,i)=>steel.addColorStop(i/3,v));
   enamel('M-39 10 Q-32 -16 -4 -16 L32 0 36 20 11 31 -12 19 -41 23Z',gold);
   enamel('M-44 15 Q-36 -29 -5 -35 Q26 -40 41 6 L13 24 Q-13 6 -44 15Z',gold);
   enamel('M-37 8 Q-27 -25 -5 -29 Q21 -33 34 4 L13 17 Q-10 2 -37 8Z',steel,'#643912',1.5);
   enamel('M-28 2 L-16 -4 -13 -16 -9 -6 9 -3 14 -15 19 -7 25 -10 15 6 -10 -1Z',gold,'#543621',1);
   enamel('M-11 -10 L0 -23 12 -8 3 10Z',gold);
   enamel('M-6 -10 L0 -17 7 -8 2 3Z','#008769','#14352b',1);
   enamel('M-6 -10 L0 -17 1 -8Z','#94ffcb','#c2ffea',.6);
   for(const [a,b] of [[-36,9],[13,19],[35,5],[-13,-28]]){
    p.fillStyle='#693b20';p.beginPath();p.arc(a,b,2.9,0,7);p.fill();
    p.fillStyle='#ffefad';p.beginPath();p.arc(a-.7,b-.9,1.8,0,7);p.fill()
   }
  }
  g.save();g.translate(x,y);g.rotate(angle);g.scale(scale,scale);g.drawImage(oakPlate,-50,-42,100,78);g.restore()
 }
 function bakedGuard(g,key,i,x,y,size){
  if(!window.ActorOutfits)window.BattleArt?.rigs();
  const rig=window.ActorOutfits?.thorin,times=window.ActorTimes?.[key];
  const seq=rig?.frames[times?.[0]];
  if(!seq||!Number.isFinite(times[1][i]))return;
  const ms=times[1][i],n=Math.min(1,ms/seq.ms)*(seq.frames.length-1);
  const a=seq.frames[Math.floor(n)],b=seq.frames[Math.ceil(n)],v=n%1;
  const at=(j,k)=>a[j][k]+(b[j][k]-a[j][k])*v;
  const dx=key==='hurt'?0:at(0,0)-124;
  const lift=key==='attack'?52*Math.max(0,1-((ms-785)/275)**2):0;
  oakGuard(g,x+(at(11,0)-140-dx)*size,y+(at(11,1)-271+lift)*size,size*.93,at(11,2))
 }
 function roadCloak(g,back,sway){
  g.save();g.translate(52,44);
  const red=g.createLinearGradient(-24,0,25,0);
  ['#5e1626','#bb4330','#761b29','#c84c34','#571824'].forEach((v,i)=>red.addColorStop(i/4,v));
  g.fillStyle=red;g.strokeStyle='#4c1a18';g.lineWidth=1.6;
  g.beginPath();g.moveTo(-15,-7);g.quadraticCurveTo(0,-1,15,-7);g.quadraticCurveTo(18,19,27+sway,33);
  g.lineTo(9+sway,39);g.lineTo(3+sway,33);g.lineTo(-2+sway,41);g.lineTo(-27+sway,34);
  g.quadraticCurveTo(-16,18,-15,-7);g.fill();g.stroke();
  g.strokeStyle='#e8ad59';g.beginPath();g.moveTo(-24+sway,31);g.lineTo(-4+sway,37);g.lineTo(3+sway,29);g.lineTo(10+sway,35);g.lineTo(24+sway,30);g.stroke();
  if(back){
   g.translate(sway*.35,12);g.fillStyle='#163832';
   const jewel=new Path2D('M0 -9 L8 1 0 14 -8 1Z');g.fill(jewel);g.stroke(jewel);
   g.fillStyle='#7eecc0';g.fill(new Path2D('M0 -4 L3 1 0 8 -3 1Z'))
  }
  g.restore()
 }


 window.ThorinAttire={oakGuard,roadCloak,mantle};
 function mantle(g,key,i,count,x,y,size){
  const t=i/Math.max(1,count-1),wave=Math.sin(i*2*Math.PI/count);
  const run=key==='sprint'||key==='travel',swing=key==='attack'||key==='counter';
  const pull=run?39:swing?33*Math.sin(Math.PI*t):key==='hurt'?-14:0;
  const flutter=wave*(run?12:5),tail=-193-pull+flutter;
  const rise=(run?45:Math.max(0,pull)*.6)+flutter;
  g.save();g.translate(x,y);g.scale(size,size);
  g.fillStyle='rgba(14,8,6,.28)';g.beginPath();g.ellipse(-12,0,126,10,0,0,Math.PI*2);g.fill();
  const cloth=g.createLinearGradient(-170,-65,-55,-107);
  cloth.addColorStop(0,'#63202b');cloth.addColorStop(.38,'#b74532');cloth.addColorStop(.68,'#7c2330');cloth.addColorStop(1,'#321928');
  g.fillStyle=cloth;g.lineWidth=3;g.strokeStyle='#381722';
  g.beginPath();g.moveTo(-34,-153);g.bezierCurveTo(-121,-161,-117,-63-rise,tail,-50-rise);
  g.quadraticCurveTo(tail+19,-35-rise,tail+43,-32-rise);g.lineTo(tail+66,-52-rise);g.lineTo(tail+58,-26-rise);
  g.quadraticCurveTo(-93,-13,-36,-53);g.closePath();g.fill();g.stroke();
  g.strokeStyle='#dfa658';g.lineWidth=3;g.beginPath();g.moveTo(tail+14,-51-rise);
  g.lineTo(tail+42,-41-rise);g.lineTo(tail+80,-70-rise);g.lineTo(tail+69,-32-rise);g.stroke();
  g.fillStyle='#511929';g.beginPath();g.moveTo(tail+30,-63-rise);
  g.quadraticCurveTo(-123,-72-rise,-78,-145);g.quadraticCurveTo(-109,-73-rise,tail+30,-63-rise);g.fill();
  g.restore()
 }
 function actorImage(member,key){
  const id=member+'/'+key;
  let img=recent.get(id);
  if(!img){img=new Image();img.src='assets/actors/'+member+'-'+key+'.webp'}
  recent.delete(id);recent.set(id,img);
  if(recent.size>6)recent.delete(recent.keys().next().value);
  return img
 }
 function actorClip(actor,config,frame,still=false){
  const clips=window.ActorClips;
  if(!clips||!actor.el.matches('#arena #heroes .hero, #victory-party .victory-actor'))return false;
  const entry=window.CombatPoses?.[actor.config.image];
  const member=entry?.[0]||actor.config.motionMember;
  const set=clips[member];if(!set)return false;
  const held=actor.state==='_held';
  const state=held?actor._held?.split(':')[0]:actor.state;
  const key=state==='defend'&&(actor.signature||actor.el.dataset.defense==='parry')?(actor.signature||'parry'):state==='walk'?'sprint':state;
  const phaseAtRequest=actor.state;
  const page=window.PartyMotion?.battle(actor,member,key,()=>{
   if(actor.state===phaseAtRequest&&actor.frame===frame&&actor.portrait?.isConnected)actor.drawIsolated(config,frame)
  });
  if(page?.pending)return true;
  const info=set[key]||(page&&{frames:page.model.clips[page.anim]});
  if(!info)return false;
  const kit=actor.config.rigOutfit?.member===member&&actor.config.image.startsWith('data:image/png;')?actor.config.rigOutfit:null;
  const img=kit||page?null:actorImage(member,key),can=actor.portrait;
  const clock=performance.now();
  let seq=performers.get(actor);
  if(!seq||seq.key!==key||seq.member!==member||seq.held!==held){
   seq={key,member,held,start:clock};performers.set(actor,seq)
  }
  if(!page&&!kit&&(key==='defend'||key==='sprint'))actorImage(member,'attack');
  if(!page&&!kit&&!img.naturalWidth){
   if(!img.complete)img.addEventListener('load',()=>{
    if(performers.get(actor)===seq&&actor.frame===frame&&can.isConnected&&(enabled(actor)||still&&MotionPreference.reduced()))
     actor.drawIsolated(config,frame)
   },{once:true});
   return false
  }
  const clip=actor.config.states[state],fps=clip.fps||8;
  const at=clip.releaseFrame??(clip.frames.length>=4?2:1);
  const play={last:-1,rig:true};playback.set(actor,play);
  const count=info.frames.length;
  const returning=actor.el.dataset.striding==='back';
  if(key==='attack'&&frame===clip.frames[at]&&seq.contact===undefined)seq.contact=clock;
  function sample(now){
   now=Math.max(now,seq.start,seq.contact||0);
   const elapsed=now-seq.start;
   if(held){
    const j=clip.frames.indexOf(frame);
    return Math.max(0,Math.min(count-1,Math.round((count-1)*j/Math.max(1,clip.frames.length-1))))
   }
   if(key==='attack'){
    if(seq.contact!==undefined)return Math.min(count-1,15+Math.floor((now-seq.contact)*fps*.003));
    return Math.min(14,Math.floor(15*elapsed*fps/Math.max(1,at)/1000))
   }
   if(key==='sprint'){
    const i=Math.min(count-1,Math.floor(count*elapsed/(actor.el.dataset.runMs||300)));
    return returning?count-1-i:i
   }
   if(key==='parry'||key==='counter')return Math.min(count-1,Math.floor(elapsed/(key==='parry'?20:30)));
   if(key==='idle')return Math.floor(elapsed*.006)%count;
   return Math.min(count-1,Math.floor(count*elapsed/(key==='defend'?238:key==='hurt'?205:key==='victory'?1060:key==='defeat'?481:370)))
  }
  function draw(i){
   i=Math.min(count-1,Math.max(0,i));if(play.last===i)return;
   const [dx,dy,w,h]=info.frames[i],ctx=can.getContext('2d');
   ctx.save();ctx.resetTransform();ctx.clearRect(0,0,can.width,can.height);
   const size=can.width/510;
   if(actor.el.dataset.turn==='true'&&window.TrailStudy){
    ctx.save();ctx.translate(can.width*.5,can.height-20*size);ctx.scale(size,size*.23);
    ctx.strokeStyle=['#ffbf66','#91dcff','#a8f086','#ddaaff'][actor.config.rigOutfit?.role??Number(actor.el.id.slice(-1))]||'#ffe595';
    ctx.globalAlpha=.84;ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,0,136,0,Math.PI*2);ctx.stroke();
    ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,122,0,Math.PI*2);ctx.stroke();
    for(let j=0;j<8;j++){ctx.rotate(Math.PI/4);ctx.strokeRect(129,-9,15,18)}ctx.restore()
   }
   if(page){
    PartyMotion.battlePose(ctx,actor,page,key,i,count,can.width*.5,can.height-22*size,size,still)
   }else{
   if(member==='thorin')mantle(ctx,key,i,count,can.width*.5,can.height-22*size,size);
   if(kit)RigOutfit.render(ctx,kit,key,i,can.width*.5,can.height-22*size,size);
   else ctx.drawImage(img,i%4*info.wide+1,Math.floor(i/4)*info.tall+1,w,h,
    can.width*.5+dx*size,can.height+(dy-22)*size,w*size,h*size);
   if(!kit&&member!=='thorin')adorn(ctx,member,key,i,can.width*.5,can.height-22*size,size);
   if(!kit&&member==='thorin')bakedGuard(ctx,key,i,can.width*.5,can.height-22*size,size);
   }
   ctx.restore();can.style.transformOrigin=actor.el.classList.contains('victory-actor')?'50% 100%':'0% 100%';can.style.scale=String(510/360);
   actor.el.dataset.baked=member+':'+frame+':'+i;
   actor.el.dataset.armature=member+':'+key+':'+i;play.last=i
  }
  function tick(now){
   if(playback.get(actor)!==play)return;
   if(!can.isConnected||!enabled(actor)||actor.frame!==frame){endClip(actor);return}
   draw(sample(now));
   if(!held&&(key==='idle'||key==='sprint'||play.last<count-1))
    play.request=requestAnimationFrame(tick)
  }
  play.seek=p=>draw(Math.floor(Math.max(0,Math.min(1,p))*(count-1)));
  if(still)draw(0);else tick(clock);return true
 }
 function renderClip(actor,config,frame){
  if(!actor.portrait||window.PartyMotion?.procession(actor,config,frame))return;
  if(!enabled(actor)){
   if(MotionPreference.reduced())actorClip(actor,config,frame,true);
   return
  }
  if(actorClip(actor,config,frame))return;
  const outfit=equipped(actor,config,frame);
  const entry=outfit?[config.motionMember,[frame]]:window.CombatPoses?.[config.image];
  if(!entry)return;
  const image=outfit?null:sheet(entry);
  const state=actor.state==='_held'?actor._held?.split(':')[0]:actor.state;
  if(!/^(attack|attackAlt|windup|defend|duck|hurt|recover)$/.test(state))return;
  const key=entry[1].indexOf(frame);
  if(key<0||(!outfit&&!image.naturalWidth))return;
  const canvas=actor.portrait,ctx=canvas.getContext('2d'),start=performance.now();
  const duration=Math.max(90,1000/(actor.config.states[state]?.fps||8));
  const play={last:-1};playback.set(actor,play);
  function tick(now){
   if(playback.get(actor)!==play)return;
   if(!canvas.isConnected||actor.frame!==frame||actor.portrait!==canvas||!enabled(actor)){
    endClip(actor);return;
   }
   const sample=Math.max(0,Math.min(2,Math.floor((now-start)*3/duration)));
   if(sample!==play.last){
    play.last=sample;
    const n=key*3+sample,w=canvas.width,h=canvas.height;
    ctx.save();ctx.resetTransform();ctx.clearRect(0,0,w,h);
    if(outfit)ctx.drawImage(outfitPose(outfit,sample),0,0,w,h);else {const size=image.naturalWidth/6;ctx.drawImage(image.poseBitmap||image,n%6*size,Math.floor(n/6)*size,size,size,0,0,w,h)}ctx.restore();
    actor.el.dataset.baked=entry[0]+':'+frame+':'+sample;
   }
   if(sample<2)play.request=requestAnimationFrame(tick);
  }
  play.seek=phase=>{
   cancelAnimationFrame(play.request);
   tick(start+duration*phase);
   cancelAnimationFrame(play.request);
  };
  tick(start);
 }
 window.preloadReply=function(actor){
  const member=window.CombatPoses?.[actor.config.image]?.[0]||actor.config.motionMember;
  if(window.PartyMotion&&member){PartyMotion.preload(Number(actor.el.id.slice(-1)),'skill');return}
  if(!actor.config.rigOutfit&&window.ActorClips?.[member]?.parry){
   actorImage(member,'parry');actorImage(member,'counter')
  }
 };
 const draw=prototype.drawIsolated;
 prototype.drawIsolated=function(config,frame){
  endClip(this);
  const poseSurface=this.portrait;
  if(poseSurface&&window.PartyMotion&&this.el.matches('#arena #heroes .hero, #victory-party .victory-actor')){
   const density=Math.min(2,window.devicePixelRatio||1);
   if(poseSurface.width===Math.round(config.frameWidth*density)&&poseSurface.height===Math.round((config.frameHeight||config.frameWidth)*density)){
    if(poseSurface.parentElement!==this.el)this.el.replaceChildren(poseSurface);
    if(actorClip(this,config,frame,MotionPreference.reduced()))return true
   }
  }
  const ok=draw.call(this,config,frame);
  if(ok)renderClip(this,config,frame);
  return ok;
 };
 const setState=prototype.setState;
 prototype.setState=function(state,restart=false){
  if(state==='_held') return setState.call(this,state,restart);
  if(this.state===state&&!restart&&(this.timer||this.finishedState===state))return;
  if(state!==this.state||restart)performers.delete(this);
  stop(this,false);
  if(attacks.test(state)&&!window.ActorClips?.[window.CombatPoses?.[this.config.image]?.[0]||this.config.motionMember])run(this,state);
  return setState.call(this,state,restart);
 };
 const destroy=prototype.destroy;
 prototype.destroy=function(){window.PartyMotion?.release(this.el);dressed.delete(this);endClip(this);stop(this,false);return destroy.call(this);};
})();
// Generated from tools/puppet.js and tools/rig-outfit.js
(()=>{
function puppet(rig,src,paint,kit){
 const data={rect:src.frameRects},im={paint},study=true;
 const pt=Object.values(rig.piv),thor=src.name==='thorin',heavy=src.role<2;
 const sheet=()=>document.createElement('canvas');
 const R=data.rect[0],W=thor?R.w:Math.round(R.w),H=thor?R.h:Math.round(R.h);
 const sw=paint?.naturalWidth/src.sheetWidth,sh=paint?.naturalHeight/src.sheetHeight;
 const crop=sheet();crop.width=W;crop.height=H;
 if(kit)crop.getContext('2d').drawImage(kit.body,R.dx,R.dy,R.w*R.scale,R.h*R.scale,0,0,W,H);
 else crop.getContext('2d').drawImage(paint,R.x*sw,R.y*sh,R.w*sw,R.h*sh,0,0,W,H);
 const mix=(a,b,v)=>a+(b-a)*v;
 const mask=(g,polygon)=>{
  g.beginPath();for(const a of polygon)g.lineTo(...a);g.closePath()
 };
 const rect=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d]];
 function path(a,b,width,pad=width*.65){
  let r=Math.atan2(b[1]-a[1],b[0]-a[0]),x=Math.cos(r),y=Math.sin(r);
  const q=(p,k,l)=>[p[0]+k*x-l*y,p[1]+k*y+l*x];
  return [q(a,-pad,-width*.55),q(a,0,-width),q(b,pad*.6,-width),q(b,pad,width*.5),q(b,0,width),q(a,0,width),q(a,-pad,width*.55)]
 }
 const parts=[];
 let bowEnds;
 // Locate the two nocks on the isolated paint, including short and asymmetric bows.
 function nocks(p){
  const d=p.getContext('2d').getImageData(0,0,W,H).data;
  return [1,-1].map(dir=>{
   for(let y=dir>0?0:H-1;y>=0&&y<H;y+=dir){
    let count=0,total=0;
    for(let x=0;x<W;x++)if(d[(y*W+x)*4+3]>120){count++;total+=x}
    if(count>=3)return [total/count*100/W-pt[17][0],y*100/H-pt[17][1]]
   }
   return [0,0]
  })
 }
 function layer(i,poly,holes=[],anchor=pt[i],tilt=0){
  const p=sheet();p.width=W;p.height=H;
  const g=p.getContext('2d');if(!thor)g.scale(W/100,H/100);
  mask(g,poly);g.clip();g.drawImage(crop,0,0,thor?W:100,thor?H:100);
  g.globalCompositeOperation='destination-out';
  for(const hole of holes){mask(g,hole);g.fill()}
  if(!thor){
   // Keep the main connected paint island on each isolated limb.
   const im=g.getImageData(0,0,W,H),d=im.data,seen=new Uint8Array(W*H);
   const blobs=[];
   for(let n=0;n<W*H;n++){
    if(seen[n]||d[n*4+3]<12)continue;
    const blob=[n];seen[n]=1;
    for(let j=0;j<blob.length;j++){
     const at=blob[j];
     for(const k of [at+1,at-1,at+W,at-W])if(!seen[k]&&d[k*4+3]>=12){seen[k]=1;blob.push(k)}
    }
    blobs.push(blob)
   }
   blobs.sort((a,b)=>b.length-a.length);
   for(const blob of blobs.slice(1))if(i!==17||blob.length<75)for(const k of blob)d[k*4+3]=0;
   g.putImageData(im,0,0)
  }
  parts.push({i,p,anchor,tilt})
 }
 if(thor)for(const [k,poly,anchor,tilt] of rig.layers)layer(rig.tracks.indexOf(k),poly,[],anchor,tilt);
 else{
  // Outer/inner edges of both knees, cloak hem and near shoulder radius.
  const cuts={
   brom:[3,31,50,76,80,14],orin:[6,33,52,79,81,14],rowan:[6,34,52,80,82,13],
   branna:[6,31,49,78,79,13],dain:[2,34,49,80,84,14],
   lira:[22,39,57,74,79,6],aeris:[22,39,60,79,79,6],iden:[24,41,59,77,78,6],
   kestrel:[22,41,60,80,77,6],seren:[23,39,58,74,88,6],nyra:[18,33,60,78,90,6],
   maelin:[16,34,59,77,88,7],eldric:[22,39,60,78,90,7]
  };
  const [lo,li,ri,ro,hem,size]=cuts[src.name];
  const [x,y]=pt[0], [hx,hy]=pt[2],weapon=rig.outline;
  const head=heavy?[[hx-29,0],[hx+19,0],[hx+20,hy+10],[hx+13,hy+24],[hx-5,hy+22],[hx-15,hy+6],[hx-25,hy-10]]:
   [[hx-23,0],[hx+20,0],[hx+17,hy+9],[hx+6,hy+12],[hx-9,hy+9],[hx-20,hy]];
  const upper=path(pt[11],pt[12],size,heavy?10:6),cuff=path(pt[12],pt[13],size*.94);
  const fist=rect(pt[13][0]-size*.81,pt[13][1]-size*.57,pt[13][0]+size*.8,pt[13][1]+size*.62);
  // Cut short leather and cloth underlayers for newly exposed joints.
  // They rotate with the upper arm, thigh or shin under the original paint.
  const leather={brom:'#452b21',lira:'#583415',seren:'#382525',kestrel:'#322117',orin:'#503920',rowan:'#522b19',nyra:'#47202a',branna:'#482918',dain:'#352116',aeris:'#59321c',maelin:'#34231d',iden:'#392514',eldric:'#483322'}[src.name];
  function lining(i,A,B,r){
   const p=sheet();p.width=W;p.height=H;
   const g=p.getContext('2d');g.scale(W/100,H/100);
   const dx=B[0]-A[0],dy=B[1]-A[1],length=Math.hypot(dx,dy)||1;
   const s=g.createLinearGradient(A[0]-dy*r/length,A[1]+dx*r/length,A[0]+dy*r/length,A[1]-dx*r/length);
   s.addColorStop(0,'#170f0b');s.addColorStop(.53,leather);s.addColorStop(1,'#211713');
   g.lineCap='round';g.strokeStyle=s;g.lineWidth=r*2;
   g.beginPath();g.moveTo(...A);g.lineTo(...B);g.stroke();
   parts.push({i,p,anchor:pt[i],tilt:0})
  }
  for(const i of [5,8,11,14]){
   lining(i,pt[i],pt[i+1],heavy?8:4.5);
   lining(i+1,pt[i+1],pt[i+2],heavy?7:3.4)
  }
  lining(1,[x-9,y-4],[x+9,y-4],heavy?17:12);
  lining(1,[x-8,y-9],[hx,hy+8],heavy?14:9);
  lining(1,[x-9,y-9],[pt[11][0]+3,pt[11][1]+2],size*.9);
  for(const i of [8,5]){
   const boot=pt[i+2],knee=pt[i+1],w=heavy?14:8;
   const a=i===5?lo:ri,b=i===5?li:ro;
   const leg=path(pt[i],knee,w*.72,4);
   layer(i,leg,[weapon,fist]);
   layer(i+1,path(knee,boot,w*.69,2),[weapon]);
   layer(i+2,rect(Math.max(0,boot[0]-w-3),heavy?87:89,boot[0]+w+5,100),[weapon])
  }
  layer(14,path(pt[14],pt[15],size),[weapon,head]);
  layer(15,path(pt[15],pt[16],size*.8),[weapon]);
  // Back the moving arm with a patch sampled inside the same tunic.
  for(let k=0;k<2;k++)layer(1,rect(x-10,y-20,x+9,y+3),[],[x+10+k*9,y-6]);
  if(!heavy){
   // Bridge the cutout under the moving sleeve with a shaded lining, never a duplicate hand.

   lining(1,[x-16,y-6],[x-15,hem-7],5.5);
  }
  const shaft=weapon;
  const voids=[shaft,fist];
  const body=[[heavy?pt[11][0]+4:0,0],[hx+14,0],[hx+14,hy+8],[pt[14][0]+3,hy+11],[pt[14][0]+6,y+4],[ro,hem],[ri,hem],[x,hem+3],[li,hem],[lo,hem],[heavy?pt[11][0]+3:0,hem]];
  layer(1,body,[...voids,head,upper,cuff]);
  if(heavy)layer(1,rect(pt[11][0]-9,pt[11][1]-9,pt[11][0]+9,pt[11][1]+11),[],[pt[11][0]+4,pt[11][1]+1]);
  // Preserve the back silhouette under the lifted pauldron.
  if(heavy)layer(1,path([pt[11][0]+6,pt[11][1]+6],[pt[11][0]+10,y-3],size*.9),voids);
  else layer(1,rect(pt[11][0]-4,pt[11][1]-2,pt[11][0]+10,y-2),voids);
  layer(0,rect(lo+10,y-4,ro-9,hem),voids);
  layer(2,head,[weapon]);
  layer(11,upper,[fist,weapon]);
  layer(12,cuff,[weapon]);
  if(src.role===2){
   const piece=sheet();piece.width=W;piece.height=H;
   parts.push({i:17,p:piece,anchor:pt[17],tilt:0,string:true})
  }
  layer(17,weapon);
  if(src.role===2){
   if(!kit?.item)bowEnds=nocks(parts.at(-1).p);
   else{
    // Measure equipped bows after the same rotation and mirroring as the item draw.
    const canvas=sheet();canvas.width=W;canvas.height=H;
    const g=canvas.getContext('2d'),item=kit.item,part=item.canvas;
    const diag=/moonfang|stormstring|beaconstring/i.test(item.record.name);
    const h=diag?62:76,w=h*part.width/part.height,f=diag?.42:.5;
    g.scale(W/100,H/100);g.translate(50,50);
    if(diag)g.scale(-1,1);
    g.rotate((diag?-.76:0)+(item.record.angleOffset||0)*Math.PI/180);
    g.drawImage(part,-w*f,-h*f,w,h);
    bowEnds=nocks(canvas).map(pair=>pair.map((x,j)=>x+pt[17][j]-50))
   }
  }
  layer(13,fist,[weapon]);
 }
 // A full gait has two weight transfers. Keep each sole on the moving
 // ground for 14 of 24 samples, including two samples of double support.
 const steps=[],runs=[];
 // The rear boot in a combat stance points away from the travel direction.
 const forwardBoot=parts.find(part=>part.i===10&&part.p);
 function walking(j,run=false){
  const cache=run?runs:steps;if(cache[j])return cache[j];
  const phase=j*Math.PI/12, height=thor?271:100, units=height/100;
  const flight=run&&j%12>9?Math.max(0,Math.sin((j%12-9)*Math.PI/3)):0;
  const bob=run?(-1.5+2*Math.cos(phase*2+.8)-4*flight)*units:(Math.cos(phase*2-.9)*1.15-1.65)*units;
  const pose=pt.map(([x,y])=>[x,y+bob,0]);
  const turn=(i,origin,end)=>{
   const a=pt[i],b=pt[i+1];
   pose[i]=[...origin,Math.atan2(end[1]-origin[1],end[0]-origin[0])-Math.atan2(b[1]-a[1],b[0]-a[0])]
  };
  for(const i of [5,8]){
   const sign=i===5?1:-1;
   const t=(j+(i===5?0:12))%24;
   const stance=run?9:14;
   const u=Math.max(0,(t-stance)/(24-stance));
   const reach=run?(heavy?4.8:6)*units:(heavy?2.85:3.5)*units;
   const dx=reach*(stance/2-t+24*u*u*(3-2*u));
   const heel=run?(t<2?-.14*(1-t/2):t<7?0:t<=9?.24*(t-7):.48-.62*u):t<2?-.13*(1-t/2):t<=12?0:t<=14?.36*(t-12)/2:.36-.49*u*u*(3-2*u);
   const sole=height-pt[10][1],pivot=(heel>0?1:-1)*(heavy?10:5)*units;
   const hip=[pt[0][0]-sign*units*(heavy?5:3)+sign*2*units*Math.cos(phase),pt[i][1]+bob];
   const ankle=[pt[0][0]+dx+pivot*(1-Math.cos(heel))+sole*Math.sin(heel),
    height-sole*Math.cos(heel)-pivot*Math.sin(heel)-units*(run?(heavy?13:16):(heavy?6:8))*Math.sin(Math.PI*u)**2];
   const x=ankle[0]-hip[0],y=ankle[1]-hip[1],d=Math.hypot(x,y);
   const flex=Math.sqrt(Math.max(0,((pt[i+2][1]-pt[i][1]+units)*.5)**2-d*d/4));
   const knee=[hip[0]+x*.5+flex*y/d,hip[1]+y*.5-flex*x/d];
   turn(i,hip,knee);turn(i+1,knee,ankle);pose[i+2]=[...ankle,heel]
  }
  for(const i of [11,14]){
   const angle=(run?(i===11?.47:-.16):(i===11?.29:-.09))*Math.cos(phase-.28);
   const [x,y]=pt[i];
   for(let k=i;k<=(i===11?13:17);k++){
    const dx=pt[k][0]-x,dy=pt[k][1]-y;
    pose[k]=[x+dx*Math.cos(angle)-dy*Math.sin(angle),y+bob+dx*Math.sin(angle)+dy*Math.cos(angle),angle]
   }
  }
  return cache[j]=pose
 }
 // Keys specify time, pose source, sample, upper-body turn, weight shift,
 // compression, and the forward foot's step. Both wrists turn with the weapon.
 function special(clip,ms){
  const role=src.role,parry=clip==='parry';
  const start=[0,'idle',0,0,0,0,0];
  const brace=[
   [320,'guard',925,-.32,3,3,4],
   [320,'guard',1010,-.14,1,5,5],
   [320,'idle',330,-.19,-13,6,-10],
   [320,'strike',643,.08,-2,1,1]
  ][role];
  const end=[960,'idle',90,0,0,0,0];
  const keys=parry?[start,[85,'guard',510,.06,-2,2,1],
   [175,brace[1],brace[2],brace[3]+[.35,.18,.09,-.11][role],brace[4]-3,brace[5]+1,brace[6]],
   [238,brace[1],brace[2],brace[3]-.05,brace[4]+1,brace[5]-1,brace[6]],brace]:
   [[0,...brace.slice(1)],...[
    [[180,'guard',1160,-.58,-1,2,3],[340,'strike',855,-.23,0,0,7],[465,'strike',985,-.28,5,1,11],[550,'strike',1030,.08,7,4,12],[700,'strike',1195,.13,3,2,7]],
    [[190,'strike',725,-.13,-1,1,4],[360,'strike',848,.04,2,-1,6],[465,'strike',957,.18,4,0,9],[550,'strike',1030,.20,4,4,10],[685,'strike',1120,.14,3,3,9]],
    [[155,'strike',680,-.10,-5,2,-3],[265,'strike',922,-.12,0,1,2],[335,'strike',1040,-.11,3,1,4],[435,'strike',690,.03,0,2,5],[550,'strike',920,.035,1,1,6],[620,'strike',1045,.04,4,1,6],[760,'strike',1210,.05,1,1,4]],
    [[220,'strike',808,-.16,-3,2,1],[390,'strike',885,-.11,-4,3,2],[540,'strike',1030,-.12,5,1,6],[660,'strike',1080,-.07,6,3,7],[790,'strike',1240,-.08,1,1,3]]
   ][role],end];
  const j=Math.max(1,keys.findIndex(k=>k[0]>=ms)),l=keys[j-1],h=keys[j];
  const t=Math.min(1,(ms-l[0])/(h[0]-l[0])),f=t*t*(3-2*t);
  const val=k=>mix(l[k],h[k],f),rad=val(3),unit=thor?2.71:1;
  const sample=k=>{const s=rig.frames[k[1]];return s.frames[Math.round((s.frames.length-1)*k[2]/s.ms)]};
  const A=sample(l),B=sample(h),center=pt[0],cx=mix(A[0][0],B[0][0],f);
  const pose=A.map(([x,y,r],i)=>{
   const [u,v,q]=B[i],a=r+f*Math.atan2(Math.sin(q-r),Math.cos(q-r));
   const dx=mix(x,u,f)-cx,dy=mix(y,v,f)-center[1];
   const weight=i===0?0:i===2||i===3||i===4?.3:1;
   const turn=weight*rad,c=Math.cos(turn),s=Math.sin(turn);
   return [center[0]+dx*c-dy*s+unit*val(4),center[1]+dy*c+dx*s+unit*val(5),a+turn]
  });
  // Anchor the trailing heel. Bend each knee as the pelvis travels over the lead foot.
  for(const k of [5,8]){
   const toe=k===8?val(6)*unit:0;
   const shift=val(4)*unit,drop=val(5)*unit;
   const leg=[[pt[k][0]+shift,pt[k][1]+drop],[pt[k+1][0]+(toe+shift)*.5+drop*.45,pt[k+1][1]+drop*.4],[pt[k+2][0]+toe,pt[k+2][1]]];
   for(let i=0;i<3;i++){
    const [x,y]=leg[i],b=leg[i+1],p=pt[k+i],q=pt[k+i+1];
    pose[k+i]=[x,y,b?Math.atan2(b[1]-y,b[0]-x)-Math.atan2(q[1]-p[1],q[0]-p[0]):0]
   }
  }
  pose[0][0]=center[0];
  return pose
 }

 return function(ctx,clip,ms,X,Y,scale,air=false){
  const signature=clip==='parry'||clip==='counter';
  const phase=clip==='parry'?ms/320:ms/960;
  const cast=clip==='counter'&&src.role===2;
  const drawTime=cast?(ms<385?500+(ms-80)*1.8:500+(ms-385)*2.4):ms;

  const seq=signature?{frames:[special(clip,ms)],ms:960}:clip==='sprint'?{frames:[walking(Math.round(ms/40)%24,true)],ms:960}:clip==='travel'?{frames:[walking(Math.round(ms/40)%24)],ms:960}:rig.frames[clip],n=Math.min(1,Math.max(0,ms/seq.ms))*(seq.frames.length-1);
  const a=seq.frames[Math.floor(n)],b=seq.frames[Math.ceil(n)],v=n%1;
  const base=mix(a[0][0],b[0][0],v)-pt[0][0];
  ctx.save();ctx.translate(X,Y);ctx.scale(scale,scale);
  if(!thor)ctx.scale(W/100,H/100);
  const jump=thor&&clip==='strike'&&!air?52*Math.max(0,1-((ms-785)/275)**2):0;
  if(clip==='sprint')ctx.rotate(.095);
  ctx.translate(-(thor?140:50)-(clip==='hurt'?0:base),-(thor?271:100)+jump);
  for(const {i,p,anchor,tilt,string} of parts){
   const [x,y,r]=a[i],[u,w,s]=b[i];
   // Post-impact give, then recovery. Keep the hands and item on the same trajectory.
   const bell=(center,width)=>Math.max(0,1-((ms-center)/width)**2)**2;
   const impulse=clip==='guard'?-3.4*bell(920,220):clip==='hurt'?-5*bell(1175,225):clip==='strike'?3*bell(1030,120)-1.7*bell(810,185):0;
   const weight=i>=5&&i<=10?0:i===0?.25:i===2||i===3||i===4?1.2:1;
   const push=impulse*weight*(thor?2.71:1);
   if(string&&(cast||clip==='strike')&&drawTime>=500&&drawTime<1060){
    const hand=[mix(a[13][0],b[13][0],v),mix(a[13][1],b[13][1],v)];
    const grip=[mix(a[16][0],b[16][0],v),mix(a[16][1],b[16][1],v)];
    const angle=r+v*Math.atan2(Math.sin(s-r),Math.cos(s-r));
    const sin=Math.sin(angle),cos=Math.cos(angle);
    const [top,bottom]=bowEnds.map(([x,y])=>[grip[0]+x*cos-y*sin,grip[1]+x*sin+y*cos]);
    const release=Math.min(1,Math.max(0,(drawTime-925)/93));
    const draw=hand.map((p,j)=>mix(p,(top[j]+bottom[j])/2,release));
    ctx.save();ctx.translate(push,Math.abs(push)*.32);ctx.beginPath();ctx.moveTo(...top);ctx.lineTo(...draw);ctx.lineTo(...bottom);
    ctx.strokeStyle='#e4c98b';ctx.lineWidth=.38;ctx.stroke();
    if(drawTime<1018){ctx.beginPath();ctx.moveTo(...draw);ctx.lineTo(grip[0]+8+release*19,grip[1]);ctx.strokeStyle='#e6ac5a';ctx.lineWidth=.85;ctx.stroke()}
    ctx.restore()
   }
   ctx.save();ctx.translate(mix(x,u,v)+push,mix(y,w,v)+Math.abs(push)*.32);ctx.rotate(r+v*Math.atan2(Math.sin(s-r),Math.cos(s-r))+tilt);
   const recoil=thor&&clip==='hurt'&&ms>=1045&&ms<1400;
   if((clip==='travel'||clip==='sprint')&&i===7&&forwardBoot){
    ctx.drawImage(forwardBoot.p,-forwardBoot.anchor[0],-forwardBoot.anchor[1],thor?W:100,thor?H:100);
   }else if(i===17&&kit?.item){
    const weapon=kit.item,part=weapon.canvas;
    const diagonal=src.role===2&&/moonfang|stormstring|beaconstring/i.test(weapon.record.name);
    const pivot=src.role===2?(diagonal?{x:.42,y:.42}:{x:.5,y:.5}):src.role===3?kit.grip:{x:.7,y:.72};
    const height=(thor?271:100)*[.68,.65,diagonal?.62:.76,.85][src.role];
    const width=height*part.width/part.height;
    const tilt=src.role===2?(diagonal?-.76:0):src.role===3?.11-(pivot.angle||0):1.16;
    ctx.save();if(diagonal)ctx.scale(-1,1);ctx.rotate(tilt+(weapon.record.angleOffset||0)*Math.PI/180);
    ctx.drawImage(part,-width*pivot.x,-height*pivot.y,width,height);ctx.restore();
    if(!thor){
     const span=heavy?12:7;
     ctx.save();ctx.beginPath();ctx.arc(0,0,span*.48,0,Math.PI*2);ctx.clip();
     ctx.drawImage(crop,-pt[16][0],-pt[16][1],100,100);ctx.restore()
    }
   }else if(!(recoil&&i===4))ctx.drawImage(p,-anchor[0],-anchor[1],thor?W:100,thor?H:100);
   if(!thor&&i===11&&['brom','lira','seren'].includes(src.name))window.PartyHeraldry(ctx,src.name,0,0,src.role===1?.36:.285);
   if(thor&&i===11)window.ThorinAttire.oakGuard(ctx,0,0,.93);
   if(recoil&&i===2&&paint)recoilFace(ctx);
   ctx.restore()
  }
  if(signature&&src.role===3){
   const power=clip==='parry'?Math.sin(phase*1.85):Math.max(0,1-phase*1.9);
   if(power>0){
    ctx.save();ctx.globalAlpha=power*.88;
    const glow=ctx.createRadialGradient(82,49,6,82,49,37);
    glow.addColorStop(0,'#a3fbff11');glow.addColorStop(.8,'#64d2ff66');glow.addColorStop(1,'#e0fffd');
    ctx.fillStyle=glow;ctx.translate(78,49);ctx.scale(.48,1);ctx.translate(-82,-49);
    ctx.beginPath();ctx.arc(82,49,37,0,Math.PI*2);ctx.fill();ctx.restore()
   }
  }
  ctx.restore()
 }

function recoilFace(ctx){
 const r=data.rect[8];
 ctx.save();ctx.translate(-141,-158);ctx.beginPath();
 for(const point of [[104,83],[136,68],[165,74],[198,103],[209,125],[190,146],[155,152],[120,132],[108,114]])ctx.lineTo(...point);
 ctx.closePath();ctx.clip();ctx.drawImage(im.paint,r.x,r.y,r.w,r.h,0,0,r.w,r.h);ctx.restore()
}
}

// Coordinates in the 104-unit travel cell: near boot, hem and sole for back/front.
const boots={
 thorin:[[45,73,100,18],[52,74,96,18]],brom:[[58,77,102,19],[61,78,101,19]],
 lira:[[53,76,102,11],[57,77,102,11]],seren:[[53,88,102,11],[52,84,101,11]],
 kestrel:[[53,73,101,11],[53,74,101,11]],orin:[[51,75,102,17],[63,75,100,17]],
 rowan:[[59,75,101,18],[61,75,100,18]],nyra:[[49,87,101,10],[55,86,101,10]],
 branna:[[42,78,102,16],[43,76,101,16]],dain:[[63,77,102,20],[58,76,99,19]],
 aeris:[[52,77,102,11],[51,76,102,11]],maelin:[[47,81,100,10],[57,84,102,11]],
 iden:[[44,77,102,11],[45,76,102,11]],eldric:[[51,87,102,11],[57,86,102,11]]
};
const verticalArt=new Map();
function depthWalk(g,index,row,name,u,v,stride,preview){
 const cfg=preview?{image:preview.src}:window.MapWalkers?.configs[index];
 if(!cfg?.image||!boots[name])return false;
 let im=preview||verticalArt.get(index);
 if(!preview&&(!im||im.key!==cfg.image)){
  im=new Image();im.key=cfg.image;im.src=cfg.image;verticalArt.set(index,im)
 }
 if(!im.naturalWidth)return false;
 const [x,hem,sole,w]=boots[name][row],wide=w>14;
 const a=(stride+index*.9)*Math.PI/2, swing=Math.cos(a),rise=Math.sin(a)**2;
 const sx=im.naturalWidth/416,sy=im.naturalHeight/(cfg.rows||4)/104,top=(row+(cfg.rowOffset||0))*104;
 const blit=(l,t,b,h,X,Y,W,H)=>g.drawImage(im,l*sx,(t+top)*sy,b*sx,h*sy,X,Y,W,H);
 g.save();g.translate(u,v);g.scale(70/104,70/104);g.translate(-52,-sole);
 const sway=1.7*swing,up=-1.6*rise;
 // Each foot has half a cycle of support. Depth changes the order of the legs.
 for(const side of (swing>0?[1,-1]:[-1,1])){
  const phase=side*Math.sin(a),far=side*swing;
  const lifted=Math.max(0,phase)**2,depth=(1-far)/2;
  const h=sole-hem+4-4*(1-depth)-lifted*(wide?6:4)-up;
  const width=w*(.92+.08*depth);
  blit(x-w/2,hem-2,w,sole-hem+3,52+side*w*.51-width/2+sway*.4,hem-4+up,width,h)
 }
 g.translate(sway,up);
 g.translate(52,hem);g.rotate((row?1:-1)*.025*swing);g.translate(-52,-hem);
 // Preserve long cloaks, held items and the entire head on one unbroken painting.
 const left=Math.min(x-w*.55,52-w*1.12),right=Math.max(x+w*.55,52+w*1.12);
 if(name==='thorin'&&row===1)window.ThorinAttire.roadCloak(g,false,swing*3);
 blit(0,0,104,hem,0,0,104,hem);
 blit(0,hem,left,104-hem,0,hem,left,104-hem);
 blit(right,hem,104-right,104-hem,right,hem,104-right,104-hem);
 if(['brom','lira','seren'].includes(name)){
  const heavy=name==='brom';
  window.PartyHeraldry(g,name,heavy?31:39,heavy?39:35,heavy?.235:.17);
  if(heavy)window.PartyHeraldry(g,name,73,39,.235)
 }
 if(name==='thorin'){
  if(row===0)window.ThorinAttire.roadCloak(g,true,swing*3);
  window.ThorinAttire.oakGuard(g,32,39,.225);
  window.ThorinAttire.oakGuard(g,72,39,.225)
 }
 g.restore();return true
}
// Use painted poses for the body and articulate the lower silhouette by anatomy.
function creatureRate(name){
 if(/specter|nightroot|tideglass|crystal-warden/.test(name))return .56;
 if(/drake|coast-3|leviathan/.test(name))return .92;
 if(/wolf|thornfang/.test(name))return 1.8;
 if(/amberwood|glasswarden|reef-warden|tidewarden/.test(name))return 1.32;
 return /warden|guardian|runebark|sentinel|keeper|vault/.test(name)?.79:1.17
}
window.CreatureStride=function(g,im,src,dst,name,time){
 const floating=/specter|nightroot|tideglass|crystal-warden/.test(name);
 const flying=/drake|coast-3|leviathan/.test(name);
 const wolf=/wolf|thornfang/.test(name);
 const shell=/amberwood|glasswarden|reef-warden|tidewarden/.test(name);
 const heavy=/warden|guardian|runebark|sentinel|keeper|vault/.test(name);
 const a=time*2*Math.PI*creatureRate(name);
 const [sx,sy,sw,sh]=src,[x,y,w,h]=dst;
 g.save();g.translate(x+w/2,y+h);g.scale(w/100,h/100);
 const paint=(l,t,r,b,X,Y,W,H)=>g.drawImage(im,sx+l*sw/100,sy+t*sh/100,(r-l)*sw/100,(b-t)*sh/100,X,Y,W,H);
 if(floating||flying){
  g.translate(0,(Math.sin(a)-1)*(flying?5:3));
  g.rotate(Math.cos(a)*(floating?.042:.024));
  paint(0,0,100,100,-50,-100,100,100)
 }else{
  const split=wolf?66:shell?80:74;
  const rise=-(Math.sin(a)**2)*(heavy?1.3:2.3);
  const divisions=wolf?[0,31,51,73,100]:shell?[0,22,48,74,100]:[0,50,100];
  for(let i=0;i<divisions.length-1;i++){
   const phase=a+(wolf?[0,Math.PI,Math.PI,0][i]:i*Math.PI);
   const l=divisions[i],r=divisions[i+1],lift=(heavy?4:7)*Math.max(0,Math.sin(phase))**2;
   const delta=Math.cos(phase)*(shell?3:heavy?4:6);
   g.save();g.translate(l-50,split-100+rise);
   g.transform(1,0,delta/(100-split),1,0,0);
   paint(l,split-2,r,100,0,-2,r-l,102-split-rise-lift);g.restore()
  }
  paint(0,0,100,split,-50,-100+rise,100,split)
 }
 g.restore()
};
// Current-party cutouts are cached by the equipment compositor's result.
const equippedActors=new WeakMap();
window.RigOutfit={
 async prepare(member,role,loadout,eq){
  if(!window.ActorOutfits)await window.BattleArt?.rigs();
  const body=await eq.frame(member,'battle',0,role,{...loadout,weapon:null});
  const item=loadout.weapon?await eq.item(loadout.weapon):null;
  return {body,item,grip:role===3&&item?eq.weaponGrip(item):null,member,role}
 },
 render(ctx,kit,key,index,x,y,s){
  const model=window.ActorOutfits?.[kit.member];
  if(!model)return false;
  let actor=equippedActors.get(kit);
  if(!actor){
   const src={...PARTY_V3[kit.member],name:kit.member,role:kit.role};
   actor=puppet(model,src,null,kit);
   equippedActors.set(kit,actor)
  }
  const clip=key==='attack'?'strike':key==='defend'?'guard':key==='victory'?'salute':key;
  const times=window.ActorTimes[key][1];
  const height=PARTY_V3[kit.member].frameRects[0].h;
  actor(ctx,clip,times[index],x,y,s*Math.min(1.16,273/height));
  return true
 }
};
const strideArt=new Map();
 window.drawPartyStep=function(ctx,index,facing,u,v,stride,walkingFrame,place){
  const step=window.PartyMotion?.travel(ctx,index,facing,u,v,stride,walkingFrame,place);
  if(step)return true;
  // A pending primary sheet can use the already loaded walking sprite. Use
  // the legacy animated fallback only when the primary sheet is unavailable.
  if(step===null)return false;
  if(!walkingFrame)return false;
  if(MotionPreference.reduced())stride=0;
  const art=HEROES[index],name=window.CombatPoses?.[art.image]?.[0]||art.motionMember;
  if((MotionPreference.reduced()||walkingFrame==='rest')&&!['thorin','brom','lira','seren'].includes(name))return false;
  if(facing<2)return depthWalk(ctx,index,facing,name,u,v,stride);
  const clip=window.ActorClips?.[name]?.travel;
  if(!clip)return false;
  const kit=art.rigOutfit;
  if(kit?.member===name&&art.image.startsWith('data:image/png;')){
   const n=Math.floor((stride+index*.9)%4*clip.frames.length/4);
   ctx.save();ctx.translate(u,v);ctx.scale(facing===3?-1:1,1);
   if(name==='thorin')window.ThorinAttire.mantle(ctx,'travel',n,clip.frames.length,0,0,.221);
   const drawn=RigOutfit.render(ctx,kit,'travel',n,0,0,.221);
   ctx.restore();return drawn
  }
  let im=strideArt.get(name);
  if(!im){
   im=new Image();im.src='assets/actors/'+name+'-travel.webp';
   strideArt.set(name,im);if(strideArt.size>4)strideArt.delete(strideArt.keys().next().value)
  }
  if(!im.naturalWidth)return false;
  const n=Math.floor((stride+index*.9)%4*clip.frames.length/4);
  const [dx,dy,w,h]=clip.frames[n];
  ctx.save();ctx.translate(u,v);ctx.scale(facing===3?-.221:.221,.221);
  if(name==='thorin')window.ThorinAttire.mantle(ctx,'travel',n,clip.frames.length,0,0,1);
  ctx.drawImage(im,n%4*clip.wide+1,Math.floor(n/4)*clip.tall+1,w,h,dx,dy,w,h);
  if(['brom','lira','seren'].includes(name))window.PartyHeraldry(ctx,name,name==='brom'?-78:-27,(name==='seren'?-149:-165)+Math.sin(n*Math.PI/6)*4,name==='brom'?1:.8);
  if(name==='thorin')window.ThorinAttire.oakGuard(ctx,-67,-154+Math.sin(n*Math.PI/6)*4,.9);
  ctx.restore();return true
 };
})();
