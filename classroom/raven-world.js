// An optional collection derived from the adventure's existing save records.
// Never consume a story gate, duplicate a pickup or add a second save slot.
window.HeartLegends=(()=>{
 const sites={
  gorge:['The ranger’s knot','Look for a ranger tangled in roots off the main road.','A knot used by the ridge watch. Someone tried to keep the warning from reaching the mill.',0],
  village:['The miller’s tally','Leave the orchard by the south lane. Search for a traveller’s chest.','Four sacks went up the pass. The fifth entry is a person, hidden among the grain.',1],
  mountain:['A frozen seal','Search below the watchtower before crossing the snowy bridge.','The wax bears a crown of cinders. The Sovereign sent the order to seal the pass.',2],
  dungeon:['Raven charm','Wake both ravens, then claim the charm in the Vault.','Turn the birds toward each other and their wings form a map of the old observatory.',3],
  ruins:['A brass star','Search the terrace beside the pool.','This star fits the empty socket in the orrery. Its longest ray points toward the reading room.',3],
  interior:['The last letter','Look beside the seats in the southeast reading nook.','The apprentice made it home. His letter says the Guardian fought to keep the Heart safe.',0],
  valley:['Pressed river mint','Search through the ferns near the market for the herbalist’s case.','Mint grows where the springs run clean. The river can heal if we keep the sluice open.',2,'wildwood-herbalist-cache'],
  'region-0':['Firefly glass','Look for the firefly glade on a quiet forest trail.','Even a single spark can lead a lost patrol home. The Keeper kept a lantern here.',2,'firefly-cache'],
  rootbound:['An oak tablet','Explore the hidden root terrace before leaving the sanctuary.','The oath carved here binds the Keeper to the people, never to a king.',0,'crypt-secret'],
  'amber-hollow':['Amber wing','Find the hidden expedition chest in the Hollow.','A bee preserved in resin. The oldest hives survived by sharing water across the valley.',3,'amber-hollow-secret'],
  'region-1':['The lost journal','Search the slopes for the frozen expedition journal.','The last page lists every miner by name. The foreman refused to abandon them.',1,'loot-frost-lore'],
  frostmine:['A survey lens','Search the surveyor’s terrace beyond the work paths.','There are two beams inside this crystal. One warns the coast when the city goes dark.',1,'frostmine-secret'],
  'region-2':['The keeper’s record','Look for the keeper’s record away from the main city road.','The Sovereign ordered the Beacon extinguished. One apprentice secretly kept the pilot flame alive.',3,'loot-beacon-lore'],
  'clockwork-garden':['A copper seed','Search beyond the machinery for a hidden expedition chest.','This tiny spring winds itself in sunlight. We could light every cottage with one.',1,'clockwork-garden-secret'],
  'region-3':['A salt-stained chart','Find the navigator’s chart on the coastal paths.','At low tide the reefs spell out the passage to the lantern cave.',2,'loot-coast-lore'],
  'lantern-grotto':['The ferryman’s bell','Search the grotto for the hidden expedition chest.','The ferryman rang it through the smoke until the last boat reached the shore.',0,'lantern-grotto-secret'],
  'region-4':['The forgekeeper’s key','Explore the side trails for the forgekeeper’s supply chest.','The key fits a village hearth. The Sunforge was built to warm homes, not a throne.',1,'trail-find-4-0']
 };
 function collect(c){
  const h=c.heartJourney||c.returnRoute,q=c.forestQuest||h?.quest,r=q?.road;
  const done=new Set([...(c.completed||[]),...(h?.completed||[]),...(r?.valleyDone||[])]);
  return Object.keys(sites).filter(id=>id==='gorge'?q?.ranger:id==='dungeon'?r?.charm:sites[id][4]?done.has(sites[id][4]):r?.finds?.includes(id))
 }
 const milestones=[
  [2,'Trail Sight / Lira hits weaknesses harder'],
  [3,'Heartwood / +10 maximum HP for everyone'],
  [5,'Sunder / Thorin hits wounded foes harder'],
  [6,'Battle song / +5% attack damage'],
  [8,'Ember Mend / Seren heals a wounded ally on skill hits'],
  [9,'River mint / potions restore 75% instead of 60%'],
  [10,'Stone skin / 5% less incoming damage'],
  [12,'Forge Blow / Brom hits harder on his first strike'],
  [14,'Second wind / living heroes recover an extra 10% after a new victory'],
  [16,'Legendary temper / +5 damage with equipped weapons'],
  [17,'Keepers of the Heart / golden aura and +10 skill damage']
 ];
 const count=c=>collect(c).length;
 const previous=new WeakMap(),collections=new WeakMap();
 function sync(s){
  const c=s.campaign,n=count(c),before=previous.get(c);
  previous.set(c,n);
  const lastFinds=collections.get(c);
  if(n!==before)collections.set(c,new Set(collect(c)));
  document.documentElement.classList.toggle('heart-gold',n===17);
  if(before===undefined||n<=before)return;
  const gains=milestones.filter(([k])=>before<k&&n>=k);
  let notice=document.getElementById('heart-earned');
  clearTimeout(sync.timer);
  if(!notice){
   notice=document.createElement('div');notice.id='heart-earned';notice.setAttribute('role','status');
  }
  const host=document.querySelector('dialog[open]')||document.fullscreenElement||document.body;
  host.append(notice);
  const found=collect(c).filter(id=>!lastFinds?.has(id));
  notice.textContent=(found.length===1?sites[found[0]][0]+'  ·  ':'')+(n===17?'★ ':'✦ ')+n+'/17 keepsakes  ·  '+(gains.length?gains.map(g=>g[1]).join(' · '):'Next upgrade at '+milestones.find(([k])=>k>n)[0]);
  sync.timer=setTimeout(()=>notice.remove(),3700)
 }
 function restore(s,max){
  const c=s.campaign,bonus=count(c)>=14 ? 10 : 0;
  if(!c.heartJourney&&!c.returnRoute&&!bonus)return;
  const recovery=c.heartJourney||c.returnRoute ? 7 : 0;
  s.hp=s.hp.map((hp,i)=>hp>0?Math.min(max(i),hp+Math.ceil(max(i)*(recovery+bonus)/100)):recovery?Math.ceil(max(i)*.25):0)
 }
 const hp=Progression.hp,hit=Progression.attack,defend=Progression.incoming;
 Progression.hp=function(c,i){return hp.call(this,c,i)+(count(c)>=3?10:0)};
 Progression.attack=function(c,i,base,skill){
  const value=hit.apply(this,arguments),n=count(c);
  if(value<=0)return value;
  return Math.round(value*(n>=6?1.05:1))+(n>=16&&c.equipmentLoot.loadouts[i].weapon?5:0)
 };
 Progression.incoming=function(c,i,amount){
  const value=defend.apply(this,arguments);
  return value>0&&count(c)>=10?Math.max(1,Math.round(value*.95)):value
 };

 function journal(dialog,c){
  const known=collect(c),world=dialog.querySelector('.heart-world');
  const book=document.createElement('details'),summary=document.createElement('summary'),grid=document.createElement('div');
  book.className='heart-journal';summary.textContent='Adventure book  ·  '+known.length+' / 17'+(known.length===17?'  ·  The road remembers':'');
  const goal=milestones.find(([n])=>n>known.length);
  const badge=document.createElement('button');
  badge.type='button';badge.className='heart-goal';
  badge.textContent=goal?known.length+' / 17 keepsakes   ·   Next: '+goal[1].split(' / ')[0]+' at '+goal[0]:'17 / 17 keepsakes   ·   Golden aura';
  badge.setAttribute('aria-expanded','false');
  badge.title=goal?goal[1]:'All 17 keepsakes recovered';
  if(goal)badge.setAttribute('aria-label','Open adventure book. '+known.length+' of 17 keepsakes. Next reward at '+goal[0]+': '+goal[1]);
  badge.onclick=()=>{
   book.open=!book.open;
   if(book.open){summary.focus({preventScroll:true});summary.scrollIntoView({block:'start'})}
  };
  book.addEventListener('toggle',()=>badge.setAttribute('aria-expanded',String(book.open)));
  dialog.querySelector('small').after(badge);
  const rewards=document.createElement('p');
  rewards.textContent='Equipped weapons gain skill damage at 2, 5, 8, 12 and 17 keepsakes. Each tier adds 2 damage.';
  const gifts=document.createElement('div');
  for(const [at,label] of milestones){
   const row=document.createElement('span');
   row.className='heart-gift';row.dataset.earned=String(known.length>=at);
   row.textContent=(known.length>=at?'Earned':'At '+at)+' / '+label;
   gifts.append(row)
  }
  book.append(summary,rewards,gifts,grid);
  const pins=[...world.querySelectorAll('button')];
  for(const id of Object.keys(sites)){
   const pin=pins.find(b=>b.dataset.place===id);
   const [name,hint,story,hero]=sites[id],found=known.includes(id);
   const button=document.createElement('button'),area=document.createElement('small'),title=document.createElement('strong'),line=document.createElement('span');
   button.type='button';button.dataset.found=String(found);area.textContent=pin.textContent;
   title.textContent=found?'✓ '+name:'◇  Follow a clue';
   line.textContent=found?HEROES[hero].name+'  ·  '+story:hint;
   button.append(area,title,line);grid.append(button);
   button.onclick=()=>{book.open=false;pin.click();pin.focus({preventScroll:true});dialog.scrollTop=0}
  }
  const next=goal;
  if(next)summary.textContent+='  \u2666 Hidden treasure';if(next)summary.textContent+=' / Next at '+next[0]+': '+next[1].split(' / ')[0];
  const mastery=dialog.querySelector('#heart-mastery');
  if(mastery)book.append(mastery);
  dialog.append(book)
 }
 function clue(c,id){
  const site=sites[id];
  if(!site)return '';
  return collect(c).includes(id)?'✓ '+site[0]+' recovered.':site[1]
 }
 function tale(c){
  const h=c.heartJourney||c.returnRoute,done=new Set([...(h?.completed||[]),...c.completed]),q=c.forestQuest||h?.quest;
  if(done.has('m19'))return [3,'Every night the mill lights a lamp for late travellers. Now I can see it from the pass.'];
  if(done.has('m15'))return [0,'The Sovereign has one fire left. When he opens the furnace, watch his stance. We get one chance to turn it.'];
  if(done.has('m11'))return [2,'I can see fishing boats circling beyond the reef. Without the lantern they\'ll break on the rocks.'];
  if(done.has('m7'))return [1,'The Storm Key still turns. Give me a working gear from the conservatory and I can start the Beacon.'];
  if(done.has('m4')&&!done.has('crypt-guardian'))return [0,'I know that mark. We need the Keeper\'s oath and water from the old hives. Back to the forest.'];
  if(done.has('m4'))return [3,'The mine mirrors used to send light across the mountains. The Sovereign turned them inward.'];
  if(h)return [2,'There are tracks in the snow. Someone carried the stolen fire up this pass.'];
  if(q?.road?.fragment)return [1,'The mill wheel feeds the beacon. Help me get the river turning again.'];
  if(q?.road?.completed)return [3,'The Guardian is caught in the same spell as the forest. Break the spell and bring the Heart home.'];
  if(['m0','m1','m2'].every(id=>done.has(id)))return [2,'The miller left a trail of brass stars. Follow them through the pass to the Archive.'];
  if(done.has('m0'))return [0,'I promised the ranger I\'d bring everyone back. Look for him along the road to the bridge.'];
  return [3,'Last night the Sunforge Sovereign stole the fire from every hearth in Alderwick. One spark survived inside the Emerald Heart.']
 }
 function voice(dialog,c){
  const [i,line]=tale(c),p=dialog.querySelector('p');
  const block=document.createElement('details'),who=document.createElement('summary'),copy=document.createElement('p');
  block.className='heart-voice';who.textContent=HEROES[i].name+'  \u00b7  Campfire story';copy.textContent=line;
  block.append(who,copy);(dialog.querySelector('.heart-journal')||dialog).append(block);
  if(!c.completed.includes('m0')&&!c.heartJourney)p.textContent=line+' Clear the forest trail to reach the mill.'
 }
 function glow(i){
  if(MotionPreference.reduced())return;
  document.querySelector('#hero-'+i+' canvas')?.animate([{filter:'drop-shadow(0 0 1px #ffdf88)'},{offset:.36,filter:'drop-shadow(0 0 12px #ffca55)'},{filter:'none'}],{duration:540})
 }
 function level(s){
  const earned=Math.min(20,1+Math.floor(s.xp/120)),c=s.campaign;
  if(!c.heartJourney && !c.returnRoute)return earned;
  // Bank extra XP until the next story milestone. Revisits never cost levels.
  const wins=c.completed.filter(id=>/^m([0-9]|1[0-9])$/.test(id)).length;
  return Math.max(s.level,Math.min(earned,5+Math.floor(wins*15/19)))
 }
 return {level,sites,collect,journal,clue,voice,glow,count,milestones,restore,sync}
})();

// The existing adventure save owns all progress. Swap only scene-specific
// fields when the legacy Forest Quest renderer has to be loaded again.
const HeartRoute=(()=>{
 const road=['village','mountain','dungeon','ruins','interior'];
 const $=id=>document.getElementById(id);
 const slot=()=>ForestAdventure.slot;
 const story=c=>c.heartJourney||c.returnRoute;
 const key=c=>c.dungeon?.id||'region-'+c.viewChapter;
 const valleyIds=ids=>ids.filter(id=>/^(valley|wildwood)-/.test(id));
 function write(s){
  if(!ForestAdventure.valid(s))throw Error('Cannot enter this area from the current encounter.');
  const raw=JSON.stringify(s);
  localStorage.setItem(slot(),raw);
  if(localStorage.getItem(slot())!==raw)throw Error('Journey could not be saved.');
  location.reload()
 }
 function travel(id){
  if($('game').dataset.scene!=='world'||JourneyGuide.traveling)return;
  const s=structuredClone(JourneyGuide.state),c=s.campaign;
  if(s.phase!=='world'||c.dungeon||GameProgress.activeSlot()!==slot())return;
  MouseNavigation.clear();
  const fromCampaign=!!c.heartJourney;
  if(fromCampaign){
   const h=c.heartJourney;
   h.resume={viewChapter:c.viewChapter,location:c.location,explorePosition:c.explorePosition,battleNode:c.battleNode,encounter:s.encounter,enemyHp:s.enemyHp};
   c.returnRoute=h;delete c.heartJourney;
   c.forestQuest=h.quest;delete h.quest;
   Object.assign(s,{adventure:'forest-quest',encounter:3});
   Object.assign(c,{viewChapter:0,battleNode:'m3'});
  }
  const r=c.forestQuest.road;
  if(window.RavenValley){
   r.valleyDone=valleyIds(c.completed);r.valleyPosition=c.explorePosition
  }else if(!fromCampaign)r.gorgePosition=c.explorePosition;
  c.completed=c.completed.filter(n=>!/^(valley|wildwood)-/.test(n));
  delete c.pendingJourney;delete c.resumeRoad;delete c.explorePosition;
  c.location='entry';delete r.visit;
  if(id==='return'){
   const h=c.returnRoute;
   h.quest=c.forestQuest;h.quest.road.region='frostpeak';
   h.completed=[...new Set([...c.completed,...(r.valleyDone||valleyIds(h.completed))])];
   const {encounter,enemyHp,...where}=h.resume;delete h.resume;
   Object.assign(c,where,{heartJourney:h});Object.assign(s,{encounter,enemyHp});
   delete c.returnRoute;delete c.forestQuest;delete s.adventure
  }else if(id==='valley'){
   r.region='valley';c.completed.push(...(r.valleyDone||valleyIds(story(c)?.completed||[])));
   c.explorePosition=r.valleyPosition
  }else{
   r.region='gorge';c.explorePosition=r.gorgePosition||{x:81,y:46,chapter:0};
   if(road.includes(id))r.visit=id
  }
  write(s)
 }
 function decorate(dialog){
  const s=JourneyGuide.state,c=s.campaign,h=story(c),r=c.forestQuest?.road||h?.quest?.road;
  const campaign=!!c.heartJourney;
  window.HeartMastery?.show(dialog,c);
  const completed=new Set([...(h?.completed||[]),...(r?.valleyDone||[]),...c.completed]);
  const done=id=>completed.has(id);
  const cleared=new Set(r?.completed?road:road.filter(k=>r?.done?.includes(k+':guard')&&r.done.includes(k+':well')));
  if(r?.fragment)cleared.add('gorge');
  if(done('valley-ridge-beacon'))cleared.add('valley');
  for(const z of JourneyGuide.positions){
   if(z.id.startsWith('region-')?done('m'+(4*z.chapter+3))&&h&&(!z.chapter?done('crypt-guardian')&&done('amber-hollow-boss'):true):RequiredStory.stops.find(t=>t.id===z.id)?.goals.every(done))cleared.add(z.id)
  }
  dialog.querySelector('small').textContent='THE EMERALD HEART   /   '+cleared.size+' OF 17 PLACES RESTORED';
  if(done('m19')){
   dialog.querySelector('h2').textContent=cleared.size===17?'The Emerald Heart is whole':'The Sunforge burns';
   dialog.querySelector('p').textContent=cleared.size===17?'From the mill to the coast, every road is open. Your party can return to any region to seek the treasures left behind.':'The rebuilding has begun. Visit the remaining landmarks to restore all 17 places.'
  }
  const side=dialog.querySelector('.heart-chart aside');
  HeartLegends.journal(dialog,c);
  const secret=id=>HeartLegends.clue(c,id);
  const route=document.createElement('button');route.id='heart-travel';route.hidden=true;
  side.after(route);
  function offer(label,fn){
   route.hidden=false;route.textContent=label;route.disabled=!fn;
   route.onclick=()=>{try{fn?.()}catch(e){side.lastChild.textContent=e.message}}
  }
  function select(button,id){
   button.dataset.place=id;
   if(HeartLegends.sites[id]&&!HeartLegends.collect(c).includes(id)){
    button.title=secret(id);
    button.dataset.keepsake='hidden'
   }
   if(cleared.has(id)){button.dataset.restored='yes';button.setAttribute('aria-label',button.textContent+' restored')}
   button.addEventListener('click',()=>{
    route.hidden=true;
    window.HeartExpansion?.region(side,id,cleared.has(id));
    side.lastChild.textContent+=' '+secret(id);
    if(c.dungeon)return offer('Leave this area first');
    if($('studio-trails').open)return offer('Back to gorge first');
    const onward=dialog.querySelector('#raven-next');
    if(!campaign&&button.dataset.next==='yes'&&onward&&!onward.dataset.walk&&!h){
     return offer(onward.textContent,()=>onward.click())
    }
    if(road.includes(id)||id==='gorge'||id==='valley'){
     if(!r||!r.completed||id==='valley'&&!r.fragment)return offer(button.hasAttribute('aria-current')?'You are here':'Continue the story');
     if(!campaign&&(id==='valley')===!!window.RavenValley&&!road.includes(id))return offer('You are here');
     return offer('Visit '+button.textContent.replace(/^[^A-Za-z]+/,''),()=>travel(id))
    }
    if(!campaign)return h?offer('Resume expedition',()=>travel('return')):offer('Light the Wildwood beacon first');
    const zone=JourneyGuide.positions.find(z=>z.id===id);
    if(!zone)return;
    const n=zone.chapter;
    if(!JourneyGuide.status(c,zone).unlocked)return offer('Complete the preceding region');
    if(n!==c.viewChapter)return offer('Travel to '+JOURNEY_CHAPTERS[n].name,()=>{
     dialog.close();const picker=$('chapter-picker');picker.value=String(n);picker.dispatchEvent(new Event('change'))
    });
    if(id===key(c))return offer('You are here');
    const entrance=FOREST_NODES.find(x=>x.id===(id==='rootbound'?'crypt-entrance':id+'-entrance'));
    if(!entrance||!DungeonRules.visible(entrance))return offer('Finish the local objective first');
    offer('Walk to entrance',()=>{
     const path=MouseNavigation.route(n,c.explorePosition||MapRoutes.graphs[n].points.get('entry'),entrance,!RegionGates.open(n,c.completed));
     if(!path?.length)return offer('Follow the regional objective');
     dialog.close();MouseNavigation.path=path
    })
   })
  }
  const pins=dialog.querySelectorAll('.heart-world button');
  pins.forEach(b=>select(b,b.dataset.place));
  if(campaign){
   const current=[...pins].find(b=>b.dataset.place===key(c));current?.click();
   const missing=RequiredStory.missing(c,0);
   const urgent=c.completed.includes('m4')&&missing.length&&c.viewChapter===1;
   if(urgent){
    dialog.querySelector('h2').textContent='Restore the forest wards';
    dialog.querySelector('p').textContent='The Storm Key needs the Keeper’s oath and the apiary waters. Return to Forest Path and follow the marked trail.';
    dialog.querySelector('[data-place="region-0"]').click()
   }
  }
 }
 return {decorate,travel}
})();
// Each destination has a single marker. Coordinates refer to the painted
// atlas, not movement coordinates on the individual boards.
function illustrateAtlas(dialog,index){
 const {positions,arc,purposes}=JourneyGuide;
 const chart=document.createElement('section');
 chart.className='heart-chart';
 chart.innerHTML='<div class="heart-world"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"></svg></div><aside><strong></strong><output></output></aside>';
 const world=chart.firstChild,side=chart.lastChild;
 dialog.querySelector('.world-slot').replaceWith(chart);
 const anchors={
  'region-0':[10,58],rootbound:[10,41],'amber-hollow':[17,77],
  'region-1':[45,14],frostmine:[63,10],'region-2':[59,36],
  'clockwork-garden':[53,54],'region-3':[73,62],'lantern-grotto':[89,75],'region-4':[89,12],
  village:[35,71],mountain:[9,22],dungeon:[24,12],ruins:[25,46],interior:[28,29],
  gorge:[39,48],valley:[42,32]
 };
 const approach=[
  ['village','Alderwick Mill','The mill road climbs west through the forest to the snow line.'],
  ['mountain','Frostglass Pass','Cross the snowy bridge to the vault in the mountainside.'],
  ['dungeon','Twin Ravens','Defeat the Thornsentinel, open the charm chest and wake both ravens.'],
  ['ruins','Autumn Orrery','Follow the orrery steps into the Archive.'],
  ['interior','Moonlit Archive','Recover the healing rite and return to the gorge.'],
  ['gorge','Elderfall Gorge','Clear Mossgate, Whispering Hollow and the Ancient Crossing to open Mill Road.'],
  ['valley','Wildwood Valley','Repair the sluice and light the ridge beacon to reach Frostpeak.']
 ];
 const roads=[
  ['gorge','village','37,58 32,62'],['village','mountain','24,64 18,55 19,37 10,29'],
  ['mountain','dungeon','16,16'],['dungeon','ruins','19,23 20,36'],
  ['ruins','interior','29,39'],['interior','gorge','34,35 35,43'],
  ['gorge','valley','36,41'],['valley','region-1','48,22'],
  ...JourneyGuide.roads.map(({from,to})=>[from,to,to.startsWith('region-')?({'region-0':'18,52 30,41 35,26','region-1':'49,23 57,28','region-2':'67,42 75,54','region-3':'84,49 89,32 84,23'})[from]:''])
 ];
 const c=JourneyGuide.state.campaign;
 const here=c.heartJourney?c.dungeon?.id||'region-'+c.viewChapter:index<0?'gorge':approach[index]?.[0]||'region-1';
 const target=c.heartJourney?JourneyGuide.target(c):null;
 const roadState=c.forestQuest?.road||c.heartJourney?.quest?.road||c.returnRoute?.quest?.road;
 const wards=c.heartJourney&&c.viewChapter===1&&!c.dungeon&&c.completed.includes('m4')&&RequiredStory.missing(c,0).length;
 const next=wards?'region-0':target?.kind==='region-link'?'region-'+target.to:target?.kind==='dungeon'?(target.id==='crypt-entrance'?'rootbound':target.id.replace(/-entrance$/,'')):c.heartJourney?here:
 index<0||c.returnRoute?here:index===6?(c.completed.includes('valley-ridge-beacon')?'region-1':'valley'):index===5?(c.forestQuest?.road?.fragment?'valley':'gorge'):approach[index+1]?.[0];
 for(const [a,b,bends] of roads){
  const line=document.createElementNS('http://www.w3.org/2000/svg','polyline');
  line.setAttribute('points',[anchors[a].join(','),bends,anchors[b].join(',')].join(' '));
  if((a===here&&b===next)||(b===here&&a===next))line.classList.add('active');
  world.firstChild.append(line)
 }
 function pin(id,label,picture,info){
  const b=document.createElement('button');
  b.type='button';b.dataset.place=id;b.textContent=label;
  if(id===here)b.setAttribute('aria-current','location');
  if(next!==here&&id===next)b.dataset.next='yes';
  const [x,y]=anchors[id];b.style.left=x+'%';b.style.top=y+'%';
  b.onclick=()=>{
   world.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false');
   b.setAttribute('aria-pressed','true');
   side.style.backgroundImage='linear-gradient(transparent 12%,#071614eb 61%,#071614),url("'+picture+'")';
   side.firstChild.textContent=label;
   const advice=id==='gorge'&&roadState?
    (roadState.fragment?'The Guardian is free. The trail to Wildwood Valley is open.':
     c.completed.includes('m3')?'Open the Guardian chest to recover the first fragment.':
     roadState.completed?'The healing rite is ready. Cross the bridge and free the Guardian.':'Follow Mill Road to the Moonlit Archive for the healing rite.'):
    id==='valley'&&(c.completed.includes('valley-ridge-beacon')||roadState?.valleyDone?.includes('valley-ridge-beacon'))?'The ridge beacon shines. The pass to Frostpeak is open.':
    id==='valley'&&c.completed.includes('valley-mill-sluice')?'The river flows again. Relight the ridge beacon.':info;
   side.lastChild.textContent=(id===here?'You are here. ':id===next?'Next stop. ':'')+(id==='region-4'&&c.completed.includes('m19')?'The Sunforge lights the road home.':advice);
  };
  world.append(b)
 }
 for(const z of positions)pin(z.id,z.name,OutdoorGeography.asset(z.id)||SideGeography.asset(z.id),purposes[z.id]||arc[z.chapter].purpose);
 for(const [id,name,plan] of approach)pin(id,name,id==='valley'?'assets/wildwood-valley.webp':'assets/studio-'+(id==='gorge'?'forest':id)+'.webp',plan);
 HeartRoute.decorate(dialog);
 HeartLegends.voice(dialog,c);
 const current=world.querySelector('[aria-current]');
 if(!world.querySelector('[aria-pressed=true]'))current?.click();
 const legend=document.createElement('div');legend.className='atlas-key';
 legend.textContent='◆ '+current.textContent+(world.querySelector('[data-next]')?'   →   '+world.querySelector('[data-next]').textContent:'')+'     ·     ✓ Restored';
 world.append(legend)
}
const sheet=document.createElement('style');
sheet.textContent=`
dialog#raven-atlas{width:min(1200px,97vw);max-height:96vh;overflow:auto;padding:13px 18px;box-sizing:border-box}
#raven-atlas .heart-goal{float:right;background:#21453e;color:#ffe0a0;border:1px solid #97bca3;border-radius:8px;font:600 14px system-ui;padding:8px 13px;cursor:pointer}
 #raven-atlas .heart-goal:hover,#raven-atlas .heart-goal:focus-visible{outline:2px solid #ffe0a0}
 #raven-atlas .heart-chart{clear:both}
 @media(max-width:850px){#raven-atlas .heart-goal{float:none;display:block;margin:6px 0}}
 dialog#raven-atlas h2{font:23px Georgia;margin:3px 0 9px}
#raven-atlas p{margin:7px 0;font:14px/1.35 system-ui}
#raven-atlas .heart-chart{display:grid;grid-template-columns:minmax(0,3fr) minmax(210px,1fr);grid-template-rows:1fr auto;gap:8px}
.heart-world,.heart-chart aside{border:1px solid #b89b63;border-radius:10px;background-size:cover;background-position:center}
.heart-world{position:relative;background-image:url(assets/asterfall-world-atlas.webp);background-size:100% 100%;grid-row:span 2;height:clamp(315px,57vh,505px);box-shadow:inset 0 0 36px #15150591}
.heart-world svg{position:absolute;inset:0;width:100%;height:100%;fill:none;stroke:#ffdf94;stroke-width:.56;stroke-linejoin:round;stroke-dasharray:1 .45;filter:drop-shadow(0 1px 1px black)}
.heart-world .active{stroke:#71ffda;stroke-width:1.1;stroke-dasharray:none}
#raven-atlas .heart-world button{position:absolute;transform:translate(-50%,-50%);margin:0;padding:4px 6px;background:#091f20ee;border:1px solid #edc17d;border-radius:6px;font:600 clamp(11px,1.07vw,14px)/1.06 Georgia;color:#ffe5a8;min-width:0;max-width:14%;white-space:normal;box-shadow:0 2px 4px #181205aa}
#raven-atlas .heart-world button[aria-current]{color:#1c2218;background:#ffe0a2}
#raven-atlas .heart-world button[aria-current]::before{content:'◆ '}
#raven-atlas .heart-world button[data-next]{border:2px solid #75ffdd;color:#a6ffe4}
#raven-atlas .heart-world button[data-restored=yes]:not([aria-current])::before{content:'✓ ';color:#79dda5}
#raven-atlas .heart-world button:is(:focus-visible,:hover,[aria-pressed=true]){outline:2px solid white;outline-offset:1px;z-index:2}
.atlas-key{position:absolute;bottom:2%;left:2%;padding:5px 10px;white-space:pre;background:#081b20e6;color:#ffe1a4;border-radius:6px;font:600 13px Georgia}
.heart-chart aside{display:flex;flex-direction:column;justify-content:end;padding:12px;font:20px Georgia;color:#ffe5a8}
.heart-chart output{font:14px/1.35 system-ui;color:#ffedce}
#raven-atlas #heart-travel{margin:0;min-height:36px;font-size:14px}
#raven-atlas #heart-travel:enabled{background:#ffe0a2;color:#152821}
@media(max-height:650px){dialog#raven-atlas{padding:7px 14px}dialog#raven-atlas h2{font-size:19px}}
@media(max-width:900px){#raven-atlas .heart-chart{display:block;overflow:auto}.heart-world{min-width:700px}.heart-chart aside{min-height:130px}}
#game[data-scene=result] #result.heart-ending:not([hidden]){box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:start;gap:9px;max-width:none;width:100%;padding:clamp(18px,5vh,52px) 4% 35px;animation:none!important;opacity:1!important;inset:0;min-height:100vh;overflow:auto;background:linear-gradient(#0c1e24c9,#152021a3 275px,#071519f7 540px),var(--heart-land) center top/100% auto no-repeat,#071519}
.heart-world button[data-keepsake=hidden]::after{content:' \u2666';color:#ffcd64}
#game[data-scene=result]:has(.heart-ending) #progress{visibility:hidden}
#result.heart-ending #reward{margin:0 auto;line-height:1.2}
#result.heart-ending #result-eyebrow{color:#ffe4a8}
#result.heart-ending #item-reward-art{margin:5px auto}
@media(max-height:700px){
 #game[data-scene=result] #result.heart-ending:not([hidden]){gap:5px;padding:25px 3% 10px}
 #result.heart-ending #victory-party{max-height:88px}
 #result.heart-ending #result-copy{font-size:16px}
}
.heart-world button[aria-current][data-keepsake=hidden]::after{color:#754010}
#result.heart-ending #result-title{font:clamp(32px,4vw,54px)/1.1 Georgia;margin:0;color:#ffe2a0}
#result.heart-ending #victory-party{height:clamp(88px,18vh,145px);margin:0}
#result.heart-ending #result-copy{max-width:620px;font:18px/1.35 Georgia;color:#fff3d4;margin:4px auto}
#result.heart-ending :is(#reward,#rune-forge,#forest-reward-upgrades){order:3;max-width:min(90%,860px)}
#result.heart-ending :is(#menu,#advance){margin:0}
`;document.head.append(sheet);

// Chapter-only journey. Keep region and relic in the existing Forest Quest save.
(()=>{
 const Q=ForestAdventure,$=id=>document.getElementById(id);
 let live,commit;

 const valley=!!window.RavenValley;
 const full=document.documentElement.hasAttribute('data-full-quest');
 const approach=()=>full&&live&&Q.active(live)&&!Q.gorgeClear(live.campaign);
 const steps=[
  ['valley-timber-yard','Collect a board at the timber yard'],
  ['valley-mill-sluice','Repair the mill sluice'],
  ['valley-quarry-glass','Recover the beacon lens at the quarry'],
  ['valley-ridge-beacon','Relight the ridge beacon']
 ];
 const map=document.createElement('dialog'),open=document.createElement('button');
 map.id='raven-atlas';map.setAttribute('aria-labelledby','atlas-title');
 open.id='raven-route';open.hidden=true;document.body.append(open,map);
 // Keep the atlas in the active fullscreen subtree without changing the normal dialog layout.
 document.addEventListener('fullscreenchange',()=>{
  const host=document.fullscreenElement||document.body;
  if(map.open && !host.contains(map)){
    map.close();host.append(map);map.showModal();
  }else if(!map.open)host.append(map);
  host.append(open);
 });
 const style=document.createElement('style');
 style.textContent=`
 #raven-route{position:fixed;z-index:20;top:62px;left:50%;transform:translateX(-50%);font:600 15px Georgia;color:#ffe3a1;border:1px solid #c29a56;background:#132b28;padding:9px 18px;border-radius:20px}
 #raven-atlas{width:min(580px,92vw);max-height:88vh;overflow:auto;padding:24px;color:#f7e6bf;background:linear-gradient(145deg,#203b36,#0a1920);border:1px solid #bc9758;border-radius:16px;font:16px/1.45 system-ui;text-align:left}
 #raven-atlas::backdrop{background:#020c13a8}
 #raven-atlas h2{font:28px Georgia;margin:6px 0 12px}
 #raven-atlas small{color:#efc782;letter-spacing:2px}
 #raven-atlas img{width:86px;float:right;margin:4px}
 #raven-atlas button{margin:6px 5px 0 0}
 #raven-atlas .primary{background:#f5d28c;color:#162623}
 `;document.head.append(style);
 const road=()=>live?.campaign?.forestQuest?.road;
 const has=id=>live.campaign.completed.includes(id);
 const task=()=>steps.find(([id])=>!has(id));
 function sync(){
  open.hidden=(!road()&&!approach())||$('game').dataset.scene!=='world'||$('studio-trails').open||!!live.campaign.dungeon;
  if(!open.hidden)open.textContent='World map · '+(approach()?'Elderfall':valley?'Wildwood':!road().completed?'Mill Road':!has('m3')?'Forest Guardian':road().fragment?'Wildwood gate':'Guardian chest');
 }
 const nativeAtlas=JourneyGuide.openAtlas;
 JourneyGuide.openAtlas=function(){
  const s=this.state;
  if(!s||s.phase!=='world'||!s.campaign.heartJourney&&!s.campaign.forestQuest?.road&&!approach())return nativeAtlas.call(this);
  if(!s.campaign.heartJourney)return show();
  if(this.traveling)return;
  MouseNavigation.clear();
  const c=s.campaign;
  map.innerHTML='<small>THE EMERALD HEART / WORLD MAP</small><h2 id="atlas-title"></h2><section class="world-slot"></section><p></p><div><button>Explore here</button></div>';
  map.querySelector('h2').textContent=this.goalLine(c);
  map.querySelector('p').textContent=c.completed.includes('m19')?'The Sunforge burns. Explore for lost treasures.':this.arc[c.viewChapter].purpose+' Carry the Heart to the Sunforge.';
  map.querySelector('div button').onclick=()=>map.close();
  illustrateAtlas(map,7);map.showModal()
 };
 if(window.HeartCampaign){
  const reward=Q.result;
  Q.result=function(s,...args){
   const value=reward.call(this,s,...args);
   const victory=s.phase==='complete'&&s.campaign.completed.includes('m19');
   $('result').classList.toggle('heart-ending',victory);
   if(victory){
    $('progress').textContent='CHAPTER 5 / ASHEN HIGHLANDS';
    $('result-eyebrow').textContent='THE EMERALD HEART / JOURNEY COMPLETE';
    $('result-title').textContent='The Sunforge shines again';
    // Keep the illustrated equipment card and remove the duplicate drop list.
    const reward=$('reward'),card=reward.querySelector('#item-reward-art');
    if(card)reward.replaceChildren('Level '+s.level+'  /  '+s.gold+' gold',card);
    $('result-copy').textContent='The last beacon answers. Across the coast and over Frostpeak, the lights of Alderwick Mill flicker back to life.';
    $('result').style.setProperty('--heart-land','url("'+OutdoorGeography.asset('region-4')+'")');
    $('advance').textContent='Explore the restored world';
   }
   return value
  };
  return
 }
 const bind=MillRoad.bind;
 MillRoad.bind=function(s,save,...rest){
  commit=save;
  if(full&&s&&Q.gorgeClear(s.campaign)&&!s.campaign.completed.includes('m3')&&!s.campaign.forestQuest.road){
   s.campaign.forestQuest.road={area:'village',seen:[],done:[]};save();
  }
  const result=bind.call(this,s,save,...rest);
  const visit=s?.campaign.forestQuest.road?.visit;
  if(visit)queueMicrotask(()=>MillRoad.revisit(visit));
  else if(window.TrailStudy&&s?.phase==='world'&&s.campaign.forestQuest?.road?.onRoad&&!s.campaign.forestQuest.road.completed)queueMicrotask(()=>MillRoad.enterTrail());
  sync();return result
 };
 const world=Q.world;
 Q.world=function(s,...args){
  live=s;const result=world.call(this,s,...args);
  if(valley&&s.phase==='world'){
   $('world-title').textContent='Wildwood Valley';
   $('progress').textContent='WILDWOOD VALLEY · '+steps.filter(([id])=>has(id)).length+' / 4 TASKS';
   $('explore-tip').textContent=task()?.[1]||'Beacon lit. Open World map to cross to Frostpeak.';
  }
  sync();return result;
 };
 const result=Q.result;
 Q.result=function(s,...args){
  const value=result.call(this,s,...args);
  if(s.phase==='complete'&&s.campaign.forestQuest.road?.completed&&!valley){
   $('result-copy').textContent='The Guardian yields. A green light shines through the lid of a chest on the far bank.';
   $('advance').textContent='Return to the Guardian chest';
   const title=$('result').querySelector('h1,h2');if(title)title.textContent='The Guardian is free';
  }
  return value;
 };
 function persist(){
  commit();
  const saved=JSON.parse(localStorage.getItem(Q.slot));
  const r=saved?.campaign?.forestQuest?.road;
  if(!r||!!r.fragment!==!!road().fragment||r.region!==road().region)throw Error('Could not save this crossing. Check browser storage.');
 }
 function show(){
  const r=road();if((!r&&!approach())||live.phase!=='world')return;
  const done=has('m3'),next=task();
  const index=approach()?-1:valley?6:r.completed&&!$('studio-trails').open?5:['village','mountain','dungeon','ruins','interior'].indexOf(r.area);
  map.innerHTML='<small>THE EMERALD HEART &nbsp; / &nbsp; WORLD MAP</small><h2 id="atlas-title"></h2><section class="world-slot"></section><p></p><div></div>';
  const title=map.querySelector('h2'),copy=map.querySelector('p'),actions=map.querySelector('div');
  function action(label,fn){
   const b=document.createElement('button');b.textContent=label;b.className='primary';b.id='raven-next';if(/^(Walk to |Follow the trail|Resume Mill Road)/.test(label))b.dataset.walk='yes';
   b.onclick=()=>{try{fn()}catch(err){copy.textContent=err.message}};actions.append(b)
  }
  const travel=id=>{
   map.close();
   if(!Q.walkTo(id))$('explore-tip').textContent='Path unavailable. Try the world map again after the current action.';
  };
  if(live.campaign.returnRoute&&$('studio-trails').open){
   title.textContent='Search the old road';copy.textContent='Follow clues in your journal to find unclaimed treasure.';
   action('Back to the road',()=>map.close())
  }else if(live.campaign.returnRoute){
   title.textContent='Explore the Heartlands';
   copy.textContent='Seek hidden caches or select a visited place. Your expedition is waiting.';
   action('Resume expedition',()=>HeartRoute.travel('return'))
  }else if(approach()){
   const objective=!has('m0')?'Mossgate':!has('m1')?'Whispering Hollow':'the Ancient Crossing';
   title.textContent='Elderfall Gorge · '+(has('m1')?'Open ':'Clear ')+objective;
   copy.textContent='Restore the Emerald Heart and carry it to the Sunforge. Clear Gate, Hollow and Bridge in any order.';
   action('Walk to '+objective,()=>{
     map.close();
     if(window.ForestFastPlay?.fast(live))$('forest-next-stop').click();
     else $('forest-follow').click();
   });
  }else if(valley){
   title.textContent=next?next[1]:'The valley beacon shines';
   copy.textContent=next?(has('valley-mill-sluice')?'The river is moving again. Send word to the ridge watch.':'The miller’s brother is safe. Restore the river by replacing the broken sluice board.'):'The watch has opened the northern pass. Carry the Heart to Frostpeak and seek the Storm Key.';
   if(next){
    copy.textContent+=' Follow the trail to the marker.';
    action('Follow the trail',()=>travel(next[0]));
   }
   else if(r.fragment&&has('m3'))action('Cross to Frostpeak',()=>{
    if(task()||!valley||live.phase!=='world')return;
    persist();
    const source=localStorage.getItem(Q.slot),s=JSON.parse(source),c=s.campaign;
    c.forestQuest.road.valleyPosition=c.explorePosition;c.heartJourney={quest:c.forestQuest,completed:c.completed};
    c.heartJourney.quest.road.region='frostpeak';
    c.heartJourney.quest.road.valleyDone=c.completed.filter(id=>/^(valley|wildwood)-/.test(id));
    c.completed=c.completed.filter(id=>!/^(valley|wildwood)-/.test(id));
    delete s.adventure;delete c.forestQuest;
    for(const k of ['explorePosition','pendingJourney','resumeRoad','dungeon','nextChapter'])delete c[k];
    Object.assign(c,{location:'entry',viewChapter:1,battleNode:'m4',roadTrips:0});
    s.encounter=FOREST_NODES.find(n=>n.id==='m4').encounter;
    s.enemyHp=FOREST_ENCOUNTERS[s.encounter].hp;
    localStorage.setItem(Q.slot+'-ridge',source);
    localStorage.setItem(Q.slot,JSON.stringify(s));
    location.reload()
   });
  }else if(!r.completed){
   title.textContent='Find the healing rite';copy.textContent='Follow the trail from the mill to the archive, then return to the gorge.';
   action('Resume Mill Road',()=>{map.close();if(!$('studio-trails').open)$('mill-road').click()});
  }else if(!done){
   title.textContent='Face the Forest Guardian';
   copy.textContent='The miller’s brother made it home. The rite gave you a healing potion. Cross the bridge and free the Guardian from the broken Heart.';
   action('Walk to the Guardian',()=>travel('m3'));
  }else if(!r.fragment){
   title.textContent='The Guardian’s chest';copy.textContent='The corruption lifts from the forest. The Guardian left something for you.';
   const chest=new Image();chest.src='assets/map-painted-chest-closed.webp';chest.alt='Guardian chest';copy.before(chest);
   action('Open chest',()=>{r.fragment=true;persist();sync();show()});
  }else{
   title.textContent='Emerald Heart · First fragment';
   copy.textContent='The fragment reveals a trail to Wildwood Valley. Carry it downstream and repair the mill sluice.';
   const chest=new Image();chest.src='assets/map-painted-chest-open.webp';chest.alt='Opened chest';copy.before(chest);
   action('Travel to Wildwood',()=>{
    if(r.valleyDone)return HeartRoute.travel('valley');
    r.gorgePosition=live.campaign.explorePosition;r.region='valley';const c=live.campaign;c.location='entry';delete c.explorePosition;delete c.pendingJourney;
    persist();location.reload()
   });
  }
  if(valley&&r.fragment){
   const token=document.createElement('small');token.textContent='First Emerald Heart fragment recovered';actions.before(token);
  }
  const back=document.createElement('button');back.textContent='Explore here';back.onclick=()=>map.close();actions.append(back);
  illustrateAtlas(map,index);if(!map.open)map.showModal();
  back.focus({preventScroll:true});
 }
 window.openJourneyAtlas=open.onclick=show;
 let last='';
 const observe=()=>{
  sync();if(open.hidden)return;
  if(approach())return;
  if(road()?.visit)return;const key=valley?'valley':!road().completed?'road':has('m3')?'chest':'guardian';
  if(key===last)return;last=key;
  if(key==='chest'&&window.TrailStudy&&!road().fragment){
   road().fragment=true;persist();sync();
   window.TrailStudy.notify('Emerald fragment found! Wildwood is open.');
  }
  if(key!=='road'&&!document.querySelector('dialog[open]')){if(window.TrailStudy)TrailStudy.refresh();else show()}
 };
 new MutationObserver(observe).observe($('game'),{attributes:true,attributeFilter:['data-scene']});
 new MutationObserver(observe).observe($('studio-trails'),{attributes:true,attributeFilter:['open']});
 if(valley){
  const banner=[...document.body.children].find(n=>n.tagName==='P'&&n.textContent.includes('progress saved separately'));
  if(banner)banner.hidden=true;
 }
})();