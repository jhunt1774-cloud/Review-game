// Check manual exploration and deliberate detours on the campaign maps.
// Use a fresh, isolated save for each route so this works without recordings.
'use strict';
const run=require('./roadmap-browser.cjs');
run(async({page,origin,assert,main})=>{
 const legs=[
  {goal:'m7',from:'m6',at:[51.393,40.411],pickup:'trail-find-1-1'},
  {goal:'m8',from:'entry',at:[71.5,95.25]},
  {goal:'m9',from:'m8',at:[53.42,80.63],pickup:'loot-city-cache'},
  {goal:'m10',from:'clockwork-garden-entrance',at:[8.833,43.25],pickup:'roam-cache-2-0'},
  {goal:'m11',from:'m10',at:[56.45,82.17],skip:'vault'},
  {goal:'m12',from:'entry',at:[17,9],pickup:'spring4',skip:'reef'},
  {goal:'m12',from:'entry',at:[94.13,32.48],choose:'Examine the tide pool',battle:'reef'},
  {goal:'m18',from:'m17',at:[84.83,19.49],skip:'sunforge-discovery-furnace'},
  {goal:'m19',from:'m18',at:[37.874,44.19],skip:'highlands-quarry'}
 ];
 for(const width of [1280,1366]){
  const p=await page(width,{reducedMotion:width===1280?'reduce':'no-preference'});
  await p.goto(origin+'/index.html');await p.click('#heart-journey');await p.waitForSelector('#trail-walk');
  const base=await p.evaluate(()=>GameProgress.exportData().data);
  for(const leg of legs){
   await p.evaluate(({s,leg,main})=>{
    const c=s.campaign,idx=Number(leg.goal.slice(1)),chapter=Math.floor(idx/4);
    const steps=JourneyGuide.arc.flatMap(a=>a.steps);
    const places=['village','mountain','dungeon','ruins','interior'];
    c.forestQuest.road={area:'interior',done:places.flatMap(k=>[k+':well',k+':guard']),seen:places,onRoad:false,
     briefed:true,charm:true,completed:true,fragment:true,region:'frostpeak',
     valleyDone:['valley-timber-yard','valley-mill-sluice','valley-quarry-glass','valley-ridge-beacon']};
    c.heartJourney={quest:c.forestQuest,completed:['m0','m1','m2','m3']};
    delete c.forestQuest;delete s.adventure;
    Object.assign(s,{phase:'world',encounter:idx-1,xp:1600,gold:250,enemyHp:0});
    Object.assign(c,{location:leg.from,battleNode:'m'+(idx-1),viewChapter:chapter,mineRescue:'safe',roadTrips:idx+3,
     explorePosition:{x:leg.at[0],y:leg.at[1],chapter},
     completed:steps.slice(0,steps.indexOf(leg.goal)).flatMap(id=>RequiredStory.stops.find(n=>n.id===id)?.goals||[id])});
    // Use the existing patrol grace period to keep the route test deterministic.
    c.roaming={version:1,patrols:Object.fromEntries(RoamingWorld.specs.filter(n=>n.chapter===chapter)
     .map(n=>[n.id,{graceUntil:Date.now()+15000}]))};
    if(idx>=10)c.completed.push('loot-city-cache');
    if(idx>=12)c.completed.push('roam-cache-2-0','vault');
    localStorage.setItem(main,JSON.stringify(s))
   },{s:base,leg,main});
   await p.reload();await p.waitForSelector('#trail-walk');
   await p.waitForFunction(goal=>JourneyGuide.target(JourneyGuide.state.campaign)?.id===goal,leg.goal);
   const walk=(one=false)=>require('./roadmap-explore.cjs')(p,leg.goal,one);
   if(leg.goal==='m8'){
    await walk(true);await p.waitForSelector('#trail-walk[data-moving="true"]');
    await p.click('#trail-walk');await p.waitForSelector('#trail-walk[data-moving="false"]');
    assert.equal(await p.evaluate(()=>TrailStudy.directedTarget()),null);
   }
   if(leg.choose){
    // The tide pool lies outside the party's reach, even though the guard
    // is visible. It can be chosen on the painting, never from this distance.
    assert(!(await p.innerText('#study-trail')).includes(leg.choose));
    await require('./roadmap-explore.cjs')(p,leg.battle)
   }else await walk();
   await p.waitForFunction(()=>JourneyGuide.state.phase==='battle',null,{timeout:27000});
   const {campaign:c}=await p.evaluate(()=>GameProgress.exportData().data);
   assert.equal(c.battleNode,leg.battle||leg.goal);
   if(leg.skip)assert(!c.completed.includes(leg.skip),leg.skip+' must remain available');
   if(leg.pickup)assert(!c.completed.includes(leg.pickup),'No pickup while passing '+leg.pickup);
   assert.equal(await p.evaluate(()=>TrailStudy.directedTarget()),null);
   console.log(width,leg.goal,leg.pickup||'no pickup',c.battleNode)
  }
  await p.close()
 }
});
