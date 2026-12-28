// Original reward illustrations measured in their EquipmentAppearance crops.
// [x% grip, y% grip, shaft degrees from upright, reverse after leveling, silhouette length]
(() => {
 'use strict';
 let gearPage;
 const finishes=['#8bd0cf','#dfb26b','#89e4ff','#f8bd4c','#b2ffda'];
 function read(role,state,trial){
   const eq=window.EquipmentAppearance;
   const s=state||window.HearthvaleActions?.current?.()||eq?.current;
   const c=s?.campaign,kit=trial||c?.equipmentLoot?.loadouts?.[role],tier=c?.progression?.gear?.[role];
   const weapon=kit?.weapon,armor=kit?.armor,charm=trial?trial.accessory:kit?.accessory||tier?.accessory;
   const catalog=window.PartyFittings.catalog;
   if(!gearPage&&catalog&&(weapon||armor||charm)){
     gearPage=new Image();gearPage.decoding='async';gearPage.onload=()=>{window.dispatchEvent(new Event('party-art-ready'));window.dispatchEvent(new Event('party-gear-ready'))};gearPage.src='assets/party-3d/equipment.webp'+'?v=acd1524916'
   }
   const get=id=>gearPage?.naturalWidth&&catalog?.[id]||null;
   return {image:gearPage,weapon:get(weapon),armor:get(armor),charm:get(charm),
    metal:Math.min(4,Math.ceil((tier?.weapon||0)/3)),plate:Math.min(4,Math.ceil((tier?.armor||0)/2)),
    weaponID:weapon,armorID:armor,charmID:charm}
 }
 function crest(g,stage,x,y,r){
   if(!stage)return;
   g.save();g.translate(x,y);g.scale(r,r);
   g.lineWidth=.14;g.lineJoin='round';g.strokeStyle='#401e13';
   g.fillStyle=finishes[stage];
   g.beginPath();g.moveTo(0,-1);g.lineTo(.83,0);g.lineTo(0,1.19);g.lineTo(-.83,0);g.closePath();
   g.stroke();g.fill();
   for(let n=0;n<stage;n++)for(const s of [-1,1]){
    const a=.8+n*.31;
    g.beginPath();g.moveTo(s*a,.05);g.lineTo(s*(a+.66),-.64);g.lineTo(s*(a+.18),.52);g.closePath();g.stroke();g.fill()
   }
   g.fillStyle='#ffffdc';g.beginPath();g.moveTo(0,-.86);g.lineTo(-.62,-.01);g.lineTo(0,.31);g.fill();
   g.restore()
 }
 window.PartyFittings={read,finishes,crest}
})();


window.PartyFittings.catalog={"mossbite":[4,6,136,255],"moonfang":[148,6,136,255],"bridgeguard":[4,1076,130,136],"emerald-heart":[148,1076,102,136],"ridgebreaker":[292,6,136,255],"frost-lantern":[436,6,136,255],"watchtower":[292,1076,124,136],"stormstring":[580,6,136,255],"thornreaver":[724,6,136,255],"first-flame":[868,6,136,255],"emberforge":[1012,6,136,255],"dawnheart":[436,1076,113,136],"saltcleaver":[1156,6,136,255],"tideglass-focus":[1300,6,136,255],"coral-aegis":[580,1076,121,136],"beaconstring":[1444,6,136,255],"ranger-hide":[724,1076,114,136],"quartz-maul":[1588,6,136,255],"clockwork-shell":[868,1076,132,136],"pearl-ward":[1012,1076,97,136],"rootward-mail":[1156,1076,131,136],"root-whisper":[1300,1076,94,136],"wayfarer-coat":[1444,1076,125,136],"wind-feather":[1588,1076,84,136],"keepers-light":[4,1220,96,136],"navigator-ring":[148,1220,131,136],"expedition-axe":[4,274,136,255],"prismheart-charm":[292,1220,76,136],"amber-hollow-item-0":[148,274,136,255],"amber-hollow-item-1":[292,274,136,255],"amber-hollow-item-2":[436,1220,130,136],"amber-hollow-item-3":[580,1220,84,136],"clockwork-garden-item-0":[436,274,136,255],"clockwork-garden-item-1":[580,274,136,255],"clockwork-garden-item-2":[724,1220,136,132],"clockwork-garden-item-3":[868,1220,103,136],"lantern-grotto-item-0":[724,274,136,255],"lantern-grotto-item-1":[868,274,136,255],"lantern-grotto-item-2":[1012,1220,129,136],"lantern-grotto-item-3":[1156,1220,121,136],"amber-hollow-wagon-charm":[1300,1220,122,136],"clockwork-garden-relays-charm":[1444,1220,118,136],"lantern-grotto-cargo-charm":[1588,1220,117,136],"cinderedge":[1012,274,136,255],"obsidian-crescent":[1156,274,136,255],"ashguard-plate":[4,1364,136,136],"sunforge-heart":[148,1364,102,136],"basalt-maul":[1300,274,136,255],"emberglass-staff":[1444,274,136,255],"roam-cache-0-0-gear":[292,1364,113,136],"roam-cache-0-1-gear":[1588,274,136,255],"roam-cache-0-2-gear":[436,1364,127,136],"roam-cache-1-0-gear":[580,1364,104,136],"roam-cache-1-1-gear":[4,542,136,255],"roam-cache-1-2-gear":[724,1364,136,134],"roam-cache-2-0-gear":[868,1364,125,136],"roam-cache-2-1-gear":[148,542,136,255],"roam-cache-2-2-gear":[1012,1364,136,136],"roam-cache-3-0-gear":[1156,1364,89,136],"roam-cache-3-1-gear":[292,542,136,255],"roam-cache-3-2-gear":[1300,1364,124,136],"roam-cache-4-0-gear":[1444,1364,105,136],"roam-cache-4-1-gear":[436,542,136,255],"roam-cache-4-2-gear":[1588,1364,120,136],"roaming-expedition-0-smith-gear":[580,542,136,255],"roaming-expedition-0-mystic-gear":[4,1508,105,136],"roaming-expedition-1-smith-gear":[724,542,136,255],"roaming-expedition-1-mystic-gear":[148,1508,95,136],"roaming-expedition-2-smith-gear":[868,542,136,255],"roaming-expedition-2-mystic-gear":[292,1508,103,136],"roaming-expedition-3-smith-gear":[1012,542,136,255],"roaming-expedition-3-mystic-gear":[436,1508,136,128],"roaming-expedition-4-smith-gear":[1156,542,136,255],"roaming-expedition-4-mystic-gear":[580,1508,92,136],"ranger-heartmaul":[1300,542,136,255],"ranger-ivycoat":[724,1508,101,136],"ranger-leafpendant":[868,1508,91,136],"ranger-heartbow":[1444,542,136,255],"frostcrest-discovery-axe-gear":[1588,542,136,255],"frostcrest-discovery-coat-gear":[1012,1508,128,136],"frostcrest-discovery-pendant-gear":[1156,1508,86,136],"frostcrest-discovery-hammer-gear":[4,810,136,255],"archive-discovery-staff-gear":[148,810,136,255],"archive-discovery-plate-gear":[1300,1508,100,136],"archive-discovery-locket-gear":[1444,1508,121,136],"archive-discovery-hammer-gear":[292,810,136,255],"tideglass-discovery-bow-gear":[436,810,136,255],"tideglass-discovery-coat-gear":[1588,1508,125,136],"tideglass-discovery-compass-gear":[4,1652,120,136],"tideglass-discovery-axe-gear":[580,810,136,255],"sunforge-discovery-hammer-gear":[724,810,136,255],"sunforge-discovery-coat-gear":[148,1652,130,136],"sunforge-discovery-medallion-gear":[292,1652,95,136],"sunforge-discovery-staff-gear":[868,810,136,255],"vigor":[436,1652,127,136],"precision":[580,1652,136,136],"ward":[724,1652,90,136]};

// The same pose renderer is used by all journey maps, Mill Road, and the battle stage.
// Exports are pre-lit, transparent 2D atlases. No 3D runtime is required by a player.
(() => {
 'use strict';
 const root='assets/party-3d/',profiles=new Map(),images=new Map(),broken=new Set();
 const listeners=new WeakMap(),sockets=new WeakMap(),stepCache=new Map(),paused=new Map();
 window.addEventListener('party-gear-ready',()=>{
   for(const [el,redraw] of paused)if(el.isConnected)redraw();else paused.delete(el)
 });
 const groups={idle:'stance',defend:'stance',hurt:'stance',duck:'stance',special:'skill',parry:'skill',
    attack:'strike',sprint:'strike',victory:'finish',defeat:'finish'};
 const limit=15*1024*1024;
 const tau=Math.PI*2;
 const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 const pivot=118,headroom=166,span=pivot*2,depth=196,playingLayer=canvas(span*2,depth*2);let studyLayer;
 const themes={
   forest:['#4a9365','#e4c272'],mountain:['#87c8ea','#ebfdff'],frost:['#9ccded','#efffff'],
   city:['#b87145','#ffd789'],ruins:['#a57e52','#f2d48f'],coast:['#46aeb6','#bdffff'],
   mine:['#688899','#d7d8cd'],crypt:['#8877b4','#dce3ff'],dungeon:['#7262a3','#92dbe0'],
   interior:['#ae6035','#ffe098'],village:['#86924a','#ffdb99']
 };
 function profile(id){
   if(!profiles.has(id)){
     const row={};profiles.set(id,row);
     row.promise=new Promise(done=>{
       const script=document.createElement('script');script.async=true;
       const finish=()=>{row.data=script.poses||null;if(!row.data)broken.add(id);script.remove();done(row.data)};
       script.onload=script.onerror=finish;script.src=root+id+'.js'+'?v=acd1524916';document.head.appendChild(script)
     })
   }
   return profiles.get(id)
 }
 function trim(){
   let pixels=0;
   for(const r of images.values())pixels+=r.pixels||0;
   for(const [key,page] of images){
     if(pixels<=limit&&images.size<=12)break;
     if(!page.ready)continue;
     images.delete(key);pixels-=page.pixels
   }
 }
 function fetchPage(id,group){
   const key=id+'-'+group;
   let entry=images.get(key);
   if(entry)images.delete(key);
   else {
     const img=new Image();img.decoding='async';
     entry={key,img,ready:false,group};
     entry.promise=new Promise(done=>{
       img.onload=async()=>{
         entry.pixels=img.naturalWidth*img.naturalHeight;
         try{
           if(window.createImageBitmap)entry.img=await createImageBitmap(img);
           else await img.decode?.()
         }catch{}
         img.onload=img.onerror=null;
         entry.ready=true;trim();done(true);
         if(group==='travel')window.dispatchEvent(new Event('party-art-ready'))
       };
       img.onerror=()=>{broken.add(key);images.delete(key);done(false)};
       img.src=root+key+'.webp'+'?v=acd1524916'
     })
   }
   images.set(key,entry);return entry
 }
 function ensure(id,group){
   if(!id||!group||broken.has(id)||broken.has(id+'-'+group)||broken.has(id+'-stance'))return null;
   const info=profile(id),sheet=fetchPage(id,group);
   const base=group==='travel'||group==='stance'?sheet:fetchPage(id,'stance');
   if(info.data&&sheet.ready&&base.ready)return {model:info.data,sheet,base,group};
   return {pending:true,promise:Promise.all([info.promise,sheet.promise,base.promise])}
 }
 function member(role){
   const art=HEROES[role];
   return window.CombatPoses?.[art?.image]?.[0]||art?.motionMember
 }
 function battle(actor,id,key,redraw){
   let anim=key==='counter'?'special':key;
   if(key==='attack'&&actor.el.dataset.technique==='special')anim='special';
   const page=ensure(id,groups[anim]);
   if(MotionPreference.reduced()){
     if(paused.size>=4)for(const el of paused.keys())if(!el.isConnected)paused.delete(el);
     paused.set(actor.el,redraw)
   }else paused.delete(actor.el);
   if(page&&key==='idle'&&actor.el.dataset.turn==='true')ensure(id,'strike');
   if(!page)return null;
   if(page.pending){
     const token={};listeners.set(actor,token);
     page.promise.then(()=>{if(listeners.get(actor)===token&&actor.portrait?.isConnected)redraw()});
   }else {
     listeners.delete(actor);
     page.anim=anim;
     if(!page.model.clips[anim])return null
   }
   return page
 }
 // The travel renderer already fetches a complete walking atlas. Request
 // the older sheets only when a member lacks art or a request stalls.
 const fullMap=globalThis.document?.documentElement?.hasAttribute?.('data-full-quest');
 function mapSheet(role){
   if(!fullMap||!window.drawPartyStep)return null;
   const id=member(role),key=id+'-travel';
   if(!id||broken.has(id)||broken.has(key)||broken.has(id+'-stance'))return null;
   let sheet=images.get(key);
   if(sheet?.ready&&profiles.get(id)?.data)return 'ready';
   if(!sheet||!profiles.has(id))ensure(id,'travel');
   sheet=images.get(key);
   if(!sheet)return null;
   sheet.waitingSince??=performance.now();
   return performance.now()-sheet.waitingSince<2100?'loading':null
 }
 function preload(role,group){
   const id=member(role);
   if(id)ensure(id,group)
 }
 // All projected sockets are in character units relative to the floor. The compact masks
 // store the foreground hand and visible fabric, including arm/face occlusion.
 function compose(g,page,key,i,kit,fx,study=false){
   const layer=study?(studyLayer??=canvas(span*4,depth*4)):playingLayer,ink=layer.getContext('2d');
   const {model,sheet,base,group}=page,role=model.role;
   const frames=model.clips[key],cell=frames[i];
   const [sx,sy,w,h,l,t,gx,gy,deg,foreshorten,rx,ry,bx,by,cx,cy,hx,hy,lx,ly,fxr,fyr,ax,ay]=cell;
   const density=model.pages[group][0],r=w/density,b=h/density;
   const [k,wx,wy]=model.pages[base.group];
   const phi=i/Math.max(1,frames.length-1);
   const angle=deg*Math.PI/180,co=Math.cos(angle),sn=Math.sin(angle),proj=Math.max(.35,foreshorten*.01);
   const battle=group!=='travel',size=study?4:battle?2:1.25;
   const target=role===3?47:role===2?4:role===0?33:31;
   const tip={x:gx+target*proj*sn,y:gy-target*proj*co};
   const casting=key==='ultimate'||key==='special'||key==='attack',release=casting?Math.sin(Math.PI*phi):0;
   const {metal,plate}=kit;
   function wipe(){
     ink.resetTransform();ink.globalCompositeOperation='source-over';ink.globalAlpha=1;
     ink.clearRect(0,0,layer.width,layer.height);ink.setTransform(size,0,0,size,pivot*size,headroom*size)
   }
   function transfer(){
     g.drawImage(layer,0,0,span*size,depth*size,-pivot,-headroom,span,depth)
   }
   function mask(channel){
     ink.drawImage(sheet.img,sx+channel*(w/3+3),sy+h+3,w/3,h/3,l,t,r,b)
   }
   function item(rec,x,y,width,height){
     ink.drawImage(kit.image,...rec,x-width/2,y-height/2,width,height)
   }
   g.drawImage(sheet.img,sx,sy,w,h,l,t,r,b);
   if(kit.armor||plate){
     wipe();
     if(kit.armor&&!(group==='travel'&&key.endsWith('0'))){
       ink.save();ink.translate(cx,cy);ink.rotate(Math.atan2(hx-bx,by-hy));
       const broad=role<2;
       const width=broad?44:32;
       item(kit.armor,0,-1,width,Math.min(41,width*kit.armor[3]/kit.armor[2]));
       ink.restore()
     }
     if(plate){
       ink.fillStyle=PartyFittings.finishes[plate];ink.globalAlpha=.11+plate*.043;ink.fillRect(l,t,r,b);
       ink.globalAlpha=1;PartyFittings.crest(ink,plate,ax,ay,2.58)
     }
     ink.globalCompositeOperation='destination-in';mask(1);transfer()
   }
   if(kit.charm&&!key.endsWith('0')){
     const side=role<2?10.53:8.51;
     g.drawImage(kit.image,...kit.charm,bx-side*.5,by-side*.48,side,side)
   }
   wipe();
   ink.save();
   ink.translate(gx,gy);ink.rotate(angle);ink.scale(1,proj);
   if(kit.weapon)ink.drawImage(kit.image,...kit.weapon,-32,-64,64,120);
   else ink.drawImage(base.img,wx,wy,192,360,-32,-64,64,120);
   if(metal){
     ink.fillStyle=PartyFittings.finishes[metal];
     ink.strokeStyle='#502818';ink.lineWidth=.38;
     for(let j=0;j<metal;j++){
       const y=-7.9-j*2;
       ink.fillRect(-2.18,y,4.36,1.42);ink.strokeRect(-2.18,y,4.36,1.42)
     }
     if(role!==2)PartyFittings.crest(ink,metal,0,-target,role===3?2.7:3.23)
   }
   ink.restore();
   if(role===2&&(!kit.weapon||casting)){
     const draw=casting&&phi>.115&&phi<.63;
     const a=[gx-6*co+sn*36*proj,gy-6*sn-co*36*proj];
     const z=[gx-6*co-sn*36*proj,gy-6*sn+co*36*proj];
     // Bring the nock back with the drawing hand. Keep the shaft on the
     // rest for both a high release and a low crouch, then let it go.
     const load=Math.min(1,Math.max(0,(phi-.115)/.148));
     const ox=gx-6*co,oy=gy-6*sn,nx=ox+(rx-ox)*load,ny=oy+(ry-oy)*load;
     ink.strokeStyle=kit.weapon?'#fff2ced6':'#ffeecae3';ink.lineWidth=kit.weapon?.48:.59;
     ink.beginPath();ink.moveTo(...a);if(draw)ink.lineTo(nx,ny);ink.lineTo(...z);ink.stroke();
     if(draw){
       const x=gx+1.35*sn,y=gy-1.35*co;
       const w=Math.max(38,Math.hypot(x-nx,y-ny)+6);
       ink.save();ink.translate(nx,ny);ink.rotate(Math.atan2(y-ny,x-nx));ink.globalAlpha*=load;
       ink.lineWidth=1.54;ink.strokeStyle='#4e3221';
       ink.beginPath();ink.moveTo(-1,0);ink.lineTo(w,0);ink.stroke();
       ink.lineWidth=.67;ink.strokeStyle='#f6edbb';
       ink.beginPath();ink.moveTo(-1,-.4);ink.lineTo(w,-.4);ink.stroke();
       ink.fillStyle='#ddefa5';ink.beginPath();ink.moveTo(1,-2.3);ink.lineTo(9,0);ink.lineTo(1,2.3);ink.fill();
       ink.fillStyle='#eaffff';ink.beginPath();ink.moveTo(w+3,0);ink.lineTo(w-3,-2.05);ink.lineTo(w-2,0);ink.lineTo(w-3,2.05);ink.fill();
       ink.restore()
     }
   }
   ink.globalCompositeOperation='destination-out';mask(0);
   transfer();
   if(role===3){
     g.save();g.globalCompositeOperation='lighter';
     const radius=battle&&fx?7.41+release*6.62:6.83;
     const glow=g.createRadialGradient(tip.x,tip.y,.41,tip.x,tip.y,radius);
     glow.addColorStop(0,'#ffffeea8');glow.addColorStop(.29,'#'+model.color+'76');glow.addColorStop(1,'#'+model.color+'00');
     g.fillStyle=glow;g.fillRect(tip.x-radius,tip.y-radius,radius*2,radius*2);g.restore()
   }
   return {tip,cell,phi}
 }

 function battlePose(g,actor,page,key,i,count,x,y,scale,still){
   const model=page.model,name=page.anim,frames=model.clips[name],last=frames.length-1;
   let phase=i/Math.max(1,count-1);
   if(key==='attack')phase=i<15?(i/15)*.632:.632+.368*(i-15)/Math.max(1,count-16);
   if(still)phase=({attack:.632,special:.632,parry:.56,defend:1,duck:1,victory:.96,hurt:.25,defeat:1})[name]||0;
   let index=Math.min(last,Math.max(0,Math.round(phase*last)));
   if(name==='idle'&&!still)index=(index+model.role*3)%frames.length;
   const s=model.scale*scale*2.92,kit=PartyFittings.read(model.role);
   g.save();g.translate(x,y-3*scale);g.scale(s,s);
   const cell=frames[index],feeling=!still&&(name==='attack'||name==='special');
   g.fillStyle='#140f1969';g.beginPath();g.ellipse(0,1,model.role<2?31:25,3.38,0,0,tau);g.fill();
   if(feeling&&phase>.27&&phase<.81){
     const v=Math.sin((phase-.27)/.54*Math.PI);
     g.save();g.globalAlpha=.7*v;
     const clr=kit.metal?PartyFittings.finishes[kit.metal]:'#'+model.color;
     if(model.role<2){
       const arm=model.role?32:34;
       const first=Math.max(0,index-4);
       const evaluate=(f,w)=>{
         const a=f[8]*Math.PI/180;
         return [f[6]+Math.sin(a)*w,f[7]-Math.cos(a)*w]
       };
       const ribbon=(start,end,offset)=>{
         const path=new Path2D(),sign=end>start?1:-1;
         const pos=(k,dir)=>evaluate(frames[k],arm+offset*(k-first)/(index-first)*dir);
         for(const direction of [1,-1]){
           const a=direction===1?start:end,b=direction===1?end:start,d=sign*direction;
           if(direction===1)path.moveTo(...pos(a,direction));else path.lineTo(...pos(a,direction));
           for(let k=a+d;k!==b;k+=d){
             const u=pos(k,direction),w=pos(k+d,direction);
             path.quadraticCurveTo(...u,(u[0]+w[0])/2,(u[1]+w[1])/2)
           }
           path.lineTo(...pos(b,direction))
         }
         path.closePath();return path
       };
       g.fillStyle=clr+'a6';g.fill(ribbon(first,index,5.2));
       g.fillStyle='#fffbe3';g.fill(ribbon(first,index,1.3))
     }else if(model.role===3){
       const a=cell[8]*Math.PI/180;
       g.translate(cell[6]+Math.sin(a)*47,cell[7]-Math.cos(a)*47);
       g.strokeStyle='#cafaff';g.lineWidth=.93;
       for(let j=0;j<6;j++){
         g.rotate(tau/6);g.beginPath();g.moveTo(10+v,0);g.lineTo(14+3*v,0);g.stroke()
       }
     }
     g.restore()
   }
   const {tip}=compose(g,page,name,index,kit,!still);
   g.restore();
   sockets.set(actor,{x:(x+tip.x*s)/g.canvas.width,y:(y-3*scale+tip.y*s)/g.canvas.height});
   actor.el.dataset.partyPose=model.name+':'+name+':'+index
 }
 function origin(actor,arena){
   const spot=sockets.get(actor);
   if(!spot||!actor.el.dataset.partyPose||!actor.portrait?.isConnected)return null;
   const r=actor.portrait.getBoundingClientRect(),a=arena.getBoundingClientRect();
   const mirror=Number(getComputedStyle(actor.el).getPropertyValue('--battle-facing-x'))<0;
   return {x:r.left+(mirror?1-spot.x:spot.x)*r.width-a.left,y:r.top+spot.y*r.height-a.top}
 }

 // Cover a walker's first step at walking speed. Time and distance beyond
 // that first step still belong to exploration, including pathfinding.
 function pace(age,first,path,p){
   // Keep taps precise. Ease into a run earlier on held input and land
   // gently on a short last segment without altering collision probes.
   const trail=!!window.TrailStudy;
   const f=trail?Math.min(1,Math.max(0,(age-.115)/.212)):Math.min(1,Math.max(0,(age-.264)/.151));
   const pace=first+(1-first)*f*f*(3-2*f);
   if(!path?.length||path.length>5||!p)return pace;
   let d=0,prev=p;
   for(const q of path){
    d+=Math.hypot(1.5*(q.x-prev.x),q.y-prev.y);
    if(d>=3)return pace;
    prev=q
   }
   return Math.min(pace,.56+.44*d/3)
 }
 function travel(g,role,facing,u,v,stride,walkingFrame,place){
   const id=member(role);
   if(!id||!Number.isInteger(facing)||facing<0||facing>3)return false;
   const page=ensure(id,'travel');
   if(!page)return false;
   if(page.pending)return null;
   const still=MotionPreference.reduced(),now=performance.now();
   let cache=stepCache.get(role);
   if(!cache){
     cache={sprite:canvas(272,216),key:'',start:now};
     stepCache.set(role,cache)
   }
   // Motion follows map distance. Neither stride, takeoff nor braking moves the actor.
   const row=facing===3?2:facing,model=page.model;
   const factor=(place ? .77 : .809)*model.scale;
   const moving=!!walkingFrame&&walkingFrame!=='rest'&&!still;
   const lane=place||'',reset=cache.member!==id||cache.lane!==lane||now-(cache.last||0)>265;
   const dt=reset?0:Math.min(80,Math.max(0,now-cache.last));
   if(reset||still){
     cache.moving=false;cache.leg=0;cache.stop=null;cache.settled=0;
     cache.member=id;cache.lane=lane;cache.start=now;cache.cycles=0;cache.tread=null
   }
   const world=!place&&window.ForestRenderer?.cameraFrame;
   const actor=world&&window.MapWalkers?.renderers?.[role]?.position;
   // Studio trails pass a distance phase, while the main overland camera passes
   // milliseconds as the stride. Measure the latter before camera tracking.
   let distance;
   if(actor){
     const x=actor.x*world.size.width/100,y=actor.y*world.size.height/100;
     if(cache.tread&&cache.tread.zoom===world.size.width){
       const scale=(window.ExplorationLayout?.heroSize||64)/70;
       distance=Math.hypot(x-cache.tread.x,y-cache.tread.y)/scale
     }
     cache.tread={x,y,zoom:world.size.width}
   }else if(!reset&&place&&cache.stride!=null&&moving){
     const delta=(stride-cache.stride+4)%4;
     // The trail uses 12 scene pixels per map unit. Travel views may be zoomed.
     const guild=place==='yard'||place==='tidebell';
     const size=guild?86:u||v?({mountain:55,dungeon:64,ruins:60,interior:140}[place]||61):102;
     if(delta<1.5)distance=delta*(guild?12/.395:u||v?12/.44:12)*70/size
   }
   cache.stride=stride;
   let key,i;
   if(moving){
     if(!cache.moving){
       cache.start=now;cache.cycles=0;cache.credit=0;cache.running=false;
       cache.lift=cache.stop&&now-cache.stop.at<120?48:101+role*9;
       cache.stop=null
     }
     const elapsed=now-cache.start;
     if(elapsed<cache.lift&&model.clips['launch'+row]){
       key='launch'+row;
       i=Math.min(3,Math.floor(4*elapsed/cache.lift))
     }else{
       // Change gait at foot contact. Keep the two legs in phase through turns.
       const swing=walkingFrame==='run'||elapsed>299;
       const leg=cache.cycles%1;
       if(swing&&(leg<.08||leg>=.42&&leg<.61||leg>=.92||elapsed>398))cache.running=true;
       const cycle=cache.running?model.clips.run2:model.clips.walk2;
       const strideLength=4*Math.abs(cycle[0][18]-cycle[3][18])*factor;
       const fallback=dt*(cache.running ? .00209 : .00194);
       const step=distance==null||distance>35?fallback:distance/strideLength;
       // High refresh panels can paint a few times between samples of
       // the trail. Carry at most one 30 Hz update of unused stride.
       if(cache.moving&&!cache.launching){
         const rate=cache.running ? .00309 : .00235;
         const limit=(dt+cache.credit)*rate;
         const change=Math.min(limit,step);
         cache.cycles+=change;
         cache.credit=Math.min(33,(limit-change)/rate)
       }
       key=(cache.running?'run':'walk')+row;
       i=Math.floor(cache.cycles%1*model.clips[key].length);
       cache.leg=cache.cycles%1
     }
     cache.launching=key.startsWith('launch');
     cache.lastRow=row;
     cache.lastFacing=facing
   }else{
     if(cache.moving&&!still){
       // Pick the approaching heel from the actual last moving frame.
       const foot=cache.leg<.26||cache.leg>=.76?'L':'R';
       const stopKey=(cache.running?'halt':'ease')+foot+cache.lastRow;
       const length=cache.running?267:cache.launching?132:192;
       if(model.clips[stopKey])cache.stop={at:now,key:stopKey,length};
       cache.settled=now+length
     }
     const stop=cache.stop;
     if(!still&&stop&&now-stop.at<stop.length){
       key=stop.key;facing=cache.lastFacing;
       i=Math.floor((now-stop.at)*model.clips[key].length/stop.length)
     }else{
       cache.stop=null;
       key='rest'+row;
       const breath=cache.settled?(now-cache.settled)/(2260+role*63):now/2390+role*.219;
       i=still?0:Math.floor(Math.max(0,breath)%1*model.clips[key].length)
     }
   }
   cache.last=now;cache.moving=moving;
   const running=!!cache.running;
   const frames=model.clips[key];
   if(!frames)return false;
   const entry=frames[i],kit=PartyFittings.read(role);
   const hash=[id,key,i,kit.weapon&&kit.weaponID,kit.armor&&kit.armorID,kit.charm&&kit.charmID,kit.metal,kit.plate].join('/');
   if(cache.key!==hash){
     const c=cache.sprite.getContext('2d');
     c.resetTransform();c.clearRect(0,0,c.canvas.width,c.canvas.height);
     c.setTransform(1.36,0,0,1.36,136,188);
     compose(c,page,key,i,kit,false);
     cache.key=hash
   }
   g.save();

   g.translate(u,v);g.scale((facing===3?-1:1)*factor,factor);
   g.shadowBlur=0;g.shadowColor='transparent';g.shadowOffsetY=0;
   const theme=place||window.OpenPaintedMaps?.layout?.theme||'forest';
   const paint=themes[theme]||themes.forest;
   // Ground the planted foot independently of the body bob or camera zoom.
   for(const j of [18,20]){
     const x=entry[j],y=entry[j+1];
     if(y<-10)continue;
     g.fillStyle='#100e166b';g.beginPath();g.ellipse(x,0,8.07,2.38,0,0,tau);g.fill()
   }
   if(moving&&!cache.launching){
     const n=i%6;
     if(n<4){
       const x=entry[i<6?18:20],off=row===2?-5:0;
       g.save();g.globalAlpha*=.66*(1-n*.22);
       g.fillStyle=paint[1];g.strokeStyle=paint[1];g.lineWidth=.98;
       if(theme==='coast'){g.beginPath();g.ellipse(x+off,0,9+3*n,2+n,0,0,tau);g.stroke()}
       else for(let k=0;k<(running?3:1);k++){
         g.beginPath();g.arc(x+off*(n+1)-k*5,-.66-k*1.9-n*1.34,2.1-n*.31,0,tau);g.fill()
       }
       g.restore()
     }
   }
   g.drawImage(cache.sprite,-136/1.36,-188/1.36,cache.sprite.width/1.36,cache.sprite.height/1.36);
   g.restore();return true
 }
 // Existing illustrations and the original equipment renderer remain a fallback
 // for future roster entries or rewards that have no fitted pose artwork.
 const fitted=new Set('thorin brom lira seren branna dain aeris maelin kestrel orin rowan nyra iden eldric'.split(' '));
 function fittedFor(s){
   const catalog=window.PartyFittings?.catalog;
   if(!catalog||!s?.campaign||!window.PartyAppearance||!window.ActorClips)return false;
   const c=s.campaign;
   for(let i=0;i<4;i++){
     const id=PartyAppearance.member(s,i);
     if(PARTY_V3[id]?.guildHero)continue;
     if(!fitted.has(id)||broken.has(id)||broken.has(id+'-stance')||broken.has(id+'-travel'))return false;
     const kit=c.equipmentLoot?.loadouts?.[i];
     for(const item of [kit?.weapon,kit?.armor,kit?.accessory||c.progression?.gear?.[i]?.accessory]){
       if(item&&!catalog[item])return false
     }
   }
   return true
 }
 function prepareEquipment(s){
   if(!fittedFor(s))return false;
   for(let role=0;role<4;role++)PartyFittings.read(role,s);
   return true
 }
 async function figure(s,role,trial){
   const id=PartyAppearance.member(s,role);
   if(!fitted.has(id)||trial&&Object.values(trial).some(k=>k&&!PartyFittings.catalog?.[k]))return null;
   let page=ensure(id,'stance');
   const kit=PartyFittings.read(role,s,trial);
   if(page?.pending){await page.promise;page=ensure(id,'stance')}
   if(kit.image&&!kit.image.complete)try{await kit.image.decode()}catch{}
   if(!page?.model||kit.image?.complete&&!kit.image.naturalWidth)return null;
   const surface=canvas(420,420),ctx=surface.getContext('2d');
   const scale=2.99*page.model.scale;
   ctx.translate(195,387);ctx.scale(scale,scale);
   compose(ctx,page,'idle',0,PartyFittings.read(role,s,trial),false);
   surface.dataset.equippedMember=id;
   return surface
 }
 async function preview(actor,s,role){
   const surface=await figure(s,role);
   if(!surface||!actor.isConnected)return false;
   surface.style.cssText='display:block;width:100%;height:100%;object-fit:contain';
   surface.setAttribute('aria-hidden','true');
   actor.replaceChildren(surface);actor.dataset.equippedMember=surface.dataset.equippedMember;return true
 }
 function procession(actor,config,frame){
   if(!actor.el.matches('#arrival-party .story-hero,#journey-party .story-hero,#road-party .story-hero,#map-party .story-hero'))return false;
   const id=window.CombatPoses?.[actor.config.image]?.[0]||actor.config.motionMember;
   if(!id||!fitted.has(id))return false;
   const page=ensure(id,'travel'),surface=actor.portrait;
   const redraw=()=>{if(actor.frame===frame&&actor.portrait?.isConnected)actor.drawIsolated(config,frame)};
   if(!page)return false;
   if(page.pending){
     const token={};listeners.set(actor,token);
     page.promise.then(()=>{if(listeners.get(actor)===token)redraw()});return true
   }
   listeners.delete(actor);
   if(MotionPreference.reduced())paused.set(actor.el,redraw);
   const model=page.model,key=actor.state==='walk'&&!MotionPreference.reduced()?'walk2':'rest2';
   const seq=model.clips[key],index=key==='walk2'?Math.floor((performance.now()/520+model.role*.165)*seq.length)%seq.length:0;
   const g=surface.getContext('2d'),s=surface.width/126*model.scale;
   g.save();g.resetTransform();g.clearRect(0,0,surface.width,surface.height);
   g.translate(surface.width*.47,surface.height*.96);g.scale(s,s);
   compose(g,page,key,index,PartyFittings.read(model.role),false);g.restore();
   actor.el.dataset.partyPose=id+':'+key+':'+index;return true
 }
 function snapshot(){
   return {profiles:[...profiles.keys()],failures:[...broken],pages:[...images.keys()],
    pixels:[...images.values()].reduce((a,b)=>a+(b.pixels||0),0),steps:[...stepCache].map(([role,c])=>[role,c.key])}
 }
 window.PartyMotion={compose,member,mapSheet,pace,stepping:()=>[...stepCache.values()].some(c=>performance.now()-c.last<320&&(c.moving||c.stop)),battle,battlePose,origin,travel,preload,snapshot,fittedFor,prepareEquipment,figure,preview,procession,release:el=>paused.delete(el)}
})();
