// Optional, local device check. No profile, location, answers, keys or requests.
(()=>{
 'use strict';
 if(new URLSearchParams(location.search).get('perf')!=='1'||!window.requestAnimationFrame)return;
 const start=()=>{
  const panel=document.querySelector('#audio-settings .audio-panel');
  if(!panel)return;
  const box=document.createElement('section');
  box.id='device-check';box.setAttribute('aria-label','Device check');
  box.style.cssText='grid-column:1/-1;padding:10px;border:1px solid #96bbac;border-radius:9px;color:#fff7dd;background:#12322e;text-align:left';
  box.innerHTML='<strong>Device check</strong><div style="font:13px/1.45 system-ui;margin:6px 0;white-space:pre-line"></div>'+
   '<button type="button" id="device-report">Save measurements</button><small style="display:block;margin-top:6px">Local only. Estimates from this tab. Play and open Settings again to compare.</small>';
  panel.prepend(box);
  const frameMs=[],inputs=[],label=box.querySelector('div');
  let last,readyMs=null,visible=true;
  const add=(list,value,cap)=>{if(value>=0&&Number.isFinite(value)){if(list.length===cap)list.shift();list.push(value)}};
  const quantile=(values,p)=>values.length?Math.round([...values].sort((a,b)=>a-b)[Math.ceil(values.length*p)-1]):null;
  function result(){
   const heap=performance.memory?.usedJSHeapSize;
   return {version:1,viewport:[innerWidth,innerHeight],readyMs,frames:frameMs.length,
    frameP95Ms:quantile(frameMs,.95),over50Ms:frameMs.filter(ms=>ms>50).length,
    inputs:inputs.length,inputMedianMs:quantile(inputs,.5),inputP95Ms:quantile(inputs,.95),
    jsHeapMiB:heap?Math.round(heap/1048576):null}
  }
  function paint(){
   const info=result(),ms=n=>n===null?'measuring':n+' ms';
   label.textContent='Map ready · '+ms(info.readyMs)+'\nFrame p95 · '+ms(info.frameP95Ms)+
    '\nOver 50 ms · '+info.over50Ms+' of '+info.frames+' frames\nInput to next paint ≈ '+ms(info.inputMedianMs)+
    '\nJS heap · '+(info.jsHeapMiB===null?'unavailable':info.jsHeapMiB+' MiB')
  }
  function tick(t){
   if(!document.hidden){
    const trail=document.getElementById('trail-walk'),map=document.getElementById('forest-map');
    if(readyMs===null&&trail?.getClientRects().length&&map?.dataset.art==='painted')readyMs=Math.round(t);
    if(readyMs!==null&&last!==undefined&&t>last)add(frameMs,t-last,900);
    if(readyMs!==null)last=t
   }
   requestAnimationFrame(tick)
  }
  document.addEventListener('visibilitychange',()=>{last=undefined;visible=!document.hidden});
  for(const type of ['pointerdown','keydown'])document.addEventListener(type,e=>{
   if(!visible||e.repeat||readyMs===null||panel.contains(e.target))return;
   const at=e.timeStamp;
   requestAnimationFrame(()=>requestAnimationFrame(()=>{if(visible)add(inputs,performance.now()-at,64)}))
  },{capture:true,passive:true});
  box.querySelector('button').onclick=()=>{
   const url=URL.createObjectURL(new Blob([JSON.stringify(result(),null,2)],{type:'application/json'}));
   const a=document.createElement('a');a.download='forest-path-device.json';a.href=url;a.click();
   setTimeout(()=>URL.revokeObjectURL(url),1000)
  };
  document.getElementById('audio-settings').addEventListener('toggle',paint);
  setInterval(()=>{if(visible&&box.getClientRects().length)paint()},1000);
  paint();requestAnimationFrame(tick)
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start()
})();
