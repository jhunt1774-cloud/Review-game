// The painted object, its caption and its walkable approach must agree.
// Run only against local builds in the isolated roadmap-browser profile.
'use strict';
const run=require('./roadmap-browser.cjs');
run(async({page,origin,assert,main,shot})=>{
 const trips=[
  ['rootbound','crypt',0,41.5,28.25,'Follow the riverbank trail'],
  ['amber-hollow','amber-hollow',0,92.83,60.75,'Follow the bees'],
  ['frostmine','frostmine',1,18.83,23.75,'Explore the ice cave'],
  ['clockwork-garden','clockwork-garden',2,8.83,43.25,'Follow the garden path'],
  ['lantern-grotto','lantern-grotto',3,95.83,36.25,'Follow the shore lights']
 ];
 for(const width of [1280,1366]){
  const p=await page(width,{reducedMotion:width===1280?'reduce':'no-preference'});
  await p.goto(origin+'/index.html');await p.click('#heart-journey');await p.waitForSelector('#trail-walk');
  const base=await p.evaluate(()=>GameProgress.exportData().data);
  async function stage([id,stem,chapter,x,y]){
   await p.evaluate(({s,main,id,chapter,x,y})=>{
    const c=s.campaign,places=['village','mountain','dungeon','ruins','interior'];
    c.forestQuest.road={area:'interior',done:places.flatMap(k=>[k+':well',k+':guard']),seen:places,onRoad:false,
     briefed:true,charm:true,completed:true,fragment:true,region:'frostpeak',
     valleyDone:['valley-timber-yard','valley-mill-sluice','valley-quarry-glass','valley-ridge-beacon']};
    c.heartJourney={quest:c.forestQuest,completed:['m0','m1','m2','m3']};
    delete c.forestQuest;delete s.adventure;
    const steps=JourneyGuide.arc.flatMap(a=>a.steps);
    const completed=steps.slice(0,steps.indexOf(id)).flatMap(k=>RequiredStory.stops.find(n=>n.id===k)?.goals||[k]);
    // By the time we retrace the Forest Path, the opening gorge,
    // Wildwood and first mountain encounter are already behind us.
    if(!chapter)for(const key of ['m2','crypt-sentinel','m3','m4'])if(!completed.includes(key))completed.push(key);
    // The first trip passes the camp and the den before any optional
    // encounters. Test the other doors with their nearby guards cleared.
    if(id!=='rootbound')completed.push('ranger-den');
    if(id!=='rootbound')completed.push('ruins');
    if(chapter>=1)completed.push('frostcrest-discovery-den');
    if(chapter>=2)completed.push('loot-city-cache');
    if(chapter>=3)completed.push('reef');
    const prev=chapter?completed.filter(a=>/^m\d+$/.test(a)).at(-1):'m4';
    Object.assign(s,{phase:'world',encounter:Number(prev.slice(1)),xp:600,gold:200,enemyHp:0});
    Object.assign(c,{battleNode:prev,location:prev,viewChapter:chapter,completed,explorePosition:{x,y,chapter},
     hearthLife:{friend:'fox',starts:{fox:0}},roadTrips:8,mineRescue:chapter>1?'safe':undefined});
    c.roaming={version:1,patrols:Object.fromEntries(RoamingWorld.specs.filter(n=>n.chapter===chapter)
     .map(n=>[n.id,{graceUntil:Date.now()+20000}]))};
    localStorage.setItem(main,JSON.stringify(s))
   },{s:base,main,id,chapter,x,y});
   await p.reload();
   await p.waitForSelector('#game[data-scene="world"]');
   await p.waitForFunction(stem=>JourneyGuide.target(JourneyGuide.state.campaign)?.id===stem+'-entrance',stem);
   await settled()
  }
  async function settled(){
   await p.waitForFunction(()=>!JourneyGuide.traveling&&!MouseNavigation.path.length&&!document.querySelector('dialog[open]'));
   await p.waitForTimeout(620)
  }
  async function clickArt(id,dy){
   const at=await p.evaluate(({id,dy})=>{
    const n=FOREST_NODES.find(n=>n.id===id);
    const box=document.querySelector('#forest-map').getBoundingClientRect();
    return {x:box.x+n.x*box.width/100,y:box.y+n.y*box.height/100-dy}
   },{id,dy});
   assert(at.x>1&&at.x<width-1&&at.y>60,id+' should be in view');
   await p.mouse.move(at.x,at.y);
   assert.equal(await p.locator('#forest-map').evaluate(el=>el.style.cursor),'pointer',id+' hover');
   await p.mouse.click(at.x,at.y)
  }
  // The camp and the den should never capture a directed journey.
  await stage(['rootbound','crypt',0,30,94]);
  await require('./roadmap-explore.cjs')(p,'crypt-entrance');
  await p.waitForFunction(()=>JourneyGuide.state.campaign.dungeon?.id==='rootbound',null,{timeout:34500});
  await settled();
  assert(!await p.evaluate(()=>JourneyGuide.state.campaign.completed.includes('ranger-den')));
  await clickArt('crypt-exit',26);
  await p.waitForFunction(()=>!JourneyGuide.state.campaign.dungeon,null,{timeout:17000});
  await settled();
  assert.equal(await p.evaluate(()=>JourneyGuide.state.phase),'world');
  console.log(width,'passed camp and the den, returned on safe ground');
  // A bridge is still a through road. Only the short branch up to the
  // cliff should lead to the optional guard, even with its treasure hidden.
  await stage(['lantern-grotto','lantern-grotto',3,77.16666666666667,21.75]);
  const crossing=await p.evaluate(()=>{
   const n=FOREST_NODES.find(n=>n.id==='tideglass-discovery-cave');
   const map=document.querySelector('#forest-map').getBoundingClientRect();
   const to={x:59.5,y:18.25},path=MouseNavigation.route(3,JourneyGuide.state.campaign.explorePosition,to,true);
   return {x:map.x+to.x*map.width/100,y:map.y+to.y*map.height/100,
    onFoot:ForestWorld.walkable(n)&&AuthoredFloors.terrain('region-3',n)===3,
    crossing:!!path?.length,water:ForestWorld.walkable({x:69.5,y:14.75})}
  });
  assert(crossing.onFoot&&crossing.crossing&&!crossing.water);
  assert(crossing.x>0&&crossing.x<width&&crossing.y>55);
  await p.mouse.click(crossing.x,crossing.y);
  await p.waitForFunction(()=>JourneyGuide.state.campaign.explorePosition.x<60.8,null,{timeout:9900});
  await settled();
  assert.equal(await p.evaluate(()=>JourneyGuide.state.phase),'world');
  await shot(p,'cross-past-sea-cave');
  assert((await p.innerText('#study-trail')).indexOf('Explore the sea cave')<0);
  await clickArt('tideglass-discovery-cave',53);
  await p.waitForFunction(()=>JourneyGuide.state.phase==='battle',null,{timeout:9900});
  assert.equal(await p.evaluate(()=>JourneyGuide.state.campaign.battleNode),'tideglass-discovery-cave');
  console.log(width,'crossed the upper bridge freely, then investigated the guarded sea cave');
  for(const trip of trips){
   const [id,stem,chapter,,,action]=trip;
   await stage(trip);
   const ui=await p.innerText('#study-trail');
   console.log(width,id,ui.replace(/\s+/g,' '));
   assert.doesNotMatch(ui,/\benter\b/i);
   const mission={rootbound:'Renew the Keeper’s oath','amber-hollow':'Restore water to the hives',frostmine:'Find the missing expedition','clockwork-garden':'Restore the city machinery','lantern-grotto':'Restore the tide clock'};
   assert.equal(await p.innerText('#trail-heading'),mission[id]);
   assert.equal(await p.getAttribute('#trail-walk','title'),'Ask for a clue');
   assert(!(await p.innerText('#trail-heading')).includes(action),'No route as the objective');
   await shot(p,'look-'+id);
   await clickArt(stem+'-entrance',38);
   await p.waitForFunction(id=>JourneyGuide.state.campaign.dungeon?.id===id,id,{timeout:14500});
   await settled();await shot(p,'inside-'+id);
   await clickArt(stem+'-exit',26);
   await p.waitForFunction(()=>!JourneyGuide.state.campaign.dungeon,null,{timeout:15500});
   await settled();
   assert.equal(await p.evaluate(()=>JourneyGuide.state.campaign.viewChapter),chapter);
   console.log(width,id,'walked there and back');
  }
  await p.locator('#study-trail').getByRole('button',{name:/^More\b/}).click();
  await p.locator('#study-tools').getByText('Village & pets',{exact:true}).click();
  await p.waitForSelector('#hearthvale[open]');await p.waitForTimeout(400);await shot(p,'square');
  await p.getByRole('button',{name:'Sanctuary',exact:true}).click();
  await p.waitForFunction(()=>{const a=[...document.querySelectorAll('.life-strip img')];return a.length===7&&a.every(n=>n.naturalWidth>0)});
  const strip=p.locator('.life-strip'),pane=p.locator('.life-pane');
  assert.equal(await strip.locator('button').count(),7);
  const action=name=>pane.getByRole('button',{name,exact:true}).click();
  await shot(p,'sanctuary');
  await pane.getByLabel('Companion name').fill('Bramble');
  await action('Rename');await action('Rest at home');
  assert.equal(await p.evaluate(()=>GameProgress.exportData().data.campaign.hearthLife.friend),null);
  await action('Join my party');
  await p.click('#hv-back');await p.click('#hv-exit');await p.reload();
  await p.waitForSelector('#trail-walk');
  const saved=await p.evaluate(()=>GameProgress.exportData().data.campaign.hearthLife);
  assert.equal(saved.friend,'fox');assert.equal(saved.names.fox,'Bramble');
  console.log(width,'all seven portraits, rename, rest, join and reload passed');
  await p.close()
 }
});
