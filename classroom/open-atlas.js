(() => {
  const url=new URL(location.href);
  if(url.searchParams.get('atlas')!=='1')return;
  url.searchParams.delete('atlas');
  history.replaceState(null,'',url);
  const start=()=>{
    const route=document.getElementById('raven-route');
    if(!route)return;
    const watch=new MutationObserver(check);
    function check(){
      if(document.querySelector('dialog[open]'))return;
      if(route.hidden){
        if(window.JourneyGuide?.state?.campaign?.heartJourney && JourneyGuide.state.phase==='world' && !JourneyGuide.state.campaign.dungeon){
          watch.disconnect();JourneyGuide.openAtlas();
        }
        return;
      }
      watch.disconnect();
      route.click();
    }
    watch.observe(route,{attributes:true,attributeFilter:['hidden']});
    setTimeout(()=>watch.disconnect(),8000);
    check();
  };
  window.addEventListener('load',start,{once:true});
})();

// Compact student controls. Use the original action handlers and save slot.
(()=>{
 if(!document.documentElement.hasAttribute('data-full-quest'))return;
 const $=id=>document.getElementById(id),game=$('game'),doc=document.documentElement;
 const quick=()=>!$('study-classic').checked;
 const settings=document.createElement('label');
 settings.innerHTML='<input id="study-classic" type="checkbox"> Choose attacks manually';
 const battleOptions=$('battle-options');
 if(battleOptions){settings.className='audio-check';battleOptions.append(settings)}
 else $('audio-settings').querySelector('summary').after(settings);
 try{$('study-classic').checked=localStorage.getItem('asterfall.manual')==='yes'}catch{}
 const meter=document.createElement('div');meter.id='study-xp';game.append(meter);
 const bar=document.createElement('nav');bar.id='study-trail';bar.setAttribute('aria-label','Adventure shortcuts');
 const style=document.createElement('style');
 style.textContent=`
 #study-trail,#study-xp{display:none}
 html[data-study]:not(:has(dialog[open])) #game[data-scene=world] #study-xp{display:flex;align-items:center;gap:10px;position:absolute;z-index:12;left:4%;bottom:3%;color:#ffe7a3;background:#102824ed;padding:9px 14px;border-radius:12px;font:700 14px system-ui;pointer-events:none}
 #study-xp progress{width:min(130px,12vw);height:10px;accent-color:#7ee3ba}
 html[data-study] #game[data-scene=world] #mill-road{display:none!important}
 html[data-study] #game #study-trail button{cursor:pointer}
 @media(max-width:720px){html[data-study] #game #study-xp{font-size:11px;left:1%;padding:4px}#study-xp progress{display:none}}
 html[data-study] :is(#game[data-scene=world],#studio-trails.journey) #study-trail{display:flex;gap:5px;width:max-content;position:absolute;z-index:70;top:56px;left:50%;transform:translateX(-50%);max-width:96%;padding:5px;background:#0c2227ec;border:1px solid #ae9157;border-radius:14px;box-shadow:0 4px 12px #0005;align-items:center}
 #study-trail button{min-height:38px;border:1px solid #65887b;background:#184139;color:#fff1c5;font:700 15px system-ui;border-radius:9px;padding:6px 14px;white-space:nowrap}
 #study-trail button[data-go]{background:#ffdf94;color:#27210f;border-color:#fff2c5}
 #study-trail button:is(:hover,:focus-visible){outline:3px solid white}
 #study-trail button:disabled{opacity:.62}
 #study-trail small{color:#f5ecce;font:700 14px system-ui;white-space:nowrap;padding:0 6px}
 html[data-study] #game #progress,html[data-study] #game #forest-battle-goal,html[data-study] #game #vault-practice,
 html[data-study] #game[data-scene=world][data-forest-fast=true] #explore-tip,html[data-study] #game[data-scene=world] #forest-location-map,
 html[data-study] :is(#open-map-party,#relic-open,#village-open,#raven-route){display:none!important}
 html[data-study] #game[data-scene=world] #study-trail:empty,html[data-study]:has(dialog[open]) #study-trail{display:none!important}
 html[data-study] #game[data-scene=world]:has(#audio-settings[open]) #study-trail{visibility:hidden}
 @media(max-width:800px){#study-trail button{padding:4px 7px;font-size:13px}#study-trail small{display:none}}
 `;
 document.head.append(style);game.append(bar);
 const button=(name,fn,go=false)=>{const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=fn;if(go)b.dataset.go='';bar.append(b);return b};
 const map=()=>{if($('studio-trails')?.open)return window.openJourneyAtlas();if($('raven-route')&&!$('raven-route').hidden)$('raven-route').click();else JourneyGuide.openAtlas()};
 const onward=()=>{map();if($('raven-atlas')?.open)$('raven-next')?.click()};
 ﻿  const portal=document.createElement('button');portal.type='button';portal.id='trail-cross';portal.hidden=true;
 game.append(portal);
 const heading=document.createElement('small');heading.id='trail-heading';
 heading.setAttribute('role','status');const sheet=document.createElement('style');sheet.textContent=`
 html[data-study] #world #discovery-notice{top:auto!important;bottom:106px!important;left:50%!important;right:auto!important;transform:translateX(-50%)!important;max-width:min(420px,70vw)}
 html[data-study] #study-trail button[hidden]{display:none!important}
 html[data-study] #game #world-controls #explore-pad{grid-column:2!important;grid-row:1}
 html[data-study] #game #world-controls .map-toolbar{grid-column:3!important;grid-row:1}
 html[data-study] #studio-trails.journey[open]{grid-template-rows:0 minmax(0,1fr) 0!important}
 html[data-study] #studio-trails.journey canvas{grid-area:2/1;min-height:0;mask-image:none}
 html[data-study] #studio-trails.journey > div[role=status]{display:none}
 html[data-study] #game[data-scene=world] #study-trail{top:12px}
 html[data-study] #raven-atlas #raven-next[data-walk]{display:none!important}
 #trail-cross[hidden],#trail-tip[hidden]{display:none!important}
 #study-trail #trail-tip{position:absolute;left:50%;top:calc(100% + 7px);transform:translateX(-50%);width:min(390px,85vw);text-align:left;white-space:normal;border:1px solid #d4b577;border-radius:12px;padding:14px 16px;background:#0d2927fa;box-shadow:0 10px 22px #071b1a4d}
 #study-trail #trail-tip p{color:#ffeabe;font:600 16px/1.36 system-ui;margin:0}
 #study-trail #trail-tip small{display:block;white-space:normal;font:500 13px/1.4 system-ui;color:#bedbce;margin:9px 0 0;padding:0}
 html[data-study] #game[data-scene=world] #study-trail{overflow:visible}
 html[data-study] #study-trail #trail-heading{display:block;white-space:normal;line-height:1.22;max-width:min(355px,32vw);text-align:left}
 html[data-study] #study-trail #trail-walk[aria-expanded=true]{background:#2c544a;color:#ffe7b0}
 html[data-study] :is(#studio-trails:has(section:not([hidden])),#game:has(#guild-roads[open])) #trail-tip{display:none}
 html[data-study] :is(#story-direction,#story-target-pin,#story-road-sign,#open-world-atlas,#world-control-copy,#open-quest-board,#world-changes,.chapter-navigation,#forest-location-map,#road-beacon,#road-guide,#vault-action,#trail-stop,#forest-follow,#forest-trail-board,#travel-offer){display:none!important}
 html[data-study] #world .map-toolbar #crypt-interact[data-proximity]{display:none!important}
 html[data-study] #studio-trails.journey :is(.trail-title,#road-beacon,#road-guide,#trail-gate,#vault-action){display:none!important}
 html[data-study] #studio-trails.journey #study-trail:not([hidden]){display:flex!important;top:12px}
 html[data-study] #studio-trails.journey:has(section:not([hidden])) #study-trail{display:none!important}
 html[data-study] #study-trail small#trail-heading{display:block;overflow:hidden;text-overflow:ellipsis;max-width:46vw}
 html[data-study] #game #study-trail{top:12px}
 #study-trail #trail-near{color:#fff0bc;background:#233c32;border-color:#bb9a62;max-width:25vw;overflow:hidden;text-overflow:ellipsis}
 #trail-cross{position:absolute;left:50%;bottom:17%;transform:translateX(-50%);z-index:40;color:#19281f;background:#ffdf94;font:bold 15px system-ui;padding:10px 18px;border-radius:10px}
 #game:not([data-scene=world]) #trail-cross,html:has(dialog[open]) #trail-cross{display:none!important}
 html[data-study] #game #world-controls{grid-template-columns:minmax(0,1fr) auto minmax(150px,26vw)!important}
 @media(max-width:940px){html[data-study] #game #study-trail{top:52px}}
 `;document.head.append(sheet);

 const walk=document.createElement('button');
 walk.id='trail-walk';walk.type='button';walk.hidden=true;
 sheet.textContent+=`
 #study-trail #trail-walk[hidden]{display:none!important}
 #study-trail #trail-walk{min-width:72px}
 #study-trail #trail-walk[data-moving=true]{background:#803d2a;color:#fff4db;border-color:#ebb78a}
 html[data-study] #game[data-scene=world] #study-trail{top:9px}
 @media(max-width:1150px){html[data-study] #game[data-scene=world] #study-trail{top:49px}}
 @media(max-width:650px){html[data-study] #study-trail small#trail-heading{max-width:30vw}}
 `;
 let origin=null,roadControl=null,directedPath=null;
 function direct(path,target){
  directedPath=target?.id?{path,id:target.id}:null
 }
 function directedTarget(){
  return directedPath?.path===MouseNavigation.path?directedPath.id:null
 }
 // The objective explains the problem. A clue is a separate observation,
 // opened by the player. Neither control can select a destination.
 const tasks={
  m0:['Defeat the Mossgate sentry','Someone in the clearing is standing guard. Select a foe or approach on foot.'],
  m1:['Free Whispering Hollow','Watch the gaps between the trees. Thornfang guards a quieter stretch of trail.'],
  m2:['Reopen the crossing','The courier cannot get the mail past an armored guard.'],
  m3:['Free the Forest Guardian','The healing rite loosened the thorns that sealed the grove.'],
  'mill-crossing':['Recover the healing rite','The miller’s brother left for the archive. Look for a traveler’s sign to Alderwick.'],
  'guardian-chest':['Claim the Heart fragment','There’s a green glow coming through a lid in the Guardian’s clearing.'],
  'wildwood-trail':['Reach Wildwood Valley','Merchants mark a through road with a wooden sign.'],
  'valley-timber-yard':['Find timber for the sluice','The millers keep a supply of cut wood for repairs.'],
  'valley-mill-sluice':['Restore the water flow','Where could a missing plank let the water escape?'],
  'valley-quarry-glass':['Recover a beacon lens','Stonecutters polish clear quartz until it catches the sun.'],
  'valley-ridge-beacon':['Relight the beacon','A signal needs a clear view over the valley.'],
  'ridge-trail':['Reach Frostpeak Pass','Look for a trail used by the ridge watch.'],
  'crypt-entrance':['Renew the Keeper’s oath','The sanctuary builders set their stonework into living roots.'],
  'crypt-runes':['Wake the three lights','Look for ancient writing on stone.'],
  'crypt-guardian':['Free the sanctuary','Only the Keeper’s guardian stands between you and the oath.'],
  'amber-hollow-entrance':['Restore water to the hives','Busy bees gather where the forest flowers bloom.'],
  'amber-hollow-puzzle':['Release the water','The hive keepers use a wooden mechanism to control the stream.'],
  'amber-hollow-boss':['Defeat the Amberwood Keeper','Listen for the keeper guarding the heart of the hollow.'],
  'frostmine-entrance':['Find the missing expedition','Miners leave a lamp burning when someone is still underground.'],
  'frostmine-brace':['Secure the mine roof','Which timber is carrying more weight than it can bear?'],
  'frostmine-rescue':['Find the stranded miners','The crew left their tools behind when the roof began to give way.'],
  'frostmine-lock':['Restore the prism','Look for a mark that catches the light underground.'],
  'frostmine-overseer':['Defeat the Colossus','The Colossus holds the inner works.'],
  'clockwork-garden-entrance':['Restore the city machinery','The conservators once grew living gears in their gardens.'],
  'clockwork-garden-puzzle':['Restart the engine','The workshops used a central drive to turn the machinery.'],
  'clockwork-garden-boss':['Defeat the Glasswarden','With the gears turning again, the warden can be challenged.'],
  'lantern-grotto-entrance':['Restore the tide clock','Sailors keep sheltered lights burning even in daylight.'],
  'lantern-grotto-puzzle':['Set the tide clock','Look for a device made to count the changing tides.'],
  'lantern-grotto-boss':['Defeat the Tidewarden','The Tidewarden is guarding the harbor signal.'],
  m4:['Clear Frostpeak Ascent','A bandit has been taking supplies from passing climbers.'],
  m5:['Defeat the frost wolf','The cold has driven the wolf to shelter in the hollow.'],
  m6:['Defeat the Stone Warden','The watch once kept a tower on the ridge.'],
  m7:['Win the Storm Key','The drake makes its home high above the valley.'],
  m8:['Break the siege of Asterfall','The city guard needs help against a knight in thorn armor.'],
  m9:['Recover the lost book','A specter haunts the place where the city kept its oldest writing.'],
  m10:['Recover the Living Ember','A sentinel guards the last spark of the old causeway.'],
  m11:['Relight Asterfall’s Beacon','Nightroot feeds on the light that once guided the city.'],
  m12:['Clear the Wreckshore','A marauder has been raiding the wrecks.'],
  m13:['Recover the Tideglass lantern','A pale specter stole the keeper’s light.'],
  m14:['Win passage to the lighthouse','The Coral Sentinel guards the cliffs.'],
  m15:['Rekindle the coastal light','The Leviathan has claimed the old lantern.'],
  m16:['Secure Cinder Meadow','A great horned beast blocks the travelers.'],
  m17:['Break the Obsidian Watch','The huntress keeps watch over passing caravans.'],
  m18:['Defeat the Ashguard','A towering guard protects the ruins of the old bell.'],
  m19:['Awaken the Sunforge','The Sovereign holds the last of the rebuilding fire.']
 };
 function objective(c,t){
  if(!t)return [c.returnRoute?'Rediscover the old roads':'Free exploration','Explore the paths you passed or open the map to revisit a region.'];
  if(t.kind==='dungeon-exit')return [c.mineRescue==='following'?'Escort the miners home':'Return to the surface','You can retrace the way you came in.'];
  if(t.kind==='region-link')return [t.id==='story-retrace'?'Restore the forest wards':'Reach '+JOURNEY_CHAPTERS[t.to].name,
   t.id==='story-retrace'?'The Keeper’s oath and the hive waters protect the pass.':t.to===4?'The lighthouse beam brings an old ferry back to shore.':'Travelers mark the edge of each region with a sign or light.'];
  return tasks[t.id]||[t.task||t.name,'Take a closer look at the people and landmarks around you.']
 }
 const tip=document.createElement('div');tip.id='trail-tip';tip.hidden=true;
 tip.setAttribute('aria-label','Trail clue');tip.setAttribute('role','region');tip.setAttribute('aria-live','polite');
 const clueText=document.createElement('p'),tipHelp=document.createElement('small');
 tipHelp.textContent='Click the scenery to investigate, or use the arrow keys or WASD to explore.';
 tip.append(clueText,tipHelp);
 walk.setAttribute('aria-controls',tip.id);
 function dismiss(){
  if(tip.hidden)return;
  tip.hidden=true;walk.setAttribute('aria-expanded','false')
 }
 function controls(moving,title,clue){
  if(heading.textContent!==title){dismiss();heading.textContent=title}
  if(clueText.textContent!==clue){dismiss();clueText.textContent=clue}
  if(walk.dataset.moving===String(moving))return;
  dismiss();walk.hidden=false;walk.dataset.moving=String(moving);
  walk.textContent=moving?'■ Stop':'Clue';
  walk.title=moving?'Stop walking':'Ask for a clue';
  walk.setAttribute('aria-label',walk.title);
  if(moving){walk.removeAttribute('aria-expanded');walk.setAttribute('aria-keyshortcuts','Escape')}
  else{walk.setAttribute('aria-expanded','false');walk.removeAttribute('aria-keyshortcuts')}
 }
 const nearby=document.createElement('button');nearby.id='trail-near';nearby.type='button';nearby.hidden=true;
 nearby.onclick=()=>{
  if($('studio-trails')?.open){if(!nearby.hidden)roadControl?.use();return}
  if(!nearby.hidden&&nearby.targetNode===focus&&origin&&closeEnough(origin,focus,5))walkTo(focus)
 };
 walk.onclick=()=>{
  if(walk.dataset.moving==='true'){
   if($('studio-trails')?.open)roadControl?.stop();
   else MouseNavigation.clear();
   return
  }
  if(!tip.hidden){dismiss();return}
  tip.hidden=false;walk.setAttribute('aria-expanded','true')
 };
 document.addEventListener('pointerdown',e=>{if(!walk.contains(e.target)&&!tip.contains(e.target))dismiss()},true);
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!tip.hidden){e.stopImmediatePropagation();e.preventDefault();dismiss();walk.focus({preventScroll:true});return}
  if(!e.metaKey&&!e.ctrlKey&&!e.altKey&&/^(?:arrow(up|down|left|right)|[wasd])$/i.test(e.key))dismiss()
 },true);
 function walkTo(t){
  const c=routing?.campaign;
  if(!c||!origin||!t||JourneyGuide.state?.campaign!==c)return;
  if(GameExploration.visitAtFeet(t))return;
  if(isDoor(t)){
   if(t.exitLabel&&Math.hypot((origin.x-t.x)*1.5,origin.y-t.y)<=1.45){cross(t);return}
   armed.add(t.id)
  }
  const path=MouseNavigation.route(c.viewChapter,origin,t,!RegionGates.open(c.viewChapter,c.completed));
  if(!path?.length){notify('No open path. Check the map for another way.');return}
  // The grid route begins at the middle of the occupied tile. On
  // resuming, skip that point only when the next edge is also legal.
  if(path.length>1&&window.ForestWorld?.active(c.viewChapter)){
   const a=ForestWorld.cell(origin),b=ForestWorld.cell(path[0]);
   const gates=RegionGates.open(c.viewChapter,c.completed)?[]:[RegionGates.gate(c.viewChapter)];
   if(a.x===b.x&&a.y===b.y&&ForestWorld.stepClear(origin,path[1],gates))path.shift()
  }
  ForestAdventure.optionalFocus=null;
  JourneyGuide.routeCache=null;
  direct(path,t);
  MouseNavigation.path=path;
 };

 // Escape cancels a walk chosen on the painting. Keyboard exploration
 // uses the same nearby interactions as a click on the artwork.
 document.addEventListener('keydown',event=>{
  if(event.defaultPrevented||event.repeat||event.ctrlKey||event.metaKey||event.altKey||
    game.dataset.scene!=='world'||!walk.getClientRects().length||
    document.querySelector('dialog[open]:not(#studio-trails),#audio-settings[open],#study-tools')||
    event.target.closest?.('input,select,textarea,summary,[contenteditable]'))return;
  if(walk.dataset.moving==='true'&&event.key==='Escape'){
   event.preventDefault();event.stopImmediatePropagation();walk.click();return
  }
  if(event.key.toLowerCase()!=='e'||$('studio-trails')?.open)return;
  const local=!portal.hidden?portal:!nearby.hidden?nearby:null;
  if(local){event.preventDefault();event.stopImmediatePropagation();local.click()}
 },true);
 function partyBoxes({camera,size}){
  const out=[],depth=window.WildwoodBoard,raised=depth?.raised?.();
  for(const a of window.MapWalkers?.renderers||[]){
   const p=a.position;
   if(!p||a.opacity===0)continue;
   const y=raised?depth.projectY(p.x,p.y):p.y;
   out.push({x:p.x*size.width/100-camera.x,y:y*size.height/100-camera.y,size:window.ExplorationLayout?.heroSize||64})
  }
  return out
 }
 const names={m0:'Mossgate',m1:'Whispering Hollow',m2:'Ancient Crossing',m3:'Forest Guardian','valley-timber-yard':'Timber yard','valley-mill-sluice':'Mill sluice','valley-quarry-glass':'Quarry lens','valley-ridge-beacon':'Ridge beacon'};
 const gates={m0:'Gate',m1:'Hollow',m2:'Bridge',m3:'Heart'};
 function closeEnough(p,n,r){return !!(p&&n&&Math.hypot((p.x-n.x)*1.5,p.y-n.y)<=r)}
 function goal(c){
  const r=c.forestQuest?.road;
  if(c.heartJourney)return JourneyGuide.target(c);
  if(c.returnRoute)return null;
  const node=id=>FOREST_NODES.find(n=>n.id===id);
  if(window.RavenValley){
   const id=Object.keys(names).find(k=>k.startsWith('valley-')&&!c.completed.includes(k));
   return id?node(id):{id:'ridge-trail',x:84.5,y:14.5,exitLabel:'Cross to Frostpeak Pass'}
  }
  if(!ForestAdventure.gorgeClear(c))return node(ForestAdventure.next(c));
  if(!r?.completed)return {id:'mill-crossing',name:'Alderwick Mill',...MillRoad.landing,exitLabel:'Mill Road · Alderwick Mill'};
  if(!c.completed.includes('m3'))return node('m3');
  if(!r.fragment)return {...node('m3'),id:'guardian-chest',name:'Guardian’s chest',exitLabel:'Open chest'};
  return {id:'wildwood-trail',x:1502/15.36,y:397/10.24,exitLabel:'Travel to Wildwood Valley'}
 }
 function cross(target){
  if(target.id==='guardian-chest'){ForestAdventure.claimHeart?.();return}
  if(target.id==='mill-crossing'){window.MillRoad.enterTrail();return}
  if(target.kind==='region-link'){
   const picker=$('chapter-picker');picker.value=String(target.to);picker.dispatchEvent(new Event('change'));return
  }
  ForestAdventure.crossTrail?.(target.id)
 }
 // Draw the threshold in terrain space, before the party is composited.
 const isDoor=n=>n&&(['dungeon','dungeon-exit','region-link'].includes(n.kind)||n.exitLabel&&n.exitLabel!=='Open chest');
 const chest=new Image();chest.src='assets/map-painted-chest-closed.webp';
 let landscape=null,openedAt=0;
 let doors=[],lastPlace='',armed=new Set();
 // Label the place the party can actually reach. Only a roadside fork
 // needs a sign. Arches, cave mouths and steps are already in the painting.
 const routes={
  'mill-crossing':['Mill Road','Follow Mill Road',-32,-82,'sign'],
  'wildwood-trail':['Wildwood Valley','Take the woodland path',-72,-54,'sign'],
  'ridge-trail':['Frostpeak Pass','Climb past the beacon',46,-54,'sign'],
  'story-road-0':['Frostpeak Pass','Follow the mountain trail',0,-69,'sign'],
  'story-road-1':['Asterfall Beacon','Cross the snowy pass',-176,-23,'pass'],
  'story-road-2':['Sunken Coast','Follow the beacon lights',-4,-60,'light'],
  'story-road-3':['Ferry to the Highlands','Board the ferry',0,-102,'boat'],
  'story-retrace':['Forest Path','Follow the return trail',0,-60,'sign'],
  'crypt-entrance':['Rootbound Sanctuary',null,0,-161,'arch'],
  'amber-hollow-entrance':['Amber Hollow',null,-22,-158,'arch'],
  'frostmine-entrance':['Lost Expedition Works',null,8,-142,'mine'],
  'clockwork-garden-entrance':['Clockwork Conservatory',null,0,-128,'arch'],
  'lantern-grotto-entrance':['Lantern Haven',null,-19,-221,'shore'],
  'crypt-exit':['Forest Path',null,0,-42,'steps'],
  'amber-hollow-exit':['Forest Path',null,-14,-178,'arch'],
  'frostmine-exit':['Frostpeak Pass',null,0,-105,'arch'],
  'clockwork-garden-exit':['Asterfall Beacon',null,0,-215,'arch'],
  'lantern-grotto-exit':['Sunken Coast',null,-8,-151,'arch']
 };
 const investigations={
  'forest-ranger':'Help Rowan','forest-spirit':'Listen at the spring','forest-supplies':'Check the supplies',
  'valley-apple-harvest':'Gather the apples','valley-cider-press':'Work the cider press',
  'valley-timber-yard':'Check the timber yard','valley-mill-sluice':'Repair the sluice',
  'valley-quarry-glass':'Find the quarry lens','valley-ridge-beacon':'Light the beacon',
  'crypt-runes':'Read the altar runes','amber-hollow-puzzle':'Inspect the sluice',
  'amber-hollow-support':'Visit the ranger’s shelter','frostmine-brace':'Brace the cracked beam',
  'frostmine-rescue':'Help the trapped miners','frostmine-lock':'Inspect the prism lock',
  'frostmine-forge':'Check the forge','clockwork-garden-puzzle':'Inspect the engine',
  'clockwork-garden-support':'Check the repair station','lantern-grotto-puzzle':'Read the tide clock',
  'lantern-grotto-support':'Speak to the quartermaster','search-hollow':'Search the hollow oak',
  'search-bench':'Look under the bench','restore-footpath':'Clear the footpath',
  'ranger-hollow':'Check the satchel','ranger-shelter':'Search the shelter','ranger-shrine':'Inspect the roots',
  'frostcrest-discovery-camp':'Search the survey camp','frostcrest-discovery-winch':'Inspect the winch',
  'frostcrest-discovery-cairn':'Study the cairn','archive-discovery-books':'Browse the bookstall',
  'archive-discovery-astrolabe':'Examine the astrolabe','archive-discovery-relay':'Study the relay',
  'tideglass-discovery-boat':'Search the rowboat','tideglass-discovery-shelter':'Check the sailcloth',
  'tideglass-discovery-shrine':'Inspect the tide shrine','sunforge-discovery-cart':'Search the cart',
  'sunforge-discovery-smith':'Find the smith','sunforge-discovery-shrine':'Examine the sun shrine',
  ruins:'Search the overgrown ruins',vault:'Inspect the vault door',reef:'Examine the tide pool',
  'highlands-quarry':'Check the quarry cart',
  'ranger-den':'Investigate the den',mine:'Check the mine tracks','highlands-foundry':'Investigate the foundry',
  'frostcrest-discovery-den':'Search the survey hut','archive-discovery-door':'Investigate the archive door',
  'tideglass-discovery-cave':'Explore the sea cave','sunforge-discovery-furnace':'Examine the old furnace',
  'world-caravan':'Inspect the old cart','world-expedition':'Check the empty camp',
  'world-archive':'Check the closed archive','world-dock':'Inspect the landing',
  'crypt-shelves':'Search the shelves','crypt-relief':'Study the carving','crypt-urn':'Inspect the urn',
  'crypt-rubble':'Search the lost pack','crypt-hidden-latch':'Pull the brass latch',
  'crypt-winch':'Work the winch','crypt-echo':'Listen to the echo',
  'valley-wagon-delivery':'Meet the orchard crew',
  'wildwood-herbalist-cache':'Check the medicine case','wildwood-watch-cache':'Look in the satchel',
  'wildwood-meadow-cache':'Check the remedy case','wildwood-mill-cache':'Check the tool crate',
  'wildwood-ruin-cache':'Open the strongbox','wildwood-overlook-cache':'Look in the cargo crate',
  'wildwood-river-cache':'Inspect the survey kit','wildwood-tailrace-cache':'Search the muddy bank',
  'loot-axe':'Read the axe rune','loot-shield':'Read the stone oath','loot-bow':'Look for the quiver',
  'loot-moon':'Search the moonwell',shrine:'Visit the shrine',spring2:'Rest at the spring',
  spring3:'Rest at the fountain',spring4:'Rest at the spring',spring5:'Rest at the spring',
  'loot-frost-lore':'Look for the journal','loot-crystal-cache':'Check the supplies',
  'loot-beacon-lore':'Search the records','loot-city-cache':'Inspect the strongbox',
  'loot-coast-lore':'Look for the chart','loot-coast-cache':'Check the tide chest'
 };
 const services={
  'world-caravan':'Trade with the caravan','world-expedition':'Visit the expedition',
  'world-archive':'Visit the archive','world-dock':'Ask for passage'
 };
 function rebuilt(n,c){
  if(n.kind!=='world-service'||!c)return;
  const site=window.WorldConsequences?.byId.get(n.id);
  return site&&WorldConsequences.restored(c,site)?site:null
 }
 function routeAction(d,c){
  if(d.guild||d.riverlight)return d.name;
  if(!investigations[d.id]&&(d.autoLoot||['loot','treasure','roam-cache','trail-find','dungeon-cache'].includes(d.kind)))return /chest|cache/i.test(d.name)?'Inspect the chest':'Look closer';
  if(d.id==='frostmine-brace'&&c?.activeRoster?.[1]==='nessa')return 'Check the beam with Nessa';
  if(rebuilt(d,c))return services[d.id];
  if(d.id==='valley-cider-press'&&!c?.completed.includes('valley-apple-harvest'))return 'Inspect the cider press';
  if(d.id==='valley-mill-sluice'&&!c?.completed.includes('valley-timber-yard'))return 'Examine the sluice';
  if(d.id==='valley-ridge-beacon'&&!c?.completed.includes('valley-quarry-glass'))return 'Inspect the unlit beacon';
  return routes[d.id]?.[1]||investigations[d.id]||DungeonRules.trailAction(d,c)
 }
 // The bridge and the steps sit directly under the existing walkable strip.
 // Use painting coordinates so the deck stays fixed at every camera size.
 function snowCrossing(ctx,screen,view){
  const k=view.size.width/2367;
  const at=(u,v)=>screen(u/23.67,v/15.78);
  const foot=at(478,354),bridge=at(568,422),steps=at(737,532);
  if(foot.x<-410*k||bridge.y<-135*k||foot.y>view.height+160*k)return;
  TrailArt.sprite(ctx,'stones',foot.x,foot.y,92*k,77*k);
  TrailArt.shadow(ctx,steps.x+57*k,steps.y-5*k,47*k);
  TrailArt.shadow(ctx,bridge.x-89*k,bridge.y-5*k,23*k);
  TrailArt.sprite(ctx,'stairs',steps.x,steps.y,210*k,188*k);
  TrailArt.sprite(ctx,'span',bridge.x,bridge.y,224*k,79*k);
  window.Riverlight?.garland(ctx,landscape,3,bridge.x-105*k,bridge.y-29*k,210*k,40*k)
 }
 const hits=[],notes=[];
 // Place text above the tree silhouettes. Keep it clear of the party,
 // and keep its tap target on the same moving picture as the landmark.
 function labels(ctx,view){
  if(!notes.length)return;
  const avoid=partyBoxes(view).map(p=>({x:p.x-21,y:p.y-p.size*.96,w:42,h:p.size+3}));
  const bounds={left:5,right:view.width-5,top:61,bottom:view.height-7,avoid};
  for(const {node,a,text,tone,x,y} of notes){
   const box=TrailArt.caption(ctx,text,tone,x,y,bounds);
   mark(node,box,a);
   avoid.push(box)
  }
  notes.length=0
 }
 function replaces(n){
  if(!window.TrailArt||!landscape)return false;
  if(window.RavenValley&&!landscape.dungeon&&gates[n.id])return true;
  return !!props[n.id]||isDoor(n)
 }
 function mark(node,box,a){
  hits.push({node,x:box.x-a.x,y:box.y-a.y,w:box.w,h:box.h})
 }
 // The opening encounters use the same lettering and pointer rules as the
 // later trails. A cleared encounter leaves its name, without a false action.
 const challenges={m0:'Face the sentry',m1:'Face the hollow guard',m2:'Face the bridge guard',m3:'Face the Guardian'};
 function encounterMark(g,info,at,n){
  const view=ForestRenderer.cameraFrame;
  if(!view||!window.TrailArt)return false;
  if(!info){
   if(n.kind!=='battle'||gates[n.id]||routing?.target?.id!==n.id)return false;
   if(!GameExploration.canVisit(n)||at.x<0||at.y<20||at.x>view.width||at.y>view.height+15)return true;
   if(closeEnough(origin,n,5))notes.push({node:n,a:at,text:n.name,tone:'road',x:at.x,y:at.y-99});
   mark(n,{x:at.x-28,y:at.y-75,w:56,h:83},at);
   return true
  }
  if(window.RavenValley&&gates[n.id])return true;
  if(n.id===find?.id||n.id==='m2'&&window.GuildRoads?.place(landscape)?.guild==='mail')return true;
  const done=info.state==='cleared',ready=!done&&info.state!=='locked'&&GameExploration.canVisit(n);
  const title=ready?(challenges[n.id]||investigations[n.id]||'Visit camp'):
   done?'✓ '+(names[n.id]||n.name):n.id==='m3'?'Thorns block the path':'';
  if(ready)mark(n,{x:at.x-28,y:at.y-60,w:56,h:67},at);
  if(!closeEnough(origin,n,5)||!title||at.x<0||at.y<0||at.x>view.width||at.y>view.height-14)return true;
  const bounds={left:5,right:view.width-5,top:59,bottom:view.height-4};
  const visible=HeartTracks.clearness(at,66,13,0,25,10);
  if(visible<.05)return true;
  g.save();g.globalAlpha*=visible*(done?.8:1);
  const caption=TrailArt.caption(g,title,done?'back':!ready?'locked':challenges[n.id]?'road':'search',at.x,at.y+26,bounds);
  g.restore();
  if(ready&&visible>.5){
   mark(n,caption,at)
  }
  return true
 }
 let find=null,focus=null;
 // The shore and the ice cave are part of the painting. Only add portable
 // objects or small landmarks where the painting doesn't already have one.
 // Each foot lies beside the reachable inspection point, never in its way.
 const props={
  'forest-ranger':['rowan',0,2,62,true],
  'search-hollow':['oak',-43,18,78],
  'search-bench':['bench',24,5,64],
  'restore-footpath':['thorns',-12,6,77,true],
  'ranger-hollow':['pack',34,-11,41,true],
  'ranger-shelter':['shelter',22,0,78],
  'ranger-shrine':['shrine',-21,0,68],
  'world-caravan':['wagon',38,-22,82],
  'world-expedition':['supplies',-26,5,44],
  'world-archive':['books',-36,0,79],
  'world-dock':['jetty',-42,110,98],
  'frostcrest-discovery-camp':['tent',-32,10,70],
  'frostmine-brace':['support',28,1,70,true],
  'clockwork-garden-support':['workshop',33,4,68],
  'archive-discovery-relay':['relay',-29,3,68],
  'tideglass-discovery-boat':['skiff',-6,33,89],
  ruins:['ruins',-49,-3,94],reef:['pool',-55,1,87],'highlands-quarry':['cart',-42,-7,85],
  'ranger-den':['den',-43,-3,95],
  mine:['drift',24,-15,135],
  'highlands-foundry':['smithy',-18,-37,116],
  'sunforge-discovery-shrine':['sun',-25,6,62]
 };
 let places=[],areaKey='';
 function indexPlaces(place,c){
  const key=place+'/'+FOREST_NODES.length;
  if(key===areaKey)return;
  areaKey=key;
  places=FOREST_NODES.filter(n=>n.chapter===c.viewChapter&&(investigations[n.id]||
   n.autoLoot||['loot','treasure','roam-cache','trail-find','dungeon-cache','side-event','mine-event','puzzle','shrine','spring','search-scenery','world-service','crypt-search'].includes(n.kind))&&(
   c.dungeon?n.dungeon===c.dungeon.id:!n.dungeon))
 }
 // Local services use their existing rebuilt illustrations after a
 // contract is turned in. Their saved delivery and shop rules stay intact.
 const paintedSites={
  'tideglass-discovery-cave':[54,96,35],'archive-discovery-door':[44,100,22],
  'sunforge-discovery-furnace':[50,101,29],'frostcrest-discovery-den':[63,80,-27],
  'tideglass-discovery-shrine':[49,105],
  // Approach the vault from the street. The door is beyond its steps.
  vault:[48,95,0,64,-34]
 };
 function guardAt(n,at,view){
  const shift=paintedSites[n.id]?.[2];
  return shift?{x:at.x+shift*view.size.width/2367,y:at.y+4}:at
 }
 function paintStops(ctx,screen,view,c,objects){
  const k=view.size.width/2367,art=TrailArt;
  for(const n of places){
   const prop=props[n.id],painting=paintedSites[n.id];
   if(!(prop||painting)||!DungeonRules.visible(n))continue;
   if(n.kind==='battle'&&GameExploration.canVisit(n)){
    const a=screen(n.x,n.y),guard=guardAt(n,a,view);
    mark(n,{x:guard.x-30,y:guard.y-68,w:60,h:76},a)
   }
   if(painting){
    if(!c.completed.includes(n.id)&&GameExploration.canVisit(n)){
     const a=screen(n.x,n.y),[radius,height,,dx=0,dy=0]=painting;
     const x=a.x+dx*k,y=a.y+dy*k;
     if(x>=-radius&&x<=view.width+radius&&y>=0&&y-height<=view.height){
      mark(n,{x:x-radius*k,y:y-height*k,w:radius*k*2,h:height*k+6},a);
      if(find?.id!==n.id&&closeEnough(origin,n,6))art.gleam(ctx,x+radius*k*.39,y-21*k,9)
     }
    }
    continue
   }
   const [id,dx,dy,w,consumed]=prop;
   const done=c.completed.includes(n.id)||n.id==='forest-ranger'&&c.forestQuest?.ranger;
   if(done&&consumed)continue;
   const restored=rebuilt(n,c);
   const a=screen(n.x,n.y),x=a.x+dx*k,y=a.y+dy*k,size=(restored?116:w)*k;
   if(x<-size||x>view.width+size||y<0||y>view.height+size)continue;
   if(!done&&!GameExploration.canVisit(n))continue;
   objects.push({y,draw(){
    if(restored){
     const im=ForestRenderer.image('assets/world-restored-'+restored.key+'.webp');
     if(im.naturalWidth){ForestArt.fit(ctx,im,x,y,size,size);return}
    }
    if(id!=='jetty')art.shadow(ctx,x,y-size*(id==='wagon'?.117:.069),size*.31);
    art.sprite(ctx,id,x,y,size,id==='jetty'?size*.71:size)
   }});
   if(!done)mark(n,{x:x-size*.44,y:y-size*.88,w:size*.88,h:size*.92},a)
  }
  if(!find)return;
  const a=screen(find.x,find.y);
  const [,height,,sx=0,sy=1]=paintedSites[find.id]||[];
  const [,dx=sx,dy=sy,w=height||46]=props[find.id]||[];
  const x=a.x+dx*k,y=a.y+dy*k,h=(rebuilt(find,c)?102:w)*k;
  if(x<10||x>view.width-10||y<50||y>view.height+12)return;
  art.gleam(ctx,x+h*.22,y-h*.53,13);
  notes.push({node:find,a,text:routeAction(find,c),tone:'search',x,y:y-h-14});
  mark(find,{x:a.x-27,y:a.y-47,w:54,h:57},a)
 }
 function showPlaces(ctx,screen,view,c,objects){
  const art=window.TrailArt;if(!art||!c)return;
  const {width,height}=view,k=view.size.width/2367;
  for(const d of doors){
   const a=screen(d.x,d.y),dock=d.kind==='region-link'&&d.to===4;
   const marker=dock?screen(5.75,65):d.id==='story-road-1'?screen(54.8,10.2):d.id==='story-road-2'?screen(73.5,20.5):screen(d.x,d.y);
   const [place,,dx,dy,kind]=routes[d.id]||[d.name,d.task,0,-59,'sign'];
   const {x,y}=marker;
   if(x< -18||x>width+18||y<12||y>height+65)continue;
   const back=d.kind==='dungeon-exit'||d.id==='story-retrace';
   const left=back||d.id==='story-road-0';
   if(kind==='mine'){
    const lamp=screen(18.8,18.6);
    art.shadow(ctx,lamp.x,lamp.y,12*k);
    art.sprite(ctx,'light',lamp.x,lamp.y,43*k);
    art.gleam(ctx,lamp.x,lamp.y-34*k,12*k);
    mark(d,{x:lamp.x-16*k,y:lamp.y-45*k,w:36*k,h:51*k},a);
    const stones=screen(20.4,22.2);
    mark(d,{x:stones.x-35*k,y:stones.y-43*k,w:67*k,h:47*k},a)
   }else if(kind==='boat'){
    const arrival=window.RoadHome?.ferry(c)??1;
    const bx=x-10*k-145*k*(1-arrival),by=y+9*k-21*k*(1-arrival);
    const deck=screen(7.6,70);
    art.sprite(ctx,'jetty',deck.x,deck.y,99*k,79*k);
    art.sprite(ctx,'boat',bx,by,98*k*(.68+.32*arrival));
    mark(d,{x:deck.x-48*k,y:deck.y-73*k,w:95*k,h:75*k},a);
    mark(d,{x:bx-45*k,y:by-83*k,w:90*k,h:90*k},a)
   }else if(kind==='light'||kind==='sign'||kind==='shore'){
    const sign=kind==='sign',size=sign?61:43;
    const shift=d.id==='mill-crossing'?-37:d.id==='wildwood-trail'?-32:d.id==='ridge-trail'?31:kind==='shore'?28:0;
    art.shadow(ctx,x+shift,y,size*.22);
    art.sprite(ctx,sign?'sign':'light',x+shift,y,size,size,left);
    if(!sign)art.gleam(ctx,x+shift,y-size*.77,10);
    mark(d,{x:x+shift-20,y:y-size,w:40,h:size+4},a)
   }else{
    // Reflected light on the threshold leaves the opening and stairs clear.
    art.gleam(ctx,x-19,y-5,9);art.gleam(ctx,x+19,y-5,9)
   }
   if(kind==='pass'){
    // Both the mouth of the painted arch and the approach are usable.
    mark(d,{x:a.x-35,y:a.y-48,w:76,h:60},a)
   }
   const text=d.id==='story-retrace'?d.task:back?'Back to '+(window.RavenValley&&d.id==='crypt-exit'?'Wildwood Valley':place):place;
   if(closeEnough(origin,d,7))notes.push({node:d,a,text,tone:back?'back':'road',x:x+dx,y:y+dy});
   const rise=kind==='arch'?112:kind==='mine'||kind==='pass'?92:dock?85:54;
   const radius=dock?56:kind==='arch'||kind==='mine'?54:40;
   mark(d,{x:x-radius,y:y-rise,w:2*radius,h:rise+14},a)
  }
  window.Riverlight?.paint(ctx,screen,view,c,objects,origin,mark,notes);
  paintStops(ctx,screen,view,c,objects);
  const branch=window.GuildRoads?.place(c);
  if(branch){
   const a=screen(branch.x,branch.y),mail=branch.guild==='mail';
   const x=a.x+(mail?22*k:0),y=a.y+(mail?37*k:0);
   if(x>=-30&&x<=width+30&&y>=15&&y<height+24){
    if(mail){
     art.shadow(ctx,x,y,18*k);
     GuildRoads.icon(ctx,0,x,y,50*k);
     if(closeEnough(origin,branch,5))art.gleam(ctx,x+7*k,y-29*k,10*k)
    }else if(closeEnough(origin,branch,5))art.gleam(ctx,x-19*k,y-14*k,10*k);
    const radius=(mail?30:53)*k,h=(mail?54:97)*k;
    mark(branch,{x:x-radius,y:y-h,w:radius*2,h:h+12},a);
    if(closeEnough(origin,branch,5))notes.push({node:branch,a,text:branch.name,tone:mail?'search':'road',x,y:y+(mail?19:-110*k)})
   }
  }
 }
 function paintedTarget(q,frame){
  if(!frame)return;
  for(let i=hits.length-1;i>=0;i--){
   const h=hits[i];
   const x=(q.x-h.node.x)*frame.size.width/100;
   const terrain=window.WildwoodBoard;
   const dy=terrain?.raised?.()?terrain.projectY(q.x,q.y)-terrain.projectY(h.node.x,h.node.y):q.y-h.node.y;
   const y=dy*frame.size.height/100;
   if(TrailArt.inside(h,x,y))return h.node
  }
 }
 // Show one nearby discovery. Searches are not stops along a directed walk
 // to somewhere else, and claimed rewards never become prompts again.
 function findNearby(s,p,t){
  const c=s.campaign,aim=directedTarget();
  indexPlaces(lastPlace,c);
  let best=5,nearest=null;
  if(!aim||!MouseNavigation.path.length||places.some(n=>n.id===aim)){
   for(const n of places){
    if(aim&&MouseNavigation.path.length&&aim!==n.id)continue;
    const d=Math.hypot((p.x-n.x)*1.5,p.y-n.y);
    if(d>best||!investigations[n.id]&&d>3||c.completed.includes(n.id)||!DungeonRules.visible(n)||!GameExploration.canVisit(n))continue;
    if(!ForestWorld.stepClear(p,n,RegionGates.open(c.viewChapter,c.completed)?[]:[RegionGates.gate(c.viewChapter)]))continue;
    nearest=n;best=d
   }
  }
  find=nearest;
  const branch=window.GuildRoads?.place(c);
  // Don't offer to retrace a trip just as the party comes out of the exit.
  // Its label remains available if the player deliberately wants to go back.
  const closest=doors.find(d=>(t?.id===d.id||armed.has(d.id)&&c.location!==d.id)&&Math.hypot((p.x-d.x)*1.5,p.y-d.y)<8);
  focus=closest&&t?.id===closest.id?closest:find||closest||null;
  if(branch&&(!aim||!MouseNavigation.path.length)&&closeEnough(p,branch,5))focus=branch;
  if(!focus&&!MouseNavigation.path.length)focus=window.Riverlight?.nearby(c,p)
 }
 window.WorldDoors={
  paint(ctx,screen,view,objects){
   if(!window.TrailArt)return;
   hits.length=notes.length=0;
   const c=landscape,r=c?.forestQuest?.road;
   if(c&&!c.dungeon&&OpenPaintedMaps.layout?.id==='region-1')snowCrossing(ctx,screen,view);
   if(c&&OpenPaintedMaps.layout?.elderfall&&c.completed.includes('m2')){
    const at=screen(1410/15.36,407/10.24);
    const amount=!r?.completed?1:!openedAt?0:Math.max(0,1-(performance.now()-openedAt)/1500);
    if(amount){
     // Thorn roots in the eastern defile part once the rite is complete.
     ctx.save();ctx.globalAlpha*=amount;
     TrailArt.shadow(ctx,at.x,at.y+11,45);
     TrailArt.sprite(ctx,'thorns',at.x,at.y+16,120,103);
     ctx.restore()
    }
    if(c.completed.includes('m3')&&!r?.fragment&&chest.naturalWidth){
     const b=screen(1461/15.36,408/10.24);ctx.drawImage(chest,b.x-30,b.y-69,60,50);
     const target=routing?.target;
     if(target?.id==='guardian-chest')mark(target,{x:b.x-36,y:b.y-72,w:72,h:72},screen(target.x,target.y))
    }
   }
   showPlaces(ctx,screen,view,c,objects)
  },
  encounterMark,guardAt,labels,replaces,hover:paintedTarget,
  guardsPlace:n=>n.optional&&n.kind==='battle'&&!!investigations[n.id],hasCaption:n=>n.id===find?.id||isDoor(n),
  pick(q,frame){
   const d=paintedTarget(q,frame);
   if(d&&isDoor(d))armed.add(d.id);
   return d||q
  },
  step(q,offer,interactNearby){
   if(document.querySelector('dialog[open]'))return false;
   const aimed=directedTarget();
   if(aimed?.startsWith('light-')&&window.Riverlight?.arrive(landscape,aimed,q)){
    directedPath=null;return true
   }
   const branch=window.GuildRoads?.place(landscape);
   if(branch&&directedPath?.id===branch.id&&directedPath.path===MouseNavigation.path&&GuildRoads.approach(branch,q)){
    directedPath=null;return true
   }
   if(directedPath?.id==='guardian-chest'&&directedPath.path===MouseNavigation.path&&
      routing?.target?.id==='guardian-chest'&&closeEnough(q,routing.target,1.5)){
    directedPath=null;MouseNavigation.clear();cross(routing.target);return true
   }
   if(!aimed&&MouseNavigation.path.length)return false;
   for(const d of doors){
    if(aimed&&d.id!==aimed)continue;
    const dist=Math.hypot((d.x-q.x)*1.5,d.y-q.y);
    if(dist>3.6)armed.add(d.id);
    if(!armed.has(d.id)||dist>1.45)continue;
    if(d.exitLabel){MouseNavigation.clear();cross(d)}
    else if(offer&&offer.id===d.id)interactNearby();
    else continue;
    armed.delete(d.id);return true
   }
   return false
  }
 };
 function indexWorld(c,p,t){
  landscape=c;
  const place=[c.viewChapter,c.dungeon?.id,!!window.RavenValley].join('/');
  if(lastPlace!==place){armed.clear();hits.length=0;find=focus=null;lastPlace=place}
  doors=FOREST_NODES.filter(n=>n.chapter===c.viewChapter&&['dungeon','dungeon-exit'].includes(n.kind)&&DungeonRules.visible(n)&&DungeonRules.allowed(c,n));
  if(isDoor(t)){doors=doors.filter(d=>d.id!==t.id);doors.push(t)}
  for(const d of doors)if(Math.hypot((p.x-d.x)*1.5,p.y-d.y)>3.6)armed.add(d.id);
 }
 const bridgeHints=new WeakMap();
 let last='',routing=null;
 function worldGuide(s,p,frame){
  const c=s.campaign;
  if($('studio-trails')?.open||game.dataset.scene!=='world')return;
  origin=p;
  const signature=[c.viewChapter,c.dungeon?.id,c.completed.length,c.forestQuest?.road?.completed,c.forestQuest?.road?.fragment,c.mineRescue,c.returnRoute?.resume?.viewChapter].join('/');
  if(last!==signature||routing?.campaign!==c){
   last=signature;
   const target=goal(c),[task,clue]=objective(c,target);
   routing={campaign:c,target,task,clue};JourneyGuide.routeCache=null
  }
  const t=routing.target;
  const stop=!c.heartJourney&&!window.RavenValley&&!c.dungeon&&c.forestQuest&&
    (t?.id==='m2'?'courier':t?.id==='mill-crossing'&&!c.forestQuest.road?.briefed?'mill':'');
  if(stop!==bridgeHints.get(c)){
   bridgeHints.set(c,stop);
   if(stop==='courier')notify('A guard has blocked the mail. Help the courier get across.');
   if(stop==='mill')notify(window.GuildRoads?.place(c)?.guild==='mail'?
    'The courier’s strap has snapped. A bag of letters is missing.':
    'Thorns bar the way. The miller’s brother went to find a healing rite.')
  }
  indexWorld(c,p,t);
  findNearby(s,p,t);
  const moving=MouseNavigation.path.length>0;
  controls(moving,routing.task,routing.clue);
  const offer=!!(t?.id==='guardian-chest'&&closeEnough(p,t,3.2)&&!moving);
  portal.hidden=!offer;
  if(offer&&portal.targetNode!==t){portal.targetNode=t;portal.textContent='Open chest · E';portal.onclick=()=>cross(t)}
  const extra=!offer&&!!focus&&!moving&&!JourneyGuide.traveling&&closeEnough(p,focus,5);
  nearby.hidden=!extra;
  if(extra){
   const label=routeAction(focus,c)||'Investigate';
   if(nearby.textContent!==label)nearby.textContent=label;
   nearby.targetNode=focus;
   if(nearby.title!==focus.name&&focus.name)nearby.title=focus.name
  }
 }
 const original=JourneyGuide.update;
 JourneyGuide.update=function(s,p,frame){
  this.state=s;
  if(!s?.campaign||!frame)return original.call(this,s,p,frame);
  worldGuide(s,p,frame)
 };
 function yardAction(road){
  const here=window.MillRoad?.yardReady?.()&&road?.nearYard&&!road.moving;
  if(here){
   if($('trail-yard'))return;
   const b=button('Visit the yard',()=>{if(roadControl?.nearYard)MillRoad.yard()});b.id='trail-yard';walk.after(b)
  }else $('trail-yard')?.remove()
 }
 function roadGuide(panel,text,clue,road){
  roadControl=road;
  if(bar.parentNode!==panel){panel.append(bar);refresh()}
  controls(road.moving,text,clue);
  yardAction(road);
  const label=!road.moving&&road.action;
  nearby.hidden=!label;
  if(label&&nearby.textContent!==label){nearby.textContent=label;nearby.title=label}
 }
 function leaveRoad(){
  if(landscape?.forestQuest?.road?.completed&&!landscape.completed.includes('m3')){
   openedAt=MotionPreference.reduced()?0:performance.now();notify('Healing potion brewed · The thorns have parted.')
  }roadControl=null;
  game.append(bar);last='';refresh()
 }


 function refresh(){
  if(window.TrailStudy)TrailStudy.destination=null;doc.toggleAttribute('data-study',true);last='';
  if(game.dataset.scene!=='world')return;
  const s=window.HearthvaleActions?.current()||ForestFastPlay.state;if(!s?.campaign)return;
  const c=s.campaign,r=c.forestQuest?.road;
  dismiss();bar.replaceChildren();
  const fill=document.createElement('progress');fill.max=120;fill.value=Math.max(0,Math.min(120,s.xp-120*(s.level-1)));fill.setAttribute('aria-label','Level progress');
  meter.replaceChildren('Lv. '+s.level,fill,s.xp+' XP · '+s.gold+' gold');
  const studio=$('studio-trails')?.open;
  bar.append(heading);
  if(!studio||roadControl)bar.append(walk);
  // A restored mill can already be idle when the load handler rebuilds the bar.
  if(studio&&roadControl)yardAction(roadControl);
  bar.append(nearby);
  bar.append(tip);
  if(c.returnRoute&&!studio)button('Resume',onward);
  button('Map',map);
  button('More ▾',()=>{
   if($('study-tools')){$('study-tools').remove();return}
   const group=document.createElement('div');group.id='study-tools';group.style.cssText='position:absolute;top:105%;right:0;background:#10282a;padding:6px;display:grid;gap:4px;border-radius:10px';
   bar.append(group);
   const choices=studio?[['raven-book','Journal'],['road-sound',$('road-sound').textContent],['trail-return','Back to gorge']]:[['village-open','Village & pets'],['open-map-party','Party & gear'],['relic-open','Field guide'],['open-quest-board','Quests'],['world-changes','Changes']];
   if(!studio&&window.GuildRoads?.available(s)){
    group.append(button('Guildhall',()=>{group.remove();GuildRoads.hall()}))
   }
   if(!studio&&window.Riverlight?.journalReady(s)){
    group.append(button('Riverlight',()=>{group.remove();Riverlight.journal()}))
   }
   if(studio&&s.lesson&&!s.lesson.independentStudy&&s.practiceReportRows?.length){
    group.append(button('Download my results',()=>{group.remove();TeacherReports.download()}))
   }
   for(const [id,name] of choices){
    if(!$(id)||$(id).hidden)continue;
    group.append(button(name,()=>{group.remove();$(id).click()}))
   }
  })
 }
 function notify(text){
  $('trail-message')?.remove();
  const n=document.createElement('aside');n.id='trail-message';n.setAttribute('role','status');n.textContent=text;
  n.style.cssText='position:absolute;bottom:106px;max-width:65vw;text-align:center;left:50%;transform:translateX(-50%);background:#122d2b;color:#ffe3a2;font:700 16px system-ui;border:1px solid #d4ad65;border-radius:12px;padding:10px 18px;pointer-events:none;z-index:55';
  ($('studio-trails')?.open?$('studio-trails'):$('world')).append(n);setTimeout(()=>n.remove(),text.length>70?7000:3400)
 }
 window.TrailStudy={currentTask:c=>objective(c,goal(c))[0],routeAction,quick,partyBoxes,refresh,notify,roadGuide,leaveRoad,direct,directedTarget,walkTo};
 $('study-classic').onchange=()=>{try{localStorage.setItem('asterfall.manual',quick()?'no':'yes')}catch{}refresh()};
 new MutationObserver(refresh).observe(game,{attributes:true,attributeFilter:['data-scene']});
 addEventListener('load',()=>setTimeout(refresh,100));refresh()
})();
