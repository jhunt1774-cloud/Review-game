// Walk the full campaign's restored landmarks with isolated saves. Does not touch the short quest.
const run=require('./roadmap-browser.cjs');
run(async({page,origin,assert,main,shot})=>{
 for(const width of [1280,1366]){
  const p=await page(width,{reducedMotion:width===1366?'reduce':'no-preference'});
  await p.goto(origin+'/index.html');
  await p.click('#heart-journey');await p.waitForSelector('#trail-walk');
  const snapshot=()=>p.evaluate(()=>GameProgress.exportData());
  const initial=await snapshot();assert.equal(initial.slot,main);
  const restore=async f=>{
   await p.evaluate(data=>GameProgress.restoreData(data),f);
   await p.waitForTimeout(950)
  };
  const home=async()=>{
   await p.locator('#study-trail').getByRole('button',{name:/^More\b/}).click();
   await p.locator('#study-tools').getByText('Village & pets',{exact:true}).click();
   await p.waitForSelector('#hearthvale[open]');await p.waitForTimeout(350)
  };
  const forest=async (n,phase='world')=>{
   const f=structuredClone(initial),s=f.data,c=s.campaign;
   Object.assign(s,{phase,xp:255,gold:120,encounter:n,enemyHp:0});
   Object.assign(c,{completed:['m0','m1','m2','m3'].slice(0,n+1),location:'m'+n,battleNode:'m'+n,
    hearthLife:{friend:'fox',starts:{fox:0}}});
   if(n===1)c.explorePosition={x:61,y:38,chapter:0};
   else delete c.explorePosition;
   await restore(f)
  };
  for(const [n,label] of ['Orders at the forge','Room at the inn','Mail from Alderwick','Water for Hearthvale'].entries()){
   await forest(n);await home();
   assert.equal(await p.getAttribute('.home-scene','data-restored'),'1'.repeat(n+1)+'0'.repeat(3-n));
   await shot(p,'square-'+n);
   await p.click('.hv-pin:nth-child('+(n+1)+')');
   assert.equal(await p.innerText('#hv-body .home-post strong'),label);
   if(n===2){assert.match(await p.innerText('#hv-body'),/healing rite/i);assert(!await p.isVisible('#hv-body button:text("Follow Mill Road")'))}
   await p.click('#hv-back');await p.click('#hv-exit')
  }
  await forest(1);
  await shot(p,'courier-waits');await home();
  assert.equal(await p.locator('[data-mail=delivered]').count(),0);
  await shot(p,'square-before');
  await p.click('.hv-pin:nth-child(3)');assert.match(await p.innerText('#hv-body'),/waiting/i);
  await p.click('#hv-back');await p.click('#hv-exit');
  await forest(2,'victory');
  assert.match(await p.innerText('#result-copy'),/courier/i);
  await p.click('#advance');await p.waitForSelector('#trail-walk');
  await p.waitForTimeout(1680);await shot(p,'courier-crosses');
  const won=await snapshot();assert(won.data.campaign.completed.includes('m2'));
  assert(!await p.getByRole('button',{name:'Rescue Rowan',exact:true}).isVisible());
  const atBridge=()=>p.evaluate(()=>{const c=GameProgress.exportData().data.campaign;return [c.explorePosition,c.forestQuest.ranger,MouseNavigation.path.length]});
  const beforeClue=await atBridge();
  await p.click('#trail-clue');await p.waitForSelector('#trail-find[open]');
  assert.match(await p.innerText('#trail-find'),/Rowan/);
  assert.equal(await p.locator('#trail-find button:visible').count(),1);
  await p.locator('#trail-find').getByRole('button',{name:'Back to trail'}).click();
  assert.deepEqual(await atBridge(),beforeClue);
  await p.keyboard.down('ArrowRight');await p.waitForTimeout(220);await p.keyboard.up('ArrowRight');
  await home();await p.waitForSelector('[data-mail=delivered]');
  await shot(p,'delivery');
  await p.click('.hv-pin:nth-child(3)');assert.match(await p.innerText('#hv-body'),/Mail from Alderwick/);
  await shot(p,'guild-letter');
  await p.click('#hv-back');await p.click('#hv-exit');
  await p.reload();await p.waitForSelector('#trail-walk');await p.waitForTimeout(800);
  await shot(p,'bridge-reloaded');await home();
  await p.waitForSelector('[data-mail=delivered]');
  const saved=await snapshot();
  for(const k of ['gold','xp','correct','wrong','qIndex'])assert.equal(saved.data[k],won.data[k],k);
  assert.deepEqual(saved.data.campaign.completed,won.data.campaign.completed);
  await p.click('#hv-exit');
  console.log(width,'mail, guild, restore and unchanged scores OK');
  // Both resolutions use the painted entrance, with no remote shortcut.
  if(width===1280){
   const pt=await p.evaluate(()=>{
    const r=document.getElementById('forest-map').getBoundingClientRect(),a=MillRoad.landing;
    return {x:r.left+a.x*r.width/100,y:r.top+a.y*r.height/100-51}
   });
   assert(pt.y>60&&pt.x<width-45,'Mill Road sign behind toolbar');
   await p.mouse.click(pt.x,pt.y)
  }else await require('./roadmap-explore.cjs')(p,'mill-crossing');
  await p.waitForSelector('#studio-trails[open]',{timeout:30000});
  await p.waitForFunction(()=>document.getElementById('trail-heading')?.textContent.includes('Mill Road 1/5'));
  await shot(p,'arrival-mill');await p.close()
 }
});
