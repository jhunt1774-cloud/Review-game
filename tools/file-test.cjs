const {pathToFileURL}=require('node:url');
const path=require('node:path');
require('./local-harness.cjs')(async({send,wait,evaluate:e,errors})=>{
 await send('Page.navigate',{url:pathToFileURL(path.resolve(__dirname,'..','work','site','index.html')).href});
 await wait("location.protocol==='file:'&&window.ForestFastPlay&&!!document.querySelector('#forest-quest-start')");
 await e("document.querySelector('#forest-quest-start').click();document.querySelector('#begin-chapter').click()");
 await wait("document.querySelector('#forest-map').dataset.canvasActors==='true'");
 await require('./roadmap-explore.cjs').classic(e,send,wait,'m0');
 await wait("document.querySelector('#game').dataset.scene==='battle'",20000);
 require('node:assert/strict').deepEqual(errors,[]);
 console.log('PASS offline short quest battle');
});
