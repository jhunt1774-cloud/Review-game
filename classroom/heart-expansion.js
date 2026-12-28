/* The 17-area adventure owns these discoveries. No secondary character save. */
(()=>{
'use strict';
const H=window.HeartExpansion={}, api=window.HearthvaleActions;
const el=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;return n};
const btn=(text,fn)=>{const b=el('button',text);b.type='button';b.onclick=fn;return b};
const still=()=>document.getElementById('movement-mode')?.value==='still'||matchMedia('(prefers-reduced-motion: reduce)').matches;
const pets=[
 ['fox','Ember','Wood fox','Clear Mossgate','m0'],
 ['raven','Ink','Moon raven','Recover the Twin Ravens charm','dungeon'],
 ['bee','Nectar','Honey bee','Find the Amber Hollow keepsake','amber-hollow'],
 ['wolf','Flurry','Snow wolf','Find the Frostpeak journal','region-1'],
 ['dragon','Copper','Clockwork drake','Find the copper seed','clockwork-garden'],
 ['serpent','Foam','Sea serpent','Find the coastal chart','region-3'],
 ['fire','Cinder','Fire dragon','Find the forgekeeper’s key','region-4']
];
// The small trail poses, clue portraits and village residents share one
// cached WebP per earned appearance. Names and bonds stay in hearthLife.
const images=new Map();
function portrait(p,evolved){
 const key=p[0]+(evolved?'-crown':'');
 if(!images.has(key)){
  const img=new Image();img.alt=p[2];img.decoding='async';
  img.src='assets/painted-trail/'+key+'.webp';
  images.set(key,img)
 }
 return images.get(key)
}
function allDone(c){return new Set([...(c.completed||[]),...(c.heartJourney?.completed||[]),...(c.returnRoute?.completed||[]),...HeartLegends.collect(c)])}
const info=c=>c.hearthLife||{};
const earned=(c,p)=>allDone(c).has(p[4]);
function save(c,updates,status){
 const old=c.hearthLife;c.hearthLife={...info(c),...updates};
 if(!api.persist()){c.hearthLife=old;status('Finish traveling before making changes.');return false}
 status(document.getElementById('save-status').textContent);return true;
}
const bond=(c,p)=>Math.min(3,Math.max(0,HeartLegends.count(c)-(info(c).starts?.[p[0]]??HeartLegends.count(c))));
const petName=(c,p)=>info(c).names?.[p[0]]||p[1];
H.friend=c=>{
 const p=pets.find(x=>x[0]===info(c).friend);
 if(!p||!earned(c,p))return null;
 return {name:petName(c,p),image:portrait(p,bond(c,p)===3).cloneNode()}
};
function petsPage(host,s,status){
 const c=s.campaign;
 let choice=pets.find(p=>p[0]===info(c).friend)||pets.find(p=>earned(c,p))||pets[0];
 function render(){
  const own=earned(c,choice),id=choice[0],active=info(c).friend===id,stars=bond(c,choice);
  const strip=el('div','','life-strip');
  for(const p of pets){
   const b=btn('',()=>{choice=p;render();stripFocus(p)});
   b.setAttribute('aria-pressed',String(p===choice));b.dataset.earned=earned(c,p);
   b.append(portrait(p,bond(c,p)===3).cloneNode(),el('span',p[2]));strip.append(b);
  }
  function stripFocus(p){host.querySelector('.life-strip').children[pets.indexOf(p)].focus()}
  const row=el('div','','life-row'),art=portrait(choice,stars===3).cloneNode(),copy=el('div');
  copy.append(el('strong',petName(c,choice)+' · '+choice[2]));
  const remaining=17-HeartLegends.count(c);
  copy.append(el('p',own?(stars===3?'Crowned companion · Your discoveries earned a gold crown.':(remaining?'Find '+Math.min(3-stars,remaining)+' more keepsakes for a crown.':'Invite this friend to receive a crown.')):choice[3]+' to befriend this companion.'));
  if(own){
   if(active){
    const clue=Object.keys(HeartLegends.sites).find(key=>!HeartLegends.collect(c).includes(key));
    if(clue)copy.append(el('small',petName(c,choice)+'’s clue · '+HeartLegends.clue(c,clue)));
   }
   const input=el('input');input.maxLength=18;input.value=petName(c,choice);input.setAttribute('aria-label','Companion name');
   const update=()=>{const name=input.value.trim().slice(0,18)||choice[1];
    if(save(c,{names:{...info(c).names,[id]:name}},status)){render();host.querySelector('input').focus()}
   };
   input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();update()}};
   const change=btn(active?'Rest at home':'Join my party',()=>{
    const starts={...info(c).starts};starts[id]??=Math.min(14,HeartLegends.count(c));
    if(save(c,{friend:active?null:id,starts},status)){render();stripFocus(choice)}
   });
   copy.append(input,btn('Rename',update),change);
  }
  row.append(art,copy);host.replaceChildren(strip,row);
 }
 render();
}
const pages=[['Friends',petsPage]];
H.menu=(body,s,status)=>{
 const tabs=el('div','','life-tabs'),host=el('div','','life-pane');body.append(tabs,host);
 pages.forEach(([name,render],i)=>tabs.append(btn(name,()=>{
   [...tabs.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
   status('');host.replaceChildren();render(host,s,status);
 })));
 tabs.firstChild.click();
};
const painters=[];
H.paint=(map,s)=>{for(const paint of painters)paint(map,s)};
const friendSizes={fox:34,raven:31,bee:23,wolf:38,dragon:37,serpent:34,fire:37};
let cache;
function companion(c){
 const life=info(c),id=life.friend;
 if(!id)return null;
 const h=c.heartJourney||c.returnRoute,q=c.forestQuest||h?.quest,r=q?.road;
 const token=[id,c.completed.length,h?.completed?.length,r?.finds?.length,r?.valleyDone?.length,q?.ranger,r?.charm,life.starts?.[id]].join(':');
 if(cache?.c!==c||cache.token!==token){
  const p=pets.find(x=>x[0]===id);if(!p||!earned(c,p))return null;
  const growth=bond(c,p);
  cache={c,token,id,img:portrait(p,growth===3),size:friendSizes[id]+growth*1.45}
 }
 return cache.img.naturalWidth?cache:null
}
// Feet stay at the sampled point. Only the bee hovers when the party stops.
function trailFriend(ctx,pet,x,y,left,walking,time,scale=1){
 const size=pet.size*scale,fly=pet.id==='bee',pace=still()?0:Math.abs(Math.sin(time*9));
 const lift=fly?(10+pace*3)*scale:walking?pace*2.3*scale:0;
 ctx.save();ctx.translate(x,y);if(left)ctx.scale(-1,1);
 ctx.fillStyle=fly?'#16251642':'#0d1c1670';ctx.beginPath();
 ctx.ellipse(-size*.045,0,size*.37,size*.096,0,0,Math.PI*2);ctx.fill();
 ctx.drawImage(pet.img,-size/2,2*scale-size-lift,size,size);
 ctx.restore()
}
// Test the space between the first two sets of footprints, then the two
// shoulders. Hold a side through small turns to keep the companion steady.
function footing(world,x,y){
 if(!world?.cells)return 1;
 if(x<0||x>=100||y<0||y>=100)return 0;
 const i=Math.floor(y*world.height/100)*world.width+Math.floor(x*world.width/100);
 const cell=world.cells[i];
 return cell===1||cell===3?cell:0
}
function companionSpot(pet,party,mid,side,scale,ground){
 const lead=party[0],dx=(mid.x-lead.x)/scale,dy=(mid.y-lead.y)/scale;
 if(Math.abs(dx)>21)side=Math.sign(dx);
 else side=pet.side||side;
 const px=Math.max(-56,Math.min(56,dx)),py=Math.max(-39,Math.min(39,dy));
 const deck=ground(lead.x,lead.y)===3;
 let best,cost=Infinity;
 function trySpot(u,v,rank){
  const x=lead.x+u*scale,y=lead.y+v*scale;
  const floor=ground(x,y);
  if(!floor)return;
  let weight=rank+(deck&&floor!==3?260:0);
  for(const p of party){
   // Approximate the lower body and head separately from the feet.
   const gap=Math.hypot((x-p.x)/scale,Math.max(0,(y-p.y)/scale-pet.size*.7,(p.y-y)/scale-43));
   weight+=Math.max(0,(deck?28:37)-gap)**2
  }
  if(weight<cost){best={x,y};cost=weight}
 }
 // On narrow bridges follow the line between the party's footprints.
 if(deck&&Math.abs(px)>20)trySpot(px,py,0);
 if(!deck&&Math.abs(px)>27)trySpot(px,py+17,0);
 if(cost>0)trySpot(side*39,py+(deck?0:15),6);
 if(cost>8)trySpot(-side*39,deck?0:13,20);
 if(cost>24)trySpot(side*29,53,37);
 if(cost>45)trySpot(-side*29,53,47);
 if(cost>48){
  trySpot(dx,dy,50);trySpot(side*38,-12,55);trySpot(-side*38,-12,61);
  trySpot(0,-48,66);trySpot(0,42,73)
 }
 if(!best)return null;
 pet.side=best.x>lead.x?1:-1;
 return best
}
H.follower=(ctx,objects,toScreen,c,time)=>{
 const unit=MapWalkers.renderers[MapWalkers.leader||0],pos=unit?.position,pet=companion(c);
 if(!pos||!pet)return;
 const party=[toScreen(pos.x,pos.y)];
 for(const h of MapWalkers.renderers){
  const p=h.position;
  if(h!==unit&&p&&h.opacity!==0)party.push(toScreen(p.x,p.y))
 }
 const behind=PartyTrail.history.length?PartyTrail.sample((PartyTrail.lastGap||PartyTrail.spacing)*.5):pos;
 const frame=ForestRenderer.cameraFrame;
 const ground=(x,y)=>{
  if(!frame)return 1;
  const u=(x+frame.camera.x)*100/frame.size.width,v=(y+frame.camera.y)*100/frame.size.height;
  return footing(ForestWorld,u,toScreen.flat?WildwoodBoard.unproject(u,v).y:v)
 };
 const slot=companionSpot(pet,party,toScreen(behind.x,behind.y),unit.direction==='west'?1:-1,1,ground);
 if(!slot)return;
 const {x,y}=slot;
 const left=x>party[0].x;
 objects.push({y,draw(){trailFriend(ctx,pet,x,y,left,unit.walking,time)}})
};
// Mill Road has its own camera and trail coordinates.
H.roadFriend=(ctx,c,slots,walking,size,world)=>{
 const pet=companion(c),lead=slots[0];
 if(!pet||!lead)return;
 const scale=size/70,party=slots.filter(f=>f.alpha>.5).map(f=>({x:f.p.x*18,y:f.p.y*12}));
 const a=party[0],b=party[1]||a;
 if(!a)return;
 const slot=companionSpot(pet,party,{x:(a.x+b.x)/2,y:(a.y+b.y)/2},lead.facing===3?1:-1,scale,
  (x,y)=>footing(world,x/18,y/12));
 if(!slot)return;
 const {x,y}=slot;
 trailFriend(ctx,pet,x,y,x>a.x,walking,performance.now()/1000,scale)
};

const crests=[['Pine','#106051','♠'],['Sun','#aa472f','☀'],['Moon','#474580','☽'],['Rose','#942f57','✿']];
const colors=['Honey','Lilac','Sea glass'];
const choice=(value,max)=>Number.isInteger(value)&&value>=0&&value<max?value:0;
function decor(host,s,status){
 const c=s.campaign,a=info(c);
 host.replaceChildren(el('p','Choose a guild banner and flower bed. Your friends gather by the spring when you return.'));
 for(const [key,title,options] of [['crest','Guild banner',crests.map(x=>x[0])],['garden','Garden',colors],['sky','Light',['Day','Dusk']]]){
  const row=el('div','','life-tabs');
  host.append(el('strong',title),row);
  options.forEach((name,i)=>{
   const b=btn(name,()=>{
    if(save(c,{[key]:i},status)){decor(host,s,status);host.querySelector('[data-style="'+key+i+'"]').focus()}
   });
   b.dataset.style=key+i;b.setAttribute('aria-pressed',String(choice(a[key],options.length)===i));
   if(key==='crest')b.style.borderBottom='5px solid '+crests[i][1];
   row.append(b);
  });
 }
}
pages.push(['Village',decor]);
painters.push((map,s)=>{
 map.querySelector('.life-yard')?.remove();
 const c=s.campaign,a=info(c),yard=el('div','','life-yard'),crest=crests[choice(a.crest,4)];
 yard.setAttribute('aria-hidden','true');
 yard.classList.toggle('evening',a.sky===1);
 for(const x of [42,57]){
  const flag=el('span',crest[2],'life-flag');flag.style.left=x+'%';flag.style.backgroundColor=crest[1];yard.append(flag)
 }
 // Painted garden beds share the village atlas. Preserve the three
 // flower palettes and the player's banner and light choices.
 for(let j=0;j<2;j++){
  const plant=el('canvas','','life-bed');plant.width=plant.height=160;
  plant.style.left=(24+j*42)+'%';yard.append(plant);
  TrailArt.ready('garden',()=>{
   const g=plant.getContext('2d');
   g.filter=['none','hue-rotate(215deg)','hue-rotate(100deg)'][choice(a.garden,3)];
   TrailArt.sprite(g,'garden',80,159,157,147,!!j)
  })
 }
 const friends=pets.filter(p=>earned(c,p)).sort((l,r)=>Number(r[0]===a.friend)-Number(l[0]===a.friend));
 friends.forEach((p,i)=>{
  const im=portrait(p,bond(c,p)===3).cloneNode();
  im.className='life-resident';im.style.left=[58,31,65,24,71,36,76][i]+'%';im.style.bottom=[31,40,42,42,39,52,43][i]+'%';
  yard.append(im)
 });
 if(c.completed.includes('m3'))yard.append(el('div','','life-water'));
 map.prepend(yard);
});


// The light, smoke and spring continue to change as the village recovers.
function square(map,c){
 map.querySelector('.hv-work')?.remove();
 const layer=el('div','','hv-work');
 layer.setAttribute('aria-hidden','true');
 layer.dataset.still=String(still());
 const has=allDone(c),restored=i=>has.has('m'+i);
 const places=[[181,307,151,110],[926,268,140,98],[540,145,144,100],[542,310,115,94]];
 const shadows=places.map(([x,y,rx,ry],i)=>restored(i)?'':'<ellipse fill="url(#hv-dormant)" cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'"/>').join('');
 const smoke=[0,1,2].map(i=>'<ellipse class="hv-smoke" cx="147" cy="107" rx="12" ry="8" style="animation-delay:-'+(i*1.5)+'s" fill="#f7e5ba" opacity=".26"/>').join('');
 const flow=[0,1,2].map(i=>'<ellipse class="hv-pool" cx="538" cy="352" rx="'+(33+i*20)+'" ry="'+(9+i*5)+'" stroke="#c2fff8" opacity=".76" stroke-width="2" fill="none" style="animation-delay:-'+(i*.67)+'s"/>').join('')+
  '<path class="hv-flow" stroke="#c8fff6" d="M529 314q-42 3-46 40m70-40q43 3 47 40m-66-27q-26 1-28 37m48-36q16 1 18 35" stroke-width="3" stroke-linecap="round" fill="none"/>';
 layer.innerHTML='<svg viewBox="0 0 1080 607.5" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">'+
   '<defs><radialGradient id="hv-dormant"><stop stop-color="#0b1f2c" stop-opacity=".83"/><stop offset=".53" stop-color="#172b34" stop-opacity=".62"/><stop offset="1" stop-color="#172832" stop-opacity="0"/></radialGradient>'+
   '</defs>'+shadows+(restored(0)?smoke:'')+(restored(3)?flow:'')+'</svg>';
 map.querySelector('.hv-spring')?.after(layer);
}
painters.push((map,s)=>square(map,s.campaign));

const biomes={
 gorge:'leaf',village:'pollen',mountain:'snow',dungeon:'spark',ruins:'amber',interior:'spark',valley:'pollen',
 'region-0':'leaf',rootbound:'spore','amber-hollow':'pollen','region-1':'snow',frostmine:'spark',
 'region-2':'spark','clockwork-garden':'amber','region-3':'spray','lantern-grotto':'spore','region-4':'ember'
};
﻿// One small decorative silhouette per place, kept clear of navigation hit targets.
const studies={
 gorge:['wing','#ffd26c',18,38],village:['seed','#ffde9b',67,21],
 mountain:['ice','#d0f4ff',73,26],dungeon:['raven','#141329',23,22],
 ruins:['dial','#ffbc56',78,28],interior:['page','#ffe6a3',20,26],
 valley:['wing','#76edca',72,41],'region-0':['seed','#c1fc82',33,32],
 rootbound:['crystal','#8effd6',76,32],'amber-hollow':['bee','#ffbf51',26,31],
 'region-1':['ice','#e7ffff',28,26],frostmine:['crystal','#78cfff',18,46],
 'region-2':['dial','#ffdd82',66,20],'clockwork-garden':['cog','#ffd285',18,29],
 'region-3':['gull','#fffcea',68,18],'lantern-grotto':['lamp','#ffd697',72,42],
 'region-4':['spark','#ff8444',25,42]
};
const motifs={
 wing:'M15 15Q0 -6 2 13Q2 20 11 18Q4 23 11 26L16 19L21 26Q28 23 21 18Q30 20 30 12Q32 -6 17 15Z',
 seed:'M14 18Q-1 15 2 2Q14 1 15 14Q16 0 30 4Q27 16 18 16L16 29Z',
 ice:'M16 1V31M3 9L29 23M3 23L29 9M11 4L16 9L21 4M11 28L16 23L21 28M4 15L9 19L8 25M28 17L23 13L24 7',
 raven:'M1 5Q9 5 15 14L20 12 18 16Q24 7 31 9L23 18 19 18 21 25 13 23 15 19 7 15Z',
 dial:'M16 1L19 12L31 16L19 20L16 31L13 20L1 16L13 12Z M16 7A9 9 0 1 0 16.1 7Z',
 page:'M4 4L14 5L21 2L29 26L19 29L10 27Z M9 11L20 9M11 16L22 14M13 21L21 20',
 crystal:'M16 1L26 12L16 31L6 12Z M16 1L13 13L16 31M6 12L13 13L26 12',
 bee:'M14 13Q4 2 6 13L10 16L1 18L10 21Q20 28 25 17Q22 12 17 14Q21 2 14 6Z M13 15L11 21M18 15L16 23',
 cog:'M14 1H18L19 6L24 8L28 6L31 11L26 15V19L29 24L25 27L20 24L18 31H13L11 25L5 27L2 23L6 18V14L1 10L5 6L11 8Z M16 10A6 6 0 1 0 16.1 10',
 gull:'M1 13Q7 10 16 17Q24 9 31 11Q23 14 16 22Q9 15 1 13Z',
 lamp:'M13 8V5A3 3 0 0 1 19 5V8L26 12L22 26H10L6 12Z M6 12H26M10 23H22M16 26V31',
 spark:'M15 30Q1 22 12 10Q11 16 15 17Q22 9 17 1Q36 18 15 30Z'
};
function habitat(layer,id,healed,small){
 const spec=studies[id];if(!spec)return;
 const [type,color,left,top]=spec;
 const size=small?15:type==='gull'||type==='raven'?32:21;
 const icon=el('span','','place-sign');icon.dataset.shape=type;
 icon.style.cssText='position:absolute;left:'+left+'%;top:'+top+'%;width:'+size+'px;height:'+size+'px;opacity:.86;color:'+(healed?'#a5ffd9':color);
 icon.innerHTML='<svg viewBox="0 0 32 32" width="100%" height="100%"><path d="'+motifs[type]+'" fill="'+(type==='ice'?'none':'currentColor')+'" fill-rule="evenodd" stroke="'+(type==='ice'?'currentColor':'#392416')+'" stroke-linejoin="round" stroke-width="'+(type==='ice'?2:1.3)+'"/></svg>';
 layer.append(icon);
 if(!small&&!still()&&icon.animate){
  const rotate=['dial','cog','ice'].includes(type),fly=['gull','wing','raven','bee'].includes(type);
  const poses=rotate?['rotate(0)','rotate(360deg)']:fly?['translate(-22px,9px)','translate(25px,-15px)','translate(72px,4px)']:['translate(-5px,7px) rotate(-8deg)','translate(7px,-12px) rotate(9deg)'];
  icon.animate(poses.map(transform=>({transform})),{iterations:Infinity,direction:rotate?'normal':'alternate',duration:rotate?24000:fly?8200:5100,easing:rotate?'linear':'ease-in-out'});
 }
}


function atmosphere(host,id,healed,small){
 const biome=biomes[id]||'leaf';
 const existing=host.querySelector(':scope > .life-air');
 if(existing?.dataset.region===id&&existing.dataset.healed===String(healed)&&existing.dataset.rest===String(still()))return;
 existing?.remove();
 const layer=el('div','','life-air '+biome);
 layer.dataset.region=id;layer.dataset.healed=healed;layer.dataset.rest=still();
 layer.setAttribute('aria-hidden','true');habitat(layer,id,healed,small);
 for(let i=0;i<(small?6:12);i++){
  const flake=el('i');
  flake.style.cssText='left:'+(4+i*37%89)+'%;top:'+(8+i*53%68)+'%;animation-delay:-'+(i*.83)+'s;animation-duration:'+(6+i%6)+'s';
  layer.append(flake)
 }
 if(!small){
  const glow=el('span');glow.className='trail-glow';
  glow.style.cssText='position:absolute;inset:0;pointer-events:none;background:linear-gradient(145deg,'+(healed?'#ffe59e24':['snow','spray','spore'].includes(biome)?'#a2dcff21':'#ffbe6318')+',transparent 36%)';
  layer.append(glow)
 }
 if(small)host.insertBefore(layer,host.lastChild);else host.append(layer);
}
H.roadAir=(host,id,done)=>atmosphere(host,id,done,false);
H.region=(host,id,healed)=>atmosphere(host,id,healed,true);
H.world=s=>{
 if(!document.documentElement.hasAttribute('data-full-quest'))return;
 const c=s.campaign,id=c.dungeon?.id||(c.heartJourney?'region-'+c.viewChapter:c.forestQuest?.road?.region==='valley'?'valley':'gorge');
 const lit=id==='valley'?c.completed.includes('valley-ridge-beacon'):id==='gorge'?!!c.forestQuest?.road?.fragment:c.dungeon?RequiredStory.stops.find(t=>t.id===id)?.goals.every(k=>c.completed.includes(k)):c.completed.includes('m'+(4*c.viewChapter+3));
 atmosphere(document.getElementById('world'),id,lit,false);
};
document.getElementById('movement-mode')?.addEventListener('change',()=>{
 for(const layer of document.querySelectorAll('.life-air')){
  layer.dataset.rest=still();
  layer.querySelector('.place-sign')?.remove();
  habitat(layer,layer.dataset.region,layer.dataset.healed==='true',!!layer.closest('aside'));
 }
});


const moves=['Earthshatter','Iron Bastion','Starfall Volley','Dawn Chorus'];
const phases=['Heartwood bloom','Glacial crown','Eclipse mantle','Tempest tide','Sunforge blaze'];
const isBoss=s=>/^m(3|7|11|15|19)$/.test(s.campaign.battleNode);
function chain(s){
 const c=s.campaign, key=c.battleNode+':'+s.encounter;
 if(c.heroChain?.key!==key||s.turn===1&&c.heroChain.turn>1)c.heroChain={key,charge:0,roles:[]};
 return c.heroChain;
}
H.hud=(s,hp)=>{
 const art=document.getElementById('enemy-art');
 let meter=document.getElementById('life-meter');
 if(!meter){
   meter=el('div');meter.id='life-meter';document.getElementById('enemy-hp').after(meter)
 }
 meter.hidden=s.phase!=='battle'||!!s.champions;
 const shifted=!meter.hidden&&isBoss(s)&&s.enemyHp>0&&s.enemyHp<=hp/2;
 art.classList.toggle('life-shift',shifted);
 if(meter.hidden)return;
 const ch=chain(s),phase=phases[Math.floor(s.encounter/4)]||'Awakened';
 art.style.setProperty('--aura',['#75ffc8','#90daff','#d995ff','#37dcea','#ff9247'][Math.floor(s.encounter/4)]||'#ffe894');
 meter.textContent=(shifted?phase+' · ':'')+(ch.charge===2?'Next hit: '+moves[s.actor]:'Team charge '+ch.charge+'/3 · Answer to charge');
 meter.dataset.ready=String(ch.charge===2);
};
H.strike=(s,actor,hp,damage,labels)=>{
 if(!(damage>0)||s.champions)return damage;
 const ch=chain(s);
 ch.turn=s.turn;
 ch.roles.push(actor);
 if(++ch.charge<3)return damage;
 const count=new Set(ch.roles).size;
 ch.roles=[];ch.charge=0;
 const combo=count>=3;
 const extra=[8,4,7,4][actor]+(combo?4:0)+(isBoss(s)&&s.enemyHp<=hp/2?3:0);
 if(actor===1)s.campaign.shield=1;
 if(actor===3){
   const heroes=ForestAdventure.health(s).heroes;
   for(const h of heroes)if(h.hp>0)s.hp[h.index]=Math.min(h.max,h.hp+5);
 }
 const text=(combo?'United · ':'')+moves[actor]+' +'+extra+(actor===1?' · Shield':actor===3?' · Party heal':'');
 labels.push(text);
 const burst=el('div',text,'life-burst');burst.setAttribute('role','status');
 document.getElementById('arena').append(burst);
 if(!still()&&burst.animate)burst.animate([{opacity:0,transform:'translateY(7px)'},{opacity:1,offset:.2},{opacity:1,offset:.8},{opacity:0,transform:'translateY(-14px)'}],1250);
 setTimeout(()=>burst.remove(),1300);
 return damage+extra;
};


const trials={
 gorge:['Find the ranger','trail','Reconstruct the ranger’s route. Each mark is used once.',['Oak','Knot','Brook','Camp']],
 village:['Turn the mill','balance','Fill the millpond to the white line.',7,3,2],
 mountain:['Signal the watch','lights','Light all four signal fires.',[1,0,1,0]],
 dungeon:['Wake the ravens','pairs','Find matching feather seals.',['Dawn','Dusk','Moon']],
 ruins:['Align the orrery','order','Arrange the sky from dawn to midnight.',['Sunrise','Noon','Sunset','Midnight']],
 interior:['Bind the lost book','order','Put the torn chapters back in reading order.',['Page 2','Page 7','Page 12','Page 31']],
 valley:['Water the gardens','balance','Send just enough water down the sluice.',11,5,3],
 'region-0':['Follow the fireflies','trail','Reconstruct the flight through the glade. Each plant is used once.',['Fern','Pine','Reed','Moss']],
 rootbound:['Restore the mural','pairs','Match the carved leaves on the old shrine.',['Ash','Oak','Elm']],
 'amber-hollow':['Guide the swarm','trail','Reconstruct the journey back to the hive.',['Clover','Poppy','Sage','Hive']],
 'region-1':['Mark the safe path','lights','Light all four rescue beacons.',[0,1,0,1]],
 frostmine:['Split the light','balance','Focus the survey lens to the marked strength.',13,6,5],
 'region-2':['Relight the city','lights','Connect all four lanterns.',[0,0,1,0]],
 'clockwork-garden':['Wind the flower','order','Mesh the gears from fewest teeth to most.',['6 teeth','9 teeth','14 teeth','21 teeth']],
 'region-3':['Decode the chart','pairs','Pair the marks on both halves of the chart.',['Sail','Reef','Star']],
 'lantern-grotto':['Ring the ferry bell','trail','Reconstruct the call that guides the ferry home.',['Low','High','Deep','Bright']],
 'region-4':['Temper the hearth','balance','Bring the Sunforge to the marked heat.',17,7,4]
};
const trailNotes={
 gorge:'The party ended at their tents. They crossed water just before that. The rope sign came after the tree.',
 'region-0':'The last light settled on a soft carpet. Needles came just after fronds. The river plant was third.',
 'amber-hollow':'The red flower came just after the one with three leaves. The last visit before home was a fragrant herb.',
 'lantern-grotto':'Start low. The highest note comes before the deepest one. A bright note ends the call.'
};
const stamps=c=>info(c).stamps||{};
const countStamps=c=>Object.keys(trials).filter(k=>stamps(c)[k]).length;
const previousRegion=H.region;
H.region=(side,id,healed)=>{
 previousRegion(side,id,healed);
 const dialog=side.closest('dialog'),s=api.current();
 let go=dialog.querySelector('.life-trial');
 if(!go){
   go=btn('',()=>{});go.className='life-trial';
   dialog.querySelector('.heart-chart').after(go);
 }
 const refresh=()=>{go.textContent=(stamps(s.campaign)[id]?'✓ Replay · ':'Side quest · ')+trials[id][0]+'   ·   '+countStamps(s.campaign)+'/17 stamps'};
 const c=s.campaign,r=(c.forestQuest||c.heartJourney?.quest||c.returnRoute?.quest)?.road;
 const visited=healed||stamps(c)[id]||dialog.querySelector('.heart-world [aria-current]')?.dataset.place===id||
  r?.seen?.includes(id)||(id==='valley'&&r?.valleyDone)||(id==='gorge'&&c.completed.includes('m0'))||
  (id.startsWith('region-')&&c.rewardVisitedRegions?.includes(Number(id.slice(7))));
 go.disabled=!visited;
 if(!visited){go.textContent='Visit this area to unlock its challenge';go.onclick=null;return}
 refresh();go.onclick=()=>playTrial(id,s,side.firstChild.textContent,refresh);
};
function shuffle(arr){
 const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a;
}
function playTrial(id,s,place,refresh){
 const c=s.campaign,[title,type,intro,values,plus,minus]=trials[id];
 const d=el('dialog','','life-puzzle'),head=el('h2',title),note=el('p'),area=el('div','','life-board'),msg=el('p');
 msg.setAttribute('role','status');d.setAttribute('aria-label',title);
 const exit=btn('Back to map',()=>d.close()),reset=btn('Restart',start);
 d.append(el('small',place+' · Optional challenge'),head,el('p',intro),note,area,msg,reset,exit);
 (document.fullscreenElement||document.body).append(d);
 d.onclose=()=>d.remove();d.onkeydown=e=>e.stopPropagation();
 function finish(){
   const first=!stamps(c)[id];
   const team=info(c).team;
   const saved=!first||save(c,{stamps:{...stamps(c),[id]:true},...(team?{team:{...team,hits:Math.min(9,team.hits+3)}}:{})},()=>{});
   area.replaceChildren(el('div','✦','life-seal'));
   note.textContent=saved?(first?'Stamp earned!':'Solved again!'):'Challenge solved';
   msg.textContent=saved?countStamps(c)+' / 17 stamps · See the collection in Hearthvale.':'Return to the world map after travel to save this stamp.';
   refresh();reset.textContent='Play again';exit.focus();
 }
 function start(){
  area.replaceChildren();note.textContent='';msg.textContent='';reset.textContent='Restart';
  const add=(text,fn)=>{const b=btn(text,fn);area.append(b);return b};
  if(type==='balance'){
    let value=0;
    const bar=el('progress');bar.max=values;bar.value=0;bar.setAttribute('aria-label','Current level');
    area.append(bar);
    const move=n=>{
      if(value+n<0||value+n>values+plus){msg.textContent='Outside the safe range. Your level stays the same.';return}
      value+=n;bar.value=Math.min(value,values);
      note.textContent='Target '+values+' · Current '+value;
      msg.textContent='You can go past the target and come back.';
      if(value===values)finish();
    };
    move(0);add('+'+plus,()=>move(plus));add('−'+minus,()=>move(-minus));
  }else if(type==='lights'){
    const lamps=[...values];
    note.textContent='Each switch flips its own light and its neighbors.';
    function show(){[...area.children].forEach((b,i)=>{b.textContent=(i+1)+(lamps[i]?' · On':' · Off');b.setAttribute('aria-pressed',String(!!lamps[i]))})}
    lamps.forEach((_,i)=>add('',()=>{
      for(let j=0;j<4;j++)if(Math.abs(i-j)<=1)lamps[j]=1-lamps[j];
      show();if(lamps.every(Boolean))finish();else msg.textContent=lamps.filter(Boolean).length+' of 4 lit';
    }));show();
  }else if(type==='pairs'){
    let a=null,found=0;
    note.textContent='Turn two tiles at a time. There is no timer.';
    shuffle([...values,...values]).forEach((name,i)=>{
      const b=add('Tile '+(i+1),()=>{
        if(b===a)return;
        if(a&&a.textContent!==name){
          const old=a;old.textContent=old.dataset.back;
          msg.textContent=old.dataset.name+' and '+name+' are different. Try another tile.';
          a=b;b.textContent=name;return;
        }
        b.textContent=name;
        if(!a){a=b;return}
        a.disabled=b.disabled=true;a=null;found++;msg.textContent=found+' pairs matched';
        if(found===values.length)finish();
      });
      b.dataset.back=b.textContent;b.dataset.name=name;
    });
  }else{
    // Keep the evidence available for readers who need more time.
    // Only the party’s own choices are displayed in order.
    if(type==='trail')note.textContent=trailNotes[id];
    const picks=[],choices=shuffle(values);
    if(choices.every((v,j)=>v===values[j]))choices.reverse();
    for(const v of choices){
     const b=add(v,()=>{
      b.disabled=true;picks.push(v);
      msg.textContent=picks.join('  ·  ');
      if(picks.length<values.length)return;
      if(picks.every((val,i)=>val===values[i])){finish();return}
      msg.textContent+='  —  That order didn’t work. Try another.';
      picks.length=0;
      for(const item of area.querySelectorAll('button'))item.disabled=false
     })
    }
  }
 }
 start();d.showModal();
}
pages.push(['Stamps',(host,s)=>{
 const c=s.campaign;
 host.append(el('b',countStamps(c)+' / 17 expedition stamps'),el('p','Choose a place on the world map, then open its side quest. These puzzles never change your grade.'));
 const grid=el('div','','life-stamps');
 for(const [key,[title]] of Object.entries(trials)){
  const b=el('span',(stamps(c)[key]?'✦ ':'◇ ')+title);b.dataset.won=!!stamps(c)[key];grid.append(b);
 }
 host.append(grid);
}]);
painters.push((map,s)=>{
 const n=countStamps(s.campaign);if(!n)return;
 const band=el('span','✦'.repeat(Math.min(5,Math.ceil(n/4))),'life-band');map.querySelector('.life-yard')?.append(band);
});


const symbols='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function teamPanel(host,s,status){
 const c=s.campaign,team=info(c).team;
 const code=el('input');code.maxLength=4;code.placeholder='Room code';code.setAttribute('aria-label','Room code');code.autocomplete='off';
 const join=btn(team?'Switch room':'Join room',()=>{
   const room=code.value.trim().toUpperCase();
   if(room.length!==4||![...room].every(x=>symbols.includes(x))){status('Enter the four characters on the class board.');return}
   if(team?.room===room){status('You are already on this team.');return}
   const token=Array.from(crypto.getRandomValues(new Uint8Array(6)),x=>symbols[x%32]).join('');
   const previous=info(c).rooms||{};
   const entry=previous[room]?.room===room?previous[room]:{room,token,hits:0};
   if(save(c,{team:entry,rooms:{...previous,...(team?{[team.room]:team}:{})}},status))teamPanel(host,s,status);
 });
 host.replaceChildren(el('strong','Class raid · The Briar Crown'),el('p','Enter the room code your teacher shows. Earn a spark for every three correct battle answers or one new atlas stamp. Share your latest code with your teacher.'),code,join);
 if(!team)return;
 host.append(el('h3','Room '+team.room),el('p',Math.floor(team.hits/3)+' / 3 sparks   ·   '+(team.hits>=9?'All sparks earned!':(3-team.hits%3)+' more correct answers for a spark.')));
 if(team.hits>=3){
  const share=el('output',team.room+'-'+team.token+'-'+Math.floor(team.hits/3),'life-share');
  host.append(share,el('small','Only share this contribution code. Your name, answers and grade stay off the board.'));
 }
}
pages.push(['Combat',host=>{
 host.append(el('strong','Land three hits to unleash a finisher'),el('p','A miss keeps your charge. Use three different heroes for 4 extra damage. When a boss glows at half health, finishers deal 3 more damage.'));
 for(const [i,bonus] of ['8 extra damage','4 extra damage and a shield','7 extra damage','4 extra damage and up to 5 HP for each standing hero'].entries()){
  host.append(el('div',HEROES[i].name+' · '+moves[i]+' · '+bonus,'hv-line'));
 }
}]);
H.charge=(c,n=1)=>{
 const t=info(c).team;if(!t||!Number.isInteger(t.hits)||t.hits>=9)return;
 const before=Math.floor(t.hits/3);t.hits=Math.min(9,t.hits+n);
 if(Math.floor(t.hits/3)>before){
  const notice=el('div','Class spark earned! Find your code in Sanctuary → Team.','life-spark');
  notice.setAttribute('role','status');(document.querySelector('dialog.life-puzzle[open]')||document.getElementById('game')).append(notice);
  setTimeout(()=>notice.remove(),3200);
 }
};
pages.push(['Team',teamPanel]);

})();
