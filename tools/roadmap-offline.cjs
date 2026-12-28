const run=require('./roadmap-browser.cjs');
run(async({page,origin,assert,main,shot,download,upload,fs,path})=>{
 const p=await page(1280,{reducedMotion:'reduce'});
 let misses=0,failedArt=0;
 await p.route(/\/(?:thorin-travel|track-imp)\.webp(\?.*)?$/,r=>{++failedArt;return r.abort('failed')});
 await p.route(/\/battle-[a-f0-9]{16}\.js$/,r=>{++misses;return r.abort('failed')});
 await p.goto(origin+'/classroom/quest-preview.html');
 await p.waitForSelector('#trail-walk');
 await p.waitForFunction(()=>{
  const imp=RoamingWorld.actors.find(a=>a.questNode==='m0');
  if(!imp)return false;
  const art=path=>ForestRenderer.images.get(path)?.naturalWidth>0;
  return art(MapWalkers.configs[0].image)&&art(EnemyRoster.resolve(imp.rig,imp.questNode).image);
 },null,{timeout:8000});
 assert(failedArt>=2);await shot(p,'fallback-travel');
 assert(await p.evaluate(()=>!!window.BattleFiles&&!BattleArt.ready()));
 await p.click('#audio-settings summary');await p.check('#review-mode');await p.selectOption('#defense-mode','assisted');await p.click('#audio-settings summary');
 await require('./roadmap-explore.cjs')(p,'m0');await p.waitForSelector('#answers button:enabled',{timeout:25000});
 assert(misses>0);await shot(p,'no-optional-scripts');
 async function answer(){
  const [i,n,hp]=await p.evaluate(()=>{const s=ForestFastPlay.state;return [s.practice.question.correct,s.qIndex,s.enemyHp]});
  await p.locator('#answers button').nth(i).click();await p.waitForSelector('#next-question');
  const step=await p.evaluate(()=>GameProgress.exportData().data);
  assert.equal(step.qIndex,n+1);assert(step.enemyHp<hp);
  await p.click('#next-question');await p.waitForSelector('#answers button:enabled',{timeout:24000});
  console.log('Fallback turn',n+1,step.enemyHp)
 }
 await answer();await p.reload();await p.waitForSelector('#answers button:enabled',{timeout:20000});
 assert.equal(await p.evaluate(()=>GameProgress.exportData().data.qIndex),1);
 await answer();await p.close();
 const q=await page(1366);
 await q.goto(require('node:url').pathToFileURL(path.resolve(process.env.SITE_ROOT,'index.html')).href);
 await q.click('#heart-journey');await q.waitForSelector('#trail-walk');await require('./roadmap-explore.cjs')(q,'m0');await q.waitForSelector('#answers button:enabled',{timeout:25000});
 assert(await q.evaluate(()=>BattleArt.ready()&&!!GameProgress.exportData().data.practice));
 await shot(q,'offline-gate');console.log('Offline file entry reached first battle');
});