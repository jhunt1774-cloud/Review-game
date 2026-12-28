// The trail, Hearthvale and the journal all read the same campaign.
(() => {
 'use strict';
 const $=id=>document.getElementById(id),api=window.HearthvaleActions,H=window.HeartExpansion;
 if(!api||!H||!window.TrailStudy||!window.HeartLegends)return;
 const game=$('game'),village=$('hearthvale');
 const el=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n};
 const button=(label,action)=>{const b=el('button',label);b.type='button';b.onclick=action;return b};
 const restored=[
  'The gate lamps shine again. The smith is back at the forge.',
  'Dragonflies have returned to the pool. The inn has opened its shutters.',
  'The bridge flies the village colors. The Guildhall is open.',
  'The Heart is awake. Clear water runs through the village spring.'
 ];
 const marks=['m0','m1','m2','m3'];
 const solo=s=>s&&!s.lesson&&!s.champions;
 function earned(s){
  const i=marks.indexOf(s?.campaign?.battleNode);
  return solo(s)&&ForestAdventure.active(s)&&!window.RavenValley&&i>=0&&
   s.campaign.completed.includes(marks[i])&&['victory','complete'].includes(s.phase)?i:-1
 }
 const place=button('Place in Hearthvale',()=>{
  const s=api.current(),i=earned(s);
  if(i<0)return;
  // The existing transition records rewards, location and chapter state once.
  $('advance').click();
  if(s!==api.current()||s.phase!=='world')return;
  const placed=api.exhibit(i);
  $('village-open').click();
  if(!village.open||!placed){
   TrailStudy.notify('Your trophy is safe. Choose it at the Heart spring in Hearthvale.');return
  }
  $('hv-news').textContent=FOREST_ENCOUNTERS[i].enemy+' statue placed by the spring';
  $('hv-next').textContent=window.RoadHome?.news[i]||'Visit the Heart spring to change your statue any time.';
  $('hv-exit').focus()
 });
 place.id='place-trophy';place.setAttribute('aria-haspopup','dialog');place.hidden=true;
 $('advance').after(place);
 function offer(s){
  const i=earned(s);
  place.hidden=i<0;
  if(i>=0)$('advance').after(place);
  window.RoadHome?.victory(s);
  window.GuildRoads?.victory(s);
  if(i<0)return;
  place.title='Display the '+FOREST_ENCOUNTERS[i].enemy+' statue beside the spring';
  place.setAttribute('aria-label',place.textContent+' · '+FOREST_ENCOUNTERS[i].enemy+' statue');
  if(s.phase==='victory')$('result-copy').textContent=i===2&&window.RoadHome?
   window.GuildRecruits?'“My strap snapped!” The courier holds up a frayed buckle. “Can you find my mailbag? There’s an urgent letter for the mill.”':
   'The courier waves. “Thank you! I can get these letters home to Hearthvale. Follow Mill Road. The miller has the key to the pass.”':window.RoadHome?.news[i]||restored[i]
 }
 const previous=ForestAdventure.result;
 ForestAdventure.result=function(s,...args){
  const result=previous.call(this,s,...args);offer(s);return result
 };
 if(game.dataset.scene==='result')offer(api.current());
 village.addEventListener('close',()=>{
  if(game.dataset.scene==='world'&&!document.querySelector('dialog[open]'))
   ($('trail-walk')?.hidden?document.querySelector('#study-trail button:not([hidden])'):$('trail-walk'))?.focus({preventScroll:true})
 });
 const clue=button('',inspect);clue.id='trail-clue';clue.hidden=true;
 clue.setAttribute('aria-haspopup','dialog');game.append(clue);
 const book=el('dialog');book.id='trail-find';book.setAttribute('aria-labelledby','trail-find-name');game.append(book);
 const back=button('Back to trail',()=>book.close());
 const current=()=>api.current();
 function where(c){
  if(c.dungeon)return c.dungeon.id;
  if(c.heartJourney)return 'region-'+c.viewChapter;
  return window.RavenValley||c.forestQuest?.road?.region==='valley'?'valley':'gorge'
 }
 let last,owner,lead;
 function sync(s){
  const c=s?.campaign;
  if(!solo(s)||!c||s.phase!=='world'||!c.hearthLife?.friend){lead=last=null;clue.hidden=true;return}
  const id=where(c),a=c.hearthLife,key=[id,c.completed.length,c.forestQuest?.ranger,a.friend,a.names?.[a.friend],a.starts?.[a.friend]].join('|');
  if(last===key&&owner===c)return;
  owner=c;last=key;
  const friend=H.friend(c),site=HeartLegends.sites[id];
  clue.hidden=!friend||!site;if(clue.hidden){lead=null;return}
  const found=HeartLegends.collect(c).includes(id);
  lead={id,site,found,friend};
  const name=el('strong',friend.name+(found?' · Found':' · Optional clue'));
  const text=el('span',site[0]);clue.replaceChildren(friend.image,el('div'));
  clue.lastChild.append(name,text);
  clue.dataset.found=String(found);clue.title=found?site[2]:'Ask '+friend.name+' for a clue'
 }
 function inspect(){
  const s=current();sync(s);
  if(!lead||s.phase!=='world'||document.querySelector('dialog[open]'))return;
  const {id,site,found,friend}=lead,c=s.campaign;
  MouseNavigation.clear();
  const title=el('h2',site[0]);title.id='trail-find-name';
  const label=el('small',friend.name+(found?' · Found':' · Optional clue'));
  const actions=el('div');actions.className='find-actions';
  const count=HeartLegends.count(c);
  const details=el('div');details.append(el('p',found?site[2]:HeartLegends.clue(c,id)));
  const progress=el('div',count+' of '+Object.keys(HeartLegends.sites).length+' keepsakes found');
  progress.className='find-progress';
  if(id==='gorge'&&!found&&ForestAdventure.available(c,FOREST_NODES.find(n=>n.id==='forest-ranger'))){
   details.append(el('p','A missing ranger named Rowan can help the party prepare for the Guardian.'))
  }
  actions.append(back);
  book.replaceChildren(friend.image.cloneNode(),label,title,details,progress,actions);
  book.showModal();actions.firstChild.focus()
 }
 book.addEventListener('keydown',e=>e.stopPropagation());
 village.addEventListener('close',()=>{last=null;sync(current())});
 const redraw=()=>{last=null;sync(current())};
 new MutationObserver(redraw).observe(game,{attributes:true,attributeFilter:['data-scene']});
 document.addEventListener('close',e=>{if(e.target.tagName==='DIALOG'&&game.dataset.scene==='world')redraw()},true);
 // The camera supplies CSS-pixel coordinates, including edge clamps and zoom.
 window.ForestRenewal={sync,scene};
 sync(current());
 // Decorations stay anchored to the painted map. They have no collision and
 // draw behind actors. The four positions use the same nodes as navigation.
 const colors=['#ecb454','#87f4d1','#ea8870','#7ffccf'];
 function light(g,x,y,r,rgb,k){
  const brush=g.createRadialGradient(x,y,0,x,y,r);
  brush.addColorStop(0,'rgba('+rgb+','+k+')');brush.addColorStop(.37,'rgba('+rgb+','+k*.45+')');brush.addColorStop(1,'rgba('+rgb+',0)');
  g.fillStyle=brush;g.fillRect(x-r,y-r,2*r,2*r)
 }
 function garland(g,x,y,width,height){
  if(!window.TrailArt)return;
  TrailArt.sprite(g,'garland',x,y,width,height);
  for(const side of [-1,1])light(g,x+side*width*.448,y-height*.18,25,'255,178,62',.49)
 }
 function moth(g,x,y,t,i){
  g.save();g.translate(x+Math.cos(t*.68+2.1*i)*17,y+Math.sin(t*.97+i*3)*7);
  g.rotate(.28*Math.cos(t*.95+i));
  const f=.28+.72*Math.abs(Math.cos(5.8*t+i));
  g.scale(f,1);g.fillStyle=colors[i%4];g.strokeStyle='#4c4022';g.lineWidth=.85;
  for(const s of [-1,1]){
   g.beginPath();g.ellipse(s*4,-2,6,2.65,s*-.69,0,2*Math.PI);g.fill();g.stroke();
   g.beginPath();g.ellipse(s*3.1,1.7,3,2.3,0,0,2*Math.PI);g.fill();g.stroke()
  }
  g.fillStyle='#15251c';g.fillRect(-.9,-3,1.8,8);g.restore()
 }
 function scene(g,toScreen,c,view,time){
  if(!c.forestQuest||c.heartJourney||window.RavenValley||c.viewChapter||c.dungeon||!c.completed.length)return;
  const t=MotionPreference.reduced()?0:time,z=view.size.width/2217;
  for(let i=0;i<4;i++){
   const id=marks[i];if(!c.completed.includes(id))continue;
   const n=FOREST_NODES.find(entry=>entry.id===id);if(!n)continue;
   const at=toScreen(n.x,n.y);
   if(at.x< -340*z||at.y< -80*z||at.x>view.width+200*z||at.y>view.height+280*z)continue;
   g.save();g.translate(at.x,at.y);g.scale(z,z);
   if(i===0){
    if(!window.Riverlight?.garland(g,c,1,-86,-167,210,49))garland(g,19,-112,211,60);
    light(g,10,-189,49,'98,255,196',.55)
   }else if(i===1){
    light(g,-77,-129,76,'46,238,209',.49);
    for(let j=0;j<5;j++)moth(g,-155+41*j,-158+19*Math.sin(2*j),t,j+1)
   }else if(i===2){
    garland(g,161,-49,262,56)
   }else{
    light(g,-90,-134,112,'115,255,164',.58);
    for(let j=0;j<28;j++){
     const cycle=(j*.617+t*.14)%1,x=-90+Math.sin(j*9+t*.62)*(48+cycle*62),y=-35-168*cycle;
     light(g,x,y,9,'178,255,170',.64);g.fillStyle='#fffaba';g.fillRect(x-1.2,y-1.2,2.4,2.4)
    }
    for(let j=0;j<3;j++)moth(g,-103+j*44,-91-25*j,t,j)
   }
   g.restore()
  }
 }
})();