const assert=require('node:assert/strict');
require('./browser-harness.cjs')(async({evaluate:e,send,wait,errors})=>{
 const root=await e("location.href");
 const url=new URL('classroom/rates.html',root).href;
 await send('Page.navigate',{url});
 await wait("location.pathname.endsWith('/classroom/student.html') && document.querySelector('#linked-assignment-start:enabled')");
 await e("document.querySelector('#linked-assignment-start').click()");
 await wait("location.pathname.endsWith('/classroom/adventure.html')&&document.querySelector('#game')?.dataset.scene==='prologue'&&window.GameProgress?.exportData()?.data?.lesson?.questions?.length===15");
 assert.equal(await e("ForestAdventure.slot===GameProgress.exportData().slot&&!!window.ClassJourney&&document.documentElement.hasAttribute('data-full-quest')"),true);
 assert.equal(await e("typeof ForestLearning.next"),"function");
 assert.equal(await e("!!document.querySelector('#teacher-open')"),false);
 assert.deepEqual(errors,[]);
 console.log('PASS classroom student assignment, 15 questions and learning engine');
}).catch(err=>{console.error(err);process.exitCode=1});
