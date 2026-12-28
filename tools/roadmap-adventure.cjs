const run=require('./roadmap-browser.cjs');
run(async({page,origin,assert,main,body,shot})=>{
 for(const w of [1280,1366]){
 const p=await page(w,w===1366?{reducedMotion:'reduce'}:{});
 await p.goto(origin+'/index.html');await p.waitForSelector('#heart-journey');await shot(p,'title');
 await p.click('#heart-journey');await p.waitForSelector('#trail-walk');
 const item=label=>p.getByRole('button',{name:label,exact:true}).first();
 const more=async label=>{await p.locator('#study-trail').getByRole('button',{name:/^More\b/}).click();await p.locator('#study-tools').getByText(label,{exact:true}).click()};
 await item('Map').click();await p.waitForSelector('#raven-atlas[open]');
 const pins=p.locator('#raven-atlas .heart-world button');
 assert.equal(await pins.count(),19);
 assert.equal(await p.locator('#raven-atlas .heart-world button[data-branch="locked"]').count(),2);
 for(let i=0;i<19;i++){
  await pins.nth(i).click();const name=await pins.nth(i).textContent();assert((await p.innerText('#raven-atlas aside')).includes(name),name)
 }
 await shot(p,'atlas');await item('Explore here').click();
 await more('Village & pets');await p.click('#hv-gear');await p.waitForSelector('#armory canvas');await shot(p,'armory');await p.click('#hv-back');await p.click('#hv-exit');
 await more('Field guide');await p.locator('#relic-figure').evaluate(im=>im.decode());await p.click('#relic-close');
 console.log(w,'19 pins, armory, field guide');
 const init=await p.evaluate(()=>GameProgress.exportData());
const set=async (m=0,phase='world')=>{let save=structuredClone(init),s=save.data,c=s.campaign;Object.assign(s,{phase,xp:60,gold:25,encounter:m,enemyHp:0});Object.assign(c,{completed:['m0','m1','m2','m3'].slice(0,m+1),location:'m'+m,battleNode:'m'+m,hearthLife:{friend:'fox',starts:{fox:0}}});delete c.explorePosition;await p.evaluate(f=>GameProgress.restoreData(f),save);await p.waitForTimeout(850)};

 await set(0,'victory');
 await p.press('#place-trophy','Enter');await p.waitForSelector('#hearthvale[open]');await p.waitForSelector('#hv-display img');
 assert((await p.innerText('#hv-news')).includes('Briar Imp'));
 const square=await p.evaluate(()=>GameProgress.exportData());assert.equal(square.data.campaign.forestQuest.exhibit,0);
 const seeSmith=async()=>{
  const painting=p.locator('#hearthvale[open] canvas.home-scene[data-restored^="1"]');
  await painting.waitFor({state:'visible'});
  // Wait for the atlas to paint the smith above the forge shadow, in village coordinates.
  await p.waitForFunction(canvas=>{
   const scale=canvas.width/1080;
   const {data}=canvas.getContext('2d').getImageData(158*scale,275*scale,70*scale,64*scale);
   let solid=0;
   for(let i=3;i<data.length;i+=4)if(data[i]>192)solid++;
   return solid>500*scale*scale
  },await painting.elementHandle());
  if(w===1366)assert.equal(await painting.evaluate(el=>getComputedStyle(el).animationName),'none')
 };
 await seeSmith();await shot(p,'village-smith');
 await p.click('#hv-exit');await p.waitForSelector('#trail-walk');await p.waitForTimeout(750);
 await p.reload();await p.waitForSelector('#trail-clue');await p.waitForTimeout(700);
 let saved=await p.evaluate(()=>GameProgress.exportData());assert.equal(saved.data.campaign.location,'m0');assert.equal(saved.data.campaign.forestQuest.exhibit,0);
 const overlapping=await p.evaluate(()=>{const r=id=>document.querySelector(id).getBoundingClientRect(),a=r('#trail-clue');return r('#study-xp').right>a.left||r('#explore-pad').left<a.right});
 assert(!overlapping,'companion clue covers movement controls');
 await shot(p,'cleared');await p.press('#trail-clue','Enter');await p.waitForSelector('#trail-find[open]');await shot(p,'clue');
 assert.equal(await p.locator('#trail-track').count(),0);
 assert.equal(await p.evaluate(()=>MouseNavigation.path.length),0);
 await p.keyboard.press('Escape');await require('./roadmap-explore.cjs')(p,'forest-ranger');await p.waitForSelector('#mine-choice[open]',{timeout:24000});await shot(p,'rowan');
 await item('Free Rowan').click();
 if(await p.isVisible('#mine-choice[open]'))await p.locator('#mine-choice button:visible').first().click();
 await p.waitForSelector('#trail-clue[data-found=true]');
 saved=await p.evaluate(()=>GameProgress.exportData());assert(saved.data.campaign.forestQuest.ranger);
 await p.reload();await p.waitForSelector('#trail-clue[data-found=true]');
 await p.click('#trail-clue');assert((await p.innerText('#trail-find')).includes('1 of 17'));await shot(p,'keepsake');await p.keyboard.press('Escape');
 console.log(w,'placed statue and found ranger, persisted');
 await set(3);await more('Village & pets');await seeSmith();await shot(p,'hearthvale');
 await p.getByRole('button',{name:/^Heart spring/}).click();await p.locator('#hv-body .hv-grid button').nth(1).click();await p.click('#hv-back');
 assert.equal(await p.evaluate(()=>GameProgress.exportData().data.campaign.forestQuest.exhibit),1);
 await p.click('#hv-exit');
 await p.goto(origin+'/index.html');await p.click('#forest-quest-card details summary');await p.click('#forest-quest-start');await p.waitForSelector('#prologue:not([hidden])');
 assert.equal(await p.evaluate(()=>GameProgress.exportData().slot),'web-wizardry-forest-v1');console.log(w,'separate short quest');
 await p.close()
 }
});