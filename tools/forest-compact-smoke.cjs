const assert=require('node:assert/strict');
require('./browser-harness.cjs')(async({evaluate:e,send,wait,errors,missing})=>{
 const resize=(width,height)=>send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:2,mobile:false});
 const fits=async selector=>{
  const box=await e(`(()=>{const b=document.querySelector('${selector}').getBoundingClientRect();return b.width>0&&b.height>0&&b.top>=0&&b.bottom<=innerHeight&&b.left>=0&&b.right<=innerWidth})()`);
  assert.ok(box,selector+' outside viewport');
 };
 for(const [w,h] of [[1366,768],[1280,660],[1024,600],[768,600]]){
  await resize(w,h);await fits('#forest-quest-start');
 }
 await resize(1280,660);
 await e("document.querySelector('#forest-quest-start').click()");
 await fits('#begin-chapter');
 await e("document.querySelector('#begin-chapter').click()");
 await wait("document.querySelector('#forest-map').dataset.canvasActors==='true'");
 await fits('#forest-next-stop');
 const pixels=await e('ForestRenderer.overlay.width*ForestRenderer.overlay.height');
 assert.ok(pixels>0&&pixels<=1452000);
 console.log('PASS start controls, hero setup, travel and high density drawing budget',pixels);
 assert.deepEqual(errors,[]);assert.deepEqual(missing.filter(p=>!p.endsWith('favicon.ico')),[]);
});
