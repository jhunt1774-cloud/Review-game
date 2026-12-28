// Verify the real quest routes in a disposable profile, starting just before
// each handoff. All interactions, saves, destinations and notices use game code.
const run=require('./roadmap-browser.cjs');
run(async({page,origin,assert,main,body,shot})=>{
 for(const width of [1280,1366]){
  const p=await page(width,{reducedMotion:width===1366?'reduce':'no-preference'});
  await p.goto(origin+'/index.html');await p.click('#heart-journey');await p.waitForSelector('#trail-walk');
  const snapshot=()=>p.evaluate(()=>GameProgress.exportData().data);
  const base=await snapshot();
  const stage=async(i,event)=>{
   await p.evaluate(({s,i,event,main})=>{
    const c=s.campaign;
    Object.assign(s,{phase:'world',encounter:3,xp:480,gold:250,enemyHp:0});
    Object.assign(c,{battleNode:'m3',location:'m3',viewChapter:0,completed:['m0','m1','m2','m3']});
    const places=['village','mountain','dungeon','ruins','interior'];
    const road=c.forestQuest.road={area:'interior',done:places.flatMap(k=>[k+':well',k+':guard']),seen:places,onRoad:false,briefed:true,charm:true,completed:true,fragment:true,region:'valley'};
    delete c.explorePosition;
    if(event==='mill'){
     c.completed.push('valley-timber-yard');
     c.explorePosition={x:70.5,y:82.25,chapter:0};c.location='entry'
    }else{
     c.heartJourney={quest:c.forestQuest,completed:c.completed};
     road.region='frostpeak';road.valleyDone=['valley-timber-yard','valley-mill-sluice','valley-quarry-glass','valley-ridge-beacon'];
     delete c.forestQuest;delete s.adventure;
     let goal=JourneyGuide.arc.slice(0,i+1).flatMap(a=>a.steps);
     if(event==='mine')goal=goal.slice(0,goal.indexOf('frostmine'));
     c.completed=goal.flatMap(k=>RequiredStory.stops.find(n=>n.id===k)?.goals||[k]);
     c.mineRescue=i>0?'safe':undefined;
     const id='m'+(i*4+(event==='mine'?1:3));
     Object.assign(c,{viewChapter:i,location:id,battleNode:id,roadTrips:0});
     s.encounter=FOREST_NODES.find(n=>n.id===id).encounter;
     if(event==='mine'){
      c.dungeon={id:'frostmine',returnLocation:'m5',returnPosition:{x:21.3,y:18.6,chapter:1}};
      c.mineRescue='following';c.completed.push('frostmine-brace','frostmine-rescue','frostmine-lock','frostmine-overseer');
      c.explorePosition={x:50,y:89,chapter:1};c.location='entry'
     }else{
      const [x,y]=[[22,12],[55,8],[81.833,17.25],[13,70],[21.64,11.25]][i];
      c.explorePosition={x,y,chapter:i}
     }
    }
    localStorage.setItem(main,JSON.stringify(s))
   },{s:base,i,event,main});
   await p.reload();await p.waitForSelector('#game[data-scene="world"]');await p.waitForTimeout(1050)
  };
  const walk=()=>require('./roadmap-explore.cjs')(p);
  const home=async()=>{
   await p.locator('#study-trail').getByRole('button',{name:/^More\b/}).click();
   await p.locator('#study-tools').getByText('Village & pets',{exact:true}).click();
   await p.waitForSelector('#hearthvale[open]');await p.waitForTimeout(210)
  };
  await stage(0,'mill');await shot(p,'sluice');
  await walk();
  await p.waitForFunction(()=>JourneyGuide.state.campaign.completed.includes('valley-mill-sluice'),null,{timeout:18000});
  await p.waitForTimeout(1350);await shot(p,'flour');
  const repair=await snapshot();
  assert.equal(repair.xp,525);assert.equal(repair.gold,295);
  console.log(width,'Mill repaired',repair.xp,repair.gold);
  await home();await p.locator('.hv-pin').nth(1).click();assert((await p.innerText('#hv-body')).includes('flour cart'));await shot(p,'bread');
  await p.click('#hv-back');await p.click('#hv-exit');
  await p.reload();await p.waitForSelector('#trail-walk');await p.waitForTimeout(950);
  const mill=await snapshot();assert.equal(mill.xp,repair.xp);assert.equal(mill.gold,repair.gold);assert(mill.campaign.completed.includes('valley-mill-sluice'));
  await shot(p,'mill-restored');
  await stage(1,'mine');await shot(p,'miners-before');
  console.log((await body(p)).slice(-190));
  await walk();
  await p.waitForFunction(()=>JourneyGuide.state.campaign.mineRescue==='safe',null,{timeout:26000});
  await p.waitForTimeout(2170);await shot(p,'miners');
  assert((await body(p)).includes('miners are safe'));
  const rescued=await snapshot();assert.equal(rescued.xp,560);
  await p.reload();await p.waitForSelector('#trail-walk');await p.waitForTimeout(950);await shot(p,'safe');
  const back=await snapshot();
  assert.equal(back.campaign.mineRescue,'safe');assert.equal(back.xp,rescued.xp);
  console.log(width,'Expedition safely home');
  for(const i of [0,1,2,3]){
   await stage(i);await shot(p,'road-'+i);
   const target=await p.evaluate(()=>{
    const c=JourneyGuide.state.campaign,n=JourneyGuide.target(c),v=document.getElementById('map-viewport').getBoundingClientRect();
    const size=WorldCamera.size(c.viewChapter,v.width,v.height),a=WorldCamera.follow(c.explorePosition,size,v);
    const [x,y]=n.to===4?[5.75,65]:[n.x+[0,-5.6,-5,0][c.viewChapter],n.y];
    return {name:n.task,region:JOURNEY_CHAPTERS[n.to]?.name,x:v.left+x*size.width/100-a.x,y:v.top+y*size.height/100-a.y-(n.to===4?79:51)}
   });
   console.log(width,i,JSON.stringify(target));
   assert(target.name.endsWith(target.region));
   if(width===1280)await p.mouse.click(target.x,target.y);else await walk();
   await p.waitForFunction(n=>JourneyGuide.state.campaign.viewChapter===n,i+1,{timeout:16000});
   await p.waitForTimeout(750);await shot(p,'arrival-'+i)
  }
  await stage(4);
  assert.match(await p.innerText('#trail-heading'),/Free exploration/);
  await shot(p,'sunforge');
  await home();await p.locator('.hv-pin').nth(2).click();await p.waitForSelector('.home-letter');
  await shot(p,'final-post');assert((await p.innerText('.home-letter')).includes('Welcome home'));
  await p.close()
 }
})
