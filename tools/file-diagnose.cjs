const {pathToFileURL}=require('node:url');
const path=require('node:path');
require('./local-harness.cjs')(async({send,wait,evaluate:e,errors})=>{
 await send('Page.navigate',{url:pathToFileURL(path.resolve(__dirname,'..','work','site','index.html')).href});
 await wait("location.protocol==='file:'&&window.ForestFastPlay&&!!document.querySelector('#forest-quest-start')");
 await e("document.querySelector('#forest-quest-start').click();document.querySelector('#begin-chapter').click()");
 await new Promise(r=>setTimeout(r,1500)); console.log(errors.slice(0,2),await e("document.body.innerText.slice(0,500)"));
});
