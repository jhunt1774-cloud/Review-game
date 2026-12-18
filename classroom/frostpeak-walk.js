(() => {
 'use strict';
 const canvas = document.querySelector('canvas');
 const ctx = canvas.getContext('2d');
 const status = document.querySelector('#location');
 const overview = document.querySelector('#overview');
 const destinations = document.querySelector('#destination');
 const saveKey = 'web-wizardry-frostpeak-walk-v1';
 const area = new URLSearchParams(location.search).get('area')==='mine'?'mine':'pass';
 const inMine = area==='mine';
 const asset = inMine?'frostpeak-mine':'frostpeak';
 const mineInteractions = {
  'Pass exit':['exit','Return to the pass'],
  'Miner shelter':['shelter','Search the miners’ shelter'],
  'Hoist alcove':['hoist','Inspect the hoist'],
  'Vault door':['vault','Inspect the vault door'],
 };
 const prismOrder=['Amber','Azure','Violet'];
 const enterArea = next => {
  const url=new URL(location.href);
  if(next==='mine')url.searchParams.set('area','mine');
  else url.searchParams.delete('area');
  location.assign(url);
 };
 const keys = new Map([
  ['w',[0,-1]],['arrowup',[0,-1]],['s',[0,1]],['arrowdown',[0,1]],
  ['a',[-1,0]],['arrowleft',[-1,0]],['d',[1,0]],['arrowright',[1,0]]
 ]);
 const neighbors = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
 const loadImage = async url => {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
 };
 const clamp = (value, max) => Math.max(0,Math.min(max,value));

 async function start() {
  const [art,actor,data] = await Promise.all([
   loadImage('assets/'+asset+'-painted-preview.webp'),
   loadImage('assets/lira-painted-walk.webp'),
   fetch('assets/'+asset+'-floor.json').then(response => {
    if(!response.ok) throw Error('Missing Frostpeak floor');
    return response.json();
   })
  ]);
  const {w,h,marks,foreground} = data;
  const grid = Uint8Array.from(atob(data.floor),byte=>byte.charCodeAt(0));
  const W = art.naturalWidth, H = art.naturalHeight;
  const held = new Set();
  const cell = (x,y) => {
   const a=Math.floor(x/W*w),b=Math.floor(y/H*h);
   return a<0||a>=w||b<0||b>=h ? -1 : b*w+a;
  };
  const center = i=>({x:(i%w+.5)*W/w,y:(Math.floor(i/w)+.5)*H/h});
  const point = mark=>({x:mark.x*W,y:mark.y*H});
  const entry=marks[inMine?'Pass exit':'Trailhead'];
  let pos=point(entry), route=[], frame=0, previous=0, dir=0, phase=0;
  let view={x:0,y:0,w:W,h:H}, fullMap=false;
  const expedition={journal:false,aid:null,treated:false,mineSurveyed:false,mineLead:null,vaultSurveyed:false,prismAligned:false,prismheartCleared:false,potions:2,health:70};
  const goal=document.querySelector('#expedition-goal');
  const pack=document.querySelector('#expedition-pack');
  const interact=document.querySelector('#expedition-interact');
  const dialog=document.querySelector('#expedition-choice');
  const title=document.querySelector('#expedition-title');
  const copy=document.querySelector('#expedition-copy');
  const actions=document.querySelector('#expedition-actions');
  let saveTimer;
  try {
   const saved=JSON.parse(localStorage.getItem(saveKey));
   if(saved&&(saved.area||'pass')===area&&grid[cell(saved.x*W,saved.y*H)]) pos=point(saved);
   else if(!inMine&&saved?.area==='mine')pos=point(marks['Mine entrance']);
   if(saved?.expedition?.journal===true) {
    expedition.journal=true;
    expedition.aid=['passed','helped'].includes(saved.expedition.aid)?saved.expedition.aid:null;
    expedition.treated=expedition.aid==='helped'&&saved.expedition.treated===true;
    expedition.mineSurveyed=saved.expedition.mineSurveyed===true;
    if(expedition.mineSurveyed&&['shelter','hoist'].includes(saved.expedition.mineLead)) {
     expedition.mineLead=saved.expedition.mineLead;
     expedition.vaultSurveyed=saved.expedition.vaultSurveyed===true;
     expedition.prismAligned=expedition.vaultSurveyed&&saved.expedition.prismAligned===true;
     expedition.prismheartCleared=expedition.prismAligned&&saved.expedition.prismheartCleared===true;
    }
    expedition.potions=expedition.aid==='helped'?1:2;
    expedition.health=expedition.treated?95:70;
   }
  } catch {}
  if(inMine&&!expedition.mineSurveyed){enterArea('pass');return;}
  if(inMine&&expedition.prismAligned)try {
   const receipt='web-wizardry-frostpeak-prismheart-return';
   if(sessionStorage.getItem(receipt)==='victory') {
    expedition.prismheartCleared=true;
    pos=point(marks['Vault door']);
    save();
    sessionStorage.removeItem(receipt);
   }
  } catch {}
  if(inMine) {
   document.title='Frostpeak Mine · Expedition preview';
   document.querySelector('h1').textContent='Frostpeak Mine';
   document.querySelector('#trailhead').textContent='Return to the portal';
   destinations.replaceChildren(new Option('Walk to a landmark…',''),...['Pass exit','Supply camp','Miner shelter','Hoist alcove','Vault door'].map(name=>new Option(name)));
  }
  function save() {
   try {localStorage.setItem(saveKey,JSON.stringify({x:pos.x/W,y:pos.y/H,area,expedition}));} catch {}
  }
  function remember() {
   clearTimeout(saveTimer);
   saveTimer=setTimeout(save,120);
  }
  function say(value) {
   if(status.textContent!==value) status.textContent=value;
  }
  function locate() {
   let closest=inMine?'Mine passage':'Frostpeak trail', distance=34;
   for(const [name,mark] of Object.entries(marks)) {
    const d=Math.hypot(mark.x*W-pos.x,mark.y*H-pos.y);
    if(d<distance) {closest=name;distance=d;}
   }
   say(closest);
   updateExpedition(closest);
  }
  function updateExpedition(location) {
   const task=inMine?(expedition.prismheartCleared?'Prismheart playtest passed. Return to the pass through the portal.':
    expedition.prismAligned?'Prism seal recorded. Return to the pass through the portal.':
    expedition.vaultSurveyed?'Vault surveyed. Align the prism lock at the door.':
    expedition.mineLead?'Follow the upper terrace to inspect the vault door.':'Choose the western miners’ shelter or the eastern hoist for a clue.'):
    !expedition.journal?'Find the journal by the wrecked cart.':
    expedition.mineSurveyed?'Expedition survey complete. '+(expedition.treated?'Mine approach mapped.':
     expedition.aid==='helped'?'Treatment is still available at the station.':'You can still return to help the climbers.'):
    expedition.treated?'Cross the bridge and survey the mine entrance.':
    expedition.aid==='helped'?'Field medic available at the climbing station.':
    expedition.aid==='passed'?'Follow the bridge and switchbacks to the mine, or return to help the climbers.':
    'The journal points to injured climbers at the climbing station.';
   const supplies=expedition.potions+' healing potions · '+expedition.health+'% HP';
   if(goal.textContent!==task)goal.textContent=task;
   if(pack.textContent!==supplies)pack.textContent=supplies;
   const journal=location==='Journal'&&!expedition.journal;
   const station=location==='Climbing station'&&expedition.journal;
   const mine=location==='Mine entrance'&&expedition.journal;
   if(inMine) {
    const mineInteraction=mineInteractions[location];
    interact.hidden=!mineInteraction;
    if(mineInteraction) {
     interact.dataset.place=mineInteraction[0];
     interact.textContent=mineInteraction[1]+' · E';
    }
    return;
   }
   const label=journal?'Read the journal · E':station?
    (expedition.aid==='helped'?'Visit the field medic · E':'Speak to the climbers · E'):mine?(expedition.mineSurveyed?'Enter Frostpeak Mine · E':'Survey the mine approach · E'):'';
   if(interact.textContent!==label)interact.textContent=label;
   interact.hidden=!label;
   interact.dataset.place=journal?'journal':station?'station':mine?'mine':'';
  }
  function choice(label,act) {
   const button=document.createElement('button');
   button.type='button';
   button.textContent=label;
   button.onclick=()=>{
    if(!dialog.open)return;
    act();
    save();
    dialog.close();
    locate();
   };
   actions.append(button);
  }
  function alignPrism() {
   copy.textContent='“First the lantern’s amber flame. Then the glacier’s azure heart. Last the violet night.”';
   const status=document.createElement('p');
   status.setAttribute('role','status');
   actions.append(status);
   let picked=0;
   for(const color of ['Violet','Amber','Azure']) {
    const button=document.createElement('button');
    button.type='button';
    button.textContent=color;
    button.onclick=()=>{
     if(!dialog.open||expedition.prismAligned)return;
     if(color!==prismOrder[picked]) {
      picked=0;
      status.textContent='The lights faded. Start again with the first crystal.';
      return;
     }
     picked++;
     if(picked<prismOrder.length) {
      status.textContent=prismOrder.slice(0,picked).join(' → ')+' aligned.';
      return;
     }
     expedition.prismAligned=true;
     save();
     actions.replaceChildren();
     copy.textContent='The prism lights up and reveals its seal. You sketch it in the expedition journal.';
     offerCampaignPlaytest();
     dialog.querySelector('form button').focus();
     locate();
     paint();
    };
    actions.append(button);
   }
  }
  function offerCampaignPlaytest() {
   const link=document.createElement('a');
   link.href='index.html?playtest=frostpeak-vault';
   link.textContent='Open Prismheart combat playtest';
   actions.append(link);
  }
  interact.onclick=()=>{
   if(interact.hidden||dialog.open)return;
   route=[];
   held.clear();
   phase=0;
   paint();
   if(interact.dataset.place==='journal') {
    expedition.journal=true;
    save();
    locate();
    canvas.focus();
    return;
   }
   const place=interact.dataset.place;
   if(place==='exit'||place==='mine'&&expedition.mineSurveyed) {
    save();
    enterArea(place==='exit'?'pass':'mine');
    return;
   }
   actions.replaceChildren();
   if(place==='shelter'||place==='hoist') {
    title.textContent=place==='shelter'?'Miners’ shelter':'Hoist alcove';
    copy.textContent=place==='shelter'?'The miners’ sketch marks the upper terrace as the way to the vault.':'The hoist log shows that supplies were carried to the vault by the upper terrace.';
    if(!expedition.mineLead)choice('Record this clue',()=>{expedition.mineLead=place;});
   } else if(place==='vault') {
    title.textContent='Frostpeak vault';
    if(expedition.prismAligned) {
     copy.textContent=expedition.prismheartCleared?'The expedition journal records the seal and your Prismheart playtest victory.':'The prism lights are steady. The seal is already in the expedition journal.';
     offerCampaignPlaytest();
    }
    else if(expedition.vaultSurveyed)alignPrism();
    else {
     copy.textContent=expedition.mineLead?'The route matches your clue. Record the markings on the sealed door.':'Check the miners’ shelter or hoist for a clue to this entrance.';
     if(expedition.mineLead)choice('Record the vault markings',()=>{expedition.vaultSurveyed=true;});
    }
   } else if(place==='mine') {
    title.textContent='Mine approach';
    copy.textContent='From the timber bridge, the east switchbacks lead to this mine entrance. Record the route in the expedition journal.';
    choice('Record the route',()=>{expedition.mineSurveyed=true;});
   } else if(expedition.aid==='helped') {
    title.textContent='Expedition field medic';
    copy.textContent=expedition.treated?'The medic has used the available supplies.':'The medic can restore 25% max HP once.';
    if(!expedition.treated)choice('Accept treatment',()=>{
     expedition.treated=true;
     expedition.health=Math.min(100,expedition.health+25);
    });
   } else {
    title.textContent='Injured climbing party';
    copy.textContent='The climbers need a healing potion. Help them set up a medic here, or keep your supplies and continue toward the mine.';
    choice('Help the climbers · 1 healing potion',()=>{
     expedition.aid='helped';
     expedition.potions--;
    });
    choice('Continue toward the mine',()=>{expedition.aid='passed';});
   }
   dialog.showModal();
  }
  function plan(x,y) {
   const startCell=cell(pos.x,pos.y),goal=cell(x,y);
   if(!grid[goal]||!grid[startCell]) return false;
   const parents=new Int32Array(w*h).fill(-1),queue=new Int32Array(w*h);
   let head=0,tail=1;
   queue[0]=startCell;
   parents[startCell]=startCell;
   while(head<tail&&parents[goal]===-1) {
    const id=queue[head++],a=id%w,b=Math.floor(id/w);
    for(const [dx,dy] of neighbors) {
     const nx=a+dx,ny=b+dy,next=ny*w+nx;
     if(nx<0||nx>=w||ny<0||ny>=h||!grid[next]||parents[next]!==-1) continue;
     if(dx&&dy&&(!grid[b*w+nx]||!grid[ny*w+a]))continue;
     parents[next]=id;
     queue[tail++]=next;
    }
   }
   if(parents[goal]===-1)return false;
   const points=[];
   for(let i=goal;i!==startCell;i=parents[i]) points.push(center(i));
   route=points.reverse();
   route.push({x,y});
   return true;
  }
  function paint() {
   const zoom=fullMap?1:1.75, vw=W/zoom,vh=H/zoom;
   view={x:clamp(pos.x-vw/2,W-vw),y:clamp(pos.y-vh/2,H-vh),w:vw,h:vh};
   const cw=canvas.width,ch=canvas.height,sx=cw/view.w,sy=ch/view.h;
   ctx.drawImage(art,view.x,view.y,vw,vh,0,0,cw,ch);
   ctx.save();
   ctx.scale(sx,sy);
   ctx.translate(-view.x,-view.y);
   if(inMine&&expedition.prismAligned) {
    const door=point(marks['Vault door']), y=door.y-H*.065;
    const glow=ctx.createRadialGradient(door.x,y,2,door.x,y,W*.032);
    glow.addColorStop(0,'#eefcffcc');
    glow.addColorStop(.35,'#71d6ffa0');
    glow.addColorStop(1,'#7b8cff00');
    ctx.fillStyle=glow;
    ctx.fillRect(door.x-W*.032,y-W*.032,W*.064,W*.064);
   }
   const cellW=actor.width/4,cellH=actor.height/4;
   const size=46;
   ctx.drawImage(actor,(Math.floor(phase)%4)*cellW,dir*cellH,cellW,cellH,
    pos.x-size/2,pos.y-size*.94,size,size);
   for(const layer of foreground) {
    if(pos.y/H>=layer.foot)continue;
    ctx.save();
    ctx.beginPath();
    layer.outline.forEach(([x,y],i)=>i?ctx.lineTo(x*W,y*H):ctx.moveTo(x*W,y*H));
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(art,0,0);
    ctx.restore();
   }
   ctx.restore();
  }
  function move(dx,dy,budget) {
   const distance=Math.hypot(dx,dy);
   if(!distance)return true;
   const factor=Math.min(1,budget/distance),x=pos.x+dx*factor,y=pos.y+dy*factor;
   if(!grid[cell(x,y)]||!grid[cell(x,pos.y)]||!grid[cell(pos.x,y)])return false;
   dir=Math.abs(dx)>Math.abs(dy)?(dx>0?2:3):(dy>0?1:0);
   pos={x,y};
   phase+=distance*factor/12;
   return true;
  }
  function tick(now) {
   frame=0;
   const dt=previous?Math.min(.028,(now-previous)/1000):.016;
   previous=now;
   let dx=0,dy=0,budget=dt*146;
   for(const key of held) {const direction=keys.get(key);dx+=direction[0];dy+=direction[1];}
   if(dx||dy)move(dx*50,dy*50,budget);
   else while(route.length&&budget>0) {
    const target=route[0],x=target.x-pos.x,y=target.y-pos.y,distance=Math.hypot(x,y);
    if(!move(x,y,budget)) {route=[];break;}
    if(distance<=budget+.001)route.shift();
    budget-=distance;
   }
   if(route.length||held.size)wake();
   else {phase=0;previous=0;remember();}
   locate();
   paint();
  }
  function wake() {if(!frame)frame=requestAnimationFrame(tick);}
  function go(x,y) {
   if(plan(x,y))wake();
   else {route=[];say('Choose the trail or a clear terrace.');}
  }
  canvas.addEventListener('pointerdown',event=>{
   canvas.focus();
   const bounds=canvas.getBoundingClientRect();
   go(view.x+(event.clientX-bounds.left)/bounds.width*view.w,
      view.y+(event.clientY-bounds.top)/bounds.height*view.h);
  });
  canvas.addEventListener('keydown',event=>{
   const key=event.key.toLowerCase();
   if(key==='e'&&!interact.hidden) {
    event.preventDefault();
    interact.click();
    return;
   }
   if(!keys.has(key))return;
   event.preventDefault();
   route=[];
   held.add(key);
   wake();
  });
  window.addEventListener('keyup',event=>held.delete(event.key.toLowerCase()));
  canvas.addEventListener('blur',()=>held.clear());
  window.addEventListener('pagehide',save);
  dialog.addEventListener('close',()=>canvas.focus());
  overview.onclick=()=>{
   fullMap=!fullMap;
   overview.textContent=fullMap?'Follow the party':'Show full map';
   overview.setAttribute('aria-pressed',String(fullMap));
   paint();
  };
  destinations.onchange=()=>{
   const mark=marks[destinations.value];
   if(mark)go(mark.x*W,mark.y*H);
   destinations.selectedIndex=0;
   canvas.focus();
  };
  document.querySelector('#trailhead').onclick=()=>{
   route=[];
   held.clear();
   pos=point(entry);
   phase=0;
   locate();
   paint();
   remember();
   canvas.focus();
  };
  locate();
  paint();
 }
 start().catch(()=>{status.textContent='Frostpeak could not load.';});
})();
