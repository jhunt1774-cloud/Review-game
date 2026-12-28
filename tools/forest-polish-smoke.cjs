const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
require('./browser-harness.cjs')(async({evaluate:e,send,wait,errors,missing,root})=>{
 // Retain coverage of the optional full-story flow; fast play has its own suite.
 await e(`StoryPacing.set('full')`);
 await e(`MotionPreference.set('still');document.querySelector('#forest-quest-start').click()`);await wait(`document.querySelector('#game').dataset.scene==='prologue'`);
 await e(`(()=>{const f=GameProgress.exportData();f.data.phase='world';f.data.campaign.completed=['m0'];f.data.xp=60;f.data.gold=25;f.data.campaign.explorePosition={x:25,y:66,chapter:0};GameProgress.restoreData(f);})()`);
 assert.equal(await e(`document.querySelector('#forest-optional-heading').textContent`),'Optional preparations · 0/2 ready');
 await e(`document.querySelector('#forest-optional-paths').open=true;document.querySelector('#forest-optional-buttons [data-site=forest-spirit]').focus()`);
 await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',text:'\r',windowsVirtualKeyCode:13});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
 assert.equal(await e("document.querySelector('#story-target-pin').hidden"),true);
 assert.equal(await e("document.querySelector('#forest-follow').textContent"),'Ask for a clue');
 assert.equal(await e("MouseNavigation.path.length"),0);
 assert.match(await e("document.querySelector('#forest-route-status').innerText"),/water/);
 await e("document.querySelector('#forest-optional-buttons [data-site=forest-spirit]').click()");
 async function moveTo(id){
  await e('(()=>{const c=GameProgress.exportData().data.campaign,n=FOREST_NODES.find(n=>n.id==='+JSON.stringify(id)+');MouseNavigation.path=MouseNavigation.route(0,c.explorePosition,n,!RegionGates.open(0,c.completed))})()')
 }
 await moveTo('forest-spirit');
 assert.equal(await e(`GameProgress.exportData().data.campaign.forestQuest.boon`),null);
 await wait(`!document.querySelector('#crypt-interact').hidden && document.querySelector('#crypt-interact').textContent.includes('Moonwell spirit')`);
 assert.ok(await e(`document.querySelector('#crypt-interact').textContent.includes('· E')`));
 await send('Input.dispatchKeyEvent',{type:'keyDown',key:'e',code:'KeyE',windowsVirtualKeyCode:69});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'e',code:'KeyE',windowsVirtualKeyCode:69});await wait(`document.querySelector('#mine-choice')?.open`);
 await e(`document.querySelector('#mine-choice button').click()`);
 assert.equal(await e(`document.querySelector('#forest-optional-heading').textContent`),'Optional preparations · 1/2 ready');
 assert.ok(await e(`document.querySelector('#forest-optional-buttons [data-site=forest-supplies]').disabled`));
 assert.ok(await e(`document.querySelector('#forest-optional-buttons [data-site=forest-supplies]').textContent.includes('declined')`));
 assert.ok(await e(`document.querySelector('#forest-optional-buttons [data-site=forest-spirit]').textContent.includes('✓')`));
 await e(`document.querySelector('#forest-optional-paths').open=true`);await new Promise(r=>setTimeout(r,500));
 fs.writeFileSync(path.resolve(root,'../forest-polished-preparations.png'),Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
 await e(`document.querySelector('#forest-optional-buttons [data-site=forest-ranger]').click()`);assert.equal(await e('MouseNavigation.path.length'),0);await moveTo('forest-ranger');await wait(`!document.querySelector('#crypt-interact').hidden && document.querySelector('#crypt-interact').textContent.includes('Ranger caught')`,20000);await e(`document.querySelector('#crypt-interact').click()`);await wait(`document.querySelector('#mine-choice')?.open`);
 assert.ok(await e(`document.querySelectorAll('#mine-choice button')[1].disabled`),'Healthy party should not waste a potion');
 await e(`document.querySelector('#mine-choice button').click();document.querySelector('#home').click()`);
 assert.ok(await e(`document.querySelector('#forest-quest-note').textContent.includes('1/4 encounters')`));
 await send('Page.reload');await wait(`!!window.TeacherContent && !document.querySelector('#forest-quest-continue').disabled`);assert.ok(await e(`document.querySelector('#forest-quest-note').textContent.includes('1/4 encounters')`));
 await e(`document.querySelector('#forest-quest-continue').click()`);await wait(`document.querySelector('#game').dataset.scene==='world'`);assert.equal(await e(`document.querySelector('#forest-optional-heading').textContent`),'Optional preparations · 2/2 ready');
 await send('Emulation.setDeviceMetricsOverride',{width:768,height:600,deviceScaleFactor:1,mobile:false});await e(`document.querySelector('#forest-optional-paths').open=true`);await new Promise(r=>setTimeout(r,300));
 const b=await e(`(()=>{const r=document.querySelector('#forest-trail-board').getBoundingClientRect();return {right:r.right,bottom:r.bottom,left:r.left,width:innerWidth,height:innerHeight};})()`);assert.ok(b.left>=0&&b.right<=b.width&&b.bottom<b.height);
 assert.deepEqual(errors,[]);assert.deepEqual(missing.filter(p=>p!=='/favicon.ico'),[]);console.log('PASS: keyboard clue without a destination marker, contextual E prompt, explicit choice, ready/declined labels, healthy-party potion protection, saved-progress note across reload, 2/2 preparation state, expanded small-screen panel.');
}).catch(error=>{console.error(error);process.exitCode=1;});
