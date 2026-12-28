window.StudioTrails={"forest":{"points":{"entry":[4.427083333333334,46.58203125],"well":[44.59635416666667,24.0234375],"guard":[37.3046875,73.4375],"exit":[95.1171875,39.84375]},"spawn":"entry","encounters":["well","guard"],"transitions":{"entry":["interior","exit"],"exit":["village","entry"]},"title":"Elderfall Gorge","blockedSamples":[[633,153],[1150,571],[848,523],[582,807],[161,439]]},"village":{"points":{"entry":[4.231770833333334,66.015625],"well":[35.546875,24.609375],"guard":[69.66145833333334,81.4453125],"exit":[88.8671875,29.78515625]},"spawn":"entry","encounters":["well","guard"],"transitions":{"entry":["forest","exit"],"exit":["mountain","entry"]},"title":"Alderwick Mill","blockedSamples":[[781,467],[129,210],[1250,775],[442,421]]},"mountain":{"points":{"entry":[9.309895833333334,92.578125],"well":[32.09635416666667,68.84765625],"guard":[32.03125,43.75],"exit":[87.95572916666667,21.77734375]},"spawn":"entry","encounters":["well","guard"],"transitions":{"entry":["village","exit"],"exit":["dungeon","entry"]},"title":"Frostglass Pass","blockedSamples":[[312,570],[882,527],[1230,290],[988,283]]},"dungeon":{"points":{"entry":[50.06510416666667,90.91796875],"well":[12.565104166666668,48.73046875],"guard":[87.76041666666667,48.14453125],"exit":[50.06510416666667,23.2421875]},"spawn":"entry","encounters":["well","guard"],"transitions":{"entry":["mountain","exit"],"exit":["ruins","entry"]},"title":"Vault of the Twin Ravens","blockedSamples":[[452,641],[1380,360],[152,390],[1092,354]]},"ruins":{"points":{"entry":[5.143229166666667,47.65625],"well":[44.921875,35.64453125],"guard":[63.802083333333336,84.86328125],"exit":[89.12760416666667,20.1171875]},"spawn":"entry","encounters":["well","guard"],"transitions":{"entry":["dungeon","exit"],"exit":["interior","entry"]},"title":"The Autumn Orrery","blockedSamples":[[606,280],[1276,760],[469,340],[565,686]]},"interior":{"points":{"entry":[50.1953125,75],"well":[23.763020833333336,47.55859375],"guard":[72.78645833333334,36.23046875],"exit":[50.130208333333336,24.609375]},"spawn":"entry","encounters":["well","guard"],"transitions":{"entry":["ruins","exit"],"exit":["forest","entry"]},"title":"Moonlit Archive","blockedSamples":[[442,294],[1335,684],[1290,338],[192,521]]}};
﻿(()=>{
 'use strict';
 const maps=window.StudioTrails,names=Object.keys(maps),button=document.createElement('button');
 button.id='studio-start';button.textContent='Optional map practice';
 document.querySelector('#forest-quest-card .forest-quest-actions').append(button);
 const panel=document.createElement('dialog');
 panel.id='studio-trails';
 panel.style.cssText='background:#152b29;color:#fff1cd;border:2px solid #c7a769;border-radius:16px;padding:12px;max-height:95vh;text-align:center';
 panel.innerHTML='<div class="trail-title"><span></span><strong></strong> <button id="trail-return">Return to title</button></div><canvas width="1800" height="1200" style="cursor:crosshair"></canvas><div role="status"></div><section hidden></section><button id="trail-gate" hidden>Travel</button>';
 document.body.append(panel);
 // The modal blocks the main toolbar. Share its audio engine and mute preference.
 const sound=document.getElementById('sound'),roadSound=document.createElement('button');
 roadSound.id='road-sound';
 panel.querySelector('#trail-return').before(roadSound);
 const pref='forest-studio-muted-v1';
 let muted=false;
 try{muted=localStorage.getItem(pref)==='yes'}catch{}
 function syncSound(){
  roadSound.disabled=sound.disabled;
  roadSound.textContent=sound.disabled?'Starting...':sound.textContent;
  roadSound.setAttribute('aria-pressed',sound.getAttribute('aria-pressed')||'false');
  roadSound.title='Toggle music and effects';
 }
 new MutationObserver(syncSound).observe(sound,{attributes:true,childList:true,subtree:true});
 syncSound();
 roadSound.onclick=()=>sound.click();
 sound.addEventListener('click',()=>{
  muted=sound.getAttribute('aria-pressed')==='true';
  try{localStorage.setItem(pref,muted?'yes':'no')}catch{}
 },true);
 function startSound(e){
  if(!e.isTrusted||muted||sound.getAttribute('aria-pressed')==='true'||sound.disabled||e.type==='click'&&e.target.closest('#sound,#road-sound,#test-audio,#restore-playback'))return;
  if(panel.open||e.target.closest('#forest-quest-start,#forest-quest-continue,#begin-chapter,#studio-start,#mill-road')){
   sound.onclick();
  }
 }
 document.addEventListener('click',startSound,true);
 window.addEventListener('keydown',e=>{
  if(!e.repeat&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d'].includes(e.key))startSound(e);
 },true);
 const canvas=panel.querySelector('canvas'),ctx=canvas.getContext('2d'),info=panel.querySelector('[role=status]'),quiz=panel.querySelector('section'),gate=panel.querySelector('#trail-gate');
 const hero=new Image(),visited=new Set();let dirty=true,facing=1,stride=0;let firstStep=0;
 hero.onload=()=>dirty=true;
 const card=document.querySelector('#forest-quest-card');
 if(card){
  card.querySelector('.eyebrow').textContent='FOREST QUEST  /  FOUR ENCOUNTERS';
  card.querySelector('p').textContent='Elderfall Gorge · Clear Mossgate, defeat Thornfang, open the bridge and awaken the Emerald Heart. Each answer powers a hero’s move.';
 }
 const sets=document.querySelector('#teacher-set-manager');
 if(sets){
  const tip=document.createElement('details');
  tip.innerHTML='<summary>Run a short forest review</summary><p>Choose a question set and add it to the assignment. Review the questions and difficulty. Choose “Play forest quest with this set” for four encounters. Progress stays in this browser. Export your lesson before students change devices.</p>';
  sets.prepend(tip);
 }
 const board=document.querySelector('#forest-trail-board');
 if(board)new MutationObserver(()=>{
  const active=board.querySelector('[aria-current=step]'),heading=document.querySelector('#forest-trail-heading');
  if(active&&heading&&!OpenPaintedMaps.layout?.elderfall)heading.textContent='Trail '+active.textContent.split('.')[0]+' of 4';
 }).observe(document.querySelector('#forest-route-steps'),{childList:true});
 const finish=document.querySelector('#result');
 if(finish)new MutationObserver(()=>{
  const recap=finish.querySelector('.forest-finish');
  if(!recap||recap.querySelector('.studio-bonus'))return;
  const b=document.createElement('button');b.className='studio-bonus';b.textContent='Bonus practice · Village road';
  b.onclick=()=>start('village');recap.append(b);
 }).observe(finish,{childList:true,subtree:true});
 const done=new Set(),keys=new Set(),distance=(a,b)=>Math.hypot(1.5*(a.x-b.x),a.y-b.y);
 let name,map,world,position,image,path=[],last=0,frame,ready=false;
 const point=k=>({x:map.points[k][0],y:map.points[k][1]});
 // The long road shares the quest's live party and save. Practice stays disposable.
 const road=['village','mountain','dungeon','ruins','interior'];
 const signs={
  village:['Find the miller’s key','Unlock the mountain road','Reach Frostglass Pass'],
  mountain:['Recover the raven mark','Break the frost seal','Reach Twin Ravens'],
  dungeon:['Wake a stone raven','Wake its twin','Reach Autumn Orrery'],
  ruins:['Decipher the shadow','Recover the fallen lens','Reach the archive'],
  interior:['Decode the missing stars','Recover the healing rite','Return to the gorge']
 };
 const observations={
  village:['“I keep spare keys in empty grain barrels.” — The miller','This little key was made for a hidden panel. Look for the family crest.','Snowmelt trickles down from the pass.'],
  mountain:['Someone left a trail of stones. Most lie flat, but a few are stacked by hand.','The mark on your palm grows warm near enchanted ice.','The ravens once guarded a way through the mountains.'],
  dungeon:['The charm hums when it touches carved stone.','The birds were set apart to watch over the whole vault.','Autumn light filters through the cracks overhead.'],
  ruins:['The old astronomers measured time without clocks.','A broken piece of glass would still catch the sun.','A warm glow is a sign that someone is still reading.'],
  interior:['Only a map of the night sky could reveal which stars are gone.','Most of the volumes are shut. Someone was interrupted in the middle of a page.','Look for the way out used by the archivists.']
 };
 const blockedBy={
  village:'A tiny lock seals a panel in the wood.',
  mountain:'There’s an empty impression in the ice, shaped like a bird.',
  ruins:'The glass is trapped under a bronze clasp with a sun on it.',
  interior:'The writing is incomplete. Little points of light fill the gaps.'
 };
 let quest=null,commit=null,trip=null,walking=false,history=[],lastWrite=0,view=null;
 let ambush,detour=false,leaving=false,returning=false;
 const vaultAction=document.createElement('button');
 vaultAction.id='vault-action';vaultAction.hidden=true;panel.append(vaultAction);
 const inVault=()=>trip&&name==='dungeon';
 function visitVault(){
  if(!inVault()||!ready||!quiz.hidden||trip.charm)return;
  detour=true;keys.clear();dirty=true;reward.hidden=true;
  const goal=TwinVault.won(quest)?TwinVault.chest:TwinVault.approach;
  path=roadRoute(goal);
  info.textContent=TwinVault.won(quest)?'Try the keeper’s key':'Approaching the Thornsentinel';
 }
 vaultAction.onclick=visitVault;
 function vaultStep(){
  const won=TwinVault.won(quest);
  vaultAction.hidden=!!trip.charm||distance(position,won?TwinVault.chest:TwinVault.approach)>4;
  vaultAction.textContent=won?'Unlock charm chest':'Challenge keeper';
  if(trip.charm||(!detour&&won)||distance(position,won?TwinVault.chest:TwinVault.approach)>1.7)return false;
  detour=false;path=[];
  if(!won){
   const start=ambush;
   const starts=[position,...[1,2,3].map(i=>party[i]?.p||position),TwinVault.foe];
   const shot={s:quest,art:image,actors,starts,view,world};
   trip.battle=true;closeTrip();start(TwinVault.guard);
   if(quest.phase==='arrival')TwinVault.enter(shot);
   else {quest.campaign.forestQuest.road.battle=false;resumeRoad()}
   return true;
  }
  const loot=EquipmentLoot.collect(quest.campaign,'crypt-secret');
  trip.charm=true;vaultAction.hidden=true;checkpoint();hint();
  const charm=EquipmentLoot.get('root-whisper');
  reward.textContent=(loot||charm.name)+' | '+ReviewGear.detail(quest.campaign,charm);
  reward.hidden=false;dirty=true;return false;
 }
 const launch=document.createElement('button'),guide=document.createElement('button');
 launch.id='mill-road';launch.hidden=true;
 document.querySelector('#map-viewport').append(launch);
 guide.id='road-guide';guide.hidden=true;panel.querySelector('.trail-title strong').after(guide);
 const actors=[];
 function refreshActors(){
  for(const [role,cfg] of MapWalkers.configs.slice(0,4).entries()){
   if(actors[role]?.getAttribute('src')===cfg.image)continue;
   const im=actors[role]=new Image();im.onload=()=>dirty=true;im.src=cfg.image
  }
  dirty=true
 }
 // The little wharf is painted into Alderwick. Branch before the wheel
 // and preserve the main journey, including its exact position and clues.
 const landing={x:22.5,y:33.25};
 let toYard=false;
 function yardReady(){
  return !!(window.GuildRoads&&trip&&ready&&panel.open&&name==='village'&&quiz.hidden&&
   !journal.open&&GuildRoads.available(quest))
 }
 function yard(){
  if(!yardReady())return;
  path=[];keys.clear();reward.hidden=true;searching=false;dirty=true;
  if(distance(position,landing)<1.35){
   toYard=false;checkpoint();GuildRoads.fromMill();return
  }
  path=roadRoute(landing);toYard=path.length>0;
  if(!toYard)info.textContent='Follow the waterfront toward the waterwheel.'
 }
 const exit=panel.querySelector('#trail-return');
 const chapter=document.documentElement.hasAttribute('data-raven-road');
 const caches={
  village:[32,92,'A letter from the miller’s brother. “I followed the ravens.”'],
  mountain:[40,48,'A scrap of blue wool, just like the miller’s scarf.'],
  ruins:[76,92,'A brass lens cap engraved with the miller’s initials.'],
  interior:[76,84,'A farewell note. “Tell my sister I made it to the gorge.”']
 };
 const cache=document.createElement('button');
 let stash=null;
 cache.id='raven-cache';cache.hidden=true;cache.title='Search the traveller’s chest';
 cache.innerHTML='<img src="assets/map-painted-chest-closed.webp" alt="Search the traveller’s chest">';
 if(chapter)panel.append(cache);
 cache.onclick=()=>{
  if(!stash||!ready||!quiz.hidden||!trip||trip.finds?.includes(name))return;
  chosenStop='';
  keys.clear();reward.hidden=true;searching=true;path=roadRoute(stash);dirty=true;
 };
 const clues={
  village:'The traveller’s letter smells of apples.',
  mountain:'The watch once hid supplies from snowstorms.',
  ruins:'There are flecks of blue glaze on the last coin.',
  interior:'A reader left a bookmark made of hammered brass.'
 };
 // Personal games and assignments walk the same road. Only a linked
 // classroom session contributes answers to its teacher report.
 function roadCard(fallback,stop){
  if(trip&&quest?.lesson&&window.ClassJourney?.onRoad)return ClassJourney.deal(quest,fallback,stop);
  return {q:fallback,answer(){}}
 }
 function chestQuestion(){
  searching=false;path=[];keys.clear();cache.hidden=book.disabled=true;
  guide.hidden=gate.hidden=beacon.hidden=reward.hidden=true;
  const pool=quest.lesson?.questions?.length?quest.lesson.questions:QUESTIONS;
  const card=roadCard(pool[(10+road.indexOf(name))%pool.length],name+':chest'),q=card.q;
  quiz.replaceChildren();quiz.hidden=false;quiz.dataset.loot='yes';
  const head=document.createElement('header'),prompt=document.createElement('p'),review=document.createElement('small');
  head.textContent='Traveller’s chest · Solve the lock';prompt.textContent=q.text;
  review.setAttribute('role','alert');quiz.append(head,prompt);info.textContent='Choose an answer to open the chest';
  q.answers.forEach((text,i)=>{
   const b=document.createElement('button');b.dataset.key=i+1;b.textContent=text;
   b.onclick=()=>{
    if(quiz.hidden||trip.finds?.includes(name))return;
    card.answer(i);
    if(i!==q.correct){
     trip.misses=(trip.misses||0)+1;checkpoint();b.disabled=true;
     review.textContent=quiz.querySelectorAll('button:disabled').length>1&&q.explanation?q.explanation:'Try another answer. The chest stays here.';
     quiz.append(review);quiz.querySelector('button:enabled')?.focus();return;
    }
    (trip.finds??=[]).push(name);quest.gold+=5;checkpoint();
    quiz.hidden=true;delete quiz.dataset.loot;hint();dirty=true;
    const title=document.createElement('strong'),why=document.createElement('span');
    title.textContent='Found 5 gold · '+caches[name][2];why.textContent=q.explanation||'The clue is in your journal.';
    reward.replaceChildren(title,why);reward.hidden=false;guide.focus({preventScroll:true});
   };
   quiz.append(b);
  });
  quiz.scrollTop=0;quiz.querySelector('button').focus({preventScroll:true});
 }
 function drawCache(){
  cache.hidden=true;
  if(!stash||trip.finds?.includes(name)||!quiz.hidden)return;
  const {ox,oy,vw,vh}=view,x=(stash.x*18-ox)/vw,y=(stash.y*12-oy)/vh;
  if(searching&&distance(position,stash)<2.6){chestQuestion();return}
  if(distance(position,stash)>10)return;
  if(x<.045||x>.955||y<.14||y>.96)return;
  cache.style.left=(canvas.offsetLeft+x*canvas.clientWidth)+'px';
  cache.style.top=(canvas.offsetTop+y*canvas.clientHeight)+'px';
  cache.hidden=false;
 }
 const locked=()=>chapter&&inVault()&&!trip.charm;
 const journal=document.createElement('dialog'),book=document.createElement('button');
 if(chapter){
  book.id='raven-book';book.textContent='Journal';guide.after(book);
  journal.id='raven-journal';journal.setAttribute('aria-labelledby','raven-heading');
  panel.append(journal);
  book.onclick=()=>{
   if(!trip||!ready||!quiz.hidden)return;
   searching=false;keys.clear();path=[];dirty=true;
   const goals=[
    ['Alderwick Mill','Unlock the mountain road.'],
    ['Frostglass Pass','Break the frost seal.'],
    ['Twin Ravens','Awaken the vault.'],
    ['Autumn Orrery','Recover the lens that reveals hidden writing.'],
    ['Moonlit Archive','Read the healing rite and take a potion back to the gorge.']
   ];
   journal.innerHTML='<small>THE EMERALD HEART &nbsp; / &nbsp; MILL ROAD</small><h2 id="raven-heading">The Secret of the Twin Ravens</h2><p>“The river stopped the night the Heart broke. My brother went into the mountains to find the healing rite. Only his key came back.” <em>— The miller</em></p><ol></ol><p id="raven-next"></p><button>Back to the trail</button>';
   goals.forEach(([title,task],i)=>{
    const key=road[i],finished=maps[key].encounters.every(id=>done.has(key+':'+id))&&(i!==2||trip.charm);
    const li=document.createElement('li');
    li.dataset.state=finished?'done':key===name?'current':'later';
    li.innerHTML='<b>'+(finished?'✓ ':key===name?'◆ ':'◇ ')+((visited.has(key)||finished||key===name)?title+'</b> '+task:'Undiscovered</b>');
    journal.querySelector('ol').append(li);
   });
   const notes=document.createElement('details');
   notes.innerHTML='<summary>Traveller’s chests · '+(trip.finds?.length||0)+' / 4</summary>';
   for(const k of trip.finds||[]){
    if(!caches[k])continue;
    const p=document.createElement('p');p.textContent=caches[k][2];notes.append(p);
   }
   journal.querySelector('ol').after(notes);
   if(stash&&!trip.finds?.includes(name)){
    const tip=document.createElement('p');tip.textContent='Rumour · '+clues[name];notes.append(tip);
   }
   journal.querySelector('#raven-next').textContent=(trip.charm?'Root whisper charm recovered · ':'')+'Next — '+objective();
   journal.querySelector('button').onclick=()=>journal.close();
   if(window.openJourneyAtlas){
    const atlas=document.createElement('button');atlas.textContent='World map';
    atlas.onclick=()=>{journal.close();window.openJourneyAtlas()};journal.append(atlas);
   }
   journal.showModal();
  };
 }
 function objective(){
  if(locked())return TwinVault.won(quest)?'Recover the raven charm':'Defeat the Thornsentinel';
  if(inVault()&&stage()!=='exit')return signs.dungeon[Number(map.encounters.some(id=>done.has(name+':'+id)))];
  return signs[name][stage()==='well'?0:stage()==='guard'?1:2];
 }
 function leaveByExit(){
  if(locked()||stage()!=='exit'||distance(position,point('exit'))>=1.45)return;
  const next=road[road.indexOf(name)+1];
  if(next)load(next,'entry');else complete()
 }
 const stage=()=>map.encounters.find(id=>!done.has(name+':'+id))||'exit';
 // Each discovery advances the same healing quest. Rewards are derived from
 // solved stops so backtracking and reloads never duplicate an item.
 const discoveries=[
  [2,'The miller’s key','The miller hid a key by the waterwheel. Help me read the tag.','Pass key found'],
  [0,'The old signpost','Two roads leave town. The key fits a panel beneath this sign.','Mountain road revealed'],
  [1,'The cairn','The stones are warm under the snow. Look for the mark of the ravens.','Raven mark uncovered'],
  [3,'The frost seal','That mark matches the ice on the vault door. Help me lift the seal.','Vault opened'],
  [0,'The western raven','There’s a silver feather in its beak. Let’s wake it gently.','First feather recovered'],
  [2,'The eastern raven','A feather gleams under its wing.','Hidden stair revealed'],
  [1,'The sundial','The shadow is fixed. Turn the dial with me.','Sundial aligned'],
  [2,'The fallen lens','The lanterns are shining through the lens. The archive must be close.','Archive unlocked'],
  [3,'The star chart','The missing stars are hidden in the ink. Let’s try the lens.','Healing verse decoded'],
  [3,'The healing rite','One last line. Read it with me and we can brew a potion for the Guardian fight.','Healing potion ready']
 ];
 const beacon=document.createElement('button'),reward=document.createElement('aside');
 beacon.id='road-beacon';beacon.hidden=true;beacon.type='button';
 reward.id='road-reward';reward.hidden=true;reward.setAttribute('role','status');
 panel.append(beacon,reward);
 // Only a chosen feature can open a lock. Passing one on the way to
 // another site, or resuming beside it, leaves the choice with the party.
 let chosenStop='';
 function nearbyStop(){
  if(!trip||!ready||!quiz.hidden||journal.open||panel.inert)return '';
  if(locked())return !vaultAction.hidden?'vault':'';
  if(!cache.hidden&&stash&&distance(position,stash)<4)return 'cache';
  return map.encounters.find(id=>!done.has(name+':'+id)&&distance(position,point(id))<4.5)||''
 }
 function investigate(id){
  chosenStop='';keys.clear();path=[];dirty=true;
  if(id!==stage()&&!inVault()){window.TrailStudy?.notify(blockedBy[name]);return}
  ask(id)
 }
 const roadControls={
  get moving(){return path.length>0},
  get nearYard(){return name==='village'&&distance(position,landing)<5},
  get action(){
   const id=nearbyStop();
   if(id==='vault')return vaultAction.textContent;
   if(id==='cache')return 'Open traveller’s chest';
   return id?studyStops[name][id==='well'?0:1][1]:''
  },
  use(){
   const id=nearbyStop();
   if(!id||path.length)return;
   if(id==='vault'){visitVault();return}
   if(id==='cache'){cache.click();return}
   if(distance(position,point(id))<2.8)investigate(id);
   else{go(id);chosenStop=id}
  },
  stop(){
   if(!trip||!panel.open||!ready||!quiz.hidden||journal.open||panel.inert||document.querySelector('#raven-atlas[open],#lesson-summary[open]'))return;
   path=[];keys.clear();dirty=true;detour=searching=toYard=false;chosenStop='';
   checkpoint()
  }
 };
 function roadGuide(){
  if(!window.TrailStudy||!trip)return;
  const clue=locked()?(TwinVault.won(quest)?'A keeper would guard something worth locking up.':'The stone birds are silent while the keeper stands watch.'):
   observations[name][stage()==='exit'?2:map.encounters.some(id=>done.has(name+':'+id))?1:0];
  window.TrailStudy.roadGuide(panel,'Mill Road '+(road.indexOf(name)+1)+'/5 · '+objective(),clue,roadControls)
 }
 function presentStop(offset,q){
  const [role,title,line]=discoveries[offset],header=document.createElement('header');
  const source=ForestHeroes.portrait(quest,role);
  if(source)header.append(ForestHeroes.image(source,54));
  const copy=document.createElement('div'),who=document.createElement('strong'),lineText=document.createElement('div');
  who.textContent=(HEROES[role]?.name||ForestHeroes.profiles[role].name)+' · '+title;
  const clues=[
   'A key under the wheel. The tag bears the miller’s family crest.',
   'His key fits this post. Someone carved two ravens in the stone.',
   'Blue threads caught in the stones. He made it this far.',
   'The ice bears his handprint. Help me finish the spell he started.',
   'The charm fits beneath this raven’s wing. Hear it calling?',
   'Its twin answers. A door opens somewhere in the vault.',
   'He marked the dial at noon. Look where the shadow falls.',
   'Through this lens I can see a door behind the lanterns.',
   'His handwriting! The lens reveals a second message between the stars.',
   'He is safe at the gorge. He sent the rite to heal the river. Help me read it.'
  ];
  lineText.textContent=chapter?clues[inVault()?done.has('dungeon:well')||done.has('dungeon:guard')?5:4:offset]:line;copy.append(who,lineText);header.append(copy);
  const question=document.createElement('p');
  question.textContent=q.text;
  quiz.append(header,question);quiz.scrollTop=0;
  beacon.hidden=reward.hidden=guide.hidden=true;
  info.textContent='Choose an answer · Number keys or tap';
 }
 function award(offset,q){
  const earned=document.createElement('strong'),why=document.createElement('span');
  earned.textContent='✓ '+discoveries[inVault()?cleared()?5:4:offset][3];
  why.textContent=q.explanation||'Your journal records what you found.';
  reward.replaceChildren(earned,why);reward.hidden=false;reward.scrollTop=0;
  guide.hidden=false;guide.focus({preventScroll:true});
 }

 function hint(){
  if(!trip)return;
  const n=road.indexOf(name),step=stage();
  panel.querySelector('strong').textContent=(n+1)+' / 5';
  guide.textContent='Journal';
  if(chapter){
   guide.hidden=locked();book.disabled=false;
   info.textContent=objective();
  }else info.textContent=objective()+' · '+done.size+'/10';
 }
 function checkpoint(){
  if(!trip||!ready||quest.phase!=='world')return;
  Object.assign(trip,{onRoad:panel.open,area:name,x:position.x,y:position.y,done:[...done],seen:[...visited]});
  lastWrite=performance.now();commit();
 }
 function go(id){
  if(!ready||!quiz.hidden)return;
  reward.hidden=true;keys.clear();dirty=true;searching=false;toYard=false;path=roadRoute(point(id));
  if(!path.length&&distance(position,point(id))>3)info.textContent='No clear path. Try the main road.';
 }
 guide.onclick=()=>book.click();
 // Resuming an assignment should preserve the student's unfinished answer.
 // Standing near a fresh landmark must still wait for deliberate interaction.
 function resumeReview(){
  if(!window.ClassJourney?.onRoad||!quiz.hidden)return;
  const review=ClassJourney.pendingReview?.(quest);
  if(!review)return;
  const stop=map.encounters.find(id=>review.stop===name+':'+id);
  if(stop&&!done.has(review.stop)&&distance(position,point(stop))<3)ask(stop);
  else if(review.stop===name+':chest'&&stash&&!trip.finds?.includes(name)&&distance(position,stash)<3)chestQuestion()
 }
 function resumeRoad(){
  const q=quest.campaign.forestQuest;
  trip=q.road??={area:'village',seen:[],done:[]};
  if(!road.includes(trip.area))trip.area='village';
  refreshActors();
  panel.classList.add('journey');guide.hidden=false;book.hidden=false;
  start(trip.area);
  exit.textContent='Back to gorge';
 }
 function complete(){
  if(trip.completed){closeTrip();return}
  if(done.size!==10||trip.completed||chapter&&!trip.charm)return;
  trip.completed=true;quest.campaign.potions++;
  if(chapter)document.querySelector('#explore-tip').textContent='The miller’s brother left a note in the rite. “The Guardian knows who broke the Heart.”  +1 potion · Seek the Guardian.';
  else
  document.querySelector('#explore-tip').textContent='Healing rite complete \u00b7 +1 potion \u00b7 Free the Forest Guardian';
  closeTrip();
 }
 function sync(){
  const c=quest?.campaign;
  launch.hidden=!c||quest.phase!=='world'||!ForestAdventure.gorgeClear(c)||(!chapter&&c.completed.includes('m3'))||!!c.forestQuest.road?.completed;
  launch.title='Follow Mill Road to earn the healing potion.';
  launch.textContent=walking?'Cancel walk':c?.forestQuest?.road?'Resume mill road':'Mill road · optional';
 }
 window.MillRoad={
  yardReady,yard,refreshParty:refreshActors,
  restoreYard(){if(quest?.campaign.forestQuest?.road?.onRoad&&!panel.open)resumeRoad()},
  landing:{x:1391/15.36,y:369/10.24},
  enterTrail(){if(!launch.hidden&&!panel.open){walking=false;MouseNavigation.clear();resumeRoad()}},
  revisit(area){
   const r=quest?.campaign?.forestQuest?.road;
   if(!r?.completed||!road.includes(area)||panel.open)return;
   r.area=area;r.briefed=true;delete r.x;delete r.y;delete r.visit;commit();resumeRoad()
  },
  bind(s,save,fight){
   ambush=fight;
   quest=s;commit=save;walking=false;sync();
   const route=s?.campaign.forestQuest.road;
   if(route?.battle&&route.area==='dungeon'&&TwinVault.won(s)){
    route.battle=false;returning=true;resumeRoad();
   }
  },
  tick(p){
   if(!walking)return;
   if(distance(p,OpenPaintedMaps.layout.shortcut)<1.6){
    walking=false;MouseNavigation.clear();sync();resumeRoad();
   }else if(!MouseNavigation.path.length){walking=false;sync()}
  }
 };
 launch.onclick=()=>{
  if(launch.hidden||panel.open||window.TrailStudy)return;
  if(walking){MouseNavigation.clear();walking=false;sync();return}
  const c=quest.campaign,graph=MapRoutes.graphs[0],p=c.explorePosition||graph.points.get(c.location)||graph.points.get('entry');
  MouseNavigation.path=ForestWorld.route(p,OpenPaintedMaps.layout.shortcut,false)||[];
  walking=true;sync();MillRoad.tick(p);
 };
 // Sample travelled distance, not frames. A new follower enters only once
 // there is room on the actual path behind the leader.
 // Shared with MapWalkers on the legacy, valley and campaign floors.
 const motion=window.StudioTravel={
  facing(actor,previous,x,y,now){
   const horizontal=Math.abs(x)*1.5>Math.abs(y)*(previous>=2?.75:1.25);
   const direction=horizontal?(x>0?2:3):(y>0?1:0);
   if(direction===previous||now-(actor.turnedAt??-Infinity)<110)return previous;
   actor.turnedAt=now;return direction;
  },
  frame(phase,index,moving){
   return moving&&!MotionPreference.reduced()?Math.floor((phase+index*.9)%4):0;
  }
 };
 const leader={};
 let walkingFrame=false,party=[],searching=false;
 function roadRoute(goal){
  const raw=world.route(position,goal,false)||[];
  if(!trip)return raw;
  const route=[];
  let from=position;
  for(let i=0;i<raw.length;){
   let j=Math.min(i+16,raw.length-1);
   // Do not cut across corners or graze the edge of the painted floor.
   for(;j>i;j--){
    const to=raw[j];
    if(!world.stepClear(from,to))continue;
    // A midpoint can be clear while the segment grazes a blocked cell.
    // Require a small shoulder along every shortcut, independent of frame rate.
    let clear=true;
    const count=Math.ceil(distance(from,to)/.15);
    for(let k=1;k<count&&clear;k++){
     const x=from.x+(to.x-from.x)*k/count,y=from.y+(to.y-from.y)*k/count;
     clear=world.walkable({x:x+.15,y})&&world.walkable({x:x-.15,y})&&
      world.walkable({x,y:y+.23})&&world.walkable({x,y:y-.23})
    }
    if(!clear)continue;
    const mid={x:(from.x+to.x)/2,y:(from.y+to.y)/2};
    if([[.75,0],[-.75,0],[0,1],[0,-1]].every(([x,y])=>world.walkable({x:mid.x+x,y:mid.y+y})))break;
   }
   from=raw[j];route.push(from);i=j+1;
  }
  return route;
 }
 function partyTrail(){
  if(!history.length){
   history.push({p:{...position},facing});
   // Enter from the side of the carpet. Never seed a follower through furniture.
   if(name==='interior'){
    let best=[];
    for(const [dx,dy] of [[1,0],[-1,0],[.9,-.43],[-.9,-.43],[0,-1],[0,1]]){
     const row=[];let prev=position;
     for(let n=1;n<=38;n++){
      const p={x:position.x+dx*n/1.5,y:position.y+dy*n};
      if(!world.walkable(p)||!world.stepClear(prev,p))break;
      row.push({p,facing});prev=p
     }
     if(row.length>best.length)best=row;
     if(best.length===38)break
    }
    history.push(...best)
   }
  }
  if(distance(history[0].p,position)>.001)history.unshift({p:{...position},facing});
  const gap=name==='interior'?11.6:name==='mountain'?5.35:5.9;
  let walked=0,next=gap;
  const slots=[{p:position,facing}];
  for(let i=1;i<history.length;i++){
   const a=history[i-1],b=history[i],d=distance(a.p,b.p);
   if(d&&walked+d>=next){
    const t=(next-walked)/d,p={x:a.p.x+(b.p.x-a.p.x)*t,y:a.p.y+(b.p.y-a.p.y)*t};
    if(world.walkable(p))slots.push({p,facing:a.facing});
    next+=gap;
   }
   walked+=d;
   if(walked>gap*3+2){history.length=i+1;break}
  }
  // When retracing a narrow path, yield to the leader instead of drawing
  // two bodies in one space. Keep each follower's place in the line.
  for(let i=0;i<slots.length;i++){
   const s=slots[i];let separation=Infinity;
   for(let j=0;j<i;j++){
    if(slots[j].alpha===0)continue;
    const p=slots[j].p;
    separation=Math.min(separation,Math.hypot((s.p.x-p.x)*1.5,(s.p.y-p.y)*.82));
   }
   s.alpha=Math.min(1,Math.max(0,(separation-2.8)/1.6),Math.max(0,(walked-i*gap)/1.1));
   if(!i)s.alpha=1;
  }
  party=slots;
  return slots;
 }
 // Painted props are anchored by their feet. Drawing a landmark never
 // changes its walking target. Cache the type and feathered ground for labels
 // once at 2x, not per frame (including on software-rendered Chromebooks).
 const trailArt=window.TrailArt=(()=>{
  const sheets={},labels=new Map();
  const cells={
   sign:[0,0],light:[0,1],chain:[0,2],boat:[0,3],
   courier:[0,4],stride:[0,5],step:[0,6],reach:[0,7],
   key:[1,0],cairn:[1,1],seal:[1,2],raven:[1,3],dial:[1,4],lens:[1,5],chart:[1,6],book:[1,7],
   miner:[1,8],scout:[1,9],thorns:[1,10],stones:[1,11],
   span:[2,0],stairs:[2,1],jetty:[2,2],garland:[2,3],
   smith:[3,0],orders:[3,1],supper:[3,2],water:[3,3],letters:[3,4],flour:[3,5],garden:[3,6],post:[3,7],
   rowan:[4,0],bench:[4,1],support:[4,2],workshop:[4,3],
   oak:[4,4],wagon:[4,5],shelter:[4,6],shrine:[4,7],
   pack:[4,8],supplies:[4,9],tent:[4,10],relay:[4,11],
   skiff:[4,12],tide:[4,13],books:[4,14],sun:[4,15],den:[5,0],drift:[5,1],smithy:[5,2],ruins:[5,3],pool:[5,4],cart:[5,5]
  };
  function sheet(index){
   if(!sheets[index]){
    const im=sheets[index]=new Image();
    im.onload=()=>{dirty=true};
    im.src='assets/painted-trail/'+['waymarks','landmarks','crossings','village','discoveries','shelters'][index]+'.webp'
   }
   return sheets[index]
  }
  function ready(id,draw){
   const im=sheet(cells[id][0]);
   if(im.naturalWidth)draw();else im.addEventListener('load',draw,{once:true})
  }
  function sprite(g,id,x,y,w,h=w,flip=false){
   const [index,tile]=cells[id],im=sheet(index);
   if(!im.naturalWidth)return;
   g.save();g.translate(x,y);if(flip)g.scale(-1,1);
   if(index===2){
    // Rectangular scenery is packed against the lower edge of each cell.
    const [pw,ph]=[[316,133],[302,264],[300,264],[316,101]][tile];
    g.drawImage(im,(tile%2)*320+160-pw/2,Math.floor(tile/2)*268+266-ph,pw,ph,-w/2,-h,w,h)
   }else{
    const side=index>=4?128:192;
    g.drawImage(im,(tile%4)*side,Math.floor(tile/4)*side,side,side,-w/2,-h*188/192,w,h)
   }
   g.restore()
  }
  function shadow(g,x,y,w){
   g.save();g.fillStyle='#0e1a1a59';g.beginPath();g.ellipse(x,y,w,w*.23,-.05,0,2*Math.PI);g.fill();g.restore()
  }
  function gleam(g,x,y,r=12){
   g.save();const light=g.createRadialGradient(x,y,0,x,y,r);
   light.addColorStop(0,'#fffde4');light.addColorStop(.13,'#ffeb9be0');
   light.addColorStop(.48,'#ffb7375e');light.addColorStop(1,'#ffb54a00');
   g.fillStyle=light;g.fillRect(x-r,y-r,2*r,2*r);g.restore()
  }
  // The label is a reading aid, never a physical sign over an opening.
  function title(text,tone){
   const key=tone+'|'+text;
   if(labels.has(key))return labels.get(key);
   const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
   const font='bold 16px Georgia, serif';
   g.font=font;const w=Math.min(256,Math.ceil(g.measureText(text).width)+44),h=38;
   canvas.width=2*w;canvas.height=2*h;g.scale(2,2);
   const colors={road:'#ffdf97',back:'#b9f3e5',search:'#fff3ca',locked:'#f1ccab'};
   const c=colors[tone]||colors.road;
   const fade=g.createLinearGradient(0,0,w,0);
   fade.addColorStop(0,'#0b171600');fade.addColorStop(17/w,'#0b1716ed');
   fade.addColorStop(1-17/w,'#0b1716ed');fade.addColorStop(1,'#0b171600');
   g.fillStyle=fade;g.fillRect(0,2,w,h-4);
   const soft=g.createLinearGradient(0,2,0,h-2);
   soft.addColorStop(0,'#0000');soft.addColorStop(.26,'#000');soft.addColorStop(.74,'#000');soft.addColorStop(1,'#0000');
   g.globalCompositeOperation='destination-in';g.fillStyle=soft;g.fillRect(0,0,w,h);
   g.globalCompositeOperation='source-over';g.font=font;g.textAlign='center';g.lineJoin='round';
   g.strokeStyle='#141510';g.lineWidth=2.5;g.strokeText(text,w/2,24,w-40);
   g.fillStyle=c;g.fillText(text,w/2,24,w-40);
   if(labels.size>=80)labels.clear();
   labels.set(key,canvas);return canvas
  }
  function caption(g,text,tone,x,y,bounds){
   const img=title(text,tone),w=img.width/2,h=img.height/2;
   if(bounds){
    x=Math.min(bounds.right-w/2,Math.max(bounds.left+w/2,x));
    y=Math.min(bounds.bottom-h/2,Math.max(bounds.top+h/2,y));
    if(bounds.avoid){
     const free=py=>!bounds.avoid.some(b=>x+w/2>b.x&&x-w/2<b.x+b.w&&py+16>b.y&&py-16<b.y+b.h);
     if(!free(y))for(const dy of [-34,34,-68,68,-102,102]){
      const q=y+dy;
      if(q>=bounds.top+h/2&&q<=bounds.bottom-h/2&&free(q)){y=q;break}
     }
    }
   }
   const left=Math.round(x-w/2),top=Math.round(y-h/2);
   g.drawImage(img,left,top,w,h);
   return {x:left+9,y:top+4,w:w-18,h:h-8}
  }
  function inside(box,x,y){return box&&x>=box.x&&x<=box.x+box.w&&y>=box.y&&y<=box.y+box.h}
  return {sprite,ready,shadow,gleam,caption,inside}
 })();
 // Each pair sits beside the place the clue describes. The player approaches
 // on the same painted floor used by the keyboard, pointer and Walk routes.
 const studyStops={
  village:[['key','Check the miller’s barrel',-33,3,53],['sign','Read the signpost',-40,12,69]],
  mountain:[['cairn','Search the cairn',25,-5,47],['seal','Inspect the frost seal',-32,-2,46]],
  dungeon:[['raven','Wake the west raven',-34,0,60],['raven','Wake the east raven',34,0,60]],
  ruins:[['dial','Study the sundial',-35,-4,55],['lens','Recover the lens',-21,1,35]],
  interior:[['chart','Study the star chart',-59,23,84],['book','Read the healing rite',59,8,83]]
 };
 const roadHits=[];
 function roadPlace(id,u,v,active,solved,index,bounds){
  if(u<bounds.left-12||u>bounds.right+12||v<bounds.top-24||v>bounds.bottom+28)return;
  const back=id==='entry',out=id==='exit',inside=name==='interior';
  if(!back&&!out){
   const [kind,title,dx,dy,size]=studyStops[name][id==='well'?0:1];
   const x=u+dx,y=v+dy;
   if(!solved||kind!=='lens'){
    trailArt.shadow(ctx,x,y,size*(kind==='sign'?.19:.32));
    trailArt.sprite(ctx,kind,x,y,size,size,kind==='raven'&&id==='guard')
   }
   if(!solved){
    roadHits.push({id,box:{x:x-size/2,y:y-size,w:size,h:size+4}});
    if(distance(position,point(id))<4.5){
     trailArt.gleam(ctx,x+size*.19,y-size*.74,11);
     roadHits.push({id,box:trailArt.caption(ctx,title,'search',x,y-size-14,bounds)})
    }
   }
   return
  }
  // The archive has painted doors and a rug. No sign or chain across it.
  const locked=out&&!active,sign=back&&['mountain','ruins'].includes(name);
  const x=sign?u+35:u;
  if(sign){
   trailArt.shadow(ctx,x,v,10);trailArt.sprite(ctx,'sign',x,v,48,48,true)
  }
  if(locked&&!inside){
   trailArt.shadow(ctx,u,v,33);trailArt.sprite(ctx,'chain',u,v,67)
  }
  const labels=[done.has('village:well')?'Road sealed':'Key needed','Frost seal intact','Sleeping ravens','Missing lens','Potion unfinished'];
  const caption=back?'Back to '+roadLabel(index-1):locked?labels[index]:roadLabel(index+1);
  const y=v-(back?sign?72:inside?-49:22:inside?84:name==='dungeon'?71:128);
  // Leave the inside of each painted arch clear. The archive has its own
  // larger scale and the rug is right below the party as they arrive.
  const sx=inside?u+(back?-206:191):u;
  const close=distance(position,point(id))<6;
  if(close)roadHits.push({id,box:trailArt.caption(ctx,caption,back?'back':locked?'locked':'road',sx,y,bounds)});
  if(sign)roadHits.push({id,box:{x:x-19,y:v-48,w:38,h:53}});
  if(!back&&name!=='dungeon')roadHits.push({id,box:{x:u-60,y:v-(inside?106:120),w:120,h:120}});
  if(close&&!locked)trailArt.gleam(ctx,u+(back?-13:13),v-6,11)
 }
 let returnReady=false;
 function roadLabel(i){return i===2?'Twin Ravens':i===3?'Autumn Orrery':i===5?'Elderfall Gorge':maps[road[i]].title}
 function drawRoad(){
  const w=canvas.width,h=canvas.height,x=position.x*18,y=position.y*12;
  // Crop the painting to a landscape camera. Keep paths stable under pointer input.
  const vw=Math.min(name==='interior'?1190:1040,1200*w/h),vh=vw*h/w;
  const ox=Math.max(0,Math.min(1800-vw,x-vw/2)),oy=Math.max(0,Math.min(1200-vh,y-vh/2));
  view={ox,oy,vw,vh};
  ctx.save();ctx.imageSmoothingQuality="high";ctx.setTransform(w/vw,0,0,h/vh,-Math.round(ox*w/vw),-Math.round(oy*h/vh));
  ctx.drawImage(image,0,0,1800,1200);
  StudioWeather.draw(ctx,(x,y)=>({x:x*18,y:y*12}),name,quest?.campaign,image,position);
  if(inVault())TwinVault.paint(ctx,quest);
  if(path.length){
   ctx.beginPath();ctx.moveTo(x,y);for(const a of path)ctx.lineTo(a.x*18,a.y*12);
   ctx.setLineDash([3,12]);ctx.lineCap='round';ctx.strokeStyle='#ffe6a2';ctx.lineWidth=4;ctx.stroke();ctx.setLineDash([]);
  }
  const step=stage(),index=road.indexOf(name);
  roadHits.length=0;
  const bounds={left:ox+6,right:ox+vw-6,top:oy+46*vw/w,bottom:oy+vh-5};
  for(const id of ['entry',...map.encounters,'exit']){
   const solved=done.has(name+':'+id),active=id===step;
   if(locked()||id==='entry'&&!index)continue;
   const p=point(id),u=p.x*18,v=p.y*12;
   roadPlace(id,u,v,active,solved,index,bounds);
  }
  if(yardReady()){
   const u=landing.x*18,v=landing.y*12;
   if(u>=ox-12&&u<=ox+vw+12&&v>=oy+12&&v<=oy+vh+24){
    const post=u-60;
    trailArt.shadow(ctx,post,v-15,12);
    GuildRoads.icon(ctx,2,post,v-16,68);
    roadHits.push({id:'yard',box:{x:u-144,y:v-96,w:167,h:103}});
    if(roadControls.nearYard){
     trailArt.gleam(ctx,post+5,v-50,10);
     roadHits.push({id:'yard',box:trailArt.caption(ctx,'Millwright’s Yard','road',post,v-98,bounds)})
    }
   }
  }
  const slots=partyTrail(),order=MapWalkers.order();
  slots.slice(0,4).map((f,rank)=>{
   const i=order[rank];return {im:actors[i],i,f,rank};
  }).sort((a,b)=>a.f.p.y-b.f.p.y||b.rank-a.rank).forEach(({im,i,f})=>{
   if(!im?.naturalWidth||!f.alpha)return;
   ctx.save();ctx.globalAlpha=f.alpha;
   const cfg=MapWalkers.configs[i],n=motion.frame(stride,i,walkingFrame),sw=im.naturalWidth/4,sh=im.naturalHeight/(cfg.rows||4);
   const u=f.p.x*18,v=f.p.y*12;
   const size=({village:61,mountain:55,dungeon:64,ruins:60,interior:140,forest:61}[name]||61);
   if(!inVault()){ctx.translate(u,v);ctx.scale(size/70,size/70);ctx.translate(-u,-v)}
   if(inVault()){
    ctx.save();ctx.translate(u,v);ctx.scale(size/70,size/70);ctx.translate(-u,-v);
    ctx.fillStyle='#140d26aa';ctx.beginPath();ctx.ellipse(u+6,v-2,20,6,-.19,0,Math.PI*2);ctx.fill();
   }
   ctx.fillStyle='#14211e66';ctx.beginPath();ctx.ellipse(u,v,17,5,0,0,Math.PI*2);ctx.fill();
   if(!window.drawPartyStep?.(ctx,i,f.facing,u,v,walkingFrame?stride:0,walkingFrame||'rest',name))ctx.drawImage(im,n*sw,(f.facing+(cfg.rowOffset||0))*sh,sw,sh,u-35,v-70*(cfg.feet?.[f.facing*4+n]||.92),70,70);
   if(inVault())ctx.restore();
   ctx.restore();
  });
  window.HeartExpansion?.roadFriend(ctx,quest.campaign,slots,walkingFrame,name==='interior'?140:61,world);
  PaintedCover.road(ctx,name,slots,stash);
  ctx.restore();
  if(chapter){drawCache();if(!quiz.hidden||searching)return}
  if(toYard&&yardReady()&&distance(position,landing)<1.35){yard();return}
  if(toYard&&!path.length)toYard=false;
  roadGuide();
  gate.hidden=true;
  if(inVault()&&vaultStep())return;
  if(locked()){
   if(!path.length&&detour){detour=false;dirty=true}
   if(!detour&&(position.x!==trip.x||position.y!==trip.y)&&(performance.now()-lastWrite>1800||!path.length&&!keys.size))checkpoint();
   return;
  }
  const onward=distance(position,point('exit')),back=distance(position,point('entry'));
  // Require leaving the arrival pad before re-entering that same door.
  if(onward>4)leaving=true;
  if(back>4)returnReady=true;
  if(chosenStop&&distance(position,point(chosenStop))<2.8){investigate(chosenStop);return}
  if(!path.length)chosenStop='';
  if(walkingFrame&&step==='exit'&&leaving&&onward<1.45){
   if(index===4)complete();else load(road[index+1],'entry');
   return
  }
  if(walkingFrame&&index&&returnReady&&back<1.45){load(road[index-1],'exit');return}
  if((position.x!==trip.x||position.y!==trip.y)&&(performance.now()-lastWrite>1800||!path.length&&!keys.size))checkpoint();
 }

 function load(next,where){
  if(trip){
   history=[];party=[];searching=walkingFrame=false;stride=0;firstStep=0;view=null;
   canvas.width=Math.min(1366,innerWidth);
   canvas.height=Math.min(960,Math.round(canvas.width*Math.max(200,innerHeight-(window.TrailStudy?0:108))/innerWidth));
   canvas.style.opacity='.35';
  }
  beacon.hidden=reward.hidden=true;
  cache.hidden=true;stash=null;vaultAction.hidden=true;detour=false;leaving=false;returnReady=false;
  if(window.TrailStudy&&trip)window.HeartExpansion?.roadAir?.(panel,next,trip.done?.includes(next+':guard'));
   chosenStop='';toYard=false;visited.add(next);dirty=true;ready=false;name=next;map=maps[name];position=point(where);path=[];keys.clear();gate.hidden=true;
  const variant=document.documentElement.dataset.vaultScale;
  panel.querySelector('.trail-title span').textContent=chapter&&trip?(inVault()?'Twin Ravens':map.title):inVault()&&variant?variant+' | '+TwinVault.profile.label+' - Twin Ravens':map.title||name;
  world=Object.create(ForestWorld);
  Object.assign(world,{init(){},cells:NavigationFloors.get('studio-'+name),chapter:0});
  if(inVault())TwinVault.init(world);
  if(chapter&&trip&&caches[name]){
   const [x,y]=caches[name];stash={x,y};
   if(!world.walkable(stash))stash=null;
  }
  if(!world.cells||!world.walkable(position))throw Error('Invalid navigation floor');
  panel.querySelector('strong').textContent=name.toUpperCase()+' · '+done.size+'/12';
  info.textContent='Loading trail…';
  if(trip&&trip.area===name&&Number.isFinite(trip.x)&&Number.isFinite(trip.y)&&world.walkable(trip)){
   position={x:trip.x,y:trip.y};
  }
  const art=image=new Image();
  art.onload=()=>{if(art===image){ready=true;
   if(trip){
    dirty=true;hint();checkpoint();canvas.style.opacity='1';
    if(chapter&&name==='village'&&!trip.briefed){
     trip.briefed=true;checkpoint();if(!window.TrailStudy)book.click();
    }
    resumeReview();
    if(returning&&inVault()){
     returning=false;
     const vw=Math.min(TwinVault.profile.width,1200*canvas.width/canvas.height),vh=vw*canvas.height/canvas.width;
     const view={vw,vh,ox:position.x*18-vw/2,oy:position.y*12-vh/2};
     const starts=[position,...[1,2,3].map(i=>({x:position.x-i*2.7,y:position.y}))];
     history=Array.from({length:22},(_,i)=>({p:{x:position.x-i*2.7/7,y:position.y},facing:2}));
     ready=false;panel.inert=true;
     TwinVault.enter({s:quest,art,actors,starts,view,world},true).finally(()=>{
      panel.inert=false;ready=true;dirty=true;checkpoint();guide.focus();
     });
     return;
    }
    if(!MotionPreference.reduced()&&!matchMedia('(prefers-reduced-motion: reduce)').matches)canvas.animate([{opacity:0},{opacity:1}],{duration:420});
    return;
   }
   info.textContent='Click a path or use the arrow keys. Visit both gold diamonds to unlock the gate.'}};
  art.onerror=()=>{if(art===image)info.textContent='Map image unavailable. Return to title.'};
  art.src='assets/studio-'+name+'.webp';
 }
 function ask(id){
  delete quiz.dataset.loot;keys.clear();path=[];gate.hidden=true;
  const pool=trip&&quest.lesson?.questions?.length?quest.lesson.questions:QUESTIONS;
  const offset=(trip?road:names).indexOf(name)*2+map.encounters.indexOf(id);
  const card=roadCard(pool[offset%pool.length],name+':'+id),q=card.q;
  quiz.hidden=false;quiz.replaceChildren();info.textContent=q.text;
  const feedback=document.createElement('small');feedback.setAttribute('role','alert');
  if(trip){
   cache.hidden=true;book.disabled=true;vaultAction.hidden=true;checkpoint();presentStop(offset,q);
  }
  q.answers.forEach((text,i)=>{
   const b=document.createElement('button');b.textContent=text;if(trip)b.dataset.key=i+1;
   b.onclick=()=>{
    if(quiz.hidden||b.disabled)return;
    card.answer(i);
    if(i!==q.correct){if(trip){trip.misses=(trip.misses||0)+1;checkpoint();b.disabled=true;
     feedback.textContent=quiz.querySelectorAll('button:disabled').length>1&&q.explanation?q.explanation:'Try another answer. You can still earn this discovery.';
     quiz.append(feedback);quiz.querySelector('button:enabled')?.focus();return}info.textContent='Try again · '+q.text;return}
    dirty=true;done.add(name+':'+id);quiz.hidden=true;info.textContent=q.explanation||'';if(trip){checkpoint();hint();award(offset,q);return}
    panel.querySelector('strong').textContent=name.toUpperCase()+' · '+done.size+'/12';
   };quiz.append(b);
  });
 }
 function jewel(p,color,symbol){
  const x=p.x*18,y=p.y*12;
  ctx.save();ctx.translate(x,y);
  ctx.shadowColor='#03121be6';ctx.shadowBlur=9;ctx.shadowOffsetY=4;
  ctx.beginPath();ctx.moveTo(0,-33);ctx.lineTo(28,0);ctx.lineTo(0,33);ctx.lineTo(-28,0);ctx.closePath();
  ctx.fillStyle='#102320';ctx.fill();ctx.lineWidth=4;ctx.strokeStyle=color;ctx.stroke();
  ctx.shadowBlur=0;ctx.shadowOffsetY=0;ctx.fillStyle=color;
  ctx.font='bold 32px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(symbol,0,1);ctx.restore();
 }
 const cleared=()=>map.encounters.every(id=>done.has(name+':'+id));
 let lastAir=0;
 window.addEventListener('party-art-ready',()=>{dirty=true});
 function tick(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;
  frame=requestAnimationFrame(tick);
  if(window.GuildRoads?.active()||!ready||!quiz.hidden||document.hidden||journal.open||document.querySelector('#raven-atlas[open],#lesson-summary[open]'))return;
  if(!dirty&&!keys.size&&!path.length&&!(inVault()&&TwinVault.animate(now))&&
     !(window.PartyMotion&&!MotionPreference.reduced()&&now-lastAir>=(PartyMotion.stepping?.()?16:192))&&
     !(trip&&StudioWeather.moving()&&now-lastAir>=(StudioWeather.calm()?82:49)))return;
  lastAir=now;
  dirty=false;
  const from=position;
  const dx=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')),dy=Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp'));
  let budget=dt*(trip&&window.TrailStudy&&path.length?23:trip?17:23);
  budget*=window.PartyMotion?.pace?.(firstStep,trip ? (window.TrailStudy&&path.length ? .231 : .302) : .365,trip&&window.TrailStudy?path:null,position)??1;
  if(trip&&dx&&dy)budget/=Math.SQRT2;
  if(dx||dy){
   const next={x:position.x+dx*budget/1.5,y:position.y+dy*budget};
   if(world.stepClear(position,next))position=next;
   else if(dx&&dy){
    for(const slide of [{x:next.x,y:position.y},{x:position.x,y:next.y}])if(world.stepClear(position,slide)){position=slide;break}
   }
  }else while(path.length&&budget>0){
   const target=path[0],d=distance(position,target),t=d?Math.min(1,budget/d):1;
   const next={x:position.x+t*(target.x-position.x),y:position.y+t*(target.y-position.y)};
   if(!world.stepClear(position,next)){
    // Retry on the unsmoothed grid. Never step across a blocked edge.
    const raw=world.route(position,path[path.length-1],false);
    path=raw?.length&&world.stepClear(position,raw[0])?raw:[];
    if(!path.length)info.textContent='Path blocked. Choose another spot on the road.';
    break
   }
   position=next;budget-=d;if(t===1)path.shift();
  }
  walkingFrame=distance(from,position)>.001;firstStep=walkingFrame?firstStep+dt:0;
  if(walkingFrame){
   const a=position.x-from.x,b=position.y-from.y;
   facing=motion.facing(leader,facing,a,b,now);
   stride=(stride+distance(from,position)*(trip?.44:1))%4;
   if(trip)dirty=true;
  }
  if(trip){drawRoad();return}
  ctx.drawImage(image,0,0,1800,1200);
  if(path.length){ctx.beginPath();ctx.moveTo(position.x*18,position.y*12);for(const p of path)ctx.lineTo(p.x*18,p.y*12);ctx.setLineDash([7,12]);ctx.strokeStyle='#fff1b9';ctx.lineWidth=6;ctx.stroke();ctx.setLineDash([])}
  for(const id of map.encounters){
   const p=point(id),solved=done.has(name+':'+id);jewel(p,solved?'#9bf8c0':'#ffda75',solved?'✓':id==='well'?'I':'II');
   if(!solved&&distance(position,p)<2.8)ask(id);
  }
  gate.hidden=true;
  for(const [id,[next,where]] of Object.entries(map.transitions)){
   const p=point(id),locked=id==='exit'?!cleared():!visited.has(next);if(id==='exit'||!locked)jewel(p,locked?'#f3c4a1':'#85efff',locked?'×':id==='exit'?'»':'«');
   if(!locked&&distance(position,p)<3&&quiz.hidden){
    gate.hidden=false;gate.textContent='Travel to '+next;gate.onclick=()=>load(next,where);
   }
  }
  const x=position.x*18,y=position.y*12;
  ctx.beginPath();ctx.ellipse(x,y,30,10,0,0,Math.PI*2);ctx.fillStyle='#091b18aa';ctx.fill();ctx.strokeStyle='#fff0a5';ctx.lineWidth=3;ctx.stroke();
  if(hero.naturalWidth){
   const config=MapWalkers.configs[0],n=Math.floor(stride),w=hero.naturalWidth/4,h=hero.naturalHeight/(config.rows||4),size=102;
   ctx.save();ctx.translate(x,y);ctx.scale(size/70,size/70);
   const dressedHero=window.drawPartyStep?.(ctx,MapWalkers.leader||0,facing,0,0,stride,walkingFrame||'rest',name);
   ctx.restore();if(!dressedHero)ctx.drawImage(hero,n*w,(facing+(config.rowOffset||0))*h,w,h,x-size/2,y-size*(config.feet?.[facing*4+n]||.92),size,size);
  }
 }
 canvas.addEventListener('pointermove',e=>{
  if(!ready||!trip||!view||!quiz.hidden||e.pointerType==='touch')return;
  const r=canvas.getBoundingClientRect();
  const x=view.ox+(e.clientX-r.left)*view.vw/r.width,y=view.oy+(e.clientY-r.top)*view.vh/r.height;
  canvas.style.cursor=roadHits.some(h=>trailArt.inside(h.box,x,y))?'pointer':''
 });
 canvas.onclick=e=>{
  if(!ready||!quiz.hidden)return;
  const r=canvas.getBoundingClientRect(),goal={x:100*(e.clientX-r.left)/r.width,y:100*(e.clientY-r.top)/r.height};
  if(trip){
   if(!view)return;chosenStop='';searching=false;reward.hidden=true;
   goal.x=(view.ox+goal.x*view.vw/100)/18;
   goal.y=(view.oy+goal.y*view.vh/100)/12;
   // Art and its caption both lead to the very same reachable spot.
   const hit=roadHits.find(h=>trailArt.inside(h.box,goal.x*18,goal.y*12));
   toYard=false;
   if(hit?.id==='yard'){yard();return}
   if(hit){
    if(map.encounters.includes(hit.id)){
     chosenStop=hit.id;
     if(distance(position,point(hit.id))<2.8){investigate(hit.id);return}
    }
    Object.assign(goal,point(hit.id))
   }
   if(!locked()&&!chosenStop)for(const id of ['entry','exit']){
    if(id==='entry'&&!road.indexOf(name))continue;
    const d=point(id),scale=name==='interior'?1.36:1;
    if(Math.abs(goal.x-d.x)*18<90*scale&&goal.y<=d.y+1&&goal.y>=d.y-5.6*scale){
     if(id==='exit'&&stage()!=='exit'){window.TrailStudy?.notify(objective()+' first.');return}
     if(distance(position,d)<1.45){
      if(id==='exit')leaveByExit();else load(road[road.indexOf(name)-1],'exit');
      return
     }
     if(id==='exit')leaving=true;else returnReady=true;
     Object.assign(goal,d);break
    }
   }
   detour=false;
   if(inVault()&&!trip.charm){
    const won=TwinVault.won(quest),target=won?TwinVault.chest:TwinVault.foe;
    const dx=(goal.x-target.x)*18,dy=(goal.y-target.y)*12;
    if(Math.abs(dx)<(won?38:52)&&dy>=-(won?62:110)&&dy<=16){visitVault();return}
   }
  }
  const near=[...map.encounters,'entry','exit'].map(point).find(p=>distance(p,goal)<3.4);
  dirty=true;path=(near||world.walkable(goal))?roadRoute(near||goal):[];
  if(trip&&path.length)hint();else info.textContent=path.length?'Following the trail':'Choose a connected path';
 };
 window.addEventListener('keydown',e=>{
  if(window.GuildRoads?.active()||!panel.open||journal.open||document.querySelector('#raven-atlas[open],#lesson-summary[open]'))return;
  if(e.key==='Escape'&&trip&&path.length&&quiz.hidden&&window.TrailStudy){
   e.preventDefault();e.stopImmediatePropagation();roadControls.stop();return
  }
  if(trip&&quiz.hidden&&e.key.toLowerCase()==='e'&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
   e.preventDefault();e.stopImmediatePropagation();
   if(!e.repeat&&!path.length){if(nearbyStop())roadControls.use();else if(roadControls.nearYard)yard()}
   return
  }
  if(trip&&!quiz.hidden&&/^[1-9]$/.test(e.key)&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
   e.preventDefault();e.stopImmediatePropagation();
   if(!e.repeat)quiz.querySelectorAll('button')[Number(e.key)-1]?.click();
   return;
  }
  const key=({KeyW:'ArrowUp',KeyS:'ArrowDown',KeyA:'ArrowLeft',KeyD:'ArrowRight'})[e.code]||e.key;
  if(!key.startsWith('Arrow')){
   if(trip&&!['Tab','Escape','Enter',' '].includes(e.key))e.stopImmediatePropagation();
   return;
  }
  e.preventDefault();e.stopImmediatePropagation();
  if(quiz.hidden){chosenStop='';toYard=false;searching=false;detour=false;reward.hidden=true;keys.add(key);path=[]}
 },true);
 window.addEventListener('keyup',e=>{keys.delete(({KeyW:'ArrowUp',KeyS:'ArrowDown',KeyA:'ArrowLeft',KeyD:'ArrowRight'})[e.code]||e.key);dirty=true});window.addEventListener('blur',()=>keys.clear());
 exit.onclick=closeTrip;
 panel.oncancel=e=>{e.preventDefault();if(!panel.inert)closeTrip()};
 function closeTrip(){
  if(!panel.open)return;
  toYard=false;cache.hidden=true;journal.close();book.hidden=true;cancelAnimationFrame(frame);keys.clear();
  if(trip){
   checkpoint();trip.onRoad=false;commit();vaultAction.hidden=beacon.hidden=reward.hidden=true;trip=null;panel.classList.remove('journey');guide.hidden=true;
   canvas.width=1800;canvas.height=1200;canvas.style.opacity='1';sync();
  }
  ready=false;image=null;panel.close();window.TrailStudy?.leaveRoad();
 };
 window.addEventListener('pagehide',()=>{if(trip)checkpoint()});
 window.addEventListener('resize',()=>{
  if(!trip)return;
  canvas.width=Math.min(1366,innerWidth);
  canvas.height=Math.min(960,Math.round(canvas.width*Math.max(200,innerHeight-(window.TrailStudy?0:108))/innerWidth));
  dirty=true;
 });
 function start(first){
  panel.querySelector('#trail-return').textContent=first==='village'?'Return to recap':'Return to title';
  if(!hero.getAttribute('src'))hero.src=MapWalkers.configs[0].image;
  done.clear();visited.clear();
  if(trip){
   for(const id of Array.isArray(trip.done)?trip.done:[])if(road.some(k=>maps[k].encounters.some(i=>id===k+':'+i)))done.add(id);
   for(const k of Array.isArray(trip.seen)?trip.seen:[])if(road.includes(k))visited.add(k);
  }
  quiz.hidden=true;panel.showModal();load(first,'entry');frame=requestAnimationFrame(tick);
 }
 button.onclick=()=>start('forest');
 const requested=location.hash.slice(8);
 if(location.hash.startsWith('#trails=')&&names.includes(requested)){
  start(requested);panel.querySelector('#trail-return').textContent='Return to title';
 }
})();

// Studio-only art and geometry. Existing ForestAdventure owns all game state.
(()=>{
 'use strict';
 const map=StudioTrails.forest;
 if(window.RavenValley||map.title!=='Elderfall Gorge'||new URLSearchParams(location.search).has('map'))return;
 const W=ForestWorld,M=OpenPaintedMaps,Q=ForestAdventure;
 const floor=NavigationFloors.get('studio-forest');
 if(!floor)throw Error('Elderfall floor revision mismatch');
 Q.slot='web-wizardry-elderfall-v1';
 Q.refreshTitle();
 document.documentElement.classList.add('elderfall');
 // The old river shimmer and fixed stair sign use a different shoreline.
 const atmosphere=ForestAtmosphere.active;
 ForestAtmosphere.active=function(...args){return !active()&&atmosphere.apply(this,args)};
 const active=()=>Q.active(DungeonRules.campaign)&&M.key()==='region-0';
 // Region zero shares IDs with the campaign, but its hidden loot cutouts
 // contain pieces of the original riverbank, even before they fade.
 const current=IntegratedMapArt.current;
 IntegratedMapArt.current=function(){return active()?null:current.call(this)};
 const mini=ForestFastPlay.map;
 ForestFastPlay.map=function(c,p){
  if(active())document.getElementById('world-overview').style.backgroundImage='url("assets/studio-forest.webp")';
  return mini.call(this,c,p)
 };
 // Normalize against the idle silhouette, not the padded animation cell.
 // Keep one scale for every frame of each rig, including moving patrols.
 const ratios={'briar-imp':.82,thornfang:1.02,runebark:1.24,'forest-guardian':1.48};
 const creature=ForestRenderer.creature;
 ForestRenderer.creature=function(ctx,cfg,at,time,height,state){
  if(active()&&ratios[cfg.key]){
   const idle=cfg.states.idle.frames.map(i=>cfg.frameRects[i]);
   const silhouette=Math.max(...idle.map(f=>f.h*(f.scale||1)));
   const width=this.cameraFrame?.size?.width||document.getElementById('forest-map').offsetWidth;
   const hero=Math.max(40,Math.min(86,width*61/1800));
   height=hero*.9*ratios[cfg.key]*cfg.frameHeight/silhouette
  }
  return creature.call(this,ctx,cfg,at,time,height,state)
 };
 const style=document.createElement('style');
 style.textContent=`
 #game[data-elder-battle] #arena #enemy-art[data-enemy="briar-imp"]{scale:.68;transform-origin:50% 94%}
 #game[data-elder-battle] #arena #enemy-art[data-enemy="thornfang"]{scale:.86;transform-origin:50% 94%}
 `;
 document.head.append(style);
 const bindCombat=DungeonRules.bind;
 DungeonRules.bind=function(c){
  const value=bindCombat.call(this,c);
  document.getElementById('game').toggleAttribute('data-elder-battle',!!c&&Q.active(c)&&!c.dungeon&&!window.RavenValley);
  return value
 };
 const px=(x,y)=>({x:x/15.36,y:y/10.24});
 const positions={
  entry:px(68,477),m0:px(221,502),m1:px(686,248),m2:px(1034,473),m3:px(1461,408),
  merchant:px(394,703),'forest-supplies':px(287,622),
  'forest-spirit':px(574,760),'forest-ranger':px(862,676)
 };
 const gatePoint=px(1160,473),near=px(1110,474),far=px(1244,472);
 const originals=[];
 function place(obj,p){
  if(!obj)return;
  originals.push([obj,obj.x,obj.y]);Object.assign(obj,p);
 }
 function restore(){
  for(const [o,x,y] of originals.reverse())Object.assign(o,{x,y});
  originals.length=0;
 }
 const bind=DungeonRules.bind;
 DungeonRules.bind=function(c){
  if(originals.length&&!Q.active(c)){restore();M.layout=null;W.cells=null;}
  return bind.call(this,c);
 };
 const gate=RegionGates.gate;
 RegionGates.gate=function(chapter){
  const value=gate.call(this,chapter);
  return chapter===0&&active()?{...value,...gatePoint,radius:4}:value;
 };
 const build=M.build;
 M.build=function(){
  if(!active())return build.call(this);
  if(this.layout?.elderfall&&W.cells&&W._openKey===this.layout.key)return;
  restore();
  const graph=MapRoutes.graphs[0],g=RegionGates.gate(0);
  for(const [id,p] of Object.entries(positions)){
   place(FOREST_NODES.find(n=>n.id===id),p);
   place(graph.points.get(id),p);
  }
  const a=graph.points.get(g.a),b=graph.points.get(g.b);
  place(a,near);place(b,far);
  const key='elderfall-v1';
  W.chapter=0;W.cells=floor.slice();W._openKey=key;
  const entry=graph.points.get('entry');
  this.layout={elderfall:true,key,id:'region-0',chapter:0,theme:'forest',dungeon:false,
   entry,originalEntry:entry,gate:g,graph,a,b,shortcut:window.TrailStudy?MillRoad.landing:far,
   nodes:FOREST_NODES.filter(n=>Object.hasOwn(positions,n.id)),
   props:[],features:[],edges:[],islandEdges:[],islandPoints:[positions.m3],
   islandIds:new Set(['m3']),ready:true,traversalClean:true,
   floor(p){const t=W.cell(p);return floor[t.y*300+t.x]}};
 };
 const scene=M.sceneAsset;
 M.sceneAsset=function(){return active()?'assets/studio-forest.webp':scene.call(this)};
 for(const owner of [LayeredFoliage,ScenicSeals]){
  const original=owner.scene;
  owner.scene=function(...args){if(!active())return original.apply(this,args)};
 }
 const world=Q.world;
 Q.world=function(s,...args){
  const result=world.call(this,s,...args);
  if(active()){
   const next=this.next(s.campaign),i=this.steps.indexOf(next);
   const text=['Clear Mossgate','Defeat Thornfang in the hollow','Defeat the Sentinel to open the bridge','Cross the bridge and awaken the Emerald Heart'];
   const heading=document.querySelector('#forest-trail-heading');
   if(heading&&i>=0){
    heading.textContent=(i+1)+'/4 · '+text[i];
    if(ForestFastPlay.fast(s))document.querySelector('#explore-tip').textContent=
     heading.textContent+' · Click the map or use arrows';
   }
  }
  return result;
 };
})();

// Studio preview only. Coordinates are in the painted 1080 x 720 reference frame.
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const guard='crypt-sentinel';
 const active=s=>ForestAdventure.active(s)&&s.campaign.forestQuest.road?.area==='dungeon'&&s.campaign.battleNode===guard;
 const won=s=>s.campaign.completed.includes(guard);
 const img=file=>{const i=new Image();i.src=file;return i};
 let enemy,box,lastTime=0;
 const lights=[[431,125],[659,125],[446,257],[638,257],[387,379],[695,379],[465,439],[617,439],[462,542],[620,542],[457,654],[624,654],[199,255],[890,255],[84,368],[994,368]];
 const point=(x,y)=>({x:x/10.8,y:y/7.2});
 const ring=(c,x,y,r,color)=>{
  const g=c.createRadialGradient(x,y,1,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
 };
 const variants={
  A:{label:'Current',width:1200,figure:1,span:440,center:497,combat:1},
  D:{label:'Vanguard',width:1400,figure:.91,span:670,center:540,combat:.65,formation:true},
  B:{label:'Balanced',width:1400,figure:.91,span:505,center:520,combat:.83},
  C:{label:'Immersive',width:1600,figure:.84,span:565,center:530,combat:.71}
 };
 const profile=variants[document.documentElement.dataset.vaultScale]||variants.A;
 const {span:battleWidth,center,figure,combat}=profile;
 $('arena').style.setProperty('--vault-figure',combat);
 const vault=window.TwinVault={onSeal:active,
  profile,
  guard,won,foe:point(703,351),chest:point(665,352),approach:point(558,365),
  init(world){
   enemy??=img(EnemyRoster.resolve(0,guard).image);window.HeartTracks?.warm(guard);
   box??=img('assets/map-painted-chest-closed.webp');
   // Clear the stone causeway, then carve out the braziers and the two plinths.
   for(let i=0;i<60000;i++){
    const x=(i%300+.5)*3.6,y=(Math.floor(i/300)+.5)*3.6;
    if((x>490&&x<591&&y>425&&y<697)||(x>480&&x<602&&y>159&&y<302)||
       (x>116&&x<962&&y>338&&y<371))world.cells[i]=1;
    if(lights.some(([u,v])=>(x-u)**2+(y-v-11)**2<16**2)||
       ((x-112)/42)**2+((y-287)/28)**2<1||((x-974)/42)**2+((y-287)/28)**2<1)world.cells[i]=0;
   }
  },
  animate(now){
   if(now-lastTime<100||MotionPreference.reduced()||matchMedia('(prefers-reduced-motion: reduce)').matches)return false;
   lastTime=now;return true;
  },
  paint(c,s,groundOnly=false){
   const t=MotionPreference.reduced()||matchMedia('(prefers-reduced-motion: reduce)').matches?0:performance.now()/1000;
   c.save();c.scale(5/3,5/3);c.globalCompositeOperation='screen';
   for(const [x,y] of lights){
    ring(c,x,y,31+4*Math.sin(t*7+x),'#ffab394f');
    for(let n=0;n<3;n++){
     const a=(t*.73+n/3+x*.13)%1;
     c.fillStyle='rgba(255,218,111,'+(1-a)+')';
     c.fillRect(x+Math.sin(t*3+n+x)*6,y-a*28,1.4,2.1);
    }
   }
   for(const [x,y,color]of [[110,232,'#da89ff88'],[973,232,'#72eaff99']]){
    ring(c,x,y,44+7*Math.sin(t*2),'#80c8ff33');ring(c,x,y,19+5*Math.sin(t*2),color);
   }
   // Thin ribbons of reflected light along the two falls below the bridge.
   for(const [x,y] of [[151,468],[186,510],[891,479],[955,514]]){
    for(let i=0;i<6;i++){
     const a=(t*.55+i/6)%1;
     c.fillStyle='rgba(140,232,255,'+(.34*Math.sin(a*Math.PI))+')';
     c.fillRect(x+3*Math.sin(i*5),y+95*a,1.2,10);
    }
   }
   const solved=s.campaign.forestQuest.road.done;
   for(const [key,x] of [['well',110],['guard',973]])if(solved.includes('dungeon:'+key)){
    ring(c,x,232,68,'#ffe587b0');
   }
   if(['well','guard'].every(key=>solved.includes('dungeon:'+key))){
    ring(c,540,100,100,'#ffda7985');
    c.fillStyle='#fff3bf';c.fillRect(539,35,2,103);
    for(let j=0;j<12;j++)ring(c,490+(j*43)%103,148-(t*18+j*17)%90,3,'#fffbb8');
   }
   c.restore();
   if(groundOnly)return;
   if(!won(s)&&enemy.naturalWidth){
    const rig=EnemyRoster.resolve(0,guard),f=rig.frameRects[Math.floor(t*1.8)%2];
    const x=this.foe.x*18,y=this.foe.y*12;
    if(!window.HeartTracks?.seal(c,guard,x,y,104*figure,t)){
    c.fillStyle='#17101c88';c.beginPath();c.ellipse(x,y,36,10,0,0,Math.PI*2);c.fill();
    c.drawImage(enemy,f.x,f.y,f.w,f.h,x-52*figure*f.w/f.h,y-104*figure,104*figure*f.w/f.h,104*figure);}

   }else if(won(s)&&!s.campaign.forestQuest.road.charm&&box.naturalWidth){
    const x=this.chest.x*18,y=this.chest.y*12;
    c.drawImage(box,x-34,y-58,68,68);
   }
  }
 };
 // Use the existing combat poses. Phase holds are measured in atlas frames.
 const set=CharacterRenderer.prototype.setState,clips=new WeakSet();
 CharacterRenderer.prototype.setState=function(action,...rest){
  if(vault.inBattle&&['attack','hurt','defeat'].includes(action)&&!clips.has(this)){
   const i=HEROES.findIndex((h,n)=>this.el===$('hero-'+n)),states=this.config.states;
   const timing=i<0?[0,1,2,3,3]:[[0,1,1,2,3,3],[0,1,1,1,2,3,3],[0,1,1,2,3],[0,0,1,1,2,3,3]][i];
   // The contact pose is held long enough to read on a small screen.
   const cadence=[
    [0,0,1,2,2,3,3],
    [0,0,1,1,1,2,2,3,3],
    [0,0,1,1,1,2,3,3],
    [0,0,1,1,1,2,2,3,3]
   ][i];
   const custom=profile.formation&&cadence;
   const next={...states};
   for(const [key,order,fps]of [['attack',custom||timing,custom?[12,13,14,12][i]:i===2?14:12],['hurt',profile.formation?[0,0,1,1]:[0,0,1],12],['defeat',[0,0,1,1,1],8]]){
    const clip=states[key];if(!clip||clip.frames.length!==(key==='attack'?4:2))continue;
    next[key]={...clip,frames:order.map(k=>clip.frames[k]),fps,...(key==='attack'?{releaseFrame:order.indexOf(2)}:{})};
   }
   this.config={...this.config,states:next};clips.add(this);
  }
  return set.call(this,action,...rest);
 };
 // Let the rendered pose trigger release. A canceled clip cannot stall a turn.
 vault.release=async function(renderer){
  renderer.setState('attack',true);
  const clip=renderer.config.states.attack;
  if(!clip)return;
  const at=clip.releaseFrame??1,frame=clip.frames[at];
  if(frame==null||renderer.frame===frame)return;
  await new Promise(resolve=>{
   let timer;
   const finish=()=>{observer.disconnect();clearTimeout(timer);resolve()};
   const observer=new MutationObserver(()=>{
    if(renderer.frame===frame||renderer.state!=='attack')finish();
   });
   observer.observe(renderer.el,{attributes:true,attributeFilter:['data-frame','data-state']});
   timer=setTimeout(finish,Math.ceil((at+2)*1000/(clip.fps||8)));
  });
 };
 // Keep the exploration canvas through loading, battle and the reward overlay.
 const surface=document.querySelector('#studio-trails canvas'),anchor=document.createComment('road canvas');
 surface.before(anchor);
 const reduced=()=>MotionPreference.reduced()||matchMedia('(prefers-reduced-motion: reduce)').matches;
 const mix=(a,b,t)=>a+(b-a)*t;
 let field;
 let scene,raf,stamp=0;
 const formation=profile.formation;
 // Feet, in reference artwork pixels. Keep both ranks and the keeper inside the stone ring.
 const seats=[[566,372],[508,333],[451,374],[393,341],[668,352]];
 const lane=formation?seats.map(([x])=>x):[325,391,457,523,644].map(x=>center+(x-497)*battleWidth/440);
 const horizon=formation ? .013 : .1;
 if(formation){
  const css=$('arena').style;
  css.setProperty('--seal-ground',(50+horizon*100)+'%');
  seats.forEach(([x,y],i)=>{
   css.setProperty('--seat-x'+i,(50+100*(x-center)/battleWidth)+'%');
   css.setProperty('--seat-y'+i,(100*(y-351)/battleWidth)+'vw');
  });
 }
 function ground(s,art,t=1,view){
  const w=surface.width,h=surface.height,c=surface.getContext('2d');
  const span=mix(view?.vw||733,battleWidth*5/3,t),scale=w/span;
  const x=mix(view?view.ox+view.vw/2:828,center*5/3,t);
  const y=mix(view?view.oy+view.vh/2:540,351*5/3-h*horizon/scale,t);
  c.setTransform(scale,0,0,scale,w/2-x*scale,h/2-y*scale);
  c.drawImage(art,0,0,1800,1200);vault.paint(c,s,true);
  c.setTransform(1,0,0,1,0,0);
 }
 function frame(now){
  if(!scene||!['battle','victory','defeat'].includes(scene.s.phase))return;
  raf=requestAnimationFrame(frame);
  if(document.hidden||now-stamp<100)return;
  if($('game').dataset.scene==='title'){release();return}
  if(!['battle','result'].includes($('game').dataset.scene))return;
  if(!scene.art.naturalWidth)return;
  if(!scene.resize&&reduced())return;
  stamp=now;
  if(scene.resize){
   surface.width=Math.min(innerWidth,1366);
   surface.height=Math.round(surface.width*innerHeight/innerWidth);
   scene.resize=false;
  }
  ground(scene.s,scene.art);
 }
 addEventListener('resize',()=>{if(scene)scene.resize=true});
 function release(){
  cancelAnimationFrame(raf);
  scene?.finish?.();
  scene=null;surface.removeAttribute('data-stage');
  anchor.after(surface);
 }
 function mount(s,target){
  cancelAnimationFrame(raf);
  scene={s,art:scene?.art||(field??=img('assets/studio-dungeon.webp')),resize:true};
  surface.dataset.stage=target.id;
  target.prepend(surface);
  stamp=-200;frame(performance.now());
 }
 vault.lane=lane;
 const depth=formation?seats.map(([,y])=>y-351):[0,0,0,0,0];
 vault.depth=depth;
 vault.enter=({s,art,actors,starts,view,world},back=false)=>{
  if(back)starts=starts.slice(0,4);
  scene={s,art,resize:true};
  surface.dataset.stage='forming';
  if(!back){
  $('game').append(surface);
  surface.width=Math.min(innerWidth,1366);
  surface.height=Math.round(surface.width*innerHeight/innerWidth);
  }
  const start=performance.now(),duration=reduced()?0:back?1020:1360;
  const formationOrder=MapWalkers.order();
  const paths=starts.map((_,i)=>{
   const p=starts[i<4?formationOrder.indexOf(i):i];
   const end=point(lane[i],351+depth[i]),route=world.route(p,end,false)||[];
   const nodes=[p,...route];let total=0;
   const lengths=nodes.map((a,j)=>j?total+=Math.hypot((a.x-nodes[j-1].x)*1.5,a.y-nodes[j-1].y):0);
   return progress=>{
    const d=progress*total,j=lengths.findIndex(l=>l>=d&&l>0);
    if(j<1)return end;
    const a=nodes[j-1],b=nodes[j],k=(d-lengths[j-1])/(lengths[j]-lengths[j-1]);
    return {x:mix(a.x,b.x,k),y:mix(a.y,b.y,k),face:Math.abs(a.y-b.y)>Math.abs(a.x-b.x)*1.5?(a.y>b.y?0:1):(a.x>b.x?3:2)};
   };
  });
  const draw=now=>{
   if(scene?.s!==s||surface.dataset.stage!=='forming')return;
   const elapsed=duration?Math.min(1,Math.max(0,(now-start)/duration)):1;
   const p=back?1-elapsed:elapsed,t=p*p*(3-2*p);
   ground(s,art,t,view);
   const c=surface.getContext('2d'),scale=surface.width/mix(view.vw,battleWidth*5/3,t);
   const cx=mix(view.ox+view.vw/2,center*5/3,t),cy=mix(view.oy+view.vh/2,351*5/3-surface.height*horizon/scale,t);
   c.setTransform(scale,0,0,scale,surface.width/2-cx*scale,surface.height/2-cy*scale);
   paths.map((fn,i)=>({...fn(t),i})).sort((a,b)=>a.y-b.y).forEach(({i,x,y,face})=>{
    x*=18;y*=12;
    if(i!==4){c.fillStyle='#180f26a8';c.beginPath();c.ellipse(x,y,24,7,0,0,Math.PI*2);c.fill()}
    if(i===4){
     const rig=EnemyRoster.resolve(0,guard),f=rig.frameRects[p>.83?2:rig.states.walk.frames[Math.floor(p*8)%2]],h=mix(104*figure,126*combat*battleWidth/440,t);
     if(!window.HeartTracks?.seal(c,guard,x,y,h,now/1000,t)&&enemy.naturalWidth)c.drawImage(enemy,f.x,f.y,f.w,f.h,x-h*f.w/f.h/2,y-h,h*f.w/f.h,h);
    }else{
     const a=actors[i],cfg=MapWalkers.configs[i],w=a.naturalWidth/4,h=a.naturalHeight/(cfg.rows||4);
     const row=back?[1,0,3,2][face??3]:p>.85?2:face??2,n=p>.96?0:Math.floor(p*14)%4,size=mix(63*figure,90*combat*battleWidth/440,t);
     const trim=i===3&&row===0&&!cfg.image.startsWith('assets/party-travel/')?.085:0;
     c.save();c.translate(x,y);c.scale(size/70,size/70);
     const posed=window.drawPartyStep?.(c,i,row,0,0,p*14,p>.96?'rest':true,'dungeon');
     c.restore();if(!posed&&w)c.drawImage(a,n*w,(row+(cfg.rowOffset||0)+trim)*h,w,h*(1-trim),x-size/2,y-size*((cfg.feet?.[row*4+n]||.92)-trim),size,size*(1-trim));
    }
   });
   c.setTransform(1,0,0,1,0,0);
   if(elapsed<1)raf=requestAnimationFrame(draw);else scene.finish?.();
  };
  scene.ready=new Promise(resolve=>scene.finish=resolve);
  const ready=scene.ready;
  draw(start);
  return back?ready.then(release):ready;
 };
 vault.prepare=async s=>{
  if(!active(s))return false;
  await scene?.ready;
  return true;
 };
 const Q=ForestAdventure;
 for(const key of ['beginEncounter','presentChallenge','arrival','result','world']){
  const old=Q[key];
  Q[key]=function(s,...args){
   const v=active(s);
   if(scene&&(key==='world'||(key==='presentChallenge'&&!v)))release();
   if(v&&key==='presentChallenge')mount(s,$('arena'));
   if(v&&key==='result')mount(s,$('result'));
   if(key==='world'||key==='result')vault.inBattle=false;
   if(key==='world'||key==='presentChallenge')$('arena').classList.toggle('sun-vault',!!v&&key==='presentChallenge');
   if(key==='result')$('result').classList.toggle('vault-loot',!!v);
   else if(key==='beginEncounter'||key==='presentChallenge')vault.inBattle=!!v;
   if(key==='beginEncounter'&&v){s.campaign.forestQuest.challenge=null;return}
   const out=old.call(this,s,...args);
   if(!v)return out;
   if(key==='presentChallenge'){
    $('battle-chapter').textContent='TWIN RAVENS · OPTIONAL BATTLE';
    $('trail').textContent='Mill Road · Crypt Thornsentinel';
    $('progress').textContent='MILL ROAD | THE TWIN RAVENS';
   }
   if(key==='arrival'){
    $('arrival-title').textContent='The keeper of the sun seal';
    $('arrival-narration').textContent='A Thornsentinel steps between the ravens. Break its guard to claim the charm beneath the dais.';
   }
   if(key==='result'&&s.phase==='victory'){
    $('result-title').textContent='The seal is broken';
    $('result-copy').textContent='You have the iron key. Recover the Root whisper charm.';
    $('advance').textContent='Return to the vault';
   }
   return out;
  };
 }
})();
// Shared Studio battle presentation. Delegate every action to the existing turn and question handlers.
(()=>{
 const root=document.documentElement;
 if(root.dataset.vaultScale&&root.dataset.vaultScale!=='D')return;
 root.dataset.studioRpg='yes';
 const $=id=>document.getElementById(id),arena=$('arena'),menu=$('hero-command-menu');
 const icons={
 attack:'<path fill="#d4edf5" d="M9 26 27 5l8-2-2 9-19 18Z"/><path fill="#91b8cf" d="m12 28 22-24-3 8-17 17Z"/><path stroke="#ffc867" stroke-width="4" d="m7 22 11 11M5 35l7-8"/><circle cx="5" cy="35" r="3" fill="#ffda79"/>',
 skills:'<path fill="#997ced" d="M20 2 33 19 20 37 7 19Z"/><path fill="#e6daff" d="m20 2 4 16-4 19-4-19Z"/><path fill="#baf6ff" d="M2 18 16 15l4-10 3 10 15 3-15 4-3 11-4-11Z"/>',
 items:'<path fill="#c27646" d="M14 3h12v8H14Z"/><path fill="#163b42" stroke="#f7d48f" stroke-width="2" d="M13 9h14v4h-2v4a11 11 0 1 1-10 0v-4h-2Z"/><path fill="#55deb1" d="M11 25q5-4 10-1t8 0a9 9 0 1 1-18 1"/><path stroke="#eafff3" stroke-width="2" d="m13 27 1 4"/>',
 guard:'<path fill="#346595" stroke="#ffcf77" stroke-width="3" d="M20 3 34 9q0 21-14 28Q6 30 6 9Z"/><path fill="#83c8dc" d="M20 7v25Q10 25 10 12Z"/><path fill="#ffe3a1" d="m20 10 3 7 6 2-6 2-3 6-3-6-6-2 6-2Z"/>'
 };
 function decorate(){
  const nav=$('hero-command-tabs'),actions=$('hero-menu-actions'),guard=actions.querySelector('[data-action="guard"]');
  if(!nav||!guard||nav.querySelector('[data-group=guard]'))return;
  const b=document.createElement('button');
  b.dataset.group='guard';b.textContent='Defend';b.disabled=guard.disabled;
  b.title='Guarding strike - Answer correctly for a light hit and half damage on the next hit.';
  b.setAttribute('aria-label','Defend with Guarding strike');b.onclick=()=>guard.click();nav.append(b);
  const role=HEROES.findIndex(h=>h.name===$('hero-menu-title').textContent.trim());
  const painted={attack:['axe','hammer','bow','staff'][role]||'axe',skills:'charm',items:'supplies',guard:'armor'};
  for(const btn of nav.children){
   const key=btn.dataset.group;
   if(!painted[key])continue;
   const img=new Image();img.alt='';img.draggable=false;
   const src='assets/item-painted-'+painted[key]+'.webp';
   img.onerror=()=>{img.remove();if(icons[key])btn.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" style="display:block" viewBox="0 0 40 40">'+icons[key]+'</svg>')};
   img.src=window.RegionAssetManifest?.[src]||src;btn.prepend(img);
  }
 }
 const answers=$('answers');
 function letters(){

  for(const btn of answers.children){
   const node=btn.firstChild;
   if(node?.nodeType!==3||!/^\s*[A-D]\s+/.test(node.data))continue;
   const badge=document.createElement('span');badge.className='answer-key';
   badge.textContent=node.data.trimStart()[0];
   node.data=node.data.trimStart().slice(1);
   btn.prepend(badge);
  }
 }
 new MutationObserver(letters).observe(answers,{childList:true});
 function refresh(){

  decorate();
  const summary=$('forest-battle-read')?.querySelector('summary');
  if(summary&&!summary.querySelector('b.vault-tactics')){
   const title=document.createElement('b');title.className='vault-tactics';title.textContent='Tactics';
   summary.prepend(title);
  }
  const panel=$('forest-battle-read');
  if(panel?.open&&(!$('question-panel').hidden||!$('enemy-defense').hidden))panel.open=false;
  if(!arena.classList.contains('sun-vault'))return;
  for(const card of $('party').children){
   const i=Number(card.dataset.hero),h=HEROES[i];
   if(!h?.frameRects||card.querySelector('canvas.vault-face'))continue;
   const face=document.createElement('canvas');face.className='vault-face';face.width=face.height=72;
   face.setAttribute('aria-hidden','true');card.append(face);
   const art=new Image(),r=h.frameRects[0];
   art.onload=()=>{const side=Math.min(r.w,r.h*.61);face.getContext('2d').drawImage(art,r.x+(r.w-side)/2,r.y,side,side,0,0,72,72)};
   art.src=h.image;
  }
 }
 const observer=new MutationObserver(refresh);
 observer.observe(menu,{childList:true,subtree:true});
 observer.observe($('party'),{childList:true,subtree:true});
 for(const el of [arena,$('question-panel'),$('enemy-defense')])observer.observe(el,{attributes:true,attributeFilter:['class','hidden','data-menu','data-question']});
})();

// Shared defense timing. Keeper-specific poses stay on the keeper. A lesson is a presentation of the existing defense clock.
(()=>{
 if(!document.documentElement.dataset.studioRpg)return;
 const $=id=>document.getElementById(id),arena=$('arena'),menu=$('hero-command-menu');
 const mode=$('defense-mode'),cue=$('attack-cue'),enemy=$('enemy-art');
 const active=()=>$('game').dataset.scene==='battle';
 const keeper=()=>arena.classList.contains('sun-vault')&&enemy.dataset.enemy==='crypt-thorn';
 const pref='forest-vault-ring-1',ring=document.createElement('input');
 ring.type='checkbox';ring.id='vault-ring';
 try{ring.checked=localStorage.getItem(pref)==='yes'}catch{}
 ring.onchange=()=>{try{localStorage.setItem(pref,ring.checked?'yes':'no')}catch{}};
 const label=document.createElement('label');
 label.append(ring,' Show defense timing ring');
 window.setupDefenseOptions(mode,label);
 const names={dodge:'Dodge',block:'Duck',jump:'Jump',parry:'Parry'};
 const arrows={dodge:'←',block:'↓',jump:'↑',parry:'→'};
 const moves={
  dodge:['Raised blade','windup',1,'attack',0],
  block:['Low sweep','windup',0,'attack',3],
  jump:['Shield slam','attackAlt',0,'attackAlt',1],
  parry:['Straight thrust','windup',0,'attack',1]
 };
 const button=document.createElement('button'),panel=document.createElement('section');
 button.id='vault-practice';button.textContent='Practice defense';
 panel.id='vault-drill';panel.hidden=true;
 panel.innerHTML='<strong>Defense practice</strong><span aria-live="polite"></span><nav></nav><button type="button">Return to battle</button>';
 const note=panel.querySelector('span'),exit=panel.querySelector('button');
 const instructions='No health lost. Choose a move. When the hero glows, tap the prompt or press its arrow key.';
 arena.append(button,panel);
 let current=null,fromQuestion=false;
 function close(){
  current?.cancel();window.HeartDrills?.close(panel);menu.inert=false;menu.style.removeProperty('visibility');panel.hidden=true;delete arena.dataset.drill;
  if(fromQuestion&&!menu.hidden&&active())document.dispatchEvent(new Event('practice-return'));
  fromQuestion=false;visibility();if(!button.hidden)button.focus({preventScroll:true});
 }
 function visibility(){
  const quick=menu.hidden&&arena.dataset.question==='visible'&&document.documentElement.hasAttribute('data-full-quest');
  button.dataset.quick=String(quick);
  button.hidden=!active()||(!quick&&(menu.hidden||menu.dataset.commandGroup!=='main'))||!panel.hidden;
  if(!active()||menu.hidden){if(!panel.hidden)close()}
 }
 const observer=new MutationObserver(visibility);
 for(const el of [arena,enemy,menu,$('game')])observer.observe(el,{attributes:true,attributeFilter:['class','data-enemy','data-command-group','hidden','data-scene','data-question']});
 button.onclick=()=>{
  fromQuestion=menu.hidden;
  if(fromQuestion)document.dispatchEvent(new Event('practice-enter'));
  if(menu.hidden)return;
  menu.inert=true;menu.style.setProperty('visibility','hidden','important');panel.hidden=false;button.hidden=true;arena.dataset.drill='ready';note.textContent=choices()?readyText:instructions;
  for(const b of panel.querySelectorAll('[data-drill]'))b.textContent=choices()?clock.drillLabel(b.dataset.drill):arrows[b.dataset.drill]+' '+names[b.dataset.drill];
  if(!choices()||!window.HeartDrills?.open(panel,note,mode))panel.querySelector('nav button').focus()
 };
 for(const action of ['block','dodge','parry','jump']){
  const b=document.createElement('button');b.textContent=arrows[action]+' '+names[action];b.dataset.drill=action;
  b.onclick=()=>document.dispatchEvent(new CustomEvent('vault-practice',{detail:action}));
  panel.querySelector('nav').append(b)
 }
 exit.onclick=()=>{close();visibility()};
 document.addEventListener('keydown',e=>{
  if(!panel.hidden&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();exit.click()}
 },true);
 visibility();
 const glint=document.createElement('i');glint.id='keeper-glint';glint.hidden=true;glint.setAttribute('aria-hidden','true');arena.append(glint);
 const badge=document.createElement('span');badge.id='defense-word';cue.append(badge);
 const trio=document.createElement('nav');
 trio.id='vault-choices';trio.hidden=true;trio.setAttribute('aria-label','Choose a timed defense');
 const options={block:['Space','Block','75% guard'],dodge:['Shift','Dodge','Evade'],parry:['E','Parry','2x counter']};
 for(const [key,[shortcut,title,detail]] of Object.entries(options)){
  const b=document.createElement('button');b.type='button';b.dataset.choice=key;
  b.innerHTML='<kbd>'+shortcut+'</kbd><strong>'+title+'</strong><small>'+detail+'</small>';
  trio.append(b)
 }
 arena.append(trio);
 const clock=window.createDefenseClock({arena,trio,mode});
 const readyText='Practice costs no HP. Hold Space to block, or wait for Dodge or Parry to light up.';
 const choices=()=>active()&&!!document.documentElement.dataset.studioRpg;
 // Telegraph speed varies by enemy family. The last timing windows stay in milliseconds.
 function rhythm(key,boss,turn){
  const family=/wolf|thornfang|imp|bandit|saltfang/.test(key)?'pounce':
   /specter|nightroot|tideglass|drake|leviathan/.test(key)?'channel':
   /warden|keeper|guardian|sentinel|crypt|runebark/.test(key)?'crush':'swing';
  const offset={pounce:-220,channel:155,crush:240,swing:0}[family];
  return {family,offset:offset+(boss?130:0)+(turn%2?65:-35)}
 }
 function charge(before,steps){
  let ready=before===1?1:0,burst=false;
  for(const step of steps){
   if(step.action!=='parry'||step.grade!=='perfect'){ready=0;continue}
   if(++ready===2){burst=true;ready=0}
  }
  return {ready,burst}
 }
 function plan(state,pending,steps,guard,actors){
  if(!choices())return {damage:6};
  const key=String(state.encounter)+'/'+(enemy.dataset.enemy||'');
  const prior=state.campaign.replyCharge;
  if(!pending.reply){
   const next=charge(prior?.key===key&&prior.turn<state.turn?prior.ready:0,steps);
   pending.reply=next;
   state.campaign.replyCharge={key,turn:state.turn,ready:next.ready}
  }
  const ally=pending.reply.burst?[1,2,3].map(n=>(guard+n)%4).find(i=>state.hp[i]>0&&actors[i]?.el.isConnected):undefined;
  return {partner:actors[ally],damage:pending.reply.burst?20:12,burst:pending.reply.burst,ready:pending.reply.ready}
 }

 function duel(index,training,turn,pending,charged){
  const boss=keeper()||!!pending?.boss;
  const rhythmInfo=rhythm(enemy.dataset.enemy||'',boss,turn);
  const timing=clock.begin({training,offset:rhythmInfo.offset,charged,pending});
  const {duration,windows,commit,auto,grade}=timing;
  let last=-1;
  function paint(c,p,attack){
   if(c.beat!==last){
    last=c.beat;
    enemy.dataset.rhythm=rhythmInfo.family;arena.dataset.coached='yes';arena.dataset.duel='yes';
    trio.hidden=auto;cue.hidden=!ring.checked||auto;
    if(!cue.hidden){
     arena.append(cue);cue.dataset.style='ring';cue.classList.add('scene-defense-cue');
     const box=arena.getBoundingClientRect(),r=enemy.getBoundingClientRect();
     cue.style.left=Math.max(74,Math.min(box.width-74,r.left+r.width/2-box.left))+'px';
     cue.style.top=Math.max(85,r.top-box.top-64)+'px'
    }
    if(training)note.textContent='Hold Space, or time Shift or E.';
    c.ui.history&&(c.ui.history.textContent='');glint.hidden=true
   }
   if(auto&&p>=commit&&!c.input){
    c.input=grade('block',1);c.onInput?.({...c.input},c.beat)
   }
   if(!cue.hidden){
    for(const [key,start] of [['target',windows.block],['perfect',windows.parry]]){
     const r=cue.querySelector('[data-ring='+key+']');
     r?.setAttribute('r',24+20*start/duration);r?.setAttribute('stroke-width',40*start/duration)
    }
    cue.setAttribute('aria-label','Timing guide')
   }
   timing.paint(c,p);
   if(p>=1)cue.hidden=true
  }
  return {choice:grade,automatic:auto,duration,paint,windows,speed:auto&&window.TrailStudy?1.6:training?.speed,pauseAt:timing.pauseAt,report:timing.report,missLabel:timing.missLabel,
   tell(action){
    const [,a,i,b,j]=moves[action];
    const alt=action==='jump'||(!!pending?.attackVariant!==((pending?.resolvedSteps?.length||0)%2===1));
    return {commit,duration,windows,training,alternate:alt,pose(r,p){
     if(MotionPreference.reduced())return;
     const t=p/commit,states=r.config.states;
     const wind=states.windup?'windup':states.attack?'attack':'idle';
     const attack=alt&&states.attackAlt?'attackAlt':'attack';
     const family=rhythmInfo.family;
     const draw=family==='pounce'?.45:family==='crush'?.12:.23;
     if(t<draw)r.holdPose('idle',0);
     else if(keeper())r.holdPose(a,i);
     else r.holdPose(wind,t>.65?1:0);
     const weight=Math.sin(Math.PI*(t-draw)/(1-draw))*(t>draw?1:0);
     const direction=family==='channel'?-1:1;
     enemy.style.translate=(weight*(boss?14:7))+'px '+(weight*direction*(boss?10:5))+'px';
     if(boss&&t>.78)r.holdPose(attack,0);
    },strike(r,t){
     const attack=alt&&r.config.states.attackAlt?'attackAlt':'attack';
     const release=r.config.states[attack]?.releaseFrame??1;
     r.holdPose(attack,keeper()?(t>=.94?2:t>.62?1:j):Math.round(t*release))
    }}
   },
   clear(){clock.clear();trio.hidden=cue.hidden=true;delete cue.dataset.style;delete enemy.dataset.rhythm;delete arena.dataset.duel;delete arena.dataset.coached}
  }
 }

 function lesson(index,turn,training=false,pending=null,charged=false){
  if(choices())return duel(index,training,turn,pending,charged);
  const hero=$('hero-'+index),guided=mode.value==='guided'||(training&&mode.value==='assisted'),automatic=!training&&mode.value==='assisted';
  const commit=guided?.68:.78;
  const duration=training?(guided?2750:2400):Math.max(guided?2300:1950,(guided?2500:2220)-Math.max(0,turn-2)*55);
  const early=commit-110/duration;
  let start=-1,lastPhase='',lastBeat=-1;
  const useRing=ring.checked&&!automatic;
  const position=()=>{
   const a=arena.getBoundingClientRect(),r=(hero.querySelector("canvas")||hero).getBoundingClientRect();
   const half=useRing?73:54;
   cue.style.left=Math.min(a.width-half,Math.max(half,r.left+r.width/2-a.left+(index===0?24:index===2?-32:0)))+'px';
   cue.style.top=Math.max(54,r.bottom-a.top-Math.min(r.width,r.height)*.9-(useRing?124:46))+'px';
  };
  function tell(action){
   if(!keeper()){
    if(MotionPreference.reduced())return {commit};
    // Reserve the contact frame for the defense clock. Preview only the
    // anticipation frames of this creature's own painted animation.
    return {commit,pose(renderer,p){
     const t=p/commit,states=renderer.config.states;
     const clip=states.windup?'windup':states.attack?'attack':'idle';
     const last=Math.max(0,(states[clip]?.frames?.length||1)-1);
     const start={jump:.1,block:.22,dodge:.18,parry:.32}[action]??.2;
     const time=Math.max(0,Math.min(1,(t-start)/(.92-start)));
     if(time===0)renderer.holdPose('idle',0);
     else renderer.holdPose(clip,Math.round(time*(clip==='attack'?Math.min(1,last):last)))
    }}
   }
   const [,a,i,b,j]=moves[action];
   return {commit,alternate:action==='jump',strike(renderer,t){
     renderer.holdPose(b,t>=.93?2:action==='jump'||action==='parry'||t>.43?1:j)
    },pose(renderer,p){
    const t=p/commit;
    if(t<.27)renderer.holdPose('idle',0);
    else if(t<.74)renderer.holdPose(a,i);
    else renderer.holdPose(b,j);
   }};
  }
  function paint(controller,p,action){
   if(lastBeat!==controller.beat){
    lastBeat=controller.beat;start=-1;lastPhase='';
    if(!MotionPreference.reduced())enemy.dataset.readMove=action;
    arena.dataset.coached='yes';cue.dataset.style=useRing?'ring':'arrow';
    cue.classList.add('scene-defense-cue');arena.append(cue);cue.hidden=false;
    position();window.addEventListener('resize',position);
   }
   if(automatic&&p>=commit&&!controller.input){
    controller.input={...DefenseRules.grade(p,'assisted'),action};
    controller.onInput?.({...controller.input},controller.beat);
   }
   const phase=controller.input?'chosen':p>=commit&&p<=.99?(p>=(guided?.86:.90)&&p<=.96?'perfect':'now'):p>=.99?'late':'wait';
   if(p>=commit*.74&&start<0){
    start=p;
    const r=(enemy.querySelector("canvas")||enemy).getBoundingClientRect(),box=arena.getBoundingClientRect();
    const [x,y]=!keeper()?[.5,.16]:({jump:[.33,.51],block:[.2,.41],parry:[.16,.49],dodge:[.52,.22]})[action];
    glint.style.left=r.left-box.left+r.width/2+Math.min(r.width,r.height)*(x-.5)+'px';glint.style.top=r.bottom-box.top-Math.min(r.width,r.height)*(1-y)+'px';
    glint.hidden=MotionPreference.reduced();
   }
   if(p>=commit||controller.input)glint.hidden=true;
   if(phase!==lastPhase){
    lastPhase=phase;enemy.dataset.readPhase=phase;hero.dataset.response=phase;cue.dataset.response=phase;
    badge.textContent=automatic?'Auto':phase==='chosen'?'Set':phase==='perfect'?'Perfect':phase==='now'?'Now':phase==='late'?'Late':names[action];
    if(training)note.textContent=(keeper()?moves[action][0]:$('enemy-name').textContent)+' · '+arrows[action]+' '+names[action]+' · '+({wait:'Wait for gold',now:'Press now',perfect:'Press now',chosen:'Input received',late:'Time up'})[phase];
   }
   cue.setAttribute('aria-label',names[action]+', '+({wait:'wait for gold',now:'press now',perfect:'perfect timing',chosen:'selected',late:'too late'})[phase]);
   if(p===1){cue.hidden=true;delete hero.dataset.response}
  }
  function clear(){
   window.removeEventListener('resize',position);delete hero.dataset.response;delete cue.dataset.style;delete cue.dataset.response;
   delete enemy.dataset.readPhase;delete enemy.dataset.readMove;glint.hidden=cue.hidden=true;badge.textContent='';delete arena.dataset.coached;
  }
  return {tell,paint,clear,automatic,early,duration,buffer:p=>p>=early&&p<commit?commit:p};
 }
 // One contact owns damage, including when a second hero joins the reaction.
 async function perform(hero,foe,role,valid,hit,audio,partner=false){
  const el=hero.el,box=arena.getBoundingClientRect(),r=el.getBoundingClientRect(),b=foe.el.getBoundingClientRect();
  const reach=Math.max(0,b.left+b.width/2-r.left-r.width/2-Math.min(100,box.width*.095));
  const x=b.left+b.width*.5-box.left,y=b.top+b.height*.59-box.top;
  const sx=r.left+r.width*.67-box.left,sy=r.top+r.height*.44-box.top;
  const color=['#ffe09a','#ffb64c','#95ffd4','#99e7ff'][role];
  const effect=document.createElement('canvas');
  effect.width=Math.round(box.width);effect.height=Math.round(box.height);
  effect.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:35';
  arena.append(effect);
  const g=effect.getContext('2d'),saved=el.style.translate;
  let impact,landed=false,released=0;
  const mark=[545,555,790,730][role];
  const type=['slash','hammer','arrow','ice'][role];
  const clamp=v=>Math.max(0,Math.min(1,v)),ease=v=>v*v*(3-2*v);
  function shot(t,a,dy){
   const p=clamp((t-a)/185);if(!p||p===1)return;
   const dx=x-sx,D=y-sy-dy;
   g.save();g.translate(sx+p*dx,sy+dy+p*D);g.rotate(Math.atan2(D,dx));
   g.fillStyle=color;g.fillRect(-32,-1,32,2);g.beginPath();g.moveTo(6,0);g.lineTo(-4,-4);g.lineTo(-4,4);g.fill();g.restore()
  }
  function ring(cx,cy,r,alpha,flat=1){
   g.save();g.globalAlpha=clamp(alpha);g.lineWidth=3;g.strokeStyle=color;
   g.beginPath();g.ellipse(cx,cy,r,r*flat,0,0,Math.PI*2);g.stroke();g.restore()
  }
  try{
   hero.signature='counter';hero.setState('defend',true);
   const start=performance.now();
   while(valid()&&el.isConnected){
    const t=Math.min(960,performance.now()-start);
    const drive=ease(clamp((t-85)/425))*(1-ease(clamp((t-620)/340)));
    const hop=Math.sin(Math.PI*clamp((t-140)/400));
    if(role<2)el.style.translate=(drive*reach)+'px '+(-hop*(role?39:16))+'px';
    g.clearRect(0,0,effect.width,effect.height);g.shadowColor=color;g.shadowBlur=7;
    if(role===2){
     shot(t,290,-6);shot(t,605,4);
     if(t>=470&&t<585)ring(x,y,6+(t-470)*.13,(585-t)/115)
    }
    if(role===3){
     const p=clamp((t-540)/190);
     if(p<1){
      const cx=sx+(x-sx)*p,cy=sy+(y-sy)*p;
      g.fillStyle='#e2fbff';g.beginPath();g.arc(cx,cy,2+9*clamp(t/480),0,Math.PI*2);g.fill();
      ring(cx,cy,15+4*Math.sin(t*.015),.78)
     }
    }
    if(t>=mark){
     const p=clamp((t-mark)/230);
     if(role===1||role===3)ring(x,y+(role===1?25:0),9+57*p,1-p,role===1?.3:1);
     if(!landed){landed=true;if(!partner)audio?.impact(type,.25);impact=hit()}
    }
    if(!partner&&released<(role===2?2:1)&&t>=(role===2?(released?605:290):mark-175)){audio?.launch(type,.25);released++}
    if(t>=960)break;
    await new Promise(done=>requestAnimationFrame(done))
   }
   await impact
  }finally{
   effect.remove();el.style.translate=saved;delete hero.signature;
   if(valid())hero.setState('idle',true)
  }
 }
 async function counter(hero,foe,audio,valid,apply,reply={}){
  const role=Number(hero.el.id.split('-')[1]),type=['slash','hammer','arrow','ice'][role];
  const boosted=choices(),title=['Raven Cleave','Thunderfall','Twin Arrows','Frost Nova'][role];
  const quiet=MotionPreference.reduced()||matchMedia('(prefers-reduced-motion: reduce)').matches;
  function pulse(target,frames,ms){return target.animate(frames,{duration:ms,easing:'ease-out'})}
  const impact=()=>{
    if(!valid())return;
    const damage=apply();
    if(boosted&&!quiet){
     const box=arena.getBoundingClientRect(),r=foe.el.getBoundingClientRect();
     const x=r.left+r.width*.5-box.left,y=r.top+r.height*.66-box.top;
     const color=['#ffce60','#ffab59','#98ffcf','#adebff'][role];
     const count=[9,14,8,16][role];
     for(let n=0;n<count;n++){
      const spark=document.createElement('i'),theta=2*Math.PI*n/count;
      const dx=role===0?(n-4)*11:role===2?-60-n*5:Math.cos(theta)*64;
      const dy=role===0?-dx*.65:role===1?-Math.abs(Math.sin(theta))*53:role===2?(n%2?1:-1)*19:Math.sin(theta)*64;
      spark.style.cssText='position:absolute;pointer-events:none;z-index:40;width:7px;height:7px;background:'+color+';box-shadow:0 0 9px '+color+';border-radius:50%;left:'+x+'px;top:'+y+'px';
      arena.append(spark);
      const m=pulse(spark,[{transform:'translate(0,0)',opacity:1},{transform:'translate('+dx+'px,'+dy+'px) scale(.15)',opacity:0}],360+n*9);
      m.finished.catch(()=>{}).finally(()=>spark.remove())
     }
    }

    foe.setState('hurt',true);
    return CombatPresentation.contact({type,target:foe.el,arena,layer:$('effects'),damage,label:reply.burst?(reply.partner?'Twin Ravens':'Last Stand'):boosted?title:'Counter'})
  };
  try{
   if(boosted&&!quiet){
    const actions=[perform(hero,foe,role,valid,impact,audio)];
    if(reply.partner){
     const ally=reply.partner,other=Number(ally.el.id.split('-')[1]);
     actions.push(perform(ally,foe,other,valid,()=>{},audio,true))
    }
    return await Promise.all(actions)
   }
   await CombatPresentation.basic({action:'attack',type,renderer:hero,target:foe.el,arena,layer:$('effects'),audio,valid,onImpact:impact})
  }finally{if(valid())foe.setState('idle',true)}
 }
 async function practice(controller,foe,hero,index,audio,valid,action,cast){
  if(!current&&window.HeartDrills?.ready(panel)){
   current=controller;
   try{return await HeartDrills.play({panel,arena,note,mode,controller,foe,hero,index,cast,audio,valid,action,lesson,counter})}
   finally{current=null}
  }
  if(panel.hidden||!moves[action]||current)return;
  window.preloadReply?.(hero);current=controller;arena.dataset.drill='playing';
  const live=()=>valid()&&!panel.hidden;
  const training=lesson(index,0,true),tell=training.tell(action);
  const opts={renderer:foe,defenders:[hero],type:'claw',alternate:tell.alternate,arena,layer:$('effects'),audio,valid:live};
  let prepared;
  try{
   const result=await controller.begin({mode:mode.value==='assisted'?'guided':mode.value,lesson:training,
    contactTiming:true,sequence:[action],target:'Practice',enemy:$('enemy-name').textContent,
    onProgress:p=>{prepared??=CombatTelegraph.create({...opts,tell});prepared.progress(p)},
    onInput:s=>prepared.defend(s),
    onBeat:async step=>{
     await CombatTiming.enemyStrike({...opts,prepared,step,onImpact:()=>{if(live())note.textContent=step.label}});
     if(live()&&step.action==='parry'&&step.grade==='perfect')await counter(hero,foe,audio,live,()=>null)
    }});
   if(live()&&!result.cancelled){
    const r=result.steps[0];
    if(choices())note.textContent=clock.feedback(action,r);
    else note.textContent=r.grade==='miss'?(r.label.startsWith('Too early')?'Too early. Wait for gold.':r.label.startsWith('Wrong')?'Use '+arrows[action]+' for '+names[action]+'.':'Too late. Press as the hero glows.'):(r.grade==='perfect'?'Perfect '+names[action]+'!':'Good timing!')+' Try another move.';
   }
  }finally{
   await prepared?.finish();current=null;
   if(valid()){foe._held=null;foe.setState('idle',true);hero.setState('idle',true)}
   if(live()){arena.dataset.drill='ready';panel.querySelector('[data-drill="'+action+'"]').focus()}
  }
 }
 window.VaultDefense={active,keeper,choices,plan,charge,rhythm,lesson,practice,counter};
})();
// Use the same visible fraction as the 1800 x 1200 Mill Road canvas.
// Retain authored percentage geometry, collision masks and save positions.
(()=>{
 const prior=WorldCamera.size;
 WorldCamera.size=function(chapter,w,h){
  if(!w||!h||!Number.isFinite(w+h))return prior.apply(this,arguments);
  const width=Math.ceil(Math.max(w*1800/1040,h*1.5)/3)*3;
  return {width,height:width*2/3};
 };
})();
// Flow follows the painted sluice instead of compositing the old terrain.
window.drawTailrace=(ctx,x,y,w,h)=>{
 ctx.save();ctx.translate(x+w*.50,y+h*.78);ctx.scale(w,h);
 ctx.strokeStyle='#ccfff5b0';ctx.lineWidth=.018;
 for(let i=0;i<5;i++){
  ctx.beginPath();ctx.moveTo(.035*i,0);ctx.quadraticCurveTo(i*.035-.02,.13,i*.035-.10,.22);ctx.stroke()
 }
 ctx.restore();
};
// Set travel figures in proportion to authored paving, independent of screen DPI.
window.boardFigure=toScreen=>{
 const key=window.RavenValley?'valley':OpenPaintedMaps.layout?.elderfall?'elderfall':OpenPaintedMaps.key();
 const units={valley:55,elderfall:61,'region-0':48,'region-1':49,'region-2':49,'region-3':50,'region-4':51,
  rootbound:53,'amber-hollow':52,frostmine:50,'clockwork-garden':54,'lantern-grotto':51};
 const width=Math.abs(toScreen(100,50).x-toScreen(0,50).x);
 return Math.max(40,Math.min(86,width*(units[key]||51)/1800));
};
// The ascent reveals the broken forest wards. Keep the pass open for return
// travel, but require the wards before the expedition can progress.
const missingStory=RequiredStory.missing,canVisitStory=RequiredStory.canVisit;
RequiredStory.missing=function(c,...args){
 const stops=missingStory.call(this,c,...args);
 return c.heartJourney&&!c.completed.includes('m4')?stops.filter(s=>s.chapter!==0):stops;
};
RequiredStory.canVisit=function(c,n){
 return n===1&&c.heartJourney?true:canVisitStory.call(this,c,n)
};
const allowedStory=JourneyGuide.allowed;
JourneyGuide.allowed=function(c,n){
 if(c.heartJourney&&c.completed.includes('m4')&&/^m[5-7]$/.test(n.id)&&RequiredStory.missing(c,0).length)return false;
 // The guide recommends a path. Only bosses, story gates and side rooms require prior steps.
 if(c.heartJourney&&!c.dungeon&&n.kind==='battle'&&n.chapter===c.viewChapter&&/^m[0-9]+$/.test(n.id)&&n.encounter%4!==3){
  return RequiredStory.canVisit(c,c.viewChapter)
 }
 return allowedStory.call(this,c,n)
};

// Foreground props share the existing depth queue. Distance, not a timer,
// controls opacity so stationary and reduced-motion play have identical cues.
window.PaintedCover=(()=>{
 const fern='assets/map-painted-ferns.webp',rocks='assets/map-painted-rocks.webp';
 const plant=(x,y,w=5)=>({x,y,w});
 const pockets={
  elderfall:[plant(17.5,57),plant(27,73),plant(48,69),plant(58,64)],
  valley:[plant(80.8,71,6),plant(74,81,6),plant(25,68,6),plant(40,76,7),plant(46,53),plant(60,30),plant(84,49)],
  village:[plant(24,66),plant(58,58),plant(67,88)],
  mountain:[plant(17,79),plant(71,42)],
  ruins:[plant(22,51),plant(50,73),plant(77,38)],
  'region-0':[plant(18,40),plant(27,77),plant(60,65)],
  'region-1':[plant(37,77),plant(52,53)],
  'region-2':[plant(22,46),plant(61,73)],
  'region-3':[plant(75,74),plant(89,42)],
  'region-4':[plant(45,47),plant(85,75)],
  'clockwork-garden':[plant(28,65),plant(73,75)],
  rootbound:[plant(16,31,4)],frostmine:[plant(15,32,4)]
 };
 const stone=new Set(['mountain','region-1','region-4','frostmine','lantern-grotto','rootbound','amber-hollow']);
 function alpha(distance){
  const t=Math.min(1,Math.max(0,(distance-2.2)/4.6));
  return .14+.86*t*t*(3-2*t)
 }
 function queue(c,list,screen,p,key,spot,image,feet){
  const {x,y,w=5}=spot,at=screen(x,y),width=Math.abs(screen(x+w,y).x-at.x);
  if(at.x< -width||at.x>c.canvas.width+width||at.y<0||at.y>c.canvas.height+width)return;
  const img=ForestRenderer.image(image||(stone.has(key)?rocks:fern));
  if(!img.naturalWidth)return;
  const h=width*img.naturalHeight/img.naturalWidth;
  const dist=Math.min(...[p,...feet].map(q=>Math.hypot((x-q.x)*1.5,y-q.y)));
  list.push({y:at.y,draw(){
   c.save();c.globalAlpha*=alpha(dist);
   c.translate(at.x,at.y);
   if(!stone.has(key)&&StudioWeather.moving())c.rotate(.028*Math.sin(performance.now()*.0017+x*.41+y));
   c.drawImage(img,-width/2,-h,width,h);c.restore()
  }})
 }
 // Project the new painted roof and tree silhouettes onto the actor layer.
 // The old Blender canopy atlas belongs to the retired valley geometry.
 const silhouettes=[
  [665,[[461,614],[476,559],[522,578],[558,557],[597,575],[592,638],[547,659],[467,659]]],
  [644,[[149,594],[157,545],[196,502],[252,502],[296,542],[352,530],[403,555],[421,585],[380,600],[352,633],[300,606],[266,641],[194,624]]],
  [389,[[920,327],[984,265],[1048,284],[1086,318],[1037,333],[993,384],[958,363]]],
  [709,[[937,623],[971,572],[1029,550],[1107,559],[1151,602],[1109,620],[1049,658],[1027,700],[994,669]]]
 ];
 function depth(c,list,screen,party){
  // Measure each silhouette against all visible walkers, including the edges
  // of wide canopies where a single center-to-leader check missed companions.
  if(c.canvas!==ForestRenderer.overlay)return;
  for(const [y,shape] of silhouettes){
   const at=screen(shape[0][0]/15.36,y/10.24);
   if(at.y<0||at.y>c.canvas.height+250)continue;
   list.push({y:at.y,draw(){
    c.save();c.globalCompositeOperation='destination-out';
    const xs=shape.map(q=>q[0]/15.36),lo=Math.min(...xs),hi=Math.max(...xs);
    const top=Math.min(...shape.map(q=>q[1]))/10.24,bottom=y/10.24;
    const distance=Math.min(...party.map(q=>Math.hypot(
     Math.max(0,lo-q.x,q.x-hi)*1.5,Math.max(0,top-q.y,q.y-bottom-3)
    )));
    c.globalAlpha=.55*alpha(distance);
    c.beginPath();for(const [x,y] of shape){const a=screen(x/15.36,y/10.24);c.lineTo(a.x,a.y)}
    c.closePath();c.fill();c.restore()
   }})
  }
 }
 function world(c,list,screen,p){
  const l=OpenPaintedMaps.layout;
  if(!l||!p)return;
  const key=window.RavenValley&&!DungeonRules.campaign?.dungeon?'valley':l.elderfall?'elderfall':l.id;

  StudioWeather.draw(c,screen,key,DungeonRules.campaign,null,p);

  const feet=MapWalkers.renderers.filter(r=>r.opacity!==0).map(r=>r.position).filter(q=>Number.isFinite(q?.x)&&Number.isFinite(q.y));
  if(key==='valley')depth(c,list,screen,[p,...feet]);
  if(window.TrailStudy&&!stone.has(key))return;
  for(const spot of pockets[key]||[])queue(c,list,screen,p,key,spot,null,feet);
  if(key==='valley')for(const o of WildwoodBoard.objects||[]){
   if(o.cache&&!DungeonRules.campaign.completed.includes(o.cache))
    queue(c,list,screen,p,key,plant(o.x,o.y+.72,4.1),fern,feet)
  }
 }
 function road(c,name,slots,stash){
  if(!slots.length)return;
  const list=[],feet=slots.filter(s=>s.alpha).map(s=>s.p);
  const spots=[...(pockets[name]||[])];
  if(stash&&['village','mountain','ruins'].includes(name))spots.push(plant(stash.x,stash.y+1,5));
  for(const spot of spots)queue(c,list,(x,y)=>({x:x*18,y:y*12}),slots[0].p,name,spot,null,feet);
  for(const o of list)o.draw()
 }
 // Single-pass palette balance on the cached terrain, never per moving sprite.
 function paint(c,image,w,h,id){
  c.drawImage(image,0,0,w,h);
  const tint={'region-0':'#ffb24b10','region-1':'#9eccff0c','region-2':'#ffc35c0d','region-3':'#50acb00a','region-4':'#fe975211',rootbound:'#4394ab10','amber-hollow':'#6635420e',frostmine:'#5989c009','clockwork-garden':'#efa35910','lantern-grotto':'#458eab0e'}[id];
  if(!tint)return;
  c.save();c.globalCompositeOperation='soft-light';c.fillStyle=tint;c.fillRect(0,0,w,h);c.restore()
 }
 return {world,road,paint,alpha};
})();
// Shared presentation for Studio exploration. Keep the authored walk mesh and hit tests.
(()=>{
 const width=()=>{
  const map=document.getElementById('forest-map'),pixels=map?.style?.width;
  // Formation runs just before the camera render. Reuse its explicit pixel
  // width instead of forcing layout on every walk or idle animation frame.
  return ForestRenderer.cameraFrame?.size?.width||(pixels?.endsWith('px')&&parseFloat(pixels))||map?.offsetWidth||1800
 };
 function figure(w){
  return boardFigure((x,y)=>({x:x*w/100,y:y*w/150}))
 }
 const reset=PartyTrail.reset;
 PartyTrail.reset=function(p){reset.call(this,p);this.lastGap=0};
 PartyTrail.formation=function(){
  if(!this.history.length)return [];
  const w=width(),ideal=figure(w)*150/w*1.12;
  const gap=OpenPaintedMaps.layout?.id==='region-3'?ideal*.82:ideal;
  this.lastGap=gap;
  const slots=[];
  for(let i=0;i<4;i++){
   const p=this.sample(i*gap);
   // Keep the tail of the party on the narrow causeway even on a fresh load.
   if(i&&OpenPaintedMaps.layout?.id==='region-3'&&p.x>15&&p.x<24&&p.y>69&&p.y<78){
    const y=72.25+(p.x-15)*.49;
    if(ForestWorld.walkable({x:p.x,y}))p.y=y
   }
   // Tangent over a short stretch of the trail suppresses tiny zigzags at cell boundaries.
   const a=this.sample(Math.max(0,i*gap-.42)),b=this.sample(i*gap+.42);
   p.dx=a.x-b.x;p.dy=a.y-b.y;
   let d=Infinity;
   for(const q of slots)if(q.opacity>.25)d=Math.min(d,Math.hypot((p.x-q.x)*1.5,(p.y-q.y)*.87));
   const t=Math.min(1,Math.max(0,(d/gap-.38)/.42));
   p.opacity=t*t*(3-2*t);slots.push(p)
  }
  return slots
 };
 // At a coastal dead end the nearest reachable route can be beyond
 // the normal 35-unit search. Seed only the visible length of a legal path.
 const resetWalkers=MapWalkers.reset;
 MapWalkers.reset=function(group,p,chapter=0){
  resetWalkers.apply(this,arguments);
  // On the western edge the old fallback seeded a trail ahead of the
  // player, through the unopened gate and into its guard. Only use the
  // length of legal paving behind this entry. The other companions follow
  // naturally as the leader makes room along the path.
  if(chapter===0&&OpenPaintedMaps.layout?.elderfall&&!DungeonRules.campaign?.dungeon&&
     PartyTrail.distance(p,MapRoutes.graphs[0].points.get('entry'))<1.5){
   const tail=[{x:p.x,y:p.y}],gates=RegionGates.open(chapter,DungeonRules.campaign?.completed||[])?[]:[RegionGates.gate(chapter)];
   for(let k=1;k<=18;k++){
    const at={x:p.x-k*.18,y:p.y-k*.053};
    if(at.x<1.39||!ForestWorld.stepClear(tail.at(-1),at,gates))break;
    tail.push(at)
   }
   PartyTrail.history=tail;
   for(const member of this.renderers)member.direction='east';
   this.update(p,0,0,false,0);return
  }
  if(chapter!==3||DungeonRules.campaign?.dungeon||PartyTrail.history.length>2)return;
  const graph=MapRoutes.graphs[chapter],distance=(a,b)=>PartyTrail.distance(a,b);
  if(distance(graph.points.get('entry'),p)>1)return;
  const closed=!RegionGates.open(chapter,DungeonRules.campaign?.completed||[]);
  const barriers=closed?[RegionGates.gate(chapter)]:[];
  for(const goal of [...graph.points.values()].filter(q=>distance(p,q)>=35).sort((a,b)=>distance(p,a)-distance(p,b))){
   const route=ForestWorld.route(p,goal,closed);
   if(!route)continue;
   const trail=[{x:p.x,y:p.y}];let length=0;
   for(const q of route){
    const last=trail.at(-1);
    if(!ForestWorld.stepClear(last,q,barriers))break;
    length+=distance(last,q);trail.push({x:q.x,y:q.y});
    if(length>=Math.max(16,PartyTrail.lastGap*3.2)){
     PartyTrail.history=trail;this.update(p,0,0,false,0);return
    }
   }
  }
 };
 const draw=ForestRenderer.creature,heights=new WeakMap();
 ForestRenderer.creature=function(ctx,cfg,at,time,height,state){
  if(!OpenPaintedMaps.layout?.elderfall&&cfg?.states?.idle?.frames&&cfg.frameRects){
   if(!heights.has(cfg)){
    const h=Math.max(...cfg.states.idle.frames.map(i=>{const r=cfg.frameRects[i];return r?r.h*(r.scale||1):0}));
    const ratio=/guardian|drake|overseer|titan|warden|boss|thorn|golem|lord|keeper/i.test(cfg.key)?1.34:/imp|bat|rat|slime|wisp/i.test(cfg.key)?.8:1.02;
    heights.set(cfg,h?ratio*cfg.frameHeight/h:1)
   }
   height=figure(width())*.9*heights.get(cfg)
  }
  return draw.call(this,ctx,cfg,at,time,height,state)
 };
})();
// Position projectiles in arena coordinates. Sample a short ballistic arc
// so the arrow turns with the tangent and spell light travels from the hand.
window.StudioStrike={
 path(dx,dy,type,reduced){
  const lift=reduced?0:Math.min(type==='arrow'?32:56,Math.abs(dx)*.105);
  return Array.from({length:9},(_,i)=>{
   const t=i/8,x=dx*t,y=dy*t-4*lift*t*(1-t);
   const tangent=Math.atan2(dy-4*lift*(1-2*t),dx)*180/Math.PI;
   const angle=dx<0&&tangent<0?tangent+360:tangent;
   return {offset:t,opacity:1,transform:'translate(calc(-50% + '+x+'px),calc(-50% + '+y+'px)) rotate('+angle+'deg) scale('+(type==='arrow'?1:.72+.33*t)+')'}
  })
 },
 fall(el){
  if(!el||MotionPreference.reduced())return;
  const arena=document.getElementById('arena'),r=el.getBoundingClientRect(),a=arena.getBoundingClientRect();
  // Leave the authored defeat pose visible. Disperse motes at ground contact.
  const dust=document.createElement('div');
  dust.style.cssText='position:absolute;pointer-events:none;z-index:9;left:'+(r.left+r.width/2-a.left)+'px;top:'+(r.bottom-a.top-8)+'px';
  arena.append(dust);
  for(let i=0;i<11;i++){
   const bit=document.createElement('i'),x=(i-5)*Math.min(16,r.width/13);
   bit.style.cssText='position:absolute;width:5px;height:4px;border-radius:50%;background:#ffd98b;box-shadow:0 0 7px #ffad45';
   dust.append(bit);
   bit.animate([{opacity:0},{offset:.18,opacity:1},{transform:'translate('+x+'px,-'+(12+i*13%44)+'px) scale(.2)',opacity:0}],{duration:520+i*14,easing:'ease-out'})
  }
  setTimeout(()=>dust.remove(),720)
 }
};
// Coordinates are authoring percentages on the painted plates.
// No extra animation loop or full-screen offscreen surfaces.
window.StudioWeather=(()=>{
 const zones={
  elderfall:['leaf'],valley:['leaf'],village:['leaf'],mountain:['snow'],ruins:['petal'],interior:['dust'],dungeon:['spark'],
  'region-0':['leaf'],'region-1':['snow'],'region-2':['dust'],'region-3':['spray'],'region-4':['ember'],
  rootbound:['spark'],'amber-hollow':['dust'],frostmine:['spark'],'clockwork-garden':['leaf'],'lantern-grotto':['spray']
 };
 const colors={leaf:'#c8d275',snow:'#f2fbff',dust:'#ffeab2',ember:'#ffaf4a',petal:'#ffd1ac',spark:'#91efff',spray:'#c3f3ff'};
 const visibleScene=()=>!document.hidden&&!document.getElementById('raven-atlas')?.open&&
  !document.querySelector('dialog[open]:not(#studio-trails)')&&
  !['arrival','battle','result'].includes(document.getElementById('game')?.dataset.scene);
 const moving=()=>visibleScene()&&!MotionPreference.reduced()&&window.VisualTrial?.mode!=='light'&&window.ForestAtmosphere?.preference==='gentle';
 const fract=v=>v-Math.floor(v);
 // Small regions of the existing artwork, in percentage coordinates.
 const areas={
  elderfall:{trees:[[12,13,8,9],[43,34,9,7],[92,63,7,8],[7,72,6,9]],fire:[[38,78,1.26]],smoke:[[38,76]],mist:[[75,22],[72,83]],magic:[[41.5,15]]},
  valley:{trees:[[15,20,8,7],[79,16,7,9],[20,86,9,6]],mist:[[52,24],[61,87]],smoke:[[14,23],[93,51]]},
  village:{trees:[[30,62,6,6],[64,18,6,7],[3,26,3,4]],fire:[[83.6,75,.77]],smoke:[[14,64],[40,60],[87,52]],mist:[[15,21]]},
  mountain:{mist:[[67,86],[81,79]],trees:[[12,41,5,8],[89,78,4,7]]},
  ruins:{trees:[[7,13,7,10],[9,68,7,8],[95,45,5,8]],magic:[[81,78],[44,23]],mist:[[78,74]]},
  interior:{fire:[[18.8,26,1.6],[87.5,68,.44],[13,69,.42]],magic:[[11.8,45]],mist:[[12,44]]},
  dungeon:{fire:[[40,18.5,.85],[61,18.5,.85],[36,54,.54],[64,54,.54],[43,62,.64],[57,62,.64],[43,76,.64],[57.7,76,.64],[42.5,91,.72],[58,91,.72]],magic:[[10,31],[90,31],[50,48]],mist:[[26,89],[76,92]]},
  'region-0':{mist:[[57,27],[76,70]],trees:[[17,19,9,10],[41,32,6,9],[16,83,10,8],[88,47,6,7]]},
  'region-1':{trees:[[23,63,4,8],[57,76,6,7]],mist:[[89,74],[70,17]]},
  'region-2':{trees:[[10,88,8,7],[84,53,5,6]],magic:[[50,48]],mist:[[52,45],[19,82]]},
  'region-3':{trees:[[89,61,5,6],[67,21,6,5]],mist:[[16,30],[57,74],[73,89]]},
  'region-4':{smoke:[[66,68],[38,80]],mist:[[86,87]]},
  rootbound:{magic:[[24,11],[90,20],[50,87]],mist:[[34,66],[71,65]]},
  'amber-hollow':{trees:[[19,13,6,6],[67,75,7,7]],fire:[[8,53,.46],[90,76,.95],[79,10,.45]],mist:[[43,38]]},
  frostmine:{fire:[[9.8,68,.65],[69,12,1.18],[87.8,72,1.1]],magic:[[94,59],[66,72]],mist:[[53,73]]},
  'clockwork-garden':{trees:[[12,83,6,7],[52,36,5,5]],magic:[[84,23]],mist:[[35,54]]},
  'lantern-grotto':{fire:[[38.7,34,.4],[48,38,.4],[56,38,.44],[65,39,.44],[72,40,.4],[94,50,.45]],mist:[[34,54],[75,30]]}
 };
 // Paths traced on 620 x 350 reference plates. Each quadratic runs from
 // upstream to downstream, ending before solid objects, including bridges.
 // Last column is the half-width of the channel in reference pixels.
 const channels={
  elderfall:{
   falls:[[501,31,486,37,478,66,6],[458,96,453,104,448,116,3.5]],
   runs:[[481,69,475,81,459,93,3.5],[448,119,439,130,455,143,4],
    [451,183,490,205,459,222,9],[458,220,450,229,467,245,8],
    [467,243,485,266,448,286,8],[449,284,446,300,421,318,9],[421,317,436,335,411,350,10]],
   pools:[[256,55,15,4],[463,215,11,4],[447,139,10,3]]},
  valley:{runs:[[279,5,272,32,313,53,4],[314,52,332,72,308,103,5],
   [308,103,305,118,331,131,5],[330,130,341,142,361,151,4],
   [369,175,359,180,352,182,3],[335,202,309,218,350,239,4],
   [351,239,372,251,383,262,5],[383,262,397,285,366,307,6],
   [366,307,349,321,396,350,7]],falls:[[403,287,400,292,391,298,4]],pools:[[377,304,9,3]]},
  village:{falls:[[74,36,73,42,69,47,4],[122,57,123,68,126,79,3],[312,144,311,152,311,161,1.4]],pools:[[80,69,22,11],[314,162,15,4],[135,85,14,4]]},
  ruins:{pools:[[508,269,32,11],[477,276,15,6]]},
  dungeon:{falls:[[132,233,133,246,133,259,2],[113,261,116,278,117,291,3],[200,305,196,329,195,349,4],[568,248,563,270,559,305,4],[473,236,470,253,470,267,2]],pools:[[139,291,9,6],[475,273,12,6]]},
  'region-0':{falls:[[557,46,556,65,555,81,3]],runs:[[347,4,381,29,325,79,8],[325,80,356,99,381,134,8],
   [393,170,405,194,444,205,9],[438,206,453,232,487,240,13],[534,280,560,302,619,323,8]],
   pools:[[552,91,13,5],[377,135,13,5],[481,243,17,6]]},
  'region-1':{falls:[[146,89,141,111,135,132,4],[82,211,82,224,81,235,2],[68,249,67,257,64,265,3]],runs:[[67,265,73,280,107,294,5],[152,313,179,332,220,348,5]],pools:[[151,78,17,5],[135,135,10,4]]},
  'region-2':{falls:[[282,157,282,161,282,168,1],[338,158,338,164,337,169,1]],pools:[[308,175,21,6]]},
  'region-3':{pools:[[180,146,80,29],[269,183,45,21],[119,208,42,12],[335,224,33,10],[255,238,39,12],[483,152,15,5],[173,313,34,11],[446,333,37,8],[56,87,20,9]]},
  'region-4':{falls:[[75,186,79,199,81,211,4],[116,252,124,263,126,289,4]],pools:[[90,225,17,8],[119,230,13,4]]},
  rootbound:{falls:[[385,155,384,170,383,188,4],[376,204,376,217,375,230,2]]},
  frostmine:{falls:[[371,156,372,179,372,202,3],[147,120,147,133,147,147,2]]},
  'clockwork-garden':{falls:[[192,67,193,78,192,89,4],[210,143,210,157,214,173,5],[219,184,219,199,219,213,4],
   [349,142,350,150,351,161,3],[336,163,337,175,334,184,3],[422,265,421,282,421,298,6],[474,281,474,298,474,312,2]],
   pools:[[226,224,30,8],[314,192,20,5],[437,303,16,4]]},
  'lantern-grotto':{falls:[[488,63,487,74,485,86,2]],pools:[[199,178,46,9],[277,193,29,13],[156,214,23,19],[177,245,26,9],[434,110,41,9],[477,96,28,6],[367,120,27,7],[103,283,10,9]]}
 };
 function waterLayer(c,key,t,origin,sx,sy,visible){
  const z=channels[key];if(!z)return;
  const X=sx/6.2,Y=sy/3.5;
  c.save();c.translate(origin.x,origin.y);c.scale(X,Y);c.lineCap='round';
  const on=(x,y,w,h)=>visible(origin.x+x*X,origin.y+y*Y,w*X,h*Y);
  function rings(x,y,r,phase){
   c.strokeStyle='#e4ffff';c.lineWidth=.66;
   for(let i=0;i<2;i++){
    const u=fract(phase+i*.5);
    c.globalAlpha=.48*Math.sin(Math.PI*u);
    c.beginPath();c.ellipse(x,y+u*1.7,r*(.3+u),r*(.09+u*.21),0,.22,2.85);c.stroke()
   }
  }
  for(const falling of [false,true]){
   for(const [x,y,u,v,b,d,w] of (falling?z.falls:z.runs)||[]){
    const length=Math.hypot(u-x,v-y)+Math.hypot(b-u,d-v);
    if(!on(u,v,length+w,length+w))continue;
    const count=slow?5:Math.min(26,Math.ceil(w*1.9+length*.12));
    const point=(f,lane)=>{
     const m=1-f,dx=m*(u-x)+f*(b-u),dy=m*(v-y)+f*(d-v);
     const offset=lane*w*(falling?.8:.95)/Math.max(1,Math.sqrt(dx*dx+dy*dy));
     return [m*m*x+2*m*f*u+f*f*b+dy*offset,m*m*y+2*m*f*v+f*f*d-dx*offset]
    };
    for(let i=0;i<count;i++){
     const seed=i*13.17+x,lane=Math.sin(seed*5.7);
     const phase=fract(seed*.82+t*(falling?78:31)*(1+.25*Math.cos(seed))/length);
     const f=falling?phase*(.42+.58*phase):phase;
     const span=Math.min(.25,(falling?2+phase*6:2.4+1.3*Math.sin(seed))/length);
     const a=point(f,lane),p=point(Math.min(1,f+span*.5),lane+.06*Math.sin(seed+t*4)),q=point(Math.min(1,f+span),lane);
     c.globalAlpha=(falling?.59:.52)*Math.sin(Math.PI*phase);
     // Feather the wake with a translucent undercurrent and a short bright tip.
     c.strokeStyle='#86e3e9';c.lineWidth=1.6+fract(seed);
     const intensity=c.globalAlpha;
     c.globalAlpha=intensity*.48;
     c.beginPath();c.moveTo(...a);c.quadraticCurveTo(...p,...q);c.stroke();
     c.globalAlpha=intensity;c.lineWidth=.5+.54*fract(seed);c.strokeStyle='#efffff';
     c.beginPath();c.moveTo(...p);c.lineTo(...q);c.stroke();
     if(!falling&&i%3===0){c.fillStyle='#efffff';c.beginPath();c.arc(q[0]+1.1,q[1],.76,0,6.29);c.fill()}
    }
    if(falling&&d<345){
     rings(b,d,w*1.45,t*.87+x);
     c.fillStyle='#f4ffff';
     for(let i=0;i<(slow?3:9);i++){
      const f=fract(i*.618+t*1.85);
      c.globalAlpha=.68*(1-f);c.beginPath();
      c.arc(b+Math.sin(i*7+x)*w*(.6+f),d-4*f*(1-f)*(2+i%4),.55+.6*f,0,6.29);c.fill()
     }
    }
   }
  }
  for(const [x,y,w,h] of z.pools||[]){
   if(!on(x,y,w,h))continue;
   if(w<36)rings(x,y,w*.4,t*.41+x);
   c.strokeStyle='#d6ffff';
   for(let i=0;i<(slow?4:13);i++){
    const seed=i*7.33+x,f=fract(seed*.73+t*(.32+.11*Math.sin(seed))),k=Math.sin(seed*3);
    const a=x+Math.cos(seed*2)*w*.77*Math.sqrt(1-k*k),b=y+k*h*.77+f*1.3;
    const r=Math.min(5,w*.22)*Math.sin(Math.PI*f);
    c.globalAlpha=.55*Math.sin(Math.PI*f);c.lineWidth=.48+.37*fract(seed);
    c.beginPath();c.moveTo(a-r,b);c.quadraticCurveTo(a,b+.75,a+r,b-.14);c.stroke()
   }
  }
  c.restore()
 }
 let pressure=0,slow=false,lastFrame=0;
 const calm=()=>slow;
 function animate(c,screen,key,image,t){
  const a=areas[key];if(!a)return;
  const map=screen.flat||screen,origin=map(0,0),end=map(100,100),sx=(end.x-origin.x)/100,sy=(end.y-origin.y)/100;
  const m=c.getTransform(),left=-m.e/m.a,top=-m.f/m.d,right=left+c.canvas.width/m.a,bottom=top+c.canvas.height/m.d;
  const visible=(x,y,w,h)=>x+w>left&&x-w<right&&y+h>top&&y-h<bottom;
  c.save();
  waterLayer(c,key,t,origin,sx,sy,visible);
  // All movement is additive. No sampling or displacement of painted plates.
  const forest=key==='elderfall'||key==='valley'||key==='region-0';
  const outside=forest||['village','mountain','ruins','region-1','region-2','region-3','region-4'].includes(key);
  function haze(x,y,w,h,color,alpha){
   if(!visible(x,y,w,h))return;
   c.save();c.translate(x,y);c.scale(w,h);
   const g=c.createRadialGradient(0,0,0,0,0,1);
   g.addColorStop(0,color);g.addColorStop(1,color+'00');
   c.globalAlpha=alpha;c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
  }
  if(outside&&!slow){
   for(let i=0;i<3;i++){
    const u=origin.x+(fract(t*.006+i*.356)*160-30)*sx,v=origin.y+(22+i*28+5*Math.sin(i+t*.18))*sy;
    haze(u,v,sx*28,sy*17,'#132440',.17);
    if(key!=='region-4')haze(u+sx*19,v+sy*10,sx*16,sy*14,'#ffe295',.11)
   }
  }
  for(const [x,y,w,h] of a.trees||[]){
   const p=map(x,y),W=w*sx,H=h*sy;
   if(!visible(p.x,p.y,W+10,H+10))continue;
   const autumn=key==='ruins',gold=key==='elderfall'||key==='amber-hollow';
   const breeze=Math.sin(t*1.34+x*.1)+.38*Math.sin(t*2.47+y);
   haze(p.x+breeze*W*.1,p.y,W,H,gold?'#ffe976':'#bfdb77',.09+.035*breeze);
   c.fillStyle=autumn?'#ff9457':gold?'#ffdf65':'#d2e584';
   for(let i=0;i<(slow?4:13);i++){
    const seed=x+i*17.8,dx=W*.83*Math.cos(seed),dy=H*.74*Math.sin(seed*1.71);
    const gust=breeze+.6*Math.sin(t*2+seed),r=Math.min(5,sx*.27);
    c.globalAlpha=.29+.12*Math.sin(seed+t*1.8);
    c.beginPath();
    for(let j=-1;j<=1;j++){
     const angle=j*.86+seed+gust*.21;
     const u=p.x+dx+gust*r*.43+r*Math.cos(angle),v=p.y+dy+r*Math.sin(angle);
     c.moveTo(u,v);c.ellipse(u,v,r*.95,r*.46,angle,0,Math.PI*2)
    }
    c.fill()
   }
  }
  for(const [x,y] of a.mist||[]){
   const p=map(x,y);
   for(let i=0;i<(slow?2:5);i++){
    const f=fract(i*.37+t*.067+x);
    haze(p.x+(f-.5)*sx*16,p.y+sy*(Math.sin(i*4+t*.38)-f*2),sx*(4+f*3),sy*(1.2+f*1.6),'#dbf2fc',.16*Math.sin(f*Math.PI))
   }
  }
  for(const [x,y] of a.smoke||[]){
   const p=map(x,y);
   for(let i=0;i<(slow?4:10);i++){
    const f=fract(i*.1+t*.245+x),r=(.38+f*1.7)*sx;
    haze(p.x+sx*f*(2.6*f+.6*Math.sin(f*8-t*1.6+x)),p.y-f*sy*11,r,r*1.2,'#e5ded3',.23*(1-f))
   }
  }
  for(const [x,y] of a.magic||[]){
   const p=map(x,y);
   haze(p.x,p.y,2.4*sx,4*sy,'#66ffff',.28+.12*Math.sin(t*2+x))
  }
  for(const [x,y,size=1] of a.fire||[]){
   const p=map(x,y),r=sy*size;
   if(!visible(p.x,p.y,r*6,r*10))continue;
   const gust=.65*Math.sin(t*5+x)+.35*Math.sin(t*9+y);
   haze(p.x,p.y-r,r*5,r*5,'#ffad37',.42+gust*.11);
   haze(p.x,p.y+r*.16,r*4,r*.9,'#ffb338',.26+gust*.1);
   // Rising tongues share a warm core, then thin and fade independently.
   for(let i=0;i<(slow?4:9);i++){
    const ph=fract(t*(1.03+.28*Math.cos(i*4))+i*.618+x);
    const height=ph*(2.2+1.28*Math.sin(i*7.1));
    const u=p.x+r*(Math.sin(i*11)*.69*(1-ph)+ph*gust*.63+.19*Math.sin(i*8+t*7));
    const v=p.y-r*height;
    haze(u,v,r*(.78-.52*ph),r*(.84+.25*ph),ph<.32?'#fff189':ph<.62?'#ffb420':'#ff670f',.84*(1-ph*ph))
   }
   c.save();c.translate(p.x,p.y);c.scale(r,r);
   const flame=c.createLinearGradient(0,.3,0,-3.9);
   flame.addColorStop(0,'#fff9b000');flame.addColorStop(.23,'#fff398cc');
   flame.addColorStop(.55,'#ff9c2888');flame.addColorStop(1,'#ff730000');
   c.fillStyle=flame;
   for(let i=-1;i<=1;i++){
    const ph=t*(5+i)+i*2+x,h=2.55+.85*Math.sin(ph)+.5*Math.sin(ph*1.7);
    const u=i*.38,tip=u+.58*gust+.29*Math.sin(ph);
    c.globalAlpha=.61;c.beginPath();c.moveTo(u-.49,.24);
    c.bezierCurveTo(u-.84,-h*.54,tip+.2,-h*.66,tip,-h);
    c.bezierCurveTo(tip+.36,-h*.49,u+.74,-h*.37,u+.41,.22);c.fill()
   }
   if(!slow&&size>=.8)for(let i=0;i<4;i++){
    const f=fract(i*.39+t*.74);c.globalAlpha=.85*(1-f);c.fillStyle='#ffce52';
    c.fillRect(Math.sin(i+t*2)*(.54+f),-1.7-f*5,.14,.24)
   }
   c.restore()
  }
  c.restore()
 }
 // All three loops share one mono noise buffer. The game owns the context and mute.
 let bed,nextMix=0,releaseTimer;
 function release(){
  if(!bed)return;
  for(const layer of [bed.air,bed.stream,bed.hearth]){
   layer.source.stop();layer.source.disconnect();layer.filter.disconnect();layer.gain.disconnect()
  }
  bed=null;nextMix=0
 }
 const woods=['elderfall','valley','village','ruins','region-0','clockwork-garden'];
 const peaks=['mountain','region-1'];
 function soundscape(ctx,fx){
  const buf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=buf.getChannelData(0);
  let seed=39;
  for(let i=0;i<data.length;i++){seed=(1664525*seed+1013904223)>>>0;data[i]=seed/2147483648-1}
  function layer(type,frequency,rate){
   const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
   source.buffer=buf;source.loop=true;source.playbackRate.value=rate;
   filter.type=type;filter.frequency.value=frequency;filter.Q.value=.65;gain.gain.value=0;
   source.connect(filter).connect(gain).connect(fx);source.start();
   return {source,filter,gain,volume:gain.gain}
  }
  return {ctx,buffer:buf,air:layer('bandpass',400,.81),stream:layer('lowpass',1650,1.07),hearth:layer('lowpass',560,.69),cue:0,pop:0}
 }
 function mix(key,player){
  const a=window.StudioAmbience,ctx=a?.ctx;
  if(!player||!a?.enabled||ctx?.state!=='running'||!a.fx||document.hidden||ctx.currentTime<nextMix)return;
  const now=ctx.currentTime;nextMix=now+.18;
  if(!bed||bed.ctx!==ctx){release();bed=soundscape(ctx,a.fx)}
  // A stopped map stops refreshing the lease. Let the scheduled fade finish first.
  clearTimeout(releaseTimer);releaseTimer=setTimeout(release,1050);
  const water=channels[key],coast=key==='region-3',high=peaks.includes(key),forest=woods.includes(key);
  const distance=(x,y)=>Math.hypot((x-player.x)*1.5,y-player.y);
  let wet=0,hot=0;
  if(water)for(const group of [water.falls,water.runs,water.pools])for(const [x,y] of group||[])
   wet=Math.max(wet,1-distance(x/6.2,y/3.5)/28);
  for(const [x,y,size=1] of areas[key].fire||[])hot=Math.max(hot,Math.min(1,size)*(1-distance(x,y)/22));
  const gust=.76+.16*Math.sin(now*1.27)+.08*Math.cos(now*.7);
  function fade(layer,value,hz){
   layer.filter.frequency.setTargetAtTime(hz,now,.24);
   const volume=layer.volume;
   volume.cancelScheduledValues(now);volume.setTargetAtTime(value,now,.09);
   volume.setTargetAtTime(0,now+.33,.11)
  }
  fade(bed.air,(high?.061:forest?.032:.022)*gust,(high?650:forest?940:220)*gust);
  fade(bed.stream,coast?(.024+.068*wet)*(.7+.3*Math.sin(now*.87)):wet*(water?.falls||water?.runs ? .095 : .038),coast?1050:1350+420*gust);
  fade(bed.hearth,hot*(.053+.013*Math.sin(now*8)),480+160*gust);
  // Brief one-shots decay independently. Never enqueue long phrases across a scene change.
  function tone(hz,end,duration,level,noise=false){
   const source=noise?ctx.createBufferSource():ctx.createOscillator(),gain=ctx.createGain();
   if(noise)source.buffer=bed.buffer;
   else{source.frequency.value=hz;source.frequency.exponentialRampToValueAtTime(end,now+duration)}
   gain.gain.value=0;gain.gain.linearRampToValueAtTime(level,now+duration*.12);
   gain.gain.exponentialRampToValueAtTime(.00001,now+duration);
   source.connect(gain).connect(a.fx);source.start(now);source.stop(now+duration+.01)
  }
  if(hot>.24&&now>=bed.pop){bed.pop=now+.36+fract(now*13)*1.25;tone(0,0,.024,.062*hot,true)}
  if(bed.key!==key){bed.key=key;bed.cue=now+3.5}
  if(now>=bed.cue){
   bed.cue=now+6+fract(now*17)*7;
   if(forest)tone(1850+360*gust,2950,.16,.011);
   else if(['rootbound','frostmine','lantern-grotto','dungeon'].includes(key))tone(620,930,.205,.009)
  }
 }
 function draw(c,screen,key,campaign,image,player){
  if(!zones[key]||!visibleScene())return;
  if(document.getElementById('studio-trails')?.open&&!['village','mountain','ruins','interior','dungeon'].includes(key))return;
  mix(key,player);
  if(!moving())return;
  const now=performance.now(),gap=now-lastFrame;lastFrame=now;
  if(gap>4&&gap<90)pressure=Math.min(60,Math.max(0,pressure+(gap>35?3:-1)));
  if(pressure>=45)slow=true;else if(pressure<8)slow=false;
  const rate=slow?12:20,t=Math.floor(now*rate/1000)/rate;
  const [kind]=zones[key];
  animate(c,screen,key,image,t);
  const leaf=kind==='leaf'||kind==='petal',up=['ember','spark','dust'].includes(kind);
  c.save();c.fillStyle=colors[kind];
  for(let i=1;i<=(slow?16:42);i++){
   const cycle=fract(i*.417+t*(.024+(i%5)*.005)),y=up?1-cycle:cycle;
   const a=screen(100*fract(i*.61803)+1.7*Math.sin(t*.67+i),y*100);
   if(a.x<0||a.y<0||a.x>c.canvas.width||a.y>c.canvas.height)continue;
   c.globalAlpha=(kind==='snow'?.68:.45)*Math.sin(Math.PI*cycle);
   c.beginPath();c.ellipse(a.x,a.y,leaf?3:1.6,leaf?1+.4*Math.sin(i+t*3):1.35,i+t*1.6,0,Math.PI*2);c.fill()
  }
  // A small cluster of hearth lights marks a restored landmark.
  if(campaign){
   const q=campaign.forestQuest||campaign.heartJourney?.quest,road=q?.road;
   const done=campaign.completed||[];
   const restored=key==='elderfall'?road?.fragment:key==='valley'?done.includes('valley-ridge-beacon'):
    key.startsWith('region-')?done.includes('m'+(Number(key.slice(-1))*4+3)):
    ['village','mountain','ruins','interior','dungeon'].includes(key)?road?.completed:
    done.includes(key==='rootbound'?'crypt-guardian':key+'-boss');
   if(restored){
    c.fillStyle='#ffe19a';
    for(let i=0;i<12;i++){
     const a=screen(8+84*fract(i*.618)+Math.sin(t+i),10+80*fract(i*.372)+1.2*Math.sin(t*.65+i));
     c.globalAlpha=.45+.35*Math.cos(t*1.7+i);c.beginPath();c.arc(a.x,a.y,2,0,Math.PI*2);c.fill()
    }
   }
  }
  c.restore()
 }
 return {draw,moving,calm}
})();
// Earned from the existing item and completion records. A reload or revisit
// cannot generate additional ranks. Only the connected journey gets these bonuses.
(()=>{
 if(!document.documentElement.hasAttribute('data-raven-road'))return;
 const powers=[
  ['Heartbreaker','Finish enemies below half health'],
  ['First thunder','Strike harder on the first hit'],
  ['True shot','Exploit a revealed weakness'],
  ['Kindle','Recover health on a skill hit']
 ];
 function ranks(c){
  const r=(c.forestQuest||c.heartJourney?.quest)?.road;
  const d=new Set([...c.completed,...(c.heartJourney?.completed||[]),...(r?.valleyDone||[])]);
  const bosses=['m3','m7','m11','m15','m19'].filter(id=>d.has(id)).length;
  const finds=new Set([...(r?.finds||[]),...[...d].filter(id=>/cache|secret|^loot-|^highlands-(quarry|foundry)/.test(id))]).size;
  return {rank:Math.min(5,bosses+Math.floor(finds/3)),finds,bosses}
 }
 const attack=EquipmentEffects.attack;
 EquipmentEffects.attack=function(s,i,base,skill,max,enemyMax,details){
  const hit=attack.apply(this,arguments),c=s.campaign;
  if(!hit.damage||s.hp[i]<=0||!c.equipmentLoot?.loadouts[i]?.weapon)return hit;
  const relics=window.HeartLegends?.collect(c).length||0;
  // Successful answers only. No damage on a miss or an extra attack from opening a menu.
  if(relics>=2){
   const bonus=relics===17?5:relics>=12?4:relics>=8?3:relics>=5?2:1;
   if(skill){
    hit.damage+=bonus*2;hit.labels.push('HEARTHFIRE +'+bonus*2);
    if(typeof document!=='undefined')window.HeartLegends.glow?.(i)
   }
   if(i===3&&relics>=8&&skill){
    const ally=ForestAdventure.health(s).heroes.filter(h=>h.index!==i&&h.hp>0&&h.hp<h.max)
     .sort((a,b)=>a.hp/a.max-b.hp/b.max)[0];
    if(ally){
     const j=ally.index;
     const gain=Math.min(bonus,ally.max-ally.hp);
     if(gain){s.hp[j]+=gain;hit.labels.push('EMBER MEND +'+gain)}
    }
   }
   if((i===0&&relics>=5&&s.enemyHp<=enemyMax/2)||(i===1&&relics>=12&&c.equipmentEffects.hits[i]===1)||(i===2&&relics>=2&&details?.weakness)){
    hit.damage+=bonus;hit.labels.push(['SUNDER','FORGE BLOW','TRAIL SIGHT'][i]+' +'+bonus)
   }
  }
  const {rank}=ranks(c);if(!rank)return hit;
  if(i===3&&skill){
   const gain=Math.min(rank*2,Math.max(0,max-s.hp[i]));
   if(gain){hit.heal+=gain;s.hp[i]+=gain;hit.labels.push('KINDLE +'+gain)}
  }else if((i===0&&s.enemyHp<=enemyMax*.5)||(i===1&&c.equipmentEffects.hits[i]===1)||(i===2&&details?.weakness)){
   hit.damage+=rank*2;hit.labels.push(powers[i][0].toUpperCase()+' +'+rank*2)
  }
  return hit
 };
 const reward=ItemArt.reward;
 ItemArt.reward=function(parent,c){
  reward.call(this,parent,c);
  const item=EquipmentLoot.catalog.find(i=>i.source===c.battleNode&&c.equipmentLoot?.owned.includes(i.id));
  const box=parent.querySelector('#item-reward-art');
  if(!box||!item)return;
  const buff=[item.damage&&'+'+item.damage+' damage',item.hp&&'+'+item.hp+' HP',item.guard&&'+'+Math.round(item.guard*100)+'% guard',item.skill&&'+'+Math.round(item.skill*100)+'% skill'].filter(Boolean);
  const line=document.createElement('small');
  line.textContent=buff.join(' / ')+' · '+EquipmentEffects.traits[EquipmentEffects.trait(item)].name+' · Auto gear';
  box.querySelector('strong').append(document.createElement('br'),line)
 };
 window.HeartMastery={ranks,show(dialog,c){
  const {rank,finds,bosses}=ranks(c);
  const details=document.createElement('details'),summary=document.createElement('summary');
  details.id='heart-mastery';summary.textContent='Weapon mastery '+rank+'/5 · '+bosses+' bosses · '+finds+' finds';
  details.append(summary);
  const note=document.createElement('div');
  note.textContent='Stronger weapons equip automatically. Each regional boss and every three discoveries grant one rank. Each rank adds 2 damage or 2 HP when the condition is met.';
  details.append(note);
  powers.forEach(([name,info],i)=>{
   const line=document.createElement('div');
   line.textContent=HEROES[i].name+' · '+name+' — '+info+(c.equipmentLoot?.loadouts[i]?.weapon?'':' (find a weapon)');
   details.append(line)
  });
  dialog.append(details)
 }};
})();