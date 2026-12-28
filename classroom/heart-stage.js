// Offline 3D actor plates. Pose time is controlled by the combat clock.
// Each pose carries floor, hand, weapon and contact sockets in its camera plane.
(() => {
 'use strict';
 const $=id=>document.getElementById(id),M=window.HeartMotion;
 const pi=Math.PI,tau=pi*2,{sin,cos,abs,min,max,round,floor,hypot}=Math;
 const limit=t=>min(1,max(0,t)),mix=(a,b,t)=>a+(b-a)*limit(t);
 const smooth=x=>{const t=limit(x);return t*t*(3-2*t)};
 const range=(a,b,t)=>limit((t-a)/(b-a)),ease=(a,b,t)=>smooth((t-a)/(b-a));
 const still=()=>!!window.MotionPreference?.reduced();
 const group=M?.heroPages||{watch:'company',listen:'company',cover:'company',cheer:'company',idle:'stance',defend:'stance',hurt:'stance',attack:'strike',brake:'strike',launch:'strike',
  brace:'footwork',advance:'footwork',retreat:'footwork',walk2:'travel',run2:'travel',stop:'travel',turn:'travel',parry:'skill',special:'skill',ultimate:'ultimate',victory:'finish',dodge:'finish',down:'finish'};
 const inks=['#ffb347','#65d6ff','#c2ff79','#a990ff'];
 const accents={branna:'#ffbf54',rowan:'#ff793d',orin:'#8ae4ec',dain:'#ffb952',
  lira:'#bce96e',kestrel:'#9beeac',aeris:'#ffc84f',iden:'#b5e3ff',
  seren:'#82cbff',nyra:'#ffbf53',maelin:'#4de9ee',eldric:'#bb94ff'};
 const pigment=actor=>accents[actor.id]||inks[actor.i];
 const cast={
  'briar-imp':['imp',.79,90],'thornfang':['fang',1.07,132],runebark:['warden',1,120],
  'forest-guardian':['guardian',1.12,113],'frost-wolf':['frost',1.11,133],
  'storm-drake':['drake',1.14,141],'thorn-knight':['knight',1.1,169],'shadow-specter':['spirit',1,116],
  'ridge-bandit':['ridge',.98,136,'imp'],'stone-warden':['stone',1.06,131,'giant'],
  'ember-sentinel':['ember',1.18,157,'giant'],'nightroot-city':['night',1.12,139,'tree'],
  saltfang:['salt',1.02,159,'knight'],tideglass:['tide',.99,132,'spirit'],
  'coral-sentinel':['coral',1.06,128,'giant'],leviathan:['leviathan',1.21,130,'drake'],
  'crypt-thorn':['crypt',1.08,147,'knight'],'crystal-warden':['crystal',1.1,135,'giant'],
  'root-keeper':['keeper',1.16,139,'giant'],
  'vault-knight':['vault',1.04,177,'knight'],'reef-warden':['reef',1.04,179,'knight'],
  amberwood:['amber',1.02,188,'giant'],glasswarden:['glass',1.02,172,'knight'],tidewarden:['lantern',1.03,169,'giant']
 };
 const memory=new Map(),profiles=new Map(),missing=new Set(),budget=17*1024*1024;
 let run,raf,serial=0;
 function url(f){return 'assets/heart-battle/'+f+'?v='+M.versions[f]}
 // The region loader requests a single painting. Keep the existing painting
 // ready as a fallback when a classroom has cached an earlier set of assets.
 const replacement=new Map();
 if(M?.places&&window.RegionAssetManifest&&window.RegionLoader&&document.documentElement.hasAttribute('data-full-quest')){
  // Keep the pre-upgrade paths. Several patrols share a source that is
  // itself repainted. Its replacement may be missing from the same cache.
  const rooms=new Map(),originalFiles={...RegionAssetManifest};
  const resolve=window.JourneyArt?.resolve;
  for(const [key,place] of Object.entries(M.places)){
   const path='assets/'+key+'.webp',file=key+'.webp';
   const next='assets/heart-battle/places/'+file+'?v='+M.versions[file];
   let base=path;
   if(place.rooms){
    if(!resolve)continue;
    base=resolve.call(JourneyArt,place.rooms[0]).path;
    for(const id of place.rooms)rooms.set(id,path)
   }
   replacement.set(next,[path,originalFiles[base]||base]);
   RegionAssetManifest[path]=next
  }
  // The chapter originally shared one courtyard across multiple battles.
  // Route by exact node. Keep the story's original image for an offline miss.
  if(rooms.size||M.patrols)JourneyArt.resolve=function(id,restored){
   const scene=resolve.call(this,id,restored);
   const district=!restored&&M.patrols?.[id];
   // The quest and combat keep the roaming node. Only the painting follows
   // its local landmark. Resolve once so the loader requests a single file.
   const ground=district?resolve.call(this,district,false):scene;
   const other=!restored&&rooms.get(district||id);
   return other||district?{...scene,ground:ground.ground,original:scene.path,path:other||ground.path}:scene
  };
  const request=RegionLoader.image;
  RegionLoader.image=function(url){
   const pair=replacement.get(url);
   if(!pair)return request.call(this,url);
   return request.call(this,url).catch(()=>{
    RegionAssetManifest[pair[0]]=pair[1];
    return request.call(this,pair[1])
   })
  }
 }
 function profile(id){
  if(profiles.has(id))return profiles.get(id);
  const item={};
  profiles.set(id,item);
  item.promise=new Promise(resolve=>{
   const el=document.createElement('script');
   const finish=()=>{item.model=el.poses;el.remove();if(!item.model)missing.add(id);resolve(item.model)};
   el.onload=el.onerror=finish;el.src=url(id+'.js');document.head.appendChild(el)
  });
  return item
 }
 function prune(){
  let pixels=0;
  for(const row of memory.values())pixels+=row.pixels||0;
  if(pixels<=budget)return;
  // Stances & current enemies must survive a late decode during an attack.
  for(const [file,row] of memory){
   if(!row.img||run?.pin.has(file))continue;
   pixels-=row.pixels;memory.delete(file);
   if(pixels<=budget)break
  }
 }
 function sheet(file){
  const cached=memory.get(file);
  if(cached){memory.delete(file);memory.set(file,cached);return cached}
  const item={file};
  memory.set(file,item);
  item.promise=new Promise(done=>{
   const img=new Image();
   img.decoding='async';
   img.onerror=()=>{missing.add(file);done(false)};
   img.onload=async()=>{
    try{await img.decode()}catch{}
    item.img=img;item.pixels=img.naturalWidth*img.naturalHeight;
    done(true);prune()
   };
   img.src=url(file)
  });
  return item
 }
 function hold(r,f){r.pin.add(f);return sheet(f)}
 function load(r,i,k){
  const actor=r.actors[i];
  if(!actor)return Promise.resolve(false);
  if(actor.paint)return GuildRecruits.prepare(actor,group[k],()=>{if(run===r)r.dirty=true});
  const {id}=actor,g=group[k],file=id+'-'+g+'.webp';
  const base=hold(r,id+'-stance.webp'),page=hold(r,file);
  const info=profile(id);
  return Promise.all([info.promise,page.promise,base.promise]).then(([m,a,b])=>{
   if(r!==run||!r.pin.has(file)||!m||!a||!b)return false;
   actor.model=m;
   actor.book[g]={sheet:page,base:g==='travel'?{img:page.img,group:g}:{img:base.img,group:'stance'},group:g,model:m};
   r.dirty=true;
   return true
  })
 }
 // A turn switch is synchronous. Drop obsolete pins, acquire the new set
 // from the same cache, and only then evict. A primed move stays decoded.
 function trim(r,switching=false){
  r.pin.clear();
  if(r.shades)for(const file of r.shades.keys())r.pin.add(file);
  for(const a of r.actors)if(a){
   r.pin.add(a.id+'-stance.webp');
   const needsFinish=r.salute||a.fall||!r.s.hp[a.i];
   if(needsFinish)r.pin.add(a.id+'-finish.webp');
   for(const g of Object.keys(a.book))if(g!=='stance'&&!(needsFinish&&g==='finish'))delete a.book[g]
  }
  if(r.creature)for(const f of r.creature.pages)r.pin.add(f.file);
  if(!switching)prune()
 }
 // Load travel separately. Missing travel art must never replace a fully
 // decoded enemy with its static portrait. Reduced motion uses neither move.
 function primeDrive(r){
  const unit=r.creature;
  if(!unit?.art.clips.rush||unit.pages[2]||still())return;
  const page=unit.pages[2]=hold(r,unit.name+'-2.webp');
  page.promise.then(ok=>{
   if(ok&&r===run){unit.travel=true;r.dirty=true}
  })
 }
 function prime(i,tier=0){
  if(!run||still())return;
  const r=run;
  for(const k of [tier===2?'ultimate':tier===1?'special':'attack',...(i<2?['run2','advance']:[])])void load(r,i,k)
 }
 function point(actor,key,t){
  const m=actor.model,list=m?.clips[key],page=actor.book[group[key]];
  if(!page||!list)return key==='idle'?null:point(actor,'idle',0);
  const index=min(list.length-1,floor(limit(t)*list.length)),p=list[index];
  const angle=p[8]*pi/180,d=[33,31,4,47][actor.i]*max(.35,p[9]*.01);
  return {key,index,page,tx:p[6]+sin(angle)*d,ty:p[7]-cos(angle)*d,p}
 }
 function unit(r,i){
  const a=r.actors[i];
  return a?.model?.scale*min(1.86,max(.72,r.h/440))
 }
 // The back of the playable surface is different in each painting. Source rows
 // are fractions of the unscaled art, before the browser crops it to the screen.
 // [first continuous floor, last usable row, backdrop height, horizontal crop]
 const terrain={
  'battle-forest-mossgate-hd':[.568,.996,.99,1],
  'battle-forest-hollow-hd':[.553,.996,.99,1],
  'battle-forest-crossing-hd':[.568,.996,.99,1],
  'battle-forest-guardian-hd':[.579,.996,.99,1],
  'battle-forest-camp-hd':[.529,.996,.99,1],
  'battle-forest-ruins-hd':[.582,.996,.99,1],
  'battle-amber-hollow':[.574,.996,.99,1],
  'battle-clockwork-garden':[.625,.996,.96,1.01],
  'battle-frostmine':[.593,.996,.98,1],
  'battle-lantern-grotto':[.562,.996,.99,1],
  'battle-rootbound-crypt':[.621,.996,.97,1.01],
  'mountain-scenes-0':[.646,.986,.91,1.035],
  'mountain-scenes-1':[.641,.986,.92,1.035],
  'mountain-scenes-2':[.668,.986,.89,1.045],
  'mountain-scenes-3':[.652,.986,.9,1.04],
  'mountain-scenes-4':[.703,.986,.85,1.105],
  'mountain-scenes-5':[.639,.986,.92,1.04],
  'beacon-scenes-0':[.627,.988,.94,1.03],
  'beacon-scenes-1':[.683,.988,.906,1.05],
  'beacon-scenes-2':[.661,.988,.918,1.04],
  'beacon-scenes-3':[.68,.988,.91,1.04],
  'beacon-scenes-4':[.671,.988,.91,1.04],
  'beacon-scenes-5':[.68,.988,.91,1.04],
  'coast-scenes-0':[.77,.96,.78,1.145],
  'coast-scenes-1':[.741,.956,.81,1.14],
  'coast-scenes-2':[.776,.955,.765,1.10],
  'coast-scenes-3':[.775,.95,.78,1.08],
  'coast-scenes-4':[.718,.954,.83,1.17],
  'coast-scenes-5':[.716,.98,.838,1.06],
  'highlands-battle':[.502,.996,1,1],
  'highlands-sanctum':[.568,.996,.99,1]
 };
 function frameGround(r){
  if(!r.surface||!r.h)return;
  const [row,last,sky,wide]=r.terrain,h=r.h;
  const seam=round(h*.515),bottom=h-seam+3,width=wide*100+'% ';
  const top=max((seam+1)/row,h*sky),fill=bottom/(last-row);
  const depth=min(fill,max(1.15*h,fill/1.44));
  // Match the same texel on both sides of the join. Foreshorten only the
  // foreground, filling the space below the combatants without stretching the sky.
  const strip=(last-row)*depth,perspective=1/bottom-1/strip;
  Object.assign(r.background.style,{backgroundSize:width+top+'px',backgroundPosition:'50% '+(seam-top*row)+'px'});
  Object.assign(r.surface.style,{top:seam+'px',height:strip+'px',
   backgroundSize:width+depth+'px',backgroundPosition:'50% '+(-depth*row)+'px',
   transform:'matrix3d(1,0,0,0,0,1,0,'+perspective+',0,0,1,0,0,0,0,1)'})
 }
 // Read the outer edge of both strike poses before anyone steps forward.
 // Keep the line still as different party members and weapons load.
 function spacing(r){
  const {w,h,z,creature}=r;
  const scale=min(1.86,max(.72,h/440));
  let gap=max(154*scale,min(w*.194,h*.364));
  for(const key of ['slam','sweep']){
   const pose=creature?.art.clips[key]?.at(-1);
   if(!pose)continue;
   const rim=M.edges?.weapons?.[creature.name]?.[key]?.point;
   const arm=(pose[3]-pose[5]-(rim?rim[0]+4:0))*z;
   gap=max(gap,arm+60*scale+11)
  }
  return gap
 }
 function closeRanks(r){
  return r.w>=1000&&r.actors[0]?.home?.x>r.actors[3]?.home?.x
 }
 function ground(r){
  const host=r.arena.getBoundingClientRect(),w=r.arena.clientWidth,h=r.arena.clientHeight;
  if(!w||!h||!host.width)return;
  const density=min(1.45,window.devicePixelRatio||1,1750/w);
  const dx=w/(r.w||w),dy=h/(r.h||h);
  if(r.w!==w||r.h!==h||r.k!==density){
   // The CSS size can change after requestAnimationFrame. Keep showing
   // the last complete picture until draw can replace its pixel buffer.
   r.w=w;r.h=h;r.k=density;
   frameGround(r)
  }
  function anchor(el,prior){
   // During a tell the fallback portrait itself is translating. Reuse its
   // resting position if the player resizes or toggles fullscreen mid-lunge.
   if(r.duel&&prior)return {x:prior.x*dx,y:prior.y*dy,width:prior.width*dx,height:prior.height*dy};
   const b=el.getBoundingClientRect();
   return {x:(b.x+b.width*.5-host.x)*w/host.width,y:(b.bottom-host.y)*h/host.height-h*.017,width:b.width,height:b.height}
  }
  for(const a of r.actors)if(a)a.home=anchor(a.el,a.home);
  r.z=min(.88,max(.32,h/867))*(r.creature?.factor||1);
  if(closeRanks(r)){
   const goal=r.actors[0].home.x+spacing(r);
   r.arena.style.setProperty('--heart-foe',goal.toFixed(2)+'px')
  }else r.arena.style.removeProperty('--heart-foe');
  r.base=anchor(r.foe,r.base);r.floor=r.base.y;
  if(r.duel){
   r.duel.origins=r.duel.ids.map(i=>({...r.actors[i].home}));
   for(const k of ['impactPoint','touch']){
    const p=r.duel[k];if(p)r.duel[k]=[p[0]*dx,p[1]*dy]
   }
  }
  r.goal={x:r.base.x-min(w*.052,76*r.z),y:r.floor-h*.115};
  if(r.duel){route(r,r.duel);r.duel.cardAt=null}
  if(r.job)for(const m of r.job.moves)Object.assign(m,aim(r,m.actor,m.key));
  r.dirty=true
 }
 function active(){return !!run}
 function listenFrame(cb){
  const scene=run;if(!scene)return;
  scene.onFrame=cb;
  return ()=>{if(scene.onFrame===cb)scene.onFrame=null}
 }
 // Combat plates and the fallback renderer run on different frame schedules.
 // Only the stage can hide a portrait. The renderer owns data-baked itself.
 function hide(el,yes){
  if(yes&&el.dataset.heartPlate!=='yes')el.dataset.heartPlate='yes';
  if(!yes&&el.dataset.heartPlate)delete el.dataset.heartPlate
 }
 function enter(s,actors,foe,hp,audio,down){
  leave();
  const arena=$('arena');
  if(!M||!M.footing||!window.PartyMotion?.compose||!arena||document.body.hasAttribute('data-champion'))return;
  const canvas=document.createElement('canvas');canvas.id='heart-stage';canvas.setAttribute('aria-hidden','true');arena.append(canvas);
  const key=foe.el.dataset.enemy||'';
  const family=cast[key]?.[3]||(/wolf|fang/.test(key)?'wolf':/imp|bandit|goblin/.test(key)?'imp':/leviathan|drake|dragon/.test(key)?'drake':
   /specter|spirit|tideglass|nightroot/.test(key)?'spirit':/knight|keeper|guard|crypt|warden/.test(key)?'knight':'giant');
  const r=run={id:++serial,s,foe:foe.el,hp,key,family,audio,arena,canvas,g:canvas.getContext('2d'),pin:new Set(),
    actors:actors.map((a,i)=>{
     const recruit=HEROES[i].guildHero;
     if(recruit&&window.GuildRecruits)return {i,id:recruit,paint:true,renderer:a,el:a.el,book:{}};
     const id=PartyMotion.member(i);return id&&M.versions[id+'.js']?{i,id,renderer:a,el:a.el,book:{}}:null}),
    down,startedAlive:s.enemyHp>0,kill:false,dirty:true,turn:s.turn,events:[],time:0,stamp:performance.now(),lastPaint:-100,
    intro:s.turn===1&&!s.pendingEnemy&&!down&&!still(),breakAt:down?-10000:null,phase:1,fx:[]};
  r.boss=window.HeartBosses?.active(s)?HeartBosses.book(s):window.HeartTactics?.guardian(s);
  if(r.boss){
   r.phase=BossRules.phase(s.enemyHp,hp)+1;
   r.arena.dataset.sign=r.boss.shape
  }
  r.ro=new ResizeObserver(()=>{if(r===run)ground(r)});r.ro.observe(arena);
  ground(r);requestAnimationFrame(()=>{if(run===r)ground(r)});
  // Several side quests share an encounter number. A costume belongs to
  // the exact room and keeps its original class, HP and saved enemy key.
  const look=M.wardrobe?.[s.campaign?.battleNode];
  const [name,factor,reach]=(look&&M[look[0]]?look:cast[key])||[];
  const landscape=getComputedStyle(arena);
  // On a new encounter the arena still carries the previous scene's class.
  // Let the active road maintain the stone seal across the transition.
  if(landscape.backgroundImage!=='none'&&!window.TwinVault?.onSeal?.(s)){
   r.background=document.createElement('div');r.background.id='heart-landscape';
   r.background.setAttribute('aria-hidden','true');
   r.background.style.backgroundImage=landscape.backgroundImage;
   r.background.style.backgroundPosition=landscape.backgroundPosition;
   r.background.style.backgroundSize=landscape.backgroundSize;
   const paint=landscape.backgroundImage.match(/\/([\w-]+)\.(?:png|webp)\b/i);
   const detail=paint&&landscape.backgroundImage.includes('/heart-battle/places/')&&M.places?.[paint[1]];
   r.terrain=detail?.ground||terrain[paint?.[1]];
   if(r.terrain){
    r.scenery=window.HeartScenery?.painter(paint[1],detail);
    r.surface=document.createElement('div');
    Object.assign(r.background.style,{overflow:'hidden',backgroundRepeat:'no-repeat'});
    Object.assign(r.surface.style,{position:'absolute',left:0,right:0,backgroundImage:landscape.backgroundImage,
     backgroundRepeat:'no-repeat',transformOrigin:'50% 0'});
    r.background.append(r.surface);frameGround(r);
    if(detail){
     // Direct Continue can enter a fight without the region preload.
     const file=paint[1]+'.webp',high='assets/heart-battle/places/'+file+'?v='+M.versions[file];
     const fallback=()=>{
      if(run!==r||!r.surface)return;
      const [source,base]=replacement.get(high)||['assets/'+file,'assets/'+file];
      if(window.RegionAssetManifest)RegionAssetManifest[source]=base;
      const img='url("'+base+'")';
      const fallbackKey=base.match(/\/([\w-]+)\.(?:png|webp)\b/i)?.[1]||paint[1];
      r.terrain=terrain[fallbackKey]||r.terrain;
      r.scenery=window.HeartScenery?.painter(fallbackKey);
      r.surface.style.backgroundImage=r.background.style.backgroundImage=r.arena.style.backgroundImage=img;
      frameGround(r);r.dirty=true
     };
     RegionLoader.image(high).then(actual=>{if(actual!==high)fallback()},fallback)
    }
   }
   arena.prepend(r.background)
  }
  if(name&&M[name]){
   const art=M[name],pages=Array.from({length:art.clips.rush?2:art.pages},(_,n)=>hold(r,name+'-'+n+'.webp'));
   r.creature={name,art,pages,factor,reach,travel:false};
   ground(r);
   Promise.all(pages.map(a=>a.promise)).then(rows=>{
    if(run!==r||!rows.every(Boolean))return;
    r.creature.ready=true;r.dirty=true;
    primeDrive(r);
    if(r.intro)r.introStart=r.time
   })
  }else{
   r.introStart=0;
   if(portraitFeet[key])r.portrait=foe.el.querySelector('canvas.actor-portrait')
  }
  for(const a of r.actors)if(a){void load(r,a.i,'idle');if(!r.s.hp[a.i])void load(r,a.i,'down')}
  prime(s.actor);raf=requestAnimationFrame(clock)
 }
 function leave(){
  const r=run;if(!r)return;
  run=null;cancelAnimationFrame(raf);
  r.ro?.disconnect();r.canvas.remove();r.background?.remove();r.total?.remove();
  if(r.job)r.job.done(false);
  for(const a of r.actors)if(a)hide(a.el,false);
  hide(r.foe,false);delete r.foe.dataset.layered;
  for(const k of ['shot','strike','foePhase','sign','curtain','turning'])delete r.arena.dataset[k];
  alignCards(r,null);
  r.arena.style.removeProperty('--heart-foe');
  clearCamera(r);prune()
 }
 // Keep the painted cast and their equipment on the same floor through
 // the victory beat, even when a legacy portrait is still changing sheets.
 function celebrate(){
  const r=run;if(!r)return;
  if(!r.salute){
   r.salute=true;
   for(const a of r.actors)if(a&&r.s.hp[a.i])void load(r,a.i,'victory')
  }
  if(r.s.phase==='victory'||r.s.phase==='complete'){
   r.wonAt??=r.time;r.arena.dataset.curtain='won';r.dirty=true;
   const detail=$('victory-celebration')?.querySelector('span');
   if(detail&&detail.textContent==='The path is yours.'&&r.boss&&r.key!=='forest-guardian'){
    detail.textContent=$('enemy-name').textContent+' defeated'
   }
  }
 }
 function sync(s){
  const r=run;if(!r||s!==r.s)return;
  if(r.turn!==s.turn){r.turn=s.turn;r.dirty=true}
  if(s.enemyHp<=0&&!r.kill){
   r.fold=!!(r.down&&r.creature?.art.clips.collapse&&(r.shown?.mode==='fallen'||r.job?.cast.combo));
   r.kill=true;r.defeatAt=r.time;celebrate();
   if(r.startedAlive&&s.campaign?.battleNode==='m18')r.audio?.cue?.('bronze-bell');
   if(r.boss&&r.job&&!still())r.job.last=max(r.job.last,1420)
  }
  if(s.phase==='victory'||s.phase==='complete')celebrate();
  const primed=!r.kill&&(s.pendingEnemy?.charging||s.campaign.guardianCharge&&
    s.pendingEnemy?.kind!=='interrupted'&&s.campaign.stagger!==3);
  if(primed&&!r.primed)r.chargeAt=r.time;
  r.primed=!!primed
  const phase=r.boss||window.BossRules?.active(s)?BossRules.phase(s.enemyHp,r.hp)+1:1;
  if(s.enemyHp>0&&phase!==r.phase){
   r.phase=phase;
   if(s.turn>1||r.job){
    r.phaseAt=r.time;if(!still())r.arena.dataset.turning='yes';
    if(r.boss&&r.job&&!still()){
     r.job.last=max(r.job.last,1270);
     r.scenery?.kick(r.base.x,r.floor,1.44,r.time,'shift')
    }
   }
  }
  if(!r.duel&&!r.job&&!s.pendingEnemy&&s.phase==='battle'&&!still()){primeDrive(r);prime(s.actor)}
 }
 function interrupt(){
  if(!run?.boss)return;
  run.interruptedAt=run.time;run.primed=false;run.dirty=true;
  if(!still())run.scenery?.kick(run.base.x,run.floor,1.53,run.time,'shatter')
 }
 function breakGuard(){
  if(!run||run.down)return;
  run.down=true;run.breakAt=run.time;run.dirty=true
 }
 function stand(){
  if(!run||!run.down)return;
  run.down=false;run.riseAt=run.time;run.dirty=true
 }
 function clearCamera(r){
  for(const el of [r.foe,r.arena]){
   el.style.removeProperty('--heart-zoom');el.style.removeProperty('--heart-pan');el.style.removeProperty('--heart-rise')
  }
 }
 function camera(r,t){
  if(still()||!t){if(r.lens){clearCamera(r);r.lens=false}return}
  const keys=M.camera;
  let j=1;while(j<keys.length-1&&t>keys[j][0])j++;
  const a=keys[j-1],b=keys[j],p=ease(a[0],b[0],t);
  const z=mix(a[3],b[3],p),x=mix(a[2],b[2],p),y=mix(a[1],b[1],p)+z*.035;
  // Leave space for the leftmost hero's cape and the outside edge of the enemy's fist.
  // The camera only has as much headroom as the outermost silhouettes.
  // Reserve the left cape and its trim, including the off-hand recoil.
  const leftSlot=closeRanks(r)?3:0;
  const first=r.actors[leftSlot],scale=unit(r,leftSlot)||.9*min(1.86,max(.72,r.h/440));
  const left=max(0,min(r.w*.052,(first?.home?.x??r.w*.082)-scale*52-7));
  const right=r.w*.052;
  const zoom=min(1+(2580/z-1)*.43,1+(left+right)/r.w),rise=y*r.h/2200;
  const edge=r.w*.5*(zoom-1);
  const pan=max(edge-left,min(right-edge,-x*r.w/8100));
  r.lens=true;
  r.g.translate(r.w*.5+pan,r.h*.51+rise);r.g.scale(zoom,zoom);r.g.translate(-r.w*.5,-r.h*.51);
  r.arena.style.setProperty('--heart-zoom',zoom.toFixed(4));
  r.arena.style.setProperty('--heart-pan',pan.toFixed(1)+'px');
  r.arena.style.setProperty('--heart-rise',rise.toFixed(1)+'px')
 }

 function oval(g,x,y,w,h,color){
  g.beginPath();g.ellipse(x,y,max(.01,w),max(.01,h),0,0,tau);g.fillStyle=color;g.fill()
 }
 function shadow(g,x,y,w,strength=1,depth=.17){
  g.save();g.globalAlpha*=limit(strength);g.translate(x,y);g.scale(1,depth);
  const a=g.createRadialGradient(0,0,1,0,0,w);
  a.addColorStop(0,'#100c16f0');a.addColorStop(.53,'#18141fa6');a.addColorStop(1,'#19142300');
  oval(g,0,0,w,w,a);g.restore()
 }
 // Select the precomputed side of the shadow map. Only fighters crossing a
 // lamp request the second plate. Both variants preserve the same contact.
 const sky={x:.51,amount:.4,depth:.94,source:'sky'};
 function shadows(r,id,side){
  const file=id+'-light'+side+'.webp';
  if(!M.versions[file])return null;
  r.shades??=new Map();
  if(!r.shades.has(file)){
   const entry=hold(r,file);r.shades.set(file,entry);
   entry.promise.then(()=>{if(r===run)r.dirty=true})
  }
  return r.shades.get(file).img
 }
 function castShadow(r,id,clip,n,x,y,base,s,flip=false){
  const maps=M.shadows?.[id],pose=maps?.frames[clip];
  if(!pose||n>=pose[1])return false;
  const light=r.scenery?.keyLight||sky;
  const gap=light.side??(x/r.w-light.x),sign=gap<0?-1:1;
  const side=Number(flip?sign<0:sign>0);
  const img=shadows(r,id,side);if(!img)return false;
  const proximity=limit(abs(gap)*3.64),reach=.69+.31*proximity;
  const strength=light.amount*smooth(abs(gap)*9+.07);
  const [w,h,cols,cx,cy]=maps.axes[side],i=pose[0]+n,g=r.g;
  const lift=max(0,base-y),scale=s*maps.dx*28;
  const a=sign*.57*reach,b=light.depth*.155;
  // Restrict all shadows to the painted floor, behind the entire party.
  g.save();g.globalCompositeOperation='destination-over';
  g.globalAlpha*=strength*(1-.48*limit(lift*3/scale));
  const seam=r.h*.515;
  g.beginPath();g.rect(0,seam,r.w,r.h-seam);g.clip();
  g.translate(x+a*lift,base+b*lift);
  g.transform(flip?-s:s,0,(a-sign*.57)*s/.155,s*light.depth,0,0);
  g.drawImage(img,i%cols*w,floor(i/cols)*h,w,h,-cx*maps.dx,-cy*maps.dy,w*maps.dx,h*maps.dy);
  g.restore();
  return true
 }
 function bootShadows(g,p,x,y,floorAt,s,flip,cast){
  const side=flip?-s:s,left=x+p[18]*side,right=x+p[20]*side;
  const clearance=(floorAt-y)/s,air=max(0,clearance-max(p[19],p[21]));
  // The body casts a soft shadow even in the air. Contact darkens under each
  // boot independently, so a lifted foot does not leave a second footprint.
  g.save();g.globalCompositeOperation='destination-over';
  shadow(g,(left+right)*.5,floorAt,s*(cast?26:31)+abs(right-left)*.5,(cast?.49:.74)*(1-.66*limit(air/19)),.157);
  for(const k of [18,20]){
   const lift=max(0,clearance-p[k+1]);
   if(lift<7)shadow(g,x+(p[k]+2)*side,floorAt,14*s,1-lift/7,.22)
  }
  g.restore()
 }
 function glow(g,x,y,r,c,alpha=1){
  if(r<1||alpha<=0)return;
  g.save();g.globalCompositeOperation='lighter';g.globalAlpha*=limit(alpha);
  const a=g.createRadialGradient(x,y,1,x,y,r);
  a.addColorStop(0,'#fffce4');a.addColorStop(.23,c+'c0');a.addColorStop(1,c+'00');
  g.fillStyle=a;g.fillRect(x-r,y-r,r*2,r*2);g.restore()
 }
 function line(g,pts,color,width){
  g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.lineJoin='round';g.beginPath();
  for(const [x,y] of pts)g.lineTo(x,y);g.stroke()
 }
 function sparks(g,x,y,u,c,n=14,spread=1,outward=false){
  if(u<0||u>=1)return;
  g.save();g.translate(x,y);g.globalAlpha*=(1-u)**.85;
  glow(g,0,0,(outward?36:68)*spread,c,(1-u)*(outward?.52:.68));
  for(let j=0;j<n;j++){
   const v=range((j%4)*.031,1,u);
   const angle=outward?sin(j*2.399-.6)*1.65-.27:j*2.399+sin(j*71)*.31;
   const speed=(92+sin(j*39)*52)*spread;
   const d=spread*(8+6*sin(j*27))+speed*v*(1-.25*v);
   const px=cos(angle)*d,py=sin(angle)*d*.86+v*v*48;
   const s=(1-v)*(.81+.37*cos(j*8.37))*spread;
   const size=(5+14*sin(pi*v)+j%5)*s,b=(j%3?1.5:2.24)*s;
   g.save();g.translate(px,py);g.rotate(Math.atan2(sin(angle)*speed*.86+v*96,cos(angle)*speed));
   g.fillStyle=j%3?c:'#fffde6';
   g.beginPath();g.moveTo(-size,0);g.quadraticCurveTo(-b,-b,1.9*b,-b*.6);
   g.lineTo(3.1*b,0);g.lineTo(1.2*b,b);g.closePath();g.fill();
   if(j%2===0&&v>.09)line(g,[[-size*.63,0],[b,0]],'#fffbea',.76);
   g.restore()
  }
  g.restore()
 }
 function dust(g,x,y,t,w,leaves=false){
  if(t<0||t>=1)return;
  g.save();
  for(let n=0;n<(leaves?28:12);n++){
   const a=sin(n*32.35),b=cos(n*2.83);
   const u=range(n%6*.032,1,t);
   const dx=a*(.24+u*.88)*w,dy=leaves?-w*(.23+.58*(1+b)*sin(pi*u))+w*u*.27:-w*.26*u*(1+b);
   g.save();g.globalAlpha*=(leaves?.95:.23)*sin(pi*u)**.65;
   g.translate(x+dx,y+dy);g.rotate(u*7+b*3);
   if(leaves){
    const len=(5+n%5)*w/172;
    g.fillStyle=['#b6c945','#f2cc51','#7aa935','#ef9339'][n%4];
    g.beginPath();g.moveTo(-len,0);g.quadraticCurveTo(0,-len*.88,len,0);g.quadraticCurveTo(0,len,-len,0);g.fill();
    line(g,[[-len,0],[len*.8,0]],'#6e5b28',.95)
   }else oval(g,0,0,5+u*18,8+u*18,'#ffdda1');
   g.restore()
  }g.restore()
 }
 function ring(g,x,y,w,h,color,stroke=2){
  g.strokeStyle=color;g.lineWidth=stroke;g.beginPath();g.ellipse(x,y,max(1,w),max(1,h),0,0,tau);g.stroke()
 }
 // A delayed brush of light skims the surface. The scenery layer already
 // scatters material from this particular trail, snow shelf or stone floor.
 function wave(g,x,y,u,color,power=1){
  if(u<=0||u>=1)return;
  const size=(1-(1-u)**2.4)*power,light=ease(0,.14,u)*(1-ease(.21,1,u));
  const edge=12+151*size,high=4+25*size;
  g.save();g.translate(x,y);g.globalAlpha*=light;
  for(const dir of [-1,1]){
   g.save();g.scale(dir,1);
   const stain=g.createLinearGradient(0,0,edge,0);
   stain.addColorStop(0,color+'00');stain.addColorStop(.51,color+'59');
   stain.addColorStop(.82,color+'b4');stain.addColorStop(1,'#fff8dcee');
   const a=high*(.84+.16*dir),b=a*(.73+.27*u);
   g.beginPath();g.moveTo(edge*.09,a*.93);
   g.bezierCurveTo(edge*.85,a*.78,edge*1.22,-a*.21,edge*.67,-a*.61);
   g.bezierCurveTo(edge*1.14,-b*.04,edge*.68,b*.58,edge*.09,a*.93);
   g.fillStyle=stain;g.fill();
   const w=edge*(1.07+dir*.05);
   g.beginPath();g.moveTo(w*.57,a*.89);
   g.quadraticCurveTo(w*1.07,a*.49,w*.93,-a*.12);
   g.quadraticCurveTo(w*1.04,a*.37,w*.57,a*.89);
   g.fillStyle='#fff8d8b5';g.fill();
   g.restore()
  }
  g.scale(1,.18);glow(g,0,0,edge*.82,color,(1-u)*.55);g.restore()
 }
 function arrow(g,from,to,u,bend,c,bolt){
  if(u<0||u>1)return;
  const dx=to[0]-from[0],dy=to[1]-from[1],distance=max(1,hypot(dx,dy));
  const pos=t=>[from[0]+dx*t,from[1]+dy*t-sin(pi*t)*bend];
  const [x,y]=pos(u),a=Math.atan2(dy-cos(pi*u)*pi*bend,dx);
  // Follow the curved path already flown. A straight streak on a tightly
  // bending volley can otherwise point to a different target.
  const span=min(u,(bolt?135:101)/distance),start=pos(u-span);
  g.save();
  if(span>.014){
   const trail=g.createLinearGradient(...start,x,y);
   trail.addColorStop(0,c+'00');trail.addColorStop(.51,c+'72');trail.addColorStop(1,c+'ed');
   const wing=bolt?8:2.4;
   g.fillStyle=trail;g.beginPath();
   for(const side of [1,-1])for(let j=0;j<=9;j++){
    const t=side>0?j/9:1-j/9;
    const [px,py]=pos(u-span*(1-t));
    const v=side*wing*t*(1+.28*sin(5*t));
    g.lineTo(px-dy*v/distance,py+dx*v/distance)
   }
   g.closePath();g.fill();
   if(bolt){
    for(const dir of [-1,1]){
     g.beginPath();
     for(let j=0;j<=14;j++){
      const k=j/14,v=sin(k*pi)*dir*(10+4*sin(k*8-u*12));
      const q=pos(u-span*(1-k));g.lineTo(q[0]-dy*v/distance,q[1]+dx*v/distance)
     }
     g.strokeStyle=trail;g.lineWidth=dir<0?2.1:1.2;g.stroke()
    }
   }
  }
  g.translate(x,y);g.rotate(a);
  if(bolt){
   glow(g,-3,0,37,c,.58);
   for(let j=0;j<3;j++){
    g.save();g.rotate((j-1)*.28);g.scale(j===1?1:.76,j===1?1:.63);
    g.fillStyle=j===1?'#fffcea':c;
    g.beginPath();g.moveTo(11,0);g.bezierCurveTo(7,-15,-14,-7,-39,0);
    g.bezierCurveTo(-10,1,1,19,11,0);g.fill();g.restore()
   }
   line(g,[[-27,0],[7,0]],'#fffefa',2);
   for(let k=0;k<4;k++)oval(g,-23-k*10,11*sin(u*14+3*k),2.7-k*.45,1.2,k%2?c:'#ffffdf')
  }else{
   g.translate(-8,0);
   line(g,[[-47,0],[0,0]],'#52371f',4);line(g,[[-47,-1],[0,-1]],'#ffdc96',1.5);
   for(const dir of [-1,1]){
    g.fillStyle=dir<0?'#ecffbe':'#6aa667';
    g.beginPath();g.moveTo(-49,dir*5);g.lineTo(-41,dir*5);g.lineTo(-32,0);
    g.lineTo(-45,0);g.closePath();g.fill()
   }
   line(g,[[-10,-1.4],[-10,1.4]],'#ffd071',3);
   g.beginPath();g.moveTo(8,0);g.lineTo(-7,-5.1);g.lineTo(-5,0);g.lineTo(-7,5.1);
   g.closePath();g.lineWidth=1.4;g.strokeStyle='#3f5865';g.stroke();
   g.fillStyle='#eaffec';g.fill();
   line(g,[[-5,0],[5,0]],'#8dacaf',1.1);glow(g,4,-1,12,c,.54)
  }
  g.restore()
 }
 function shock(g,x,y,u,c){
  if(u<=0||u>=1)return;
  // A single fork branches away from the target. Its path settles as the
  // strike lands. Avoid redrawing a second full-screen flash above the face.
  const reach=1-(1-u)**3;
  g.save();g.globalAlpha*=ease(0,.19,u)*(1-ease(.36,1,u));
  const alpha=g.createLinearGradient(x,y,x-60,y-270);
  alpha.addColorStop(0,'#fff8ec');alpha.addColorStop(.51,c);alpha.addColorStop(1,c+'00');
  const branch=[[x,y]];
  for(let j=1;j<17;j++){
   const v=sin(21*j)*16+cos(j*7)*6*(1-u);
   branch.push([x-j*4.1+v*reach,y-j*18*reach])
  }
  line(g,branch,c+'4f',6.6);line(g,branch,alpha,2.8);
  for(const [start,dir] of [[3,-1],[8,1],[12,-1]]){
   const [a,b]=branch[start],path=[[a,b]];
   for(let j=1;j<=6;j++)path.push([a+dir*(j*11+sin(4*j)*8)*reach,b-j*15*reach]);
   line(g,path,alpha,1.33)
  }
  glow(g,x,y,47,c,.36);g.restore()
 }
 // The advanced staff casts chill the next attack. Facets share their
 // ground plane with the target's feet and crumble before the next action.
 function frost(g,x,y,age,z,strong){
  if(age<10||age>646)return;
  g.save();g.translate(x,y);g.scale(z,z);
  for(let j=0;j<7;j++){
   const k=[0,-1,1,2,-2,-3,3][j],u=range(17+j*13,535+j*15,age);
   if(u<=0||u>=1)continue;
   const extend=ease(0,.29,u)*(1-ease(.58,1,u));
   const height=(27+17*cos(k*4)+17*(j%2)+7*strong)*extend;
   const radius=(5+j%3*1.8)*(.3+.7*extend);
   const px=k*17.4+4*sin(k*17),py=sin(k*36)*4;
   const tip=k*5.8+sin(k*2)*5,neck=tip*.58;
   g.save();g.translate(px,py);g.globalAlpha*=ease(0,.14,u)*(1-ease(.59,1,u));
   oval(g,0,0,radius*1.46,3.2,'#2351738b');
   const fade=g.createLinearGradient(0,-height,0,1);
   fade.addColorStop(0,'#e9fffb');fade.addColorStop(.51,strong?'#b7ccff':'#7fe5fa');fade.addColorStop(1,'#2452799c');
   g.fillStyle=fade;g.beginPath();g.moveTo(-radius,0);g.lineTo(neck-radius,-height*.65);
   g.lineTo(tip,-height);g.lineTo(neck+radius,-height*.71);g.lineTo(radius,.5);g.closePath();g.fill();
   g.strokeStyle='#c0ecff';g.lineWidth=.84;g.stroke();
   g.fillStyle='#364e9885';g.beginPath();g.moveTo(0,0);g.lineTo(neck,-height*.61);
   g.lineTo(tip,-height);g.lineTo(neck+radius,-height*.71);g.lineTo(radius,0);g.fill();
   line(g,[[-radius*.74,-1],[neck-radius,-height*.65],[tip,-height]],'#efffff',1.5);
   line(g,[[neck-radius,-height*.65],[neck,-height*.61],[neck+radius,-height*.71]],'#fff8',.8);
   if(u>.4){
    g.translate(tip+12*sin(k*24)*u,-height-4-32*sin(pi*(u-.4)));g.rotate(6*u);
    g.fillStyle='#d4fcff';g.beginPath();g.moveTo(-2,0);g.lineTo(0,-5);g.lineTo(3,0);g.lineTo(-1,4);g.fill()
   }
   g.restore()
  }
  g.restore()
 }
 // Treat each pose as a sampled grip, angle and foreshortening, not a
 // polyline through the weapon heads. Interpolating the grip and angle
 // independently keeps even the heaviest overhead cut on a continuous arc.
 function slash(g,actor,key,f,x,y,s,c){
  const rise=!actor.i&&key==='special',strong=key==='ultimate';
  const start=strong?.48:rise?.38:.362,end=strong?.784:rise?.705:actor.i?.70:.76;
  if(actor.i>1||f<=start||f>=end)return;
  const list=actor.model.clips[key],count=list.length,head=min(count-1,floor(f*count));
  const tail=max(0,head-(strong?5:4)),span=actor.i?31:33;
  const read=i=>list[max(0,min(count-1,i))];
  function smoothStep(a,b,c,d,t){
   // Preserve holds and reversals in the source keys.
   const ab=b-a,bc=c-b,cd=d-c;
   const v=ab*bc<=0?0:ab*bc*2/(ab+bc),w=bc*cd<=0?0:bc*cd*2/(bc+cd);
   return b+bc*(3-2*t)*t*t+t*(1-t)*((1-t)*v-t*w)
  }
  const samples=[];let distance=0;
  for(let i=tail;i<head;i++){
   const v0=read(i-1),v1=read(i),v2=read(i+1),v3=read(i+2);
   // Unwrap the back-facing edge during the turn. A 179 to -179 degree
   // transition is a two-degree change in the projection.
   const next=(base,value)=>value+360*round((base-value)/360);
   const a1=v1[8],a0=next(a1,v0[8]),a2=next(a1,v2[8]),a3=next(a2,v3[8]);
   for(let j=0;j<6+(i===head-1);j++){
    const field=k=>smoothStep(v0[k],v1[k],v2[k],v3[k],j/6);
    const a=smoothStep(a0,a1,a2,a3,j/6)*pi/180,d=span*max(.35,field(9)*.01);
    const px=x+s*(field(6)+d*sin(a)),py=y+s*(field(7)-d*cos(a));
    const prev=samples.at(-1);
    if(prev){
     const length=hypot(px-prev.x,py-prev.y);
     if(length<.52)continue;
     distance+=length
    }
    samples.push({x:px,y:py,at:distance})
   }
  }
  if(distance<11||samples.length<3)return;
  const dir=rise?-1:1;
  const force=ease(10,72,distance)*ease(start,start+.105,f)*(1-ease(end-.126,end,f));
  const width=s*(strong?13.2:actor.i?11:9.4);
  for(let i=0;i<samples.length;i++){
   const a=samples[max(0,i-1)],b=samples[min(samples.length-1,i+1)];
   const dx=b.x-a.x,dy=b.y-a.y,k=dir/max(.01,hypot(dx,dy));
   Object.assign(samples[i],{nx:-dy*k,ny:dx*k,t:samples[i].at/distance})
  }
  const first=samples[0],last=samples.at(-1);
  g.save();g.globalAlpha*=force;
  function brush(from,to,edge,thick,ink){
   const strokes=[];
   for(const p of samples){
    if(p.t<from||p.t>to)continue;
    const u=range(from,to,p.t),a=width*edge*(.35+.65*sin(pi*u*.72));
    const b=width*thick*(.08+.92*u)*sin(pi*u)**.61;
    strokes.push([p.x+p.nx*a,p.y+p.ny*a,p.x+p.nx*(a+b),p.y+p.ny*(a+b)])
   }
   if(strokes.length<3)return;
   const gradient=g.createLinearGradient(first.x,first.y,last.x,last.y);
   for(const [offset,alpha] of ink)gradient.addColorStop(offset,alpha);
   g.fillStyle=gradient;g.beginPath();
   for(const p of strokes)g.lineTo(p[0],p[1]);
   for(let i=strokes.length-1;i>=0;i--)g.lineTo(strokes[i][2],strokes[i][3]);
   g.closePath();g.fill()
  }
  brush(0,1,-.4,1.93,[[0,c+'00'],[.46,c+'5c'],[1,c+'df']]);
  brush(.04,1,-.28,1.03,[[0,c+'03'],[.55,c+'bc'],[1,'#fffbe3']]);
  brush(0,1,-.3,.31,[[0,'#fff9e400'],[.42,'#fff9e4d0'],[1,'#fffef5']]);
  brush(.17,.89,-.59,.095,[[0,'#fff6c900'],[.58,'#fffdecdb'],[1,c+'6d']]);
  glow(g,last.x,last.y,19*s,c,.36);g.restore()
 }
 // Keep the supporting line on the same floor. A short step occupies the
 // spot vacated by a defender, and runs in reverse on their way home.
 function giveWay(r,a,d){
  if(!d?.route.swap||a.i>=d.ids[d.front]||d.ids.includes(a.i))return 0;
  const next=r.actors[a.i+1]?.home;
  return next?next.x-a.home.x:0
 }
 // Read the combat clock here so a practice pause also freezes attention.
 function company(r,a,d,j,u){
  if(!a.book.company||!a.model?.clips.watch)return;
  // Lead with the ranger's gaze. The hammer guard moves later and less.
  const lag=[64,98,29,78][a.i];
  if(d){
   const now=d.p*d.duration,after=d.hitAt==null?now-d.duration:r.time-d.hitAt;
   const start=lag+27,ready=start+[415,469,382,445][a.i];
   const lead=138-lag*.56;
   if(d.recovered&&r.time>=d.recoverAt)
    return ['watch',1-range(0,min(451,d.returnMs),r.time-d.recoverAt)];
   if(after>=-lead)return ['cover',range(-lead,316+lag*.23,after)];
   if(now<=ready)return ['watch',range(start,ready,now)];
   const span=d.duration-lead-ready;
   const count=max(1,round(span/[1140,1320,930,1210][a.i]));
   return ['listen',(count*range(ready,ready+span,now))%1]
  }
  if(!j?.applied||j.moves.some(m=>m.i===a.i))return;
  const end=min(j.last,546+lag);
  if(u>=lag&&u<end)return ['cheer',range(lag,end,u)]
 }
 function supporters(r,ids){
  if(still())return;
  for(const a of r.actors){
   if(!a||!r.s.hp[a.i]||ids.includes(a.i)||a.book.company||!a.model?.clips.watch)continue;
   void load(r,a.i,'watch')
  }
 }
 function actorPose(r,a,key,t,x,y,{flip=false,fx=false,floorAt=y,shade=true}={}){
  const v=point(a,key,t);
  if(!v){hide(a.el,false);return}
  const s=unit(r,a.i),g=r.g;
  hide(a.el,true);g.save();
  if(group[v.key]==='company')a.response={key:v.key,index:v.index,x,y,t:r.time};
  if(shade){
   const cast=castShadow(r,a.id,v.key,v.index,x,y,floorAt,s,flip);
   bootShadows(g,v.p,x,y,floorAt,s,flip,cast)
  }
  y-=s*1.65;
  if(fx)slash(g,a,key,t,x,y,s,pigment(a));
  g.translate(x,y);g.scale(flip?-s:s,s);
  if(a.paint)GuildRecruits.draw(g,a,v);
  else PartyMotion.compose(g,v.page,v.key,v.index,PartyFittings.read(a.i),fx);
  g.restore();
  return [x+s*v.tx,y+s*v.ty]
 }

 // Outer edges of the load-bearing feet, in the same local coordinates.
 const stance={
  warden:[-85,65],imp:[-95,22],fang:[-101,93],frost:[-94,81],
  guardian:[-71,60],knight:[-68,58],spirit:[-67,122],drake:[-112,55],
  ridge:[-50,89],salt:[-65,94],stone:[-85,73],ember:[-54,107],night:[-95,94],
  tide:[-53,85],huntress:[-65,94],crypt:[-62,63],coral:[-74,92],crystal:[-88,90],keeper:[-101,89],leviathan:[-106,60],
  vault:[-59,87],reef:[-71,67],amber:[-62,110],glass:[-81,73],lantern:[-75,87],
  cinder:[-79,67],obsidian:[-74,56],ashguard:[-105,86],sunlord:[-97,82],
  brass:[-103,71],prism:[-81,44],oracle:[-68,47],smuggler:[-82,52],prowler:[-69,44],raider:[-81,55],shell:[-80,102],kiln:[-67,55],hexer:[-75,39],burrow:[-77,56],orchid:[-75,69],fiddler:[-87,121],scribe:[-81,59],ashroot:[-90,56]
 };
 // Keep original portrait placement for an older or incomplete motion pack.
 // [last opaque row, left and right contacts] in the 360-unit portrait.
 const portraitFeet={
  'vault-knight':[345,-54,80],'reef-warden':[346,-36,81],
  amberwood:[344,-61,67],glasswarden:[343,-61,72],tidewarden:[343,-61,70]
 };
 function paintPortrait(r,x,y,extra){
  if(!r.portrait?.isConnected)r.portrait=r.foe.querySelector('canvas.actor-portrait');
  const src=r.portrait;
  if(!src?.width||!src.height){delete r.foe.dataset.layered;return null}
  const g=r.g,side=min(r.base.width,r.base.height),s=side/360;
  const [sole,left,right]=portraitFeet[r.key],floor=extra.ground??y;
  shadow(g,x+(left+right)*.5*s,floor-s*2,142*s,.76,.14);
  for(const foot of [left,right])shadow(g,x+foot*s,floor,47*s,.87,.19);
  g.save();
  if(extra.flash)g.filter='brightness('+(1+extra.flash*.8)+')';
  g.drawImage(src,x-side*.5,y-sole*s,side,side);g.restore();
  if(r.foe.dataset.layered!=='yes')r.foe.dataset.layered='yes';
  return {core:[x-side*.08,y-side*.36],fist:[x-side*.35,y-side*.29],head:[x,y-side*.6]}
 }
 function monster(r,mode,t,x,y,extra={}){
  const g=r.g,art=r.creature?.art,z=r.z;
  if(!art||!r.creature.ready){
   if(!art&&portraitFeet[r.key]){
    const pose=paintPortrait(r,x,y,extra);if(pose)return pose
   }
   hide(r.foe,false);return {core:[x-r.w*.026,y-r.h*.113],fist:[x-r.w*.038,y-r.h*.118],head:[x,y-r.h*.165]}
  }
  const clip=art.clips[mode]||art.clips.idle,n=min(clip.length-1,floor(clip.length*limit(t)));
  const [page,sx,sy,ax,ay,gx,gy,cx,cy,hx,hy,sw=art.cell,sh=art.cell,ox=0,oy=0]=clip[n];
  r.shown={mode,n};
  const img=r.creature.pages[page].img,px=400*z/(art.detail?.[mode]||art.cell);
  const name=r.creature.name,groundY=extra.ground??y;
  // The first value is a sole offset. Each additional triple is a contact
  // point and radius projected from a planted foot in this Blender pose.
  const lift=limit((groundY-y)/(56*z)),feet=M.footing?.[name]?.[mode]?.[n];
  y-=(feet?.[0]||0)*z;
  const p=(px,py)=>[x+(px-ax)*z,y+(py-ay)*z];
  hide(r.foe,true);
  const [lo,hi]=stance[name]||[-73,73],center=x+(lo+hi)*z/2,span=(hi-lo)*z/2;
  const projected=castShadow(r,name,mode,n,x,groundY-56*z*lift,groundY,z);
  g.save();g.globalCompositeOperation='destination-over';
  shadow(g,center,groundY-3*z,span+(projected?38:54)*z,(projected?.52:.74)*(1-.65*lift),.153);
  if(feet&&lift<.32){
   const contact=.92*(1-lift/.32);
   for(let i=1;i<feet.length;i+=3)shadow(g,x+feet[i]*z,groundY+feet[i+1]*z,feet[i+2]*z,contact,.225)
  }
  g.restore();
  const head=p(hx,hy),core=p(cx,cy),fist=p(gx,gy);
  const ember=name==='cinder'||name==='ashguard'||name==='sunlord'||name==='oracle'||name==='prowler'||name==='raider'||name==='kiln'||name==='shell'||name==='ashroot';
  // Backlight the crown. A screen glow over the face hides the eyes and brow.
  if(r.phase>1&&!r.kill)glow(g,head[0],head[1]-17*z,75*z,r.boss?.edge||'#ff6b28',.68);
  g.save();
  if(extra.flash)g.filter='brightness('+(1+extra.flash*.8)+')';
  g.drawImage(img,sx,sy,sw,sh,x-ax*z+ox*px,y-ay*z+oy*px,sw*px,sh*px);g.restore();
  if(!r.kill)glow(g,...core,(name==='brass'?15:21)*z,r.down?'#ffe2a2':r.boss?.tone||(ember?'#ffb13f':name==='obsidian'?'#ce8aff':'#42ffe8'),name==='brass'?.2:ember?.35:.54);
  if(r.phase>1&&!r.kill){
   if(!still())for(let j=0;j<8;j++){
    const u=(r.time/1270+j*.23)%1;glow(g,x+z*117*sin(j*17+u*.53),y-u*z*248,5,r.boss?.tone||'#ffbb50',sin(pi*u))
   }
  }
  if(r.down&&!r.kill){
   ring(g,...core,31*z,31*z,'#ffe58dad',2);
   if(!still())for(let j=0;j<3;j++){
    const a=j*tau/3+r.time/435;glow(g,head[0]+cos(a)*36,head[1]-70+sin(a)*9,9,'#ffd754')
   }
  }
  return {head,core,fist}
 }
 // Root curves are also consumed by driving.py. Each contact remains on
 // the receiver as the leading foot changes. Take the same stance at the
 // start and end, including when two short creatures' steps are needed.
 function crossing(r,d,back,t){
  const step=d.route,clip=back?'withdraw':'rush',track=(r.creature.art.gait||M.drives)[clip];
  const total=step.walk,beat=limit(t)*total,lap=min(total-1,floor(beat));
  const u=beat-lap,last=track.x.length-1,sample=u*last;
  const i=min(last-1,floor(sample)),f=sample-i;
  const fraction=(lap+mix(track.x[i],track.x[i+1],f))/total;
  const height=mix(track.flight[i],track.flight[i+1],f);
  const reach=step.cover*step.dist/total;
  const arc=min((back?48:26)*r.z,reach*(back?.157:.091))*step.spring;
  let contact=back?(sample>=12?1:0):sample>=15?2:sample>=8?1:0;
  if(r.creature.art.gait){
   const contacts=track.stamps||(back?[4,8,13]:[4,8,11,16,19]);
   contact=contacts.filter(j=>sample>=j).length
  }
  return {mode:clip,frame:(sample+.5)/(last+1),air:height*arc,
    path:step.cover*(back?1-fraction:fraction),stamp:contact?clip+lap+'/'+contact:null,
    heel:r.creature.art.gait?(contact%2===1?1:-1):back||contact===2?1:-1}
 }
 function enemyFrame(r,idle,entry){
  let x=r.base.x,y=r.floor,key='idle',f=idle,flash=0;
  let shadeY=r.floor;
  const phaseTime=r.time-r.phaseAt;
  const shifting=!!(r.boss&&!still()&&phaseTime>=238&&phaseTime<1180);
  if(r.kill){
   key=r.fold?'collapse':'defeat';
   const elapsed=r.time-r.defeatAt,duration=r.boss?1320:590;
   // Keep the contact image during the final hit stop. Keep the normal
   // victory duration, including the boss's last environmental effect.
   f=still()?1:range(r.fold?(r.stop||0):0,duration,elapsed);
   if(r.fold&&!still())flash=.36*(1-range(0,129,elapsed))
  }
  else if(r.duel){
   const d=r.duel,p=d.p,w=d.windows;
   const signal=HeartCues.sample(d),{until,launch,punch,load:windup}=signal;
   const lift=windup;
   key=signal.clip;
   f=signal.f;
   const follow=r.time-d.hitAt;
   if(!still()){
    const step=d.route,travel=p*d.duration;
    const close=step.run?limit(travel/step.run):1;
    let path=0,air=0,pace=null;
    if(d.special&&r.creature?.art.clips.summon){
     key='summon';f=signal.early?mix(d.channelStart,.68,windup):.68+.32*launch
    }
    if(d.melee){
     if(step.walk){
      if(close<1){
       if(step.drive)pace=crossing(r,d,false,close);
       else{key='stride';f=step.walk*close%1;path=step.cover*close}
      }else path=step.cover+(1-step.cover)*(.21*launch+.79*ease(.14,1,launch));
     }else if(r.family==='wolf'){
      path=ease(.11,.992,launch);
      air=sin(pi*path)*r.h*(d.alt?.121:.081)
     }else if(r.family==='imp'){
      const fake=sin(pi*range(.015,.38,launch));
      path=.089*fake+ease(.35,.997,launch);
      air=11*fake+36*sin(pi*range(.35,1,launch))
     }else if(r.family==='drake'){
      path=ease(.09,.996,launch);
      air=r.h*(d.warning?.kind==='sweep'?.132:.085)*sin(pi*path)
     }else path=smooth(launch)
    }else if(r.family==='drake')air=r.h*.072*sin(pi*p);
    if(d.recovered&&r.time>=d.recoverAt){
     const retreat=range(0,d.returnMs,r.time-d.recoverAt);
     const plant=step.walk?.3:1;
     // A released spell may already be back at rest. Advancing the
     // melee recovery from there would replay an unearned strike.
     key=d.calm?'idle':'recover';f=d.calm?0:range(0,plant,retreat);
     if(step.walk&&retreat>=plant){
      const walk=range(plant,1,retreat);
      if(step.drive)pace=crossing(r,d,true,walk);
      else{key='stride';f=(1-walk)*step.walk%1;path=step.cover*(1-walk)}
     }else if(step.walk)path=mix(1,step.cover,smooth(f));
     else if(d.melee){
      path=1-ease(.04,.96,retreat);
      air=sin(pi*path)*min(68,step.dist*.148)
     }
    }
    if(pace){
     key=pace.mode;f=pace.frame;path=pace.path;air=pace.air
    }
    // Keep floor projection independent of takeoff height on both legs of the trip.
    x-=(step.dist+followThrough(d))*path;
    shadeY=mix(r.floor,step.floor,path);
    y=shadeY-air;
    if(pace?.stamp&&d.lastFoot!==pace.stamp){
     d.lastFoot=pace.stamp;
     const feet=stance[r.creature.name],edge=feet?.[pace.heel>0?1:0]||0;
     r.scenery?.kick(x+edge*r.z*.58,shadeY,step.spring<1?.69:.48,r.time)
    }
    if(d.hitAt!=null&&d.grade==='perfect'){
     flash=1-range(0,160,follow);x+=26*ease(58,185,follow)*(1-ease(245,500,follow));
     // Keep the end of the actual strike for the impact measurement and
     // never jump back into the strike between recoil and retreat.
     if(follow>=47&&(!d.recovered||r.time<d.recoverAt||key==='recover')){
      key=d.calm?'recoil':'deflect';f=range(47,329,follow)
     }
    }
   }else f=signal.early?(lift>.3?1:0):p<1?.45:1;
   const pose=monster(r,key,f,x,y,{flash,ground:shadeY});
   if(d.melee&&(r.creature?.ready||r.portrait)&&!d.recovered&&!still()){
    const hand=ease(.4,.996,launch);
    d.touch=[pose.fist[0]-d.route.rim*hand,pose.fist[1]+d.route.height*hand];
    if(r.creature?.name==='ashroot')scatter(r,d,pose,shadeY,until);
    if(r.creature?.name==='burrow'&&d.alt){
     // An uppercut starts with a small scrape, then kicks a fan of powder
     // in front of the planted foot. Do this only once on each strike.
     if(!d.scrape&&signal.load>.948){
      r.scenery?.kick(pose.fist[0],shadeY,.45,r.time,'dig');d.scrape=true
     }
     if(!d.throwing&&launch>.01){
      r.scenery?.kick(pose.fist[0],shadeY,1.07,r.time,'dig');d.throwing=true
     }
    }
   }
   if(!d.recovered||r.time<d.recoverAt){
    const c=until<=w.parry?'#ffdb68':until<=w.dodge?'#67f3ff':'#ffb253';
    if(r.creature?.ready){
     const focus=d.melee||r.family==='drake'||r.key==='tideglass'||r.creature.name==='hexer'||r.creature.name==='scribe'?pose.fist:pose.core;
     if(!still()&&p<1)bodyCue(r,d,focus,signal,c);
     if(!d.melee&&!still()){
      if(r.boss)HeartRituals.cast(r,d,pose,launch,lift);
      else spell(r,d,pose,launch,lift)
     }
    }else if(!still())genericTell(r,d,launch,lift,c);
    if(r.boss&&!still()&&d.hitAt!=null)HeartRituals.resolve(r,d,follow);
    if(p>=1&&!still()&&d.melee&&d.hitAt!=null&&(d.homes.length>1||d.warning?.behavior?.heavy)){
     for(const victim of d.homes)wave(r.g,victim.x+41,victim.y+4,follow/470,'#ffba53',.61)
    }
   }
   return pose
  }
  else if(r.down){
   const age=r.time-r.breakAt;
   key=age<400?'stagger':'fallen';f=still()?1:age<400?age/400:idle;
   const j=r.job;
   if(j?.cast.combo&&age>=400&&!still()){
    // Settle the breathing cycle onto the keyed crouch before contact.
    // Both the rise and the collapse begin with this same frame.
    const remaining=j.started-r.time-j.first;
    if(remaining<395){
     j.breath??=idle>.5?idle-1:idle;
     f=(1+j.breath*ease(72,395,remaining))%1
    }
   }
   if(age<400&&!still())dust(r.g,x,y,age/490,126)
  }
  else if(entry!=null){
   key='entry';f=entry;
   if(r.boss){
    const shape=r.boss.shape,remaining=1-ease(0,.48,entry);
    if(shape==='wave'||shape==='spark'){
     x+=r.w*.072*remaining;y-=r.h*(shape==='wave'?.078:.17)*remaining
    }else if((shape==='crystal'||shape==='flame'||r.boss.moves)&&r.creature?.art.clips.stride&&entry<.32){
     key='stride';f=range(0,.32,entry);x+=r.z*r.creature.art.step*(1-f)
    }else if(shape==='crystal'||shape==='flame'||r.boss.moves)f=range(.32,1,entry)
   }else x+=r.w*.092*(1-ease(0,.64,f));
   if(f>.1&&f<.92)dust(r.g,x,y,range(.1,.92,f),134)
  }else if(r.finishAt!=null&&r.time-r.finishAt<r.finishHold+352&&!still()){
   // A team finisher hits a kneeling opponent. Keep it there through
   // contact, then play the rise once, instead of popping upright to recoil.
   const elapsed=r.time-r.finishAt;
   key=elapsed<r.finishHold?'fallen':'rise';f=key==='fallen'?r.finishPose:range(r.finishHold,r.finishHold+352,elapsed);
   flash=.36*(1-range(0,129,elapsed))
  }else if(shifting){
   key=r.creature?.art.clips.shift?'shift':'entry';f=range(238,1180,phaseTime)
  }
  else if(r.hitAt!=null&&r.time-r.hitAt<480&&!still()){
   const age=r.time-r.hitAt;key='recoil';f=range(r.stop||48,462,age);
   const k=ease(0,.24,f)*(1-ease(.26,.97,f));x+=k*(r.punch||25);flash=.38*(1-range(0,112,age))
  }else if(r.riseAt!=null&&r.time-r.riseAt<330){key='rise';f=limit((r.time-r.riseAt)/325)}
  else if(r.boss&&r.primed&&r.creature?.art.clips.summon){
   key='summon';f=still()?.65:.67*ease(0,723,r.time-r.chargeAt)+.06*sin((r.time-r.chargeAt)*.006)
  }
  const out=monster(r,key,f,x,y,{flash,ground:shadeY});
  if(r.boss&&!still()){
   const mode=r.kill?'defeat':shifting?'shift':key,progress=mode==='shift'?range(238,1180,phaseTime):f;
   HeartRituals.stance(r,out,mode,progress,x,shadeY)
  }
  if(entry!=null&&entry>.32&&!r.boss){
   if(/warden$|keeper$|guardian$|imp$|night$/.test(r.creature?.name||''))dust(r.g,out.head[0],out.head[1],range(.32,.99,entry),161,true);
   else if(r.creature?.ready){
    r.g.save();r.g.globalAlpha=.54;
    sparks(r.g,...out.core,range(.32,.99,entry),r.family==='drake'?'#81eaff':r.family==='spirit'?'#abacf8':'#ffd687',16,.97);
    r.g.restore()
   }
   if(entry<.76){
    const howl=range(.32,.76,entry);r.g.save();r.g.globalAlpha=1-howl;
    ring(r.g,...out.head,32+howl*104,27+howl*73,'#fff3c3',3);r.g.restore()
   }
  }
  if(!r.boss&&!still()&&r.phaseAt!=null)dust(r.g,x,y,(r.time-r.phaseAt)/1080,146,true);
  return out
 }
 // Throw leaves from the canopy when the staff turns. Use the defense
 // clock through contact, so a paused lesson keeps the crossing frozen.
 function scatter(r,d,pose,ground,until){
  const time=d.hitAt==null?-until:r.time-d.hitAt;
  if(time< -d.windows.dodge*.85||time>610)return;
  const g=r.g,z=r.z;
  d.crown??={x:pose.head[0]/r.w,y:pose.head[1]/r.h};
  const count=d.warning?.behavior?.heavy?10:6;
  for(let i=0;i<count;i++){
   const start=-d.windows.dodge*(.85-.073*i);
   const side=i%2?1:-1,way=d.alt?-1:1;
   const age=(time-start)/1000;
   if(age<=0)continue;
   const v=age/(.62+.035*(i%5));
   if(v>=1)continue;
   const spread=2.68*i;
   const x=d.crown.x*r.w+z*(side*(39+12*(i%3))+(.5+sin(spread))*62*v+15*sin(spread+11*v));
   const y0=d.crown.y*r.h-z*(23+13*cos(spread));
   const y=mix(y0,ground-5,v*v)-z*((i%3)*13+14*way)*sin(pi*v);
   g.save();g.globalAlpha*=.94*ease(0,.13,v)*(1-ease(.67,1,v));
   g.translate(x,y);g.rotate(way*v*8+spread);g.scale(z*1.21,z*(.25+abs(cos(v*9+spread))));
   g.beginPath();g.moveTo(-8,0);g.lineTo(-4,-3);g.lineTo(-4,-6);g.lineTo(1,-3);
   g.lineTo(9,0);g.lineTo(1,4);g.lineTo(-4,6);g.lineTo(-4,3);g.closePath();
   g.fillStyle=['#cb422d','#ffb937','#f88326'][i%3];g.fill();
   g.lineWidth=.76;g.strokeStyle='#75271b';g.stroke();
   line(g,[[-9,0],[5,0]],'#ffe296',.87);g.restore()
  }
 }
 function bodyCue(r,d,[x,y],a,c){
  const g=r.g,z=min(1.12,r.h/680),power=ease(.12,.8,a.load);
  if(power<=0)return;
  const last=a.cue==='parry',away=a.cue==='dodge';
  // Two closing crescents, then four diamond tips. Shape conveys the timing without color.
  const radius=z*(last?22-12*a.punch:away?37-15*(1-a.until/d.windows.dodge):44-8*a.load);
  glow(g,x,y,z*(last?37:29),c,power*(last?.74:.45));
  g.save();g.translate(x,y);g.globalAlpha=.95*power;g.lineCap='round';
  if(!last){
   g.beginPath();
   for(const side of [0,pi]){g.moveTo(cos(side-.77)*radius,sin(side-.77)*radius);g.arc(0,0,radius,side-.77,side+.77)}
   g.lineWidth=away?6:4;g.strokeStyle='#172332bc';g.stroke();g.strokeStyle=c;g.lineWidth=away?3.3:1.8;g.stroke()
  }
  if(last||away){
   for(let i=0;i<(last?4:2);i++){
    g.beginPath();g.moveTo(radius,0);g.lineTo(radius+9,-4);g.lineTo(radius+6,0);g.lineTo(radius+9,4);g.closePath();
    g.lineWidth=2;g.strokeStyle='#1b2330';g.stroke();g.fillStyle=c;g.fill();g.rotate(last?pi/2:pi)
   }
  }
  g.restore()
 }
 // The bud is part of the wand until it leaves the tip. Compute release
 // from the keyed pose even when a slow device skips that frame or resizes.
 function seed(r,d,pose,u,lift){
  const g=r.g,name=r.creature.name,heavy=d.warning?.behavior?.heavy;
  const [x,y]=pose.fist,ink=heavy?'#ffdf89':'#6bf8ce',open=range(.32,1,u);
  const charge=ease(.1,.92,lift)*(1-ease(.32,.62,u));
  if(charge>0){
   const a=3.4*d.p;
   g.save();g.globalAlpha*=charge;
   glow(g,x,y,23,ink,.72);
   for(let k=0;k<5;k++){
    const b=a+k*tau/5,s=6+7*charge;
    oval(g,x+cos(b)*s,y+sin(b)*s,2.1,2.1,k%2?'#ffd487':ink)
   }
   g.restore()
  }
  if(!open)return;
  const f=HeartCues.sample({...d,p:1-.68*d.windows.dodge/d.duration}).f;
  const k=d.cue.strike,clip=r.creature.art.clips[k],n=floor(f*clip.length);
  const [,,,ax,ay,px,py]=clip[n],foot=M.footing[name][k][n][0];
  const sx=r.base.x+(px-ax)*r.z,sy=r.floor+(py-ay-foot)*r.z;
  for(const [j,h] of d.homes.entries()){
   const [tx,ty]=d.spots?.[j]||[h.x+40,h.y-65];
   const arch=d.alt?-18:heavy?72:41;
   const at=v=>[mix(sx,tx,v),mix(sy,ty,v)-sin(pi*v)*arch];
   const [cx,cy]=at(open);
   const radius=heavy?11:8;
   for(let b=0;b<9;b++){
    const v=open-(b+1)*.023;
    if(v<=0)break;
    const [qx,qy]=at(v),theta=14*v+2*b,alpha=1-b*.102;
    const off=(b+2)*1.72*sin(theta);
    g.save();g.globalAlpha*=alpha;
    glow(g,qx,qy,14,ink,.55);
    oval(g,qx,qy+off,2.4*alpha+1,2.4*alpha+1,b%2?ink:'#ffe69c');
    g.restore()
   }
   glow(g,cx,cy,3.6*radius,ink,.85);
   oval(g,cx,cy,radius+1,radius+1,'#184249');
   oval(g,cx,cy,radius,radius,ink);
   oval(g,cx-radius*.28,cy-radius*.21,radius*.55,radius*.55,'#fffde2');
   if(heavy)ring(g,cx,cy,radius+5,radius+5,'#ffebb7',1.7)
  }
 }
 // The Oathkeeper draws with a broad nib. A thick downstroke and thin
 // ascending edge share the same collision time. Re-read the release frame
 // from the atlas so resizing or skipping a frame cannot detach the ink.
 function flourish(r,d,pose,u,lift){
  const g=r.g,[x,y]=pose.fist,heavy=!!d.warning?.behavior?.heavy;
  const edge=heavy?'#ffcc62':'#74efff',paper=heavy?'#fff8b1':'#e7ffff';
  const radiance=ease(.18,.98,lift)*(1-ease(.2,.45,u));
  const head=range(.32,1,u);
  if(radiance>0){
   g.save();g.globalAlpha*=radiance;
   const v=4+d.p*8;
   glow(g,x,y,27,edge,.73);
   line(g,[[x,y-v],[x+v*.57,y],[x,y+v],[x-v*.57,y],[x,y-v]],paper,1.65);
   g.restore()
  }
  if(!head)return;
  const f=HeartCues.sample({...d,p:1-.68*d.windows.dodge/d.duration}).f;
  const k=d.cue.strike,clip=r.creature.art.clips[k],n=floor(f*clip.length);
  const [,,,ax,ay,px,py]=clip[n],foot=M.footing.scribe[k][n][0];
  const sx=r.base.x+(px-ax)*r.z,sy=r.floor+(py-ay-foot)*r.z;
  const fade=d.hitAt==null?1:1-ease(0,145,r.time-d.hitAt);
  if(!fade)return;
  for(const [j,h] of d.homes.entries()){
   const [tx,ty]=d.spots?.[j]||[h.x+40,h.y-65];
   const arch=d.alt?-21:heavy?59:35;
   const at=t=>[mix(sx,tx,t),mix(sy,ty,t)-sin(pi*t)*(arch+13*sin(t*tau*1.55))];
   const [xx,yy]=at(head);
   g.save();g.globalAlpha*=fade;
   // Outline the entire stroke first. Touching segments must form one wet
   // stroke with a broad downstroke and a fine tail, even when paused.
   for(let pass=0;pass<2;pass++)for(let b=19;b>=0;b--){
    const t=head-b*.02;
    if(t<=0)break;
    const a=(20-b)/20,from=at(Math.max(0,t-.021)),to=at(t);
    const w=(heavy?10:7)*a*(.66+.35*cos(t*tau*2.1));
    line(g,[from,to],pass?edge:'#22123e',pass?w:w+2.75*a);
    if(pass&&b%3===2){
     const dy=(b%2?1:-1)*(10+5*sin(b*8));
     oval(g,to[0],to[1]+dy,1+1.8*a,1+a,paper)
    }
   }
   glow(g,xx,yy,26,edge,.79);
   const turn=at(Math.max(0,head-.024));
   g.translate(xx,yy);g.rotate(Math.atan2(yy-turn[1],xx-turn[0]));
   const shape=[[-11,0],[-3,6],[12,0],[-3,-6],[-11,0]];
   line(g,shape,'#311947',5);line(g,shape,paper,2.5);line(g,[[0,0],[11,0]],edge,1.6);
   g.restore()
  }
 }
 function spell(r,d,pose,u,lift){
  if(r.creature?.name==='scribe')return flourish(r,d,pose,u,lift);
  if(r.creature?.name==='hexer')return seed(r,d,pose,u,lift);
  const g=r.g,fire=r.family==='drake';
  const tone=r.creature?.name;
  const c=tone==='oracle'||tone==='kiln'||tone==='shell'?'#ff8b31':tone==='prism'?'#bba8ff':tone==='brass'||tone==='smuggler'?'#54f7d1':tone==='prowler'?'#ffbd39':
    fire||r.key==='tideglass'||r.key==='glasswarden'||r.key==='reef-warden'?'#54c8ff':
    r.key==='tidewarden'||r.key==='amberwood'||r.key==='vault-knight'?'#ffbf45':
    r.family==='spirit'||r.family==='tree'?'#bf7dff':'#a5ff98';
  const from=fire||r.key==='tideglass'?pose.fist:pose.core;
  const rad=13+lift*(37-18*u);
  glow(g,...from,rad*1.67,c,lift);
  if(lift>.3&&u<.66){
   ring(g,...from,rad,rad,c);
   for(let i=0;i<6;i++){
    const theta=i*tau/6+d.p*7;
    glow(g,from[0]+cos(theta)*rad,from[1]+sin(theta)*rad,10,c)
   }
  }
  for(const [index,h] of d.homes.entries()){
   const target=d.spots?.[index]||[h.x+40,h.y-65];
   if(fire){
    // Keep the trails legible when several targets line up behind one another.
    g.save();g.globalAlpha*=d.homes.length>2?.42:.65;
    for(let i=0;i<5;i++){
     const x=range(.13+i*.079,1+i*.082,u);
     if(x>0&&x<1)arrow(g,from,target,x,(i%2?-1:1)*(12+i*10),c,true)
    }
    g.restore()
   }else if(u>.26){
    // A back-line target steps downstage, so the bolt skims the clear
    // strip of floor in front of the party instead of crossing faces.
    const bend=d.route.clearShot&&closeRanks(r)?-min(90,r.h*.127):48;
    arrow(g,from,target,range(.26,1,u),bend,c,true)
   }
  }
 }
 function genericTell(r,d,u,lift,c){
  const g=r.g,x=r.base.x,y=r.floor-r.h*.155;
  if(r.family==='spirit'||!d.melee||r.family==='drake'){
   const center=[x-48,y-25],t=d.homes[0]||r.base;
   if(u<.8){
    const radius=17+lift*36;
    g.save();g.globalAlpha=lift*(1-u);ring(g,...center,radius,radius,c);glow(g,...center,radius,'#9980ff');
    for(let j=0;j<5;j++){const a=pi*2*j/5+lift*3;glow(g,center[0]+cos(a)*radius,center[1]+sin(a)*radius,12,c)}g.restore()
   }
   if(r.family==='drake'&&u>.24)for(let j=-3;j<=3;j++)arrow(g,center,[t.x,t.y-55+j*10],range(.24,1,u),j*9,'#ff8d35',true);
  }else if(u>.22){
   const t=d.homes[0],fade=range(.22,1,u);
   g.save();g.globalAlpha=sin(pi*fade);
   for(let j=-1;j<=1;j++){
    const px=mix(x-40,t.x+43,fade)+j*7;
    line(g,[[px+83,y+j*11-19],[px+22,y+j*8],[px,y+j*8+31]],c,2.7)
   }g.restore()
  }
 }
 function tellMove(actor,amount,approach,depth){
  const r=run;if(!r||r.foe!==actor||!r.duel||still())return false;
  let t=amount,y=0,x=0;
  if(r.family==='wolf'){
   const leap=ease(.19,.99,t);
   y=18*sin(pi*range(0,.26,t))-r.h*.126*sin(pi*leap);x=approach*leap
  }else if(r.family==='imp'){
   const feint=sin(pi*range(.02,.48,t));
   x=approach*(.18*feint+ease(.52,1,t));y=-28*feint-29*sin(pi*range(.52,1,t))
  }else if(r.family==='knight'){
   const shift=.22*ease(0,.44,t)+.78*ease(.53,.99,t);
   x=approach*shift;y=(r.duel.alt?-23:14)*sin(pi*t)
  }else if(r.family==='drake'){x=approach*smooth(t);y=-r.h*.164*sin(pi*t)}
  else return false;
  actor.style.translate=x+'px '+(depth*.59*t+y)+'px';return true
 }

 function telegraph({defenders,renderer,alternate,tell,melee,valid,warning}){
  const r=run;if(!r||!tell?.duration||r.foe!==renderer.el||!r.base)return null;
  r.intro=false;ground(r);
  const ids=defenders.map(d=>r.actors.findIndex(a=>a&&a.el===d.el)).filter(i=>i>=0);
  if(!ids.length)return null;
  const d={p:0,start:r.time,duration:tell.duration,commit:tell.commit,melee,alt:alternate,training:tell.training,
   hitAt:null,step:null,windows:tell.windows||{block:1100,dodge:730,parry:400},
   warning,ids,homes:ids.map(i=>({...r.actors[i].home}))};
  d.cue=HeartCues.resolve(r.creature?.name,alternate,melee);
  d.special=!!(r.boss&&!melee&&(warning?.kind==='eruption'||(r.boss.moves&&warning?.behavior?.heavy)));
  if(d.special){
   const art=r.creature?.art;
   d.calm=art?.release==='idle';
   d.channelStart=art?.clips.summon&&r.shown?.mode==='summon'?
    min(.68,(r.shown.n+.5)/art.clips.summon.length):0;
   d.cue.label={leaf:'Roots gather',spark:'Wings unfold',thorn:'Thorns coil',wave:'Tide rises',flame:'Furnace flares',crystal:'Prism glows',
    root:'Branches rise',honey:'Jaws flare',clock:'Blades fold',lamp:'Lantern swings'}[r.boss.shape]||d.cue.label
  }
  d.front=d.homes.reduce((best,h,n,homes)=>h.x>homes[best].x?n:best,0);
  d.origins=d.homes.map(h=>({...h}));
  if(melee)primeDrive(r);
  route(r,d);
  r.duel=d;r.dirty=true;r.arena.dataset.shot='guard';
  if(!r.job)trim(r,true);
  if(d.route.cycles){
   // Begin loading only after the fighter has been selected. A late sheet
   // must never block the defense clock or interrupt an ongoing step.
   void load(r,ids[0],'run2');if(group.brake!==group.run2)void load(r,ids[0],'brake')
  }
  if(d.route.swap)for(let n=0;n<ids[d.front];n++)void load(r,n,'retreat');
  for(const i of ids){
   if(!still())void load(r,i,'advance');
   void load(r,i,'dodge');
   if(group.parry!==group.dodge)void load(r,i,'parry')
  }
  supporters(r,ids);prune();
  return {
   get projectile(){return !!(r.creature?.ready&&!melee&&!still())},
   get contactVfx(){return !still()&&!!(r.creature?.ready||r.portrait)&&ids.every(i=>r.actors[i].book.stance)},
   progress(p){
    if(r!==run||d!==r.duel||!valid())return;
    d.p=p;
    const a=HeartCues.sample(d);
    if(d.mark!==a.cue){d.mark=a.cue;r.dirty=true}
    const phase=a.cue==='dodge'||a.cue==='parry'?'release':a.cue;
    if(r.arena.dataset.foePhase!==phase)r.arena.dataset.foePhase=phase
   },
   choose(step){d.step=step;d.chosen=d.p;d.grade=step.grade},
   impact(step){
    if(r!==run||r.duel!==d||d.hitAt!=null)return;d.p=1;d.hitAt=r.time;d.grade=step.grade;
    if(!d.step)d.step=step;r.dirty=true;
    if(!still())for(const h of d.homes){
     const perfect=step.grade==='perfect';
     const n=perfect?1.19:d.warning?.behavior?.heavy||d.warning?.kind==='eruption'?1:.72;
     r.scenery?.kick(h.x+(step.action==='dodge'?-38:39),h.y,n,r.time,perfect?'parry':'hit')
    }
     r.events.push({kind:step.action,grade:step.grade,at:r.time,p:d.p,melee:d.melee,alternate:d.alt,cue:d.cue.label,kindOfBlow:d.warning?.kind});
    if(r.events.length>40)r.events.shift();
    draw(r)
   },
   recover(){
    // Finish all the weight transfer before changing to the retreat cycle.
    // A busy browser can advance wall time faster than the rendered pose clock.
    const settle=d.grade==='perfect'?420:347;
    d.recovered=true;
    d.recoverAt=max(r.time,d.hitAt+settle);
    if(still()||!r.creature?.ready&&!r.portrait)return;
    return new Promise(resolve=>{
     const tick=()=>r!==run||d!==r.duel||!valid()||still()||r.time-d.recoverAt>=d.returnMs?resolve():requestAnimationFrame(tick);
     tick()
    })
   },
   finish(){
    if(r===run&&r.duel===d){alignCards(r,null);r.duel=null;r.dirty=true;delete r.arena.dataset.foePhase;delete r.arena.dataset.shot;
      if(r.primed)r.chargeAt=r.time;
      requestAnimationFrame(()=>{if(r===run&&!r.duel&&!r.job){ground(r);trim(r)}})}
   }
  }
 }
 // Match the ward to the wrist and collar on this character's catch key.
 function wardLine(r,i){
  const reach=M?.edges?.guards?.[r.actors[i]?.id];
  if(!reach)return [48,65];
  const s=unit(r,i)||1;
  return [max(48,reach[0]*s),reach[1]*s]
 }
 // Reach the unguarded silhouette without overshooting a raised defense.
 function interception(r,d){
  const actor=r.actors[d.ids[d.front]],src=M.edges;
  const shapes=src?.weapons?.[r.creature?.name],ch=src?.heroes?.[actor?.id];
  if(!d.melee||!shapes||!ch)return {rim:0,extra:0,height:0,barrier:48};
  const profile=shapes[d.cue.strike]||shapes.slam;
  const {point,drop,rows}=profile,z=r.z,s=unit(r,actor.i);
  const rim=-(point[0]+4)*z,depth=48+rim;
  const [barrier]=wardLine(r,actor.i);
  let gap=Infinity;
  // An outer row on a helmet or the lower bow limb can be well clear
  // of the arm itself. Only compare rows in the weapon's actual path.
  for(let j=0;j<rows.length;j++){
   if(rows[j]==null)continue;
   const origin=round((drop+src.range-j)*z/s);
   const side=ch[origin];
   if(side!=null)gap=min(gap,depth+rows[j]*z-side*s)
  }
  const extra=barrier-48+(Number.isFinite(gap)?min(39,max(0,gap+3)):0);
  return {rim,extra,height:point[1]*z,barrier}
 }
 // A guard arrests the final part of the swing on the frame of input.
 // Evading lets the attack pass through the original, now empty position.
 function followThrough(d){
  const saved=d.step&&d.grade!=='miss'&&d.step.action!=='dodge';
  const at=saved?min(d.p,d.chosen??d.p):d.p;
  const until=d.duration*(1-at);
  return d.route.extra*ease(min(165,.38*d.windows.parry),0,until)
 }
 // Split the approach between the selected guard and the attacker.
 function route(r,d){
  const start=d.origins[d.front];
  // The person being aimed at steps out in front of the line. A single bolt
  // would otherwise cut through the other heroes on its way to the target.
  // Group attacks and summoned boss hazards remain in their assigned lanes.
  const close=closeRanks(r),lead=close?0:3;
  const clearShot=!d.melee&&d.ids.length===1&&!d.special&&!r.boss&&d.ids[0]!==lead;
  const ready=(d.melee||clearShot)&&!still()&&(r.creature||r.portrait);
  const planted=!!r.creature?.art.gait;
  // Meet beyond the last supporting hero. If the fourth hero is the target
  // the vacated position becomes part of the duel. Let a long reach reduce
  // the advance, without sending a large enemy into the supporting line.
  const active=d.ids[d.front],wide=r.w>=1000;
  const front=close?r.actors[0].home.x:0;
  // For a melee hit on a rear hero, the fighters in front each give
  // up one spot. The target meets the swing inside the party footprint.
  const swap=!!(ready&&close&&d.melee&&active>0);
  const corridor=close?clearShot?start.x+.019*r.w:front+(swap?-.028:.027)*r.w:
    r.w*(active===3?.486:.538);
  const advance=ready?wide?max(0,corridor-start.x):
    min(r.w*(planted?.308:.265),r.w*(planted?.068:.032)+max(0,r.w*.405-start.x)):0;
  const dy=ready?close&&active===0?min(34,r.h*.043):swap?min(66,r.h*.091):min(83,r.h*.119):0;
  const last=r.creature?.art.clips[d.cue.strike]?.at(-1);
  const {rim,extra,height,barrier}=interception(r,d);
  const reach=r.portrait?min(r.base.width,r.base.height)*.35+48:
    (last?last[3]-last[5]:r.creature?.reach||120)*r.z+barrier+rim;
  // Shorten the foremost hero's approach when a long weapon already
  // covers the near lane. Leave room for the raised ward.
  const slack=max(0,r.base.x-start.x-reach);
  const dx=min(advance,close&&active===0?slack*.48:slack);
  const dist=ready&&d.melee?max(0,r.base.x-start.x-dx-reach):0;
  const art=r.creature?.art;
  // Pick the movement once per swing, even on resize or a late decode.
  const drive=d.route?.drive??!!(art?.clips.rush&&art.clips.withdraw&&M.drives&&r.creature.travel!==false);
  const stride=(drive?art.bound:art?.step||120)*r.z;
  const spring=drive?art.spring:1;
  // The athlete covers most of the gap in one two-step effort. Leave a
  // little room to extend the last blow, independently of weapon length.
  const walk=art?.clips.stride?min(2,max(0,round((dist-(drive?49:78)*r.z)/stride))):0;
  const lastStep=min(98*r.z,max(25*r.z,dist-walk*stride));
  const cover=walk?(drive?planted?min(limit(1-27*r.z/dist),walk*stride/dist):limit(1-lastStep/dist):min(.95,walk*stride/dist)):0;
  const run=walk?min((d.duration-d.windows.block)*(drive?planted?.724:.665:.62),
    drive?planted?614+267*(walk-1):min(896,245+walk*302+58/spring):116+walk*235):0;
  const size=unit(r,active)||1.27;
  const steps=max(1,min(3,round(hypot(dx,dy)/(size*131))));
  const chase=wide&&d.ids.length===1&&dx>size*177;
  const cycles=chase?max(1,min(2,round((dx/size-13)/216))):0;
  const span=chase?min(d.duration-d.windows.block-72,247+max(324*cycles,dx*.918)):
   close&&steps===1?min(368,220+hypot(dx,dy)*.87):steps*239+136;
  d.route={dx,dy,dist,steps,span,cycles,walk,run,cover,drive,spring,rim,extra,height,barrier,floor:start.y+dy,clearShot,swap};
  const natural=max(steps*302,min(780,321+dist*.77+dx*.27));
  d.returnMs=ready?drive&&walk?max(natural,planted?501+walk*243:395+walk*218):natural:190
 }
 // Advance and retreat clips are short bounds. Match the supporting boot for
 // takeoff and landing. Most horizontal travel happens between those two poses.
 function bound(t,cycles,distance,s){
  const v=(t>=1-1e-7?1:limit(t))*cycles,n=min(cycles-1,floor(v)),f=v-n;
  const plant=min(.17,7*s*cycles/max(distance,1));
  const p=f<.222?plant*f/.222:f>.778?1-plant*(1-f)/.222:
    mix(plant,1-plant,smooth((f-.222)/.556));
  const height=min(18,distance/cycles*.077)*sin(pi*range(.21,.79,f));
  return {f,height,at:(n+p)/cycles,cycle:n}
 }
 // Keep the target badge below the other three as it crosses them.
 // Roster indices, turn order and tap targets remain on the same heroes.
 function alignCards(r,d){
  const party=$('party');
  if(!party)return;
  if(!d?.route.swap||still()){
   if(party.dataset.guardSlot){
    delete party.dataset.guardSlot;
    party.style.removeProperty('--guard-slide');party.style.removeProperty('--guard-lead')
   }
   return
  }
  const slot=String(d.ids[d.front]),cross=ease(.26,.84,d.cross||0);
  if(party.dataset.guardSlot!==slot)party.dataset.guardSlot=slot;
  if(d.cardAt===cross)return;
  d.cardAt=cross;
  const pitch=r.actors[1].home.x-r.actors[0].home.x;
  party.style.setProperty('--guard-slide',(pitch*cross).toFixed(2)+'px');
  party.style.setProperty('--guard-lead',(d.route.dx*cross).toFixed(2)+'px')
 }
 function formation(r,d){
  const {dx,dy,steps}=d.route,age=r.time-d.recoverAt;
  const {span,cycles}=d.route;
  const ms=d.p*d.duration,t=d.recovered?range(0,d.returnMs,age):range(0,span,ms);
  const actor=r.actors[d.ids[d.front]],s=unit(r,actor.i??d.ids[d.front])||1;
  // Reuse the sprint's measured foot trajectory on the way to a long guard.
  // The backward return keeps the fighter's face turned to the weapon.
  let step=bound(t,steps,hypot(dx,dy),s);
  if(cycles&&!d.recovered){
   if(d.chase==null){
    if(ms<=126&&actor.book?.[group.brake]&&actor.book?.[group.run2]&&actor.model?.clips?.run2)d.chase=true;
    else if(ms>126)d.chase=false
   }
   if(d.chase){
    const runMs=span-247;
    let key,f,at,cycle=0,foot;
    if(ms<116){key='launch';f=ms/116;at=9*s*f*f/dx}
    else if(ms<116+runMs){
     const v=range(116,116+runMs,ms);
     const stride=sprint({actor,cycles,s,travel:dx,from:d.origins[0]},v);
     key='run2';f=v*cycles%1;cycle=stride.at;
     at=(stride.x-d.origins[0].x)/dx;
     if(stride.phase<.42)foot=stride.foot
    }else{
     key='brake';f=range(116+runMs,span,ms);at=1-4*s*(1-f)**2/dx
    }
    step={key,f,at:limit(at),cycle,height:0,foot}
   }
  }
  d.near=(d.melee||d.route.clearShot)&&!still()&&(r.creature?.ready||r.portrait)?d.recovered?1-step.at:step.at:0;
  if(d.near>0&&d.near<1)step.stamp=d.start+'/'+Number(!!d.recovered)+'/'+step.cycle;
  d.guardStep=d.near>0&&d.near<1?step:null;
  d.cross=d.route.swap&&d.near>0?(d.recovered?1-t:t):0;
  for(let j=0;j<d.homes.length;j++){
   const dest=d.homes[j],start=d.origins[j];
   if(d.route.swap&&j!==d.front){
    dest.x=start.x;dest.y=start.y+min(31,dy)*d.near;continue
   }
   dest.x=start.x+dx*d.near;
   // Step downstage before crossing an ally. Stop short of the timing
   // panel and arrive at the same measured intercept at the same time.
   let depth=dy*d.near;
   if(d.route.swap||d.ids.length===1&&r.w>=1000&&dx>r.w*.14&&dy>0){
    const pass=max(dy,min(r.h*.169,.97*r.h-181-start.y));
    const enter=ease(0,min(d.route.swap?.43:.81,r.w*(d.route.swap?.087:.125)/dx),d.near);
    depth=enter*mix(pass,dy,ease(.73,1,d.near))
   }
   dest.y=start.y+depth
  }
  if(!d.spots)d.spots=[];
  for(const [j,h] of d.homes.entries()){
   const [reach,lift]=wardLine(r,d.ids[j]);
   const stop=d.step&&d.grade!=='miss'&&d.step.action!=='dodge';
   const t=stop?min(d.p,d.chosen??d.p):d.p;
   const release=ease(min(165,.38*d.windows.parry),0,d.duration*(1-t));
   d.spots[j]=[h.x+mix(reach,41,release),h.y-mix(lift,65,release)]
  }
 }
 // Keep a defeated hero in the same palette and proportions. The knockback
 // carries them home on a short arc. Only the rear knee folds to the floor.
 // Loading a mid-fight save starts at rest, with no repeated hit or sound.
 function statusPose(r,a,d,now,fixed){
  const zero=r.s.hp[a.i]<=0;
  if(zero&&(!a.fall||a.fall.up!=null)){
   const k=d?.ids.indexOf(a.i)??-1,from=k>=0?d.homes[k]:a.home;
   const dx=(from.x-a.home.x)/r.w,dy=(from.y-a.home.y)/r.h;
   a.fall={at:a.alive?now:now-2000,dx,dy,span:dx||dy?min(466,248+abs(dx)*r.w*.6):0};
   if(!a.book.finish)void load(r,a.i,'down')
  }else if(!zero&&a.fall){
   a.fall.up??=now;
   if(fixed||now-a.fall.up>=540){
    a.fall=null;
    if(!d&&!r.job&&r.wonAt==null)trim(r)
   }
  }
  a.alive=!zero;
  return a.fall
 }
 function kneePose(r,a,fixed){
  const f=a.fall,stand=f.up!=null;
  const age=fixed?2000:r.time-f.at;
  const t=f.span?range(0,f.span,age):1,near=(1-t)**2;
  const x=a.home.x+f.dx*r.w*near,y=a.home.y+f.dy*r.h*near;
  const lift=sin(pi*t)*min(22,abs(f.dy)*r.h*.22);
  const progress=stand?1-ease(0,540,r.time-f.up):f.span?
    t<1?.176*t:.176+.824*range(0,542,age-f.span):range(0,756,age);
  if(!stand&&progress>=.56&&!f.landed){
   f.landed=true;
   if(!fixed&&age<1300)r.scenery?.kick(x-11,y,.5,r.time)
  }
  f.p=progress;
  const baked=a.book.finish&&a.model?.clips.down;
  // Use the hit from the already loaded stance if a late sheet is still decoding.
  actorPose(r,a,baked?'down':'hurt',baked?progress:.39,x,y-lift,{floorAt:y})
 }
 // A guard grows from the actual haft or off hand. At contact the rim
 // catches the incoming weapon, then the ward folds with the arm.
 function ward(r,a,d,home,key,f,px,py,left,recoil,parry){
  const v=point(a,key,f);
  if(!v||v.key!==key)return;
  const g=r.g,p=v.p,s=unit(r,a.i),steel=a.i<2;
  const grip=steel?[p[6]+(v.tx-p[6])*.21,p[7]+(v.ty-p[7])*.21]:[p[10],p[11]];
  const at=[px+s*grip[0],py+s*(grip[1]-1.65)];
  const toe=home===d.homes[d.front],touch=toe&&d.melee?(d.impactPoint||d.touch):d.spots?.[d.ids.indexOf(a.i)]||[home.x+41,home.y-65];
  const steady=still(),weight=steady?1:parry?ease(244,73,left):key==='brace'?1:ease(.02,.72,f);
  const alpha=weight*(1-ease(.22,.93,recoil));
  if(alpha<=.003)return;
  const size=limit((s-1.11)/.75)*.24+.87;
  const depth=parry?13:16;
  const slide=touch&&!steady?ease(127,0,left)*(1-ease(.13,.73,recoil))*
     (1-ease(62,130,hypot(touch[0]-at[0],touch[1]-at[1]))):0;
  const rim=touch?max(touch[0]-size*8,px+s*(p[16]+14)):at[0];
  const x=mix(at[0]+size*depth,rim,slide);
  const y=mix(at[1],touch?touch[1]:at[1],slide);
  const color=parry?'#ffdb75':['#7be6ff','#8fcbff','#a2ffe0','#cab3ff'][a.i];
  const bright=parry?'#fffbe4':'#e2ffff';
  const push=sin(pi*recoil);
  g.save();g.globalAlpha*=alpha;
  glow(g,x,y,(parry?21:29)*size,color,parry?.47:.34);
  g.translate(x,y);g.scale(size*(.53+.47*weight)*(1-.19*push),size*(.61+.39*weight));
  g.rotate((parry?-.26:.11)*push+(a.i===2?.19:a.i===0?-.14:0));
  g.lineWidth=1.8;g.strokeStyle=color;g.lineCap=g.lineJoin='round';
  const face=g.createLinearGradient(-13,-29,16,20);
  face.addColorStop(0,color+'30');face.addColorStop(.48,color+'12');
  face.addColorStop(.51,color+'47');face.addColorStop(.98,color+'0a');
  g.fillStyle=face;
  g.beginPath();
  if(a.i===0){
   g.moveTo(-7,-34);g.lineTo(12,-20);g.lineTo(9,12);g.lineTo(-3,33);g.lineTo(-15,10);g.lineTo(-14,-20)
  }else if(a.i===1){
   g.ellipse(-2,0,19,33,0,0,tau)
  }else if(a.i===2){
   g.moveTo(11,-33);g.bezierCurveTo(16,-8,13,14,-9,32);g.bezierCurveTo(-22,9,-19,-8,11,-33)
  }else{
   for(let k=0;k<6;k++){
    const theta=k*pi/3;
    g[k?'lineTo':'moveTo'](-sin(theta)*23,cos(theta)*35)
   }
  }
  g.closePath();g.fill();g.stroke();
  if(a.i===0){
   line(g,[[-7,-25],[6,-16],[2,13],[-3,23]],bright,1.15);
   line(g,[[-12,-8],[-4,2],[8,-9]],color,1.45)
  }else if(a.i===1){
   g.beginPath();g.ellipse(-2,0,13,26,0,0,tau);g.stroke();
   g.beginPath();g.ellipse(-1,0,6,11,0,0,tau);g.strokeStyle=bright;g.stroke();
   for(let j=0;j<6;j++){
    const t=(j+.5)*pi/3;
    g.fillStyle=bright;g.beginPath();g.arc(-2+16*sin(t),29*cos(t),1.4,0,tau);g.fill()
   }
  }else if(a.i===2){
   g.beginPath();g.moveTo(-9,26);g.quadraticCurveTo(-8,-7,10,-31);g.strokeStyle=bright;g.stroke();
   for(let i=-1;i<=1;i++)line(g,[[2-i*4,i*9+4],[9-i*2,i*9-9]],color,1.3)
  }else{
   g.beginPath();g.ellipse(0,0,15,29,0,0,tau);g.stroke();
   g.rotate(steady?0:.16+.74*push);
   line(g,[[0,-20],[9,0],[0,20],[-9,0],[0,-20]],bright,1.25);
   g.strokeStyle=color;g.beginPath();g.ellipse(0,0,3,6,0,0,tau);g.stroke()
  }
  if(parry){
   g.strokeStyle=bright;g.lineWidth=2.8;
   const sweep=steady?0:mix(-.63,.79,ease(.21,.89,f));
   g.beginPath();g.ellipse(-7,0,26,42,0,sweep-.85,sweep+.76);g.stroke()
  }
  g.restore()
 }
 function defensePose(r,a,d,home){
  const {x,y}=home;let px=x,py=y,f=0,key='idle';
  const age=d.hitAt===null?-1:r.time-d.hitAt;
  const left=(1-d.p)*d.duration,live=d.hitAt!==null,take=d.step;
  if(d.guardStep&&(d.guardStep.key||a.book.footwork)){
   const step=d.guardStep;
   if(step.key){
    if(step.foot!=null&&a.lastStep!==step.stamp){
     a.lastStep=step.stamp;r.scenery?.kick(step.foot,y,.4,r.time)
    }
    return actorPose(r,a,step.key,step.f,x,y)
   }
   if(step.f>.76&&a.lastStep!==step.stamp){
    a.lastStep=step.stamp;
    r.scenery?.kick(x+(d.recovered?-16:17),y,.44,r.time)
   }
   return actorPose(r,a,d.recovered?'retreat':'advance',step.f,x,y-step.height,{floorAt:y})
  }
  if(!take){
   const step=sin(pi*d.near);
   return step>.02?actorPose(r,a,'defend',.51*step,x,y):actorPose(r,a,'idle',(r.time/1800+.13*a.i)%1,x,y)
  }
  const failed=take.grade==='miss',evade=!failed&&take.action==='dodge',parry=take.grade==='perfect';
  const recoil=live?range(parry?113:30,parry?420:347,age):0;
  if(failed){
   key=live?'hurt':'idle';f=live?min(.99,.09+range(0,340,age)*.89):.02;
   // The rear foot catches the recoil in the authored pose.
  }else if(evade){
   const leap=range(min(362,(1-d.chosen)*d.duration),0,left);
   f=live?.49+recoil*.51:leap*.49;key='dodge';
   // A group spell can leave the leftmost defender at their home mark.
   // Ease the entire sidestep inward if the far cape would leave the frame.
   const poses=a.model.clips.dodge;
   if(poses){
    const edge=min(...poses.map(p=>p[4]))*unit(r,a.i);
    px+=max(0,8-x-edge)*ease(0,.36,f)*ease(1,.67,f)
   }
  }else if(parry){
   key='parry';const rise=range(min(280,(1-d.chosen)*d.duration),0,left);
   f=live?.55+recoil*.45:.55*rise
  }else{
   const yieldGuard=live&&!still()&&a.book.footwork;
   const arrived=d.near===1&&(a.book.footwork||d.chase)?d.route.span:0;
   const held=d.p*d.duration-max(d.chosen*d.duration,arrived);
   key=yieldGuard?'brace':'defend';f=yieldGuard?recoil:live?1-recoil*.86:range(0,178,held)
  }
  if(still()){px=x;py=y;f=failed?.3:evade||parry?.51:1}
  const pt=actorPose(r,a,key,f,px,py,{floorAt:y});
  if(failed||evade||!pt)return;
  ward(r,a,d,home,key,f,px,py,left,recoil,parry)
 }
 // A narrow edge, a flat hammer face and a spell leave different contact marks.
 // Follow the projected weapon or shield socket. The DOM actors are a fallback.
 function hitMark(g,x,y,kind,age,size,c){
  if(age<0||age>=263)return;
  const u=age/263,f=1-u,cut=kind==='cut'||kind==='arrow';
  g.save();g.translate(x,y);g.scale(size,size);g.globalAlpha*=f**1.45;
  if(kind==='block'){
   g.lineCap='round';
   for(let i=0;i<2;i++){
    g.beginPath();g.ellipse(-18+u*21,0,23+i*9+u*19,41+i*10+u*16,.14,-1.23,1.16);
    g.strokeStyle=i?'#80ecff':'#e6ffff';g.lineWidth=i?2:5;g.stroke()
   }
  }else{
   const length=kind==='parry'?73:kind==='arrow'?43:57;
   const n=kind==='parry'?4:kind==='crush'?8:kind==='bolt'?6:kind==='hurt'?7:4;
   g.rotate(kind==='parry'?.16:kind==='cut'?-1.08:kind==='arrow'?.05:.34);
   for(let i=0;i<n;i++){
    const h=(kind==='parry'?[61,29,13,41][i]:cut&&i%2?12:length)*(1+.31*u)*(kind==='hurt'?.56+.23*cos(i*22):kind==='crush'&&i%2?.49:1);
    const b=(kind==='parry'?5:kind==='hurt'?7:4)*f;
    g.fillStyle=i%2?c:'#fff9ce';g.strokeStyle=c;g.lineWidth=1.1;
    g.beginPath();g.moveTo(0,b);g.quadraticCurveTo(h*.23,1.6,h,0);
    g.quadraticCurveTo(h*.21,-1.2,0,-b);g.closePath();g.stroke();g.fill();g.rotate(tau/n)
   }
  }
  g.restore()
 }
 function defenseFx(r,d){
  if(still()||d.hitAt==null)return;
  const age=r.time-d.hitAt;
  for(const [index,{x,y}] of d.homes.entries()){
   const [hitX,hitY]=index===d.front&&d.impactPoint?d.impactPoint:d.spots?.[index]||[x+44,y-64];
   if(d.grade==='perfect'){
    hitMark(r.g,hitX,hitY,'parry',age,.98,'#ffe688');
    sparks(r.g,hitX,hitY,range(0,440,age),'#ffe88e',14,.94,true);
    // Sweep back along the enemy's weapon, clear of the hero's eyes.
    const u=range(0,240,age);r.g.save();r.g.globalAlpha=1-u;
    const g=r.g;g.lineWidth=2.8*(1-u)+.55;g.lineCap='round';g.strokeStyle='#fff9ca';
    g.beginPath();g.ellipse(hitX-6,hitY,17+u*79,21+u*91,-.19,-1.53,1.19);g.stroke();g.restore()
   }else if(d.step?.action==='dodge'&&d.grade!=='miss')dust(r.g,x-36,y,age/400,66);
   else{
    hitMark(r.g,hitX,hitY,d.grade==='miss'?'hurt':'block',age,.9,d.grade==='miss'?'#ff7b43':'#aef9ff');
    r.g.save();r.g.globalAlpha=.56;
    sparks(r.g,hitX,hitY,age/320,d.grade==='miss'?'#ff8146':'#8af9fc',10,.74);
    r.g.restore()
   }
  }
 }
 function aim(r,actor,key){
  const i=actor.i,s=unit(r,i),melee=i<2,from=actor.home;
  const contact=key==='ultimate'?19.5/31:i===1?13.5/24:i===0&&key==='special'?12.5/24:.64;
  const tip=point(actor,key,contact),ty=from.y+(tip.ty-1.65)*s;
  const contour=M.targets?.[r.creature?.name]?.[r.down?1:0];
  let face=r.goal.x,stopY=from.y,center=[r.goal.x+26,r.goal.y-8];
  if(contour){
   center=[r.base.x+contour[0]*r.z,r.floor-contour[1]*r.z];
   if(melee){
    // Each four-unit strip records the nearest solid striking edge and a
    // small height correction. Approach on the ground, never lift the actor.
    const h=(r.floor-ty)/r.z,j=max(0,min(38,round((h-16)/4)));
    face=r.base.x+contour[2+2*j]*r.z;
    const adjust=-contour[3+2*j]*r.z;
    stopY+=max(-.016*r.h,min(.018*r.h,adjust))
   }
  }
  const stop=melee?max(from.x,face-tip.tx*s):from.x;
  const travel=max(0,stop-from.x);
  const source=[stop+tip.tx*s,stopY+(tip.ty-1.65)*s];
  let arrowhead;
  if(i===2){
   // Use the last tensioned string, before the loose. The point of the
   // drawn arrow and its first free frame share the same tangent.
   const p=actor.model.clips[key][max(0,tip.index-1)];
   const angle=p[8]*pi/180,dx=p[6]+1.35*sin(angle)-p[10],dy=p[7]-1.35*cos(angle)-p[11];
   const length=hypot(dx,dy)||1,dist=(max(38,length+6)+3)*s;
   const at=[from.x+p[10]*s+dist*dx/length,from.y+(p[11]-1.65)*s+dist*dy/length];
   const slope=dy/max(1,dx);
   const roof=key==='ultimate'?[at[0]+(at[1]+50)/max(.46,-slope),-50]:center;
   const bend=(roof[1]-at[1]-(roof[0]-at[0])*slope)/pi;
   arrowhead={at,roof,bend}
  }
  let groundHit;
  if(i===1||i===0&&key==='ultimate'){
   const list=actor.model.clips[key];let low=-Infinity;
   for(let n=tip.index;n<list.length*.83;n++){
    const pose=point(actor,key,(n+.01)/list.length);
    if(pose.ty<=low)continue;
    low=pose.ty;groundHit={x:stop+pose.tx*s,t:range(contact,1,n/list.length)}
   }
  }
  return {i,s,melee,from,contact,stop,stopY,travel,target:melee?source:center,source,groundHit,arrowhead}
 }
 function movement(r,actor,key,tier,impactOffset,chain,reply=false){
  const plan=aim(r,actor,key),{i,s,melee,travel}=plan;
  const speed=chain?.76:reply?.71:1;
  // One plant and a weight transfer are enough inside a stride.
  // Only use the running clip if both boots can push off naturally.
  const step=melee&&travel<=148*s;
  const cycles=step?0:max(1,round((travel-13*s)/(216*s)));
  // Quick attacks compress the windup and strike. Keep the sprint readable
  // even for a counter or a whole-party attack with a shortened timeline.
  const runMs=melee&&!step?max((reply||chain?333:355)*cycles/speed,travel/(speed*(reply||chain?1.07:.97))):0;
  const approach=step?max(239,183+travel*.81/speed):melee?runMs+257:0;
  const wind=reply?260:tier===2?741:tier===1?507:392;
  const flight=melee?0:tier===2&&i===2?480:i===2?234:271;
  const pause=reply?105:tier===2?115:tier===1?87:70;
  const follow=reply?186:tier===2?434:297;
  const retreat=step?max(263,183+travel*.9/speed):melee?max(413,194+travel*.94/speed):151;
  const preparation=approach+wind+flight;
  const t0=impactOffset-preparation*speed,t1=impactOffset+(pause+follow+retreat)*speed;
  return {...plan,actor,key,tier,step,cycles,runMs,approach,wind,flight,pause,follow,retreat,
   speed,preparation,t0,t1,impactOffset,reply}
 }
 // The form of the focus follows the caster. These appear only on a
 // player's own turn and never signal an enemy timing window.
 function focusMark(g,actor,x,y,v,c,tier){
  const amount=ease(.2,.51,v)*(1-ease(.84,1,v));
  if(amount<=0)return;
  const r=(tier===2?30:22)*(.73+v*.29);
  g.save();g.translate(x,y);g.globalAlpha*=amount*.89;
  const arcs=(d,a,b,weight,ink)=>{
   g.beginPath();g.arc(0,0,d,a,b);g.strokeStyle=ink;g.lineWidth=weight;g.stroke()
  };
  const point=(x,y,s)=>{
   g.beginPath();g.moveTo(x-s,y);g.lineTo(x,y-s*1.9);
   g.lineTo(x+s,y);g.lineTo(x,y+s*1.9);g.closePath();
   g.fillStyle='#fff6d5';g.fill()
  };
  g.lineCap='round';
  if(actor.id==='seren'){
   g.rotate(-.85+v*1.43);
   g.beginPath();g.moveTo(0,-r);
   g.bezierCurveTo(-1.32*r,-r,-1.33*r,r,0,r);
   g.bezierCurveTo(-.88*r,.66*r,-.8*r,-.75*r,0,-r);
   g.fillStyle='#d1f8ff';g.fill();
   for(let j=0;j<3;j++)point(r*(.87-.29*j),r*(j-1)*.77,j===1?2.5:1.8)
  }else if(actor.id==='nyra'){
   arcs(r*.78,-pi+.09,-.09,1.5,c);
   for(let j=0;j<7;j++){
    const a=pi+j*pi/6;
    const d=(j%2===0?1.1:1.29)*r;
    line(g,[[cos(a)*r*.88,sin(a)*r*.88],[cos(a)*d,sin(a)*d]],j%2?c:'#ffefb0',j%2?2.3:1.46)
   }
   point(0,-r*1.5,2.2)
  }else if(actor.id==='maelin'){
   g.rotate(-v*4);
   for(let i=0;i<3;i++){
    g.rotate(tau/3);arcs(r,-.43,.82,1.5,'#befffa');
    g.beginPath();g.moveTo(.68*r,.73*r);
    g.bezierCurveTo(0,1.21*r,-.1*r,.34*r,.36*r,.51*r);
    g.strokeStyle=c;g.lineWidth=2.6;g.stroke()
   }
  }else{
   g.rotate(v*1.8);
   for(let i=0;i<2;i++){
    g.rotate(pi/4);
    line(g,[[0,-r],[r*.71,0],[0,r],[-.71*r,0],[0,-r]],i?c:'#fff0bc',1.28);
    point(0,r,2.2);point(0,-r,2.2)
   }
  }
  g.restore()
 }
 // Plant on frame 0 and again on frame 8. The world-space displacement
 // during stance is the reverse of the moving boot in the armature. Only
 // the flight between toe-off and landing absorbs the remaining distance.
 function sprint(m,v){
  const total=m.cycles*2,beat=limit(v)*total;
  const i=min(total-1,floor(beat)),sub=(beat-i)*8;
  const length=(m.travel/m.s-13)/total,frames=m.actor.model.clips.run2;
  const foot=i%2?20:18,first=i%2?8:0;
  const sole=frames[first][foot],offset=j=>sole-frames[first+j][foot];
  let d;
  if(sub<3){
   const n=floor(sub);
   d=mix(offset(n),offset(n+1),sub-n)
  }else{
   const t=(sub-3)*.2,a=t*(1-t),z=offset(3);
   const front=min(15,max(8,z-offset(2)));
   const other=i%2?18:20,next=i%2?0:8;
   const end=frames[next][other]-frames[next+1][other];
   d=mix(z,length,smooth(t))+5*a*((1-t)*front-t*end)
  }
  return {x:m.from.x+m.s*(9+i*length+d),at:i,foot:m.from.x+m.s*(9+i*length+sole),phase:sub/8}
 }
 // Pass the line on the near part of the painted floor. Entry and exit
 // depend on distance so different weapons share the same path. Both ends
 // meet the authored foot plants, even for the shortest hammer approach.
 function lane(r,m,x){
  const {from,stop,stopY,s,travel}=m;
  const d=x-from.x;
  if(closeRanks(r)){
   // The front fighter only needs a straight step. The second fighter
   // crosses a single ally on the near side of the same floor.
   const center=r.actors[0].home.x;
   const approach=m.i===0?0:ease(0,max(1,center-from.x),d)*ease(0,max(1,stop-center),stop-x);
   return mix(from.y,stopY,smooth(d/max(1,travel)))+approach*min(.137*r.h,travel*.37)
  }
  const cross=min(travel*.44,r.w*.136),out=min(travel*.47,max(r.w*.104,stop-r.w*.487));
  const depth=min(r.h*.226,109*s,travel*.32);
  const arc=ease(0,cross,d)*ease(0,out,stop-x);
  return mix(from.y,stopY,smooth(d/max(1,travel)))+arc*depth
 }
 // Two melee fighters must never pass through each other. Space the
 // intervening shots evenly and keep the final damage event at time zero.
 function relay(moves){
  const runners=moves.filter(m=>m.melee);
  if(runners.length<2)return;
  const [a,b]=runners,i=moves.indexOf(a),j=moves.indexOf(b);
  const lead=max(0,a.t1-b.t0-60);
  if(!lead)return;
  for(let k=0;k<j;k++){
   const m=moves[k],shift=lead*min(1,(j-k)/(j-i));
   m.t0-=shift;m.t1-=shift;m.impactOffset-=shift
  }
 }
 function motion(r,m,u){
  const {actor,from,stop,stopY,melee,runMs,approach,wind,flight,pause,follow,retreat,s,cycles,contact}=m;
  const ms=(u-m.t0)/m.speed,age=ms-m.preparation;
  const windStart=ms-approach,back=age-pause-follow;
  const g=r.g,c=pigment(actor);
  let x=from.x,y=from.y,key=m.key,f=0,flip=false;
  if(ms<0||u>m.t1)return false;
  if(melee&&windStart<0){
   if(m.step){
    const step=bound(ms/approach,1,m.travel,s);
    x=mix(from.x,stop,step.at);
    const floorAt=lane(r,m,x);
    return !!actorPose(r,actor,'advance',step.f,x,floorAt-step.height*.48,{floorAt})
   }
   if(ms<122){
    key='launch';f=ms/122;x+=s*9*f*f
   }else if(ms<122+runMs){
    const v=range(122,122+runMs,ms);key='run2';f=(v*cycles)%1;
    const stride=sprint(m,v);
    x=stride.x;
    if(stride.phase<.42&&m.foot!==stride.at){
     m.foot=stride.at;
     r.scenery?.kick(stride.foot,lane(r,m,x),.32,r.time)
    }
    // The surface painter already scatters a few flecks at toe-off.
   }else{
    key='brake';f=range(122+runMs,approach,ms);
    x=mix(stop-4*s,stop,1-(1-f)**2);y=stopY
   }
   y=lane(r,m,x)
  }else if(back<=0){
   const v=limit(windStart/wind),after=limit((age+flight-pause)/follow);
   x=melee?stop:mix(from.x,stop,ease(0,.74,v));y=stopY;
   const mid=min(.43,contact*.75);
   f=v<.72?mix(0,mid,ease(0,.72,v)):mix(mid,contact,range(.72,1,v));
   if(after>0)f=mix(contact,1,after);
   if(m.tier&&v>.2&&age+flight<5){
    const p=point(actor,key,f),tx=x+p.tx*s,ty=y+(p.ty-1.65)*s;
    glow(g,tx,ty,(m.tier===2?47:26)*range(.2,.86,v),c,.55);
    if(m.i===3)focusMark(g,actor,tx,ty,v,c,m.tier);
    if(m.tier===2)wave(g,x,y+1,range(.1,1.11,v),c,.52)
   }
  }else{
   const t=limit(back/retreat);
   if(melee){
    const retreatSteps=max(1,round(m.travel/(s*193))),step=bound(t,retreatSteps,m.travel,s);
    key='retreat';f=step.f;x=mix(stop,from.x,step.at);
    y=lane(r,m,x);
    const floorAt=y;y-=step.height*(m.step?.48:1);
    if(f>.79){
     if(m.retreatFoot!==step.cycle){m.retreatFoot=step.cycle;r.scenery?.kick(x-17*s,floorAt,.48,r.time)}
    }
    return !!actorPose(r,actor,key,f,x,y,{floorAt})
   }else{key='idle';f=t*.25;x=mix(stop,from.x,smooth(t))}
  }
  const tip=actorPose(r,actor,key,f,x,y,{flip,fx:key===m.key});
  if(!tip)return false;
  if(!melee&&age>=-flight&&age<=120){
   const u=(age+flight)/flight;
   if(m.tier===2&&m.i===2){
    if(u<.38)arrow(g,m.arrowhead.at,m.arrowhead.roof,u/.38,m.arrowhead.bend,c,false);
    for(let j=0;j<12;j++){
     const ox=sin(j*34)*93,drop=.27+(j%4)*.085;
     arrow(g,[m.target[0]+113+ox*1.7,-12],[m.target[0]+ox,m.target[1]+(j?33*cos(j*8):0)],(u-drop)/.73,13,c,false)
    }
   }else if(m.i===2){
    const {at,bend}=m.arrowhead;
    arrow(g,at,m.target,u,bend,c,false);
    if(m.tier===1)for(const j of [-1,1])arrow(g,at,[m.target[0]+j*6,m.target[1]+j*22],u-.052,bend+j*45,c,false)
   }else if(m.i===3&&m.tier===2){
    arrow(g,m.source,m.target,u,23,c,true)
   }else arrow(g,m.source,m.target,u,14,c,true)
  }
  return true
 }

 function strikes(r,j,u){
  const g=r.g;
  for(const m of j.moves){
   const age=u-m.impactOffset;if(age<0||age>670)continue;
   const a=age/399,[x,y]=m.target,c=pigment(m.actor),k=min(1.09,max(.66,r.h/746));
   if(m.groundHit){
    const dt=age-(m.pause+m.follow*m.groundHit.t)*m.speed;
    if(dt>=0&&!m.landed){
     m.landed=true;r.scenery?.kick(m.groundHit.x,m.stopY,m.tier===2?1.3:.79,r.time,'land')
    }
    wave(g,m.groundHit.x,m.stopY+2,dt/441,c,m.tier===2?1.29:.83)
   }else if(m.tier===2)wave(g,x,r.floor+2,(age-64)/493,c,1.08);
   if(m.i===3&&(m.tier||j.combo)){
    if(m.tier===2)shock(g,x,y,.18+age/468,c);
    frost(g,x,r.floor+2,age,k,m.tier===2)
   }
   hitMark(g,x,y,['cut','crush','arrow','bolt'][m.i],age,k*(.78+m.tier*.145),c);
   sparks(g,x,y,a,c,m.tier===2?16:10,k*(m.tier===2?1.13:.86));
   if(m.i===2&&m.tier===1)for(const n of [-1,1])sparks(g,x+n*6,y+n*22,a,c,6,.42);
   if(m.i===0&&m.tier===2)dust(g,x,y,age/576,166,true)
  }
 }
 function jobStep(r,j){
  // This clock only presents an attack. If Chrome misses a paint, carry
  // the excess into the shot duration instead of skipping across the line.
  // Never slow the answer, tell or defense input clocks. Always draw the
  // first pose and exact contact before holding a hit.
  const last=j.lastTick??r.time;
  let dt=max(0,r.time-last);
  if(j.freeze>0){
   const hold=min(j.freeze,dt);j.freeze-=hold;dt-=hold
  }
  const previous=j.playhead??j.first;
  const contact=j.moves.find(m=>!m.touched);
  const u=min(previous+min(dt,28),contact?.impactOffset??Infinity);
  j.lastTick=r.time;j.playhead=u;j.started=r.time+j.first-u;
  for(const m of j.moves){
   if(!m.launched&&u>=m.impactOffset-(m.flight+75)*m.speed){
    m.launched=true;
    r.audio?.launch?.(HEROES[m.i].effect,.2)
   }
   if(m.touched||u<m.impactOffset)continue;
   m.touched=true;
   r.hitAt=r.time;r.punch=m.tier===2?47:j.reply?38:m.i===1?33:m.i===2?14:23;
   r.stop=still()?0:m.i===2?28:m.tier===2?99:m.i===1||j.reply?76:52;
   // A single pose hold affects only this strike's presentation. No defense or answer clock is paused.
   j.freeze=r.stop;
   if(!still())r.scenery?.kick(m.target[0],r.floor,.7+.28*m.tier+.14*(m.i===1),r.time,'hit');
   if(m===j.moves.at(-1)&&!j.applied){
    j.applied=true;
    if(j.valid()){
     const dealt=j.onHit();
     if(j.reply&&Number.isFinite(dealt))void readout(r.foe,dealt,j.combo?'TEAM PARRY':'COUNTER');
     if(j.cast.combo&&r.down&&r.s.enemyHp>0){
      r.down=false;r.finishAt=r.time;r.finishPose=0;
      r.finishHold=r.stop+56;r.hitAt=null
     }
     if(j.cast.staggered&&r.s.enemyHp>0)breakGuard();
     if(j.reply)r.audio?.impact?.(HEROES[m.i].effect,.3)
    }
    r.events.push({kind:j.name,grade:'contact',at:r.time,frames:j.moves.map(v=>[v.key,v.i]),late:round(u-m.impactOffset)});
    if(r.events.length>40)r.events.shift()
   }else r.audio?.impact?.(HEROES[m.i].effect,.1)
  }
  return u
 }
 function draw(r){
  const g=r.g,now=r.time,w=r.w,h=r.h;
  if(!w||!h)return;
  let j=r.job,d=r.duel;
  const u=j?jobStep(r,j):0;
  if(r!==run)return;
  // Assigning even the old canvas dimensions clears the entire scene.
  // Resize only inside this paint, then draw every actor before yielding.
  const pixelsWide=round(w*r.k),pixelsHigh=round(h*r.k);
  if(r.canvas.width!==pixelsWide)r.canvas.width=pixelsWide;
  if(r.canvas.height!==pixelsHigh)r.canvas.height=pixelsHigh;
  g.setTransform(r.k,0,0,r.k,0,0);g.clearRect(0,0,w,h);
  const fixed=still();
  if(r.wonAt==null&&['complete','victory'].includes(r.s.phase))celebrate();
  if(r.arena.dataset.turning&&now-r.phaseAt>1700)delete r.arena.dataset.turning;
  let entry=null,t=0;
  if(r.intro&&r.introStart!=null&&!fixed){
   entry=limit((now-r.introStart)/1860);
   if(entry>=1||j||d){r.intro=false;entry=null;delete r.arena.dataset.shot}
   else{r.arena.dataset.shot='entry';t=entry*60}
  }
  if(j){
   const start=j.combo?180:j.reply?120:60,peak=j.combo?222:j.reply?148:90;
   t=u<=0?mix(start,peak,range(j.first,0,u)):mix(peak,start+60,range(0,j.last,u))
  }else if(d&&d.grade==='perfect'){
   t=d.hitAt==null?mix(120,148,range(.84,1,d.p)):mix(148,180,range(0,500,now-d.hitAt))
  }
  if(r.boss&&!fixed){
   // The climax of the editor shot is frame 222. Ease back to the neutral
   // camera on 240. The question and timing UI never inherit this transform.
   const end=r.kill?now-r.defeatAt:now-r.phaseAt;
   const span=r.kill?1370:1230;
   if(j&&end>=0&&end<span){
    const peak=r.kill?434:645;
    const sweep=end<peak?mix(202,222,ease(0,peak,end)):mix(222,240,ease(peak,span,end));
    t=mix(t,sweep,ease(0,253,end))
   }
  }
  camera(r,t);
  if(d){formation(r,d);alignCards(r,d)}
  if(fixed)r.scenery?.clear();
  else{
   if(entry!=null&&entry>=.32&&!r.landed){
    r.landed=true;r.scenery?.kick(r.base.x,r.floor,1.24,now,'land')
   }
   r.scenery?.paint(r)
  }
  const idle=fixed?0:now/2010%1;
  const rear=[],front=[];
  for(const a of r.actors){
   if(!a||!a.home)continue;
   const moving=j?.moves.find(m=>m.i===a.i&&u>=m.t0&&u<=m.t1);
   const defending=d?.ids.includes(a.i);
   const fall=statusPose(r,a,d,now,fixed);
   if(fall&&a.book.stance&&(fall.up==null||!defending&&!moving)){
    (defending?front:rear).push({a,kneel:true});continue
   }
   // Retain the standard renderer in menus and for unbaked commands.
   if(!a.book.stance||
     (!moving&&!defending&&!['idle','victory','defeat'].includes(a.renderer.state)&&!entry)){
    hide(a.el,false);continue
   }
   (moving||defending?front:rear).push({a,moving,defending})
  }
  for(const {a,kneel} of rear){
   if(kneel){kneePose(r,a,fixed);continue}
   const {x,y}=a.home,f=fixed?0:(now/2110+.177*a.i)%1;
   if(a.renderer.state==='victory'||r.wonAt!=null){
    const u=fixed?1:range(a.i*95,1080+a.i*95,now-(r.wonAt??now));
    actorPose(r,a,'victory',u,x,y);continue
   }
   if(a.renderer.state==='defeat'){hide(a.el,false);continue}
   if(entry!=null){
    const ready=range(.16+a.i*.042,.82+a.i*.042,entry);
    actorPose(r,a,'defend',sin(pi*ready)*.71,x,y)
   }else{
    const offset=!fixed&&giveWay(r,a,d);
    if(offset&&d.cross>0){
     const step=bound(d.recovered?1-d.cross:d.cross,1,-offset,unit(r,a.i));
     const at=d.recovered?1-step.at:step.at;
     const px=x+offset*at;
     if(d.guardStep&&a.book.footwork){
      actorPose(r,a,d.recovered?'advance':'retreat',step.f,px,y-step.height*.45,{floorAt:y})
     }else{
      const pose=company(r,a,d,j,u)||['idle',f];actorPose(r,a,...pose,px,y)
     }
     continue
    }
    const pose=!fixed&&company(r,a,d,j,u);
    if(pose)actorPose(r,a,...pose,x,y);
    else actorPose(r,a,'idle',f,x,y)
   }
  }
  enemyFrame(r,idle,entry);
  if(d?.hitAt!=null&&d.touch&&!d.impactPoint){
   d.impactPoint=[...d.touch];
   const event=r.events.at(-1),h=d.homes[d.front];
   if(event?.at===d.hitAt)event.contact={weapon:d.impactPoint,feet:[h.x,h.y],guard:round(d.route.barrier),dx:round(d.touch[0]-h.x),dy:round(h.y-d.touch[1])}
  }
  // Impacts fall on the enemy. Bolts travel behind the near lane and
  // the whole moving silhouette is the final layer, in either direction.
  if(j&&!fixed)strikes(r,j,u);
  if(j&&front.length>1)front.sort((a,b)=>Number(!!a.moving?.melee)-Number(!!b.moving?.melee));
  for(const {a,moving,defending,kneel} of front){
   if(kneel)kneePose(r,a,fixed);
   else if(defending)defensePose(r,a,d,d.homes[d.ids.indexOf(a.i)]);
   else if(!motion(r,moving,u))hide(a.el,false)
  }
  if(d)defenseFx(r,d);
  if(r.intro&&r.creature?.ready&&entry>.38&&!r.announced){
   r.announced=true;r.audio?.warning?.({effect:'hammer',damage:1})
  }
  if(j&&u>=j.last)finishJob(r,j);
  r.dirty=false
 }
 function finishJob(r,j){
  if(r.job!==j)return;
  r.job=null;delete r.arena.dataset.shot;delete r.arena.dataset.strike;
  clearCamera(r);trim(r);r.dirty=true;
  j.done(true)
 }
 function clock(stamp){
  const r=run;if(!r)return;
  const dt=max(0,stamp-r.stamp);r.stamp=stamp;
  if(!document.hidden&&r.arena.isConnected&&!$('battle').hidden){
   r.time+=min(67,dt);
   r.onFrame?.(stamp);
   if(r!==run)return;
   if(r.job&&!r.job.valid()){finishJob(r,r.job)}
   if(r.dirty||r.time-r.lastPaint>=(r.job||r.duel||r.intro?14:still()?333:r.primed||r.time-r.wonAt<1490?32:63)){
    r.lastPaint=r.time;
    try{draw(r)}catch(error){
     const j=r.job;
     console.error('Battle presentation',error);
     if(j&&!j.applied&&j.valid()){j.applied=true;j.onHit()}
     leave();return
    }
   }
  }
  if(r===run)raf=requestAnimationFrame(clock)
 }
 async function perform(cast,hit,valid,reply){
  const r=run;
  if(!r||!valid()||r.job||!r.base||!r.actors[cast.actor])return false;
  if(!['attack','special'].includes(cast.action))return false;
  r.intro=false;delete r.arena.dataset.shot;
  const ids=cast.combo?[1,2,3,0].filter(i=>r.s.hp[i]>0&&r.actors[i]):[cast.actor];
  if(reply?.partner){
   const index=r.actors.findIndex(a=>a?.el===reply.partner.el);
   if(index>=0&&index!==cast.actor)ids.unshift(index)
  }
  if(still()){
   if(valid()){
    hit();
    if(cast.combo)r.down=false;
    if(cast.staggered)breakGuard();
    if(reply)r.audio?.impact?.(HEROES[cast.actor].effect,.1);
    r.dirty=true;draw(r)
   }
   return true
  }
  const combo=ids.length>1;
  trim(r,true);
  const attack=ids.map(i=>{
   const tier=i===cast.actor?cast.tier:i===0||i===1?1:0;
   const key=['attack','special','ultimate'][tier];
   return {i,key,tier}
  });
  const required=attack.flatMap(({i,key})=>[load(r,i,key),...(i<2?[load(r,i,'run2'),load(r,i,'retreat'),...(group.brake===group.run2?[]:[load(r,i,'brake')])]:[])]);
  supporters(r,ids);prune();
  const ok=await Promise.race([Promise.all(required).then(all=>all.every(Boolean)),new Promise(res=>setTimeout(()=>res(false),1250))]);
  if(r!==run||!valid())return true;
  if(!ok){
   if(cast.combo)r.down=false;
   return false
  }
  ground(r);
  const moves=attack.map(({i,key,tier},idx)=>movement(r,r.actors[i],key,tier,(idx-ids.length+1)*(reply?292:467),combo,!!reply));
  relay(moves);
  const first=min(...moves.map(v=>v.t0)),last=max(470,...moves.map(v=>v.t1));
  const name=reply?'counter':combo?'combo':['basic','special','ultimate'][cast.tier];
  r.arena.dataset.shot=name;r.arena.dataset.strike=String(cast.actor);
  return new Promise(done=>{
   r.job={cast,name,moves,first,last,started:r.time,onHit:hit,valid,done,combo,reply,applied:false};
   r.dirty=true
  })
 }
 // Keep the total below the enemy's contact shadow. The stage owns the
 // reaction for baked attacks. The original presentation still handles items,
 // other game modes and the fallback when an actor sheet cannot be loaded.
 function readout(foe,amount,label){
  const r=run;
  if(!r||r.foe!==foe||amount==null||!r.creature?.ready||(!r.job&&!still()))return;
  r.total?.remove();
  const tag=r.total=document.createElement('div');
  tag.id='heart-damage';
  const hp=document.createElement('span');hp.textContent='−'+amount+' HP';tag.append(hp);
  if(label){
   const why=document.createElement('small');why.textContent=label;tag.append(why)
  }
  r.arena.append(tag);
  const clean=()=>{tag.remove();if(r.total===tag)delete r.total};
  if(still()){
   setTimeout(clean,1120);return new Promise(resolve=>setTimeout(resolve,80))
  }
  return tag.animate([
   {opacity:1,transform:'translate(-50%,5px) scale(.95)'},
   {opacity:1,transform:'translate(-50%,0)',offset:.19},
   {opacity:1,transform:'translate(-50%,-3px)',offset:.77},
   {opacity:0,transform:'translate(-50%,-7px)'}
  ],{duration:700,easing:'ease-out'}).finished.then(clean,clean)
 }
 function counter(i,reply,hit,valid){
  return perform({actor:i,action:'attack',tier:1},hit,valid,reply||{})
 }
 function snapshot(){
  const r=run;
  return {loaded:[...memory.keys()],pixels:[...memory.values()].reduce((n,v)=>n+(v.pixels||0),0),
   missing:[...missing],active:!!r,events:r?.events,enemy:r?.key,model:r?.creature?.name,shown:r?.shown,down:r?.down,plates:r?.creature?.ready,travel:r?.creature?.travel,
   t:r?.time,shot:r?.arena.dataset.shot,duel:r?.duel?.p,age:r?.job&&r.time-r.job.started+r.job.first,
   poses:r?.actors.map(a=>a?.id),lens:r?.lens,
   supporting:r?.actors.map(a=>a?.response?.t===r.lastPaint?a.response:null),
   knees:r?.actors.map(a=>a?.fall?{p:a.fall.p,up:a.fall.up!=null,ready:!!a.book.finish}:null),
   boss:r?.boss&&{sign:r.boss.shape,phase:r.phase,primed:r.primed,changed:r.phaseAt,interrupt:r.interruptedAt,defeat:r.defeatAt},
   victory:r?.wonAt!=null&&{at:r.wonAt,cast:r.actors.map(a=>a?.book.finish&&a.el.dataset.heartPlate==='yes')},
   release:r?.duel?.special?(r.duel.calm?'idle':'recover'):undefined,
   light:r?.scenery?.keyLight||sky,shadows:r?.shades?.size,scenery:r?.scenery?.snapshot(),route:r?.duel?.route,cue:r?.duel?.cue.label,signal:r?.duel&&HeartCues.sample(r.duel)}
 }
 window.HeartStage={enter,leave,celebrate,prime,sync,active,listenFrame,readCue:()=>run?.duel?.cue.label,play:perform,telegraph,counter,interrupt,breakGuard,stand,tellMove,snapshot,readout};
})();
