'use strict';
// Browser checks use temporary profiles and local fixtures. The answer
// paths below exercise the controls and never ship in the playable build.
const run=require('./roadmap-browser.cjs');
function workshops(){
 const {el,btn}=Riverlight.town,clue=()=>{};
 const {tales,crafts}=RiverlightStory;
 const count=new Set(),challenges=[];
 for(const hero of RosterSystem.members){
  for(const t of tales){
   const method=t.makers.find(m=>m.role===hero.role);
   if(!method)continue;
   if(!crafts[hero.id])throw Error('Missing field craft '+hero.id);
   const panel=el('div');
   let completed=0;
   RiverlightRepairs.start(t,method,hero.id,panel,{el,btn,clue},()=>completed++);
   const press=k=>panel.querySelector('[data-light="'+k+'"]').click();
   const status=()=>panel.querySelector('[role=status]').textContent;
   const rule=panel.querySelector('.rl-rule').textContent;
   const first=status();
   const key=t.id+'/'+hero.id;
   function check(ok){if(!ok)throw Error(key+' '+rule+' '+status())}
   if(t.id==='fox'){
    for(const n of [0,1,2,3])press('clasp-'+n);
    check(!completed);
    press('reset');check(status()===first);
    const seasons=['spring','summer','autumn','winter'];
    const marks=[1,3,2,0],dir=rule.includes('reverse')?-1:1;
    const start=seasons.indexOf(rule.match(/Begin in (\w+)/)[1]);
    for(let i=0;i<4;i++)press('clasp-'+marks[(start+dir*i+4)%4])
   }else if(t.id==='bird'){
    const a=Number(panel.querySelector('[data-light=left]').textContent.split(' ')[1]);
    const b=Number(panel.querySelector('[data-light=right]').textContent.split(' ')[1]);
    const start=parseInt(first,10)*(first.includes('right')?1:-1);
    press(start>0?'right':'left');check(!completed);press('reset');check(first===status());
    const queue=[[start,[]]],seen=new Set();
    while(queue.length){
     const [at,steps]=queue.shift();
     if(at===0){check(steps.length<=4);steps.forEach(press);break}
     if(seen.has(at)||Math.abs(at)>7)continue;
     seen.add(at);queue.push([at-a,[...steps,'left']],[at+b,[...steps,'right']])
    }
   }else if(t.id==='hare'){
    const [,span,n]=rule.match(/(\d+) holes using (\d+) pieces/);
    const lengths=[...panel.querySelectorAll('[data-light^=piece]')].map(b=>Number(b.textContent));
    press('fit');check(!completed);press('reset');check(status()===first);
    for(let k=1;k<2**lengths.length;k++){
     const parts=lengths.filter((_,i)=>k&(1<<i));
     if(parts.length===Number(n)&&parts.reduce((s,v)=>v+s,0)===Number(span)){
      parts.forEach(v=>press('piece-'+v));press('fit');break
     }
    }
   }else{
    const grid=[...panel.querySelectorAll('[data-tile]')].map(b=>b.dataset.tile);
    const pos=grid.indexOf('here'),need=grid.filter(v=>v==='star').length;
    press('tile-'+pos);check(!completed);press('reset');check(first===status());
    const steps=[],seen=new Set();
    function search(a){
     seen.add(a);
     for(const b of [a-4,a+4,a-1,a+1]){
      if(!grid[b]||grid[b]==='reef'||seen.has(b)||Math.abs(b-a)===1&&Math.floor(a/4)!==Math.floor(b/4))continue;
      steps.push(b);search(b);steps.push(a)
     }
    }
    search(pos);check(need>1);
    for(const cell of steps){press('tile-'+cell);if(completed)break}
   }
   check(completed===1);
   count.add(hero.id);challenges.push(key)
  }
 }
 return {members:count.size,repairs:challenges.length}
}

run(async({page,origin,assert,main,shot})=>{
 for(const width of [1280,1366]){
  const p=await page(width,{reducedMotion:width===1280?'reduce':'no-preference'});
  const read=()=>p.evaluate(()=>GameProgress.exportData().data);
  const escape=()=>p.keyboard.press('Escape');
  const note=async id=>{
   const n=p.locator('#riverlight[open][data-page="'+id+'"]');
   await n.waitFor({state:'visible',timeout:18000});
   assert(await n.evaluate(d=>d.scrollWidth<=d.clientWidth+1&&d.scrollHeight<=d.clientHeight+1),id+' overflow');
   return n
  };
  const use=id=>p.click('#riverlight[open] [data-light="'+id+'"]');
  const more=async name=>{
   await p.locator('#study-trail').getByRole('button',{name:/^More/}).click();
   await p.locator('#study-tools').getByText(name,{exact:true}).click()
  };
  const open=async data=>{
   await p.goto(origin+'/index.html');
   await p.evaluate(({main,data})=>localStorage.setItem(main,JSON.stringify(data)),{main,data});
   await p.goto(origin+'/classroom/quest-preview.html');
   await p.waitForSelector('#trail-walk');await p.waitForTimeout(560)
  };
  const grade=s=>[s.xp,s.gold,s.hp,s.qIndex,s.correct,s.wrong,s.campaign.completed,s.campaign.activeRoster];
  await p.goto(origin+'/index.html');await p.click('#heart-journey');await p.waitForSelector('#trail-walk');
  const seed=await read();assert.equal(seed.campaign.riverlight,undefined);
  assert.deepEqual(await p.evaluate(workshops),{members:16,repairs:32});
  // These checkpoints let two opposite parties make the discoveries in
  // different ways. Never put the collectible or its location in the save.
  const s=structuredClone(seed),c=s.campaign;
  Object.assign(s,{phase:'world',encounter:2,xp:255,gold:120,enemyHp:0});
  Object.assign(c,{battleNode:'m2',location:'m0',viewChapter:0,
   completed:['m0','m1','m2','tideglass-discovery-cave'],guild:{yardSeen:true,tidebellSeen:true},
   explorePosition:{x:23.5,y:38.25,chapter:0}});
  await open(s);
  const start=await read();
  assert.equal(start.campaign.riverlight,undefined);
  const original=await p.innerText('#trail-heading');
  // A part near the upper edge after combat must still receive pointer input.
  assert.deepEqual(await p.evaluate(()=>{
   const hit=s=>{
    const control=document.querySelector(s),r=control.getBoundingClientRect();
    return control.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
   };
   const title=document.querySelector('#home').getBoundingClientRect();
   const goal=document.querySelector('#study-trail').getBoundingClientRect();
   const x=(title.right+goal.left)/2;
   return [document.elementFromPoint(x,33)?.id,...['#home','#sound','#fullscreen','#audio-settings summary'].map(hit)]
  }),['forest-map',true,true,true,true]);
  await p.keyboard.press('e');await note('inspect');await shot(p,'river-inspect');
  const first=width===1280;
  await use(first?'lira':'thorin');await note('trail');
  const chosen=await read();assert.equal(chosen.campaign.riverlight.fox.scout,first?'lira':'thorin');
  assert(!chosen.campaign.riverlight.fox.found);
  await p.click('#riverlight summary');
  await p.keyboard.press('ArrowLeft');await p.waitForTimeout(250);
  assert.deepEqual((await read()).campaign.explorePosition,chosen.campaign.explorePosition);
  assert.deepEqual((await read()).campaign.riverlight,chosen.campaign.riverlight);
  await escape();await note('trail');assert.equal(await p.locator('#riverlight .rl-clue[open]').count(),0);
  await escape();await p.reload();await p.waitForSelector('#trail-walk');await p.waitForTimeout(650);
  assert.equal(await p.innerText('#trail-heading'),original);
  assert.deepEqual((await read()).campaign.riverlight,chosen.campaign.riverlight);
  const move=async part=>{
   const pt=await p.evaluate(part=>{
    const t=RiverlightStory.byId.fox,c=HearthvaleActions.current().campaign;
    const [x,y,dx,dy,w]=part?t.scouts[RiverlightStory.read(c,t).branch].road:t.road;
    const map=document.getElementById('forest-map'),r=map.getBoundingClientRect();
    const u=x+dx/23.67,v=y+(dy-.5*w)/15.78;
    const id=WorldDoors.hover({x:u,y:v},{size:r})?.id;
    const sx=r.left+r.width*u/100,sy=r.top+r.height*v/100;
    return {sx,sy,id,clear:document.elementFromPoint(sx,sy)===map}
   },part);
   assert.equal(pt.id,part?'light-fox-piece':'light-fox');assert(pt.clear,JSON.stringify(pt));
   await p.mouse.click(pt.sx,pt.sy)
  };
  await move(true);await note('salvage');assert(!(await read()).campaign.riverlight.fox.found);
  await use('take');await note('lifted');await escape();await p.waitForTimeout(330);
  await move(false);await note('workshop');await use(first?'seren':'brom');await note('repair');
  await use('clasp-2');await use('change');await note('workshop');
  assert(!(await read()).campaign.riverlight.fox.maker);
  await use(first?'seren':'brom');
  for(const i of first?[0,2,3,1]:[1,3,2,0])await use('clasp-'+i);
  await note('lit');await escape();await p.waitForTimeout(220);
  await shot(p,'river-fox');
  await p.keyboard.press('e');await note('lit');await escape();
  await more('Riverlight');await note('journal');
  assert(!await p.locator('#riverlight').getByText(/Tidebell|Frostpeak|Millwright/).count());
  await escape();
  const fox=await read();assert.deepEqual(grade(fox),grade(start));
  // Switch one role between finding a part and making the repair.
  await more('Guildhall');
  const guild=p.locator('#guild-roads[open]');
  const action=id=>guild.locator('[data-action="'+id+'"]').click();
  const stop=id=>guild.locator('[data-stop="'+id+'"]');
  const area=async id=>{
   await action('visit-'+id);await p.waitForSelector('#guild-roads[open][data-view='+id+'] .gr-board.ready')
  };
  await area('yard');assert(await stop('bird0').isHidden()&&await stop('bird1').isHidden());
  await stop('bird').click();await note('inspect');await use('brom');await note('trail');
  await escape();assert(await guild.isVisible());
  await p.reload();await p.waitForSelector('#guild-roads[open] .gr-board.ready');
  assert(await stop('bird0').isVisible()&&await stop('bird1').isHidden());
  await stop('bird0').click();await note('salvage');await use('take');await escape();
  assert(await stop('bird0').isHidden());await escape();
  await action('party');await action('role-2');await action('swap-aeris');
  await action('letters');await area('yard');
  await stop('bird').click();await note('workshop');await use('aeris');await note('repair');
  await use('right');await escape();await p.keyboard.press('e');await note('workshop');
  await use('aeris');await use('right');await use('right');await use('left');
  await note('lit');await escape();await escape();
  await area('tidebell');await stop('whale').click();await note('inspect');
  await use('thorin');await escape();await stop('whale0').click();await note('salvage');
  await use('take');await escape();await stop('whale').click();await note('workshop');
  await use('seren');await note('repair');
  await use('tile-0');assert.match(await p.innerText('.rl-feedback'),/neighbor/);
  for(const i of [7,6,2,1,0])await use('tile-'+i);
  await note('lit');await escape();await escape();await escape();
  const voyage=await read();
  assert.equal(voyage.campaign.riverlight.bird.maker,'aeris');
  assert.equal(voyage.campaign.riverlight.whale.maker,'seren');
  const a=voyage.campaign;
  Object.assign(a.forestQuest,{road:{area:'interior',seen:['village','mountain','dungeon','ruins','interior'],
   done:[],onRoad:false,completed:true,charm:true,fragment:true,region:'frostpeak',valleyDone:[]}});
  Object.assign(a,{heartJourney:{quest:a.forestQuest,completed:a.completed.slice()},location:'m5',viewChapter:1,battleNode:'m5',
   explorePosition:{chapter:1,x:45.5,y:43.25}});
  delete a.forestQuest;delete voyage.adventure;voyage.encounter=5;a.completed.push('m3','m4','m5');
  await open(voyage);await p.keyboard.press('e');await note('inspect');await use('seren');await escape();
  await p.waitForTimeout(300);
  const reach=async part=>{
   const pt=await p.evaluate(part=>{
    const t=RiverlightStory.byId.hare;
    const [x,y,dx,dy,w]=part?t.scouts[1].road:t.road;
    const r=document.getElementById('forest-map').getBoundingClientRect();
    return [r.left+(x+dx/23.67)*r.width/100,r.top+(y+(dy-w/2)/15.78)*r.height/100]
   },part);
   await p.mouse.click(...pt)
  };
  await reach(true);await note('salvage');await use('take');await escape();await p.waitForTimeout(350);
  await reach(false);await note('workshop');await use('thorin');
  for(const n of [2,3,4])await use('piece-'+n);
  await use('fit');await note('lit');await escape();
  await more('Village & pets');await p.click('#hv-river');await note('choose');await use('lead-whale');
  await note('parade');await use('listen-fox');await use('choose');await use('lead-bird');await note('parade');
  await p.waitForTimeout(1900);await shot(p,'river-night');await escape();
  assert(await p.isVisible('#hearthvale[open] .rl-evening'));
  assert.equal(await p.locator('.rl-town .rl-cut').count(),4);
  await escape();await p.reload();await p.waitForSelector('#trail-walk');await p.waitForTimeout(500);
  const end=await read();assert.equal(end.campaign.riverlight.lead,'bird');
  for(const k of ['xp','gold','qIndex','wrong','correct'])assert.equal(end[k],start[k],k);
  assert.deepEqual(end.campaign.completed,voyage.campaign.completed);
  console.log(width,'all heroes, both inputs, resume, role swap, four families and persistent leader');
  await p.close()
 }
});
