/* The 17-area adventure owns these discoveries. No secondary character save. */
(()=>{
'use strict';
const H=window.HeartExpansion={}, api=window.HearthvaleActions;
const el=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;return n};
const btn=(text,fn)=>{const b=el('button',text);b.type='button';b.onclick=fn;return b};
const still=()=>document.getElementById('movement-mode')?.value==='still'||matchMedia('(prefers-reduced-motion: reduce)').matches;
const pets=[
 ['fox','Ember','Wood fox','Clear Mossgate','#e97732','m0'],
 ['raven','Ink','Moon raven','Recover the Twin Ravens charm','#6973b0','dungeon'],
 ['bee','Nectar','Honey bee','Find the Amber Hollow keepsake','#f6b529','amber-hollow'],
 ['wolf','Flurry','Snow wolf','Find the Frostpeak journal','#adc9db','region-1'],
 ['dragon','Copper','Clockwork drake','Find the copper seed','#cf834e','clockwork-garden'],
 ['serpent','Foam','Sea serpent','Find the coastal chart','#30c3b3','region-3'],
 ['fire','Cinder','Fire dragon','Find the forgekeeper’s key','#f35a32','region-4']
];
const images=new Map();
function portrait(p,evolved){
 const [id,,, ,color]=p,key=id+evolved;
 if(images.has(key))return images.get(key);
 const bird=id==='raven',bee=id==='bee',dragon=['fire','dragon'].includes(id),snake=id==='serpent';
 const ears=bird||bee?'':dragon?'<path fill="#ffc668" d="M25 39Q8 22 13 6L35 29M66 35L86 7Q86 27 73 42"/>':snake?'<path d="M27 42L4 24 13 54M69 43L93 24 84 54"/>':'<path d="M21 44L14 9 44 30M56 30L81 9 75 47"/><path fill="#ffc099" stroke="none" d="M22 33L20 19 34 30M64 31L76 19 73 34"/>';
 const wings=bee?'<g fill="#bcffff"><ellipse cx="23" cy="49" rx="20" ry="12" transform="rotate(40 23 49)"/><ellipse cx="73" cy="49" rx="20" ry="12" transform="rotate(-40 73 49)"/></g><path d="M39 29Q38 8 25 10M55 29Q57 8 70 10" fill="none"/>':dragon?'<path fill="#ffbe61" d="M45 74Q29 47 4 39L9 69 24 63 26 76M58 71Q66 48 92 38L87 68 76 65 71 78"/>':'';
 const tail=bee||dragon?'':bird?'<path d="M52 74L90 60 73 80 83 83 54 85Z"/>':'<path d="M55 76Q81 84 86 44Q105 91 52 87Z"/>';
 const face=bird?'<path fill="#ffbf55" d="M37 51L47 47 59 51 47 62Z"/>':bee?'<path fill="none" d="M42 52Q47 58 53 52M33 72H63M36 80H59"/>':'<path fill="#fff2d5" stroke="none" d="M19 45Q40 44 48 54Q59 43 77 45Q69 70 48 68Q23 67 19 45"/><path fill="#1e2433" d="M43 52H53L48 57Z"/>';
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><defs><linearGradient id="c" x2="0%" y2="100%"><stop stop-color="${color}"/><stop offset=".64" stop-color="${color}"/><stop offset="1" stop-color="#24323c"/></linearGradient></defs><g stroke="#16272d" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" fill="url(#c)">${tail+wings}<ellipse cx="48" cy="69" rx="20" ry="20"/><path fill="#ffe2a1" d="M36 85L22 88Q22 78 36 79M59 85L74 88Q74 78 60 79"/>${ears}<path d="M18 44Q18 19 47 21Q77 19 78 44Q81 66 48 67Q16 66 18 44Z"/>${face}<g fill="#142634"><ellipse cx="34" cy="43" rx="4" ry="6"/><ellipse cx="62" cy="43" rx="4" ry="6"/></g><g stroke="none" fill="white"><circle cx="35" cy="40" r="2.4"/><circle cx="63" cy="40" r="2.4"/></g>${evolved?'<path fill="#ffda74" d="M31 24L26 9 41 15 48 3 55 15 69 9 64 24Z"/><path fill="#6ffac9" d="M41 70L48 65 55 70 48 80Z"/>':''}</g></svg>`;
 const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);img.alt=p[2];images.set(key,img);return img;
}
function allDone(c){return new Set([...(c.completed||[]),...(c.heartJourney?.completed||[]),...(c.returnRoute?.completed||[]),...HeartLegends.collect(c)])}
const info=c=>c.hearthLife||{};
const earned=(c,p)=>allDone(c).has(p[5]);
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
let cache;
H.follower=(ctx,objects,toScreen,c,time)=>{
 const id=info(c).friend;if(!id)return;
 const unit=MapWalkers.renderers[0],pos=unit?.position||(unit?.el?{x:parseFloat(unit.el.style.left),y:parseFloat(unit.el.style.top)}:null);
 if(!Number.isFinite(pos?.x)||!Number.isFinite(pos?.y))return;
 if(!pos)return;
 const token=[id,c.completed.length,c.forestQuest?.road?.finds?.length,c.forestQuest?.ranger,c.forestQuest?.road?.charm,info(c).starts?.[id]].join(':');
 if(cache?.c!==c||cache.token!==token){
  const p=pets.find(x=>x[0]===id);if(!p||!earned(c,p))return;
  const growth=bond(c,p);cache={c,token,img:portrait(p,growth===3),size:36+growth*2};
 }
 const img=cache.img;if(!img.naturalWidth)return;
 const at=toScreen(pos.x,pos.y),x=at.x+(unit.direction==='west'?38:-38),y=at.y+7;
 objects.push({y,draw(){ctx.save();ctx.fillStyle='#12271d88';ctx.beginPath();ctx.ellipse(x,y,14,4,0,0,7);ctx.fill();const bob=still()?0:Math.sin(performance.now()/(unit.walking?105:480))*(unit.walking?4:1.5);
 const size=cache.size;
 ctx.drawImage(img,x-size/2,y-size+bob,size,size);ctx.restore()}});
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
 const flowers=['#ffce52','#e8a8ff','#82fff1'][choice(a.garden,3)];
 for(let j=0;j<2;j++){
  const plant=el('div','','life-bed');plant.style.left=(25+j*41)+'%';
  for(let i=0;i<7;i++){
   const flower=el('i','✿');flower.style.cssText='color:'+flowers+';left:'+i*13+'%;bottom:'+([6,28,4,39,9,28,1][i])+'%';plant.append(flower)
  }
  yard.append(plant)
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


// Small local details over the original village painting. No additional art
// requests and no ticking canvas when the square is closed.
function square(map,c){
 map.querySelector('.hv-work')?.remove();
 const layer=el('div','','hv-work');
 layer.setAttribute('aria-hidden','true');
 layer.dataset.still=String(still());
 const has=allDone(c),restored=i=>has.has('m'+i);
 const places=[[181,307,151,110],[926,268,140,98],[540,145,144,100],[542,310,115,94]];
 const shadows=places.map(([x,y,rx,ry],i)=>restored(i)?'':'<ellipse fill="url(#hv-dormant)" cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'"/>').join('');
 const smith=`<g class="hv-worker" stroke-linejoin="round" stroke-linecap="round" transform="translate(171 307)" stroke="#3a251c" stroke-width="1.5">
 <ellipse cx="3" cy="53" rx="28" ry="6" fill="#3f2a21" opacity=".52" stroke="none"/>
 <path fill="#442b23" d="M-12 32h11l-2 15 7 2 1 4h-20l2-6zm16 0h10l1 15 8 2 1 4H7z"/>
 <path fill="#93542d" d="M-14 39l13 1v4l-13-1zm18 1l12-2 1 5-12 2z"/>
 <path fill="#486466" d="M-16 16Q-17 3-8-1l11-3q16 0 20 11l-8 24-27 1z"/>
 <path fill="#d69b4d" d="M-12 1l5-3 1 14 16-1 3-14 4 4-3 15 6 20-33 2 4-21Z"/>
 <path fill="#803f21" d="M-7 17l19-1 5 17-27 1z"/>
 <path fill="#342721" d="M-10 19h24l1 4-25 1z"/>
 <path fill="#fcd778" d="M0 19h6v5H0z"/>
 <path fill="#dd995f" d="M13 5q9-5 10 6l-2 3 10 6-4 6-14-6-2-5z"/>
 <path fill="#78402a" d="M25 15l7 3 2 7-4 4-9-6z"/>
 <path d="M27 20l23 4" stroke="#6e472a" stroke-width="3"/>
 <path fill="#bb6731" d="M-10 8q-9-9-5-21l14-8q21 0 18 17l-7 13z"/>
 <path fill="#f1b779" d="M-4-13l19-1 2 7 5 3-4 3-1 6-15 1-7-7q-8 1-6-5t7-2z"/>
 <path fill="#b95a24" d="M-3-10l3 8 5 4q9-6 15-2l-2 4-6-1 8 5-9 6-2 5Q-3 15-6 2z"/>
 <path fill="none" d="M3 7l4 6M-9-6l3 2m8 3 2 2" stroke="#ef9b46"/>
 <path fill="#52321e" d="M-14-10q-7-10 5-11 3-11 14-3 11-4 13 8L6-13l-7 5-2-6-6 5z"/>
 <path fill="none" d="M-13-17l15-5 8 2" stroke="#be7633"/>
 <path fill="#54817e" d="M-16-12l33-6 1 4-29 6z"/>
 <path fill="none" d="M7-8l7-1m-2 2v2" stroke-width="2"/>
 <g class="hv-arm">
  <path d="M-14 11l12 5 15-13" stroke-width="11" fill="none"/>
  <path d="M-14 11l12 5 15-13" stroke="#edaa6d" stroke-width="8" fill="none"/>
  <path d="M1 6l9 9 6-6-9-9Z" fill="#583625"/>
  <g transform="rotate(24 15 2)">
   <path fill="#c9964a" d="M13-23h4v35h-4z"/>
   <path fill="#7c9dad" d="M4-25h20l4 4-2 8H5l-3-3z"/>
   <path fill="#324751" d="M19-25l9 2v10l-8 1z"/>
   <path d="M5-22h13l7 2" stroke="#f8e4a4" fill="none"/>
  </g>
  <path fill="#955032" d="M9 1l8-4 4 2-1 6-6 5z"/>
 </g>
</g>
<g class="hv-sparks" stroke="#fff5a3" stroke-width="1.9" stroke-linecap="round"><path d="M221 323l-2-4m8 4 3-7m1 12 7-3m-16-14 2-3"/></g>`;
 const smoke=[0,1,2].map(i=>'<ellipse class="hv-smoke" cx="147" cy="107" rx="12" ry="8" style="animation-delay:-'+(i*1.5)+'s" fill="#f7e5ba" opacity=".26"/>').join('');
 const shutter='<path fill="#2b6051" stroke="#3c2c1b" stroke-width="2" d="M0 0L18 5v31L0 39z"/><path stroke="#b69a56" stroke-width="2" d="M2 10l14 3M2 17l14 3M2 24l14 2M2 31h14"/>';
 const inn='<g transform="translate(891 151) scale(-1 1)">'+shutter+'</g><g transform="translate(929 150)">'+shutter+'</g>'+
  '<path d="M777 255q83-15 110-73" fill="none" stroke="#56391e" stroke-width="2"/>'+
  [[792,252],[819,242],[842,231],[861,216]].map(([x,y])=>'<g transform="translate('+x+' '+y+')"><circle cy="11" r="20" fill="url(#hv-taper)"/><path fill="#ffdb80" stroke="#632c16" stroke-width="2" d="M-6 5L0 0l6 5-2 13h-8z"/><rect x="-2" y="8" width="4" height="8" fill="#fffbd4"/></g>').join('');
 const guild=[-1,1].map(d=>'<g transform="translate(540 0) scale('+d+' 1)"><path d="M0 35L162 120" stroke="#5f3923" stroke-width="2"/>'+
  Array.from({length:6},(_,j)=>'<path transform="translate('+(18+25*j)+' '+(45+j*13)+') rotate(27)" d="M-9 0H9l-1 17-8 7-8-7z" stroke="#fcd97b" stroke-width="1.5" fill="'+['#923d27','#0e6960','#314c80'][j%3]+'"/>').join('')+'</g>').join('');
 const flow=[0,1,2].map(i=>'<ellipse class="hv-pool" cx="538" cy="352" rx="'+(33+i*20)+'" ry="'+(9+i*5)+'" stroke="#c2fff8" opacity=".76" stroke-width="2" fill="none" style="animation-delay:-'+(i*.67)+'s"/>').join('')+
  '<path class="hv-flow" stroke="#c8fff6" d="M529 314q-42 3-46 40m70-40q43 3 47 40m-66-27q-26 1-28 37m48-36q16 1 18 35" stroke-width="3" stroke-linecap="round" fill="none"/>';
 layer.innerHTML='<svg viewBox="0 0 1080 607.5" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">'+
   '<defs><radialGradient id="hv-dormant"><stop stop-color="#0b1f2c" stop-opacity=".83"/><stop offset=".53" stop-color="#172b34" stop-opacity=".62"/><stop offset="1" stop-color="#172832" stop-opacity="0"/></radialGradient>'+
   '<radialGradient id="hv-taper"><stop stop-color="#ffe690"/><stop offset="1" stop-color="#fcb536" stop-opacity="0"/></radialGradient></defs>'+
   shadows+(restored(0)?smoke+smith:'')+(restored(1)?inn:'')+(restored(2)?guild:'')+(restored(3)?flow:'')+'</svg>';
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
 gorge:['Find the ranger','trail','Trace the ranger’s marks from the fallen oak.',['Oak','Knot','Brook','Camp']],
 village:['Turn the mill','balance','Fill the millpond to the white line.',7,3,2],
 mountain:['Signal the watch','lights','Light all four signal fires.',[1,0,1,0]],
 dungeon:['Wake the ravens','pairs','Find matching feather seals.',['Dawn','Dusk','Moon']],
 ruins:['Align the orrery','order','Arrange the sky from dawn to midnight.',['Sunrise','Noon','Sunset','Midnight']],
 interior:['Bind the lost book','order','Put the torn chapters back in reading order.',['Page 2','Page 7','Page 12','Page 31']],
 valley:['Water the gardens','balance','Send just enough water down the sluice.',11,5,3],
 'region-0':['Follow the fireflies','trail','Watch the glade and follow each light.',['Fern','Pine','Reed','Moss']],
 rootbound:['Restore the mural','pairs','Match the carved leaves on the old shrine.',['Ash','Oak','Elm']],
 'amber-hollow':['Guide the swarm','trail','Guide the bees back to the hive.',['Clover','Poppy','Sage','Hive']],
 'region-1':['Mark the safe path','lights','Light all four rescue beacons.',[0,1,0,1]],
 frostmine:['Split the light','balance','Focus the survey lens to the marked strength.',13,6,5],
 'region-2':['Relight the city','lights','Connect all four lanterns.',[0,0,1,0]],
 'clockwork-garden':['Wind the flower','order','Mesh the gears from fewest teeth to most.',['6 teeth','9 teeth','14 teeth','21 teeth']],
 'region-3':['Decode the chart','pairs','Pair the marks on both halves of the chart.',['Sail','Reef','Star']],
 'lantern-grotto':['Ring the ferry bell','trail','Echo the ferryman’s call.',['Low','High','Deep','Bright']],
 'region-4':['Temper the hearth','balance','Bring the Sunforge to the marked heat.',17,7,4]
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
      if(value+n<0||value+n>values+plus){msg.textContent='Outside the safe range. Try the other control.';return}
      value+=n;bar.value=Math.min(value,values);
      note.textContent='Target '+values+' · Current '+value;
      msg.textContent=value>values?'Too high. Bring it down.':'You can go past the target and come back.';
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
    const seq=type==='trail'?(id==='gorge'||id==='amber-hollow'?[values[0],...shuffle(values.slice(1,-1)),values[3]]:shuffle(values)):values;
    let i=0;
    const clue=()=>{note.textContent=seq.join(' → ')};
    const run=()=>{
     area.replaceChildren();note.textContent='';
     const choices=shuffle(values);if(choices.every((v,j)=>v===seq[j]))choices.reverse();
     for(const v of choices){
       const b=add(v,()=>{
        if(seq[i]!==v){msg.textContent='Try another. Your earlier steps are safe.';return}
        b.disabled=true;msg.textContent=seq.slice(0,++i).join(' → ');
        if(i===seq.length)finish();
       });
     }
     if(type==='trail')add('Show clue',clue);
    };
    if(type==='trail'){clue();add('Ready',run)}else run();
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
