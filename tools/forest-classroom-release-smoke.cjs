const assert=require('node:assert/strict');
require('./browser-harness.cjs')(async({evaluate:e,send,wait,errors})=>{
 const root=await e("location.href");
 // A returning player and a file assignment share the same browser. The home
 // page also contains a legacy file input, so wait for the student view.
 await wait("!!document.querySelector('#heart-journey')");
 await e("document.querySelector('#heart-journey').click()");
 await wait("location.pathname.endsWith('/classroom/quest-preview.html') && document.querySelector('#trail-walk')?.getClientRects().length && !!window.HeartArts && !!window.GameProgress");
 const adventure=await e("GameProgress.activeSlot()");
 assert.equal(adventure,'web-wizardry-studio-quest-preview-v1');
 await wait("!!localStorage.getItem(GameProgress.activeSlot())");
 const progress=await e("localStorage.getItem(GameProgress.activeSlot())");
 await send('Page.navigate',{url:root});
 await wait("document.querySelector('#heart-journey')?.textContent.includes('Continue')");
 await e("document.querySelector('#load-lesson').click()");
 await wait("location.pathname.endsWith('/classroom/student.html') && !!document.querySelector('#class-home') && typeof document.querySelector('#student-file')?.onchange==='function'");
 const lesson={version:1,name:'Trail practice',pace:'standard',difficulty:'beginner',strategy:'auto',route:'campaign',
  questions:[{topic:'Math',text:'A hiker walks for 2 hours at 4 km per hour. How far did they walk?',answers:['6 km','8 km','4 km','2 km'],correct:1,explanation:'Double 4 km to get 8 km.',standard:'6.RP.2'}]};
 await e(`(()=>{
  const data=new DataTransfer(),input=document.querySelector('#student-file');
  data.items.add(new File([${JSON.stringify(JSON.stringify(lesson))}],'practice.json',{type:'application/json'}));
  input.files=data.files;
  input.dispatchEvent(new Event('change',{bubbles:true}));
 })()`);
 await wait("location.pathname.endsWith('/classroom/adventure.html')&&document.querySelector('#game')?.dataset.scene==='prologue'&&window.GameProgress?.exportData()?.data?.lesson?.name==='Trail practice'");
 const assigned=await e("GameProgress.activeSlot()");
 assert.match(assigned,/^web-wizardry-assignment-[0-9a-f]{64}$/);
 assert.equal(await e("localStorage.getItem('web-wizardry-studio-quest-preview-v1')"),progress);
 assert.equal(await e("!!window.HeartArts&&typeof HeartArts.technique==='function'"),true);
 console.log('PASS opening Join class from the title keeps the adventure and file assignment separate');
 const url=new URL('classroom/rates.html',root).href;
 await send('Page.navigate',{url});
 await wait("location.pathname.endsWith('/classroom/student.html') && document.querySelector('#linked-assignment-start:enabled')");
 await e("document.querySelector('#linked-assignment-start').click()");
 await wait("location.pathname.endsWith('/classroom/adventure.html')&&document.querySelector('#game')?.dataset.scene==='prologue'&&window.GameProgress?.exportData()?.data?.lesson?.questions?.length===15");
 assert.notEqual(await e("GameProgress.activeSlot()"),assigned);
 assert.equal(await e("localStorage.getItem('web-wizardry-studio-quest-preview-v1')"),progress);
 assert.equal(await e("ForestAdventure.slot===GameProgress.exportData().slot&&!!window.ClassJourney&&document.documentElement.hasAttribute('data-full-quest')"),true);
 assert.equal(await e("typeof ForestLearning.next"),"function");
 assert.equal(await e("!!document.querySelector('#teacher-open')"),false);
 assert.deepEqual(errors,[]);
 console.log('PASS classroom student assignment, 15 questions and learning engine');
}).catch(err=>{console.error(err);process.exitCode=1});
