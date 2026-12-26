// Keep walking available on a slow network. A missing optional plate falls
// back to the existing 2D renderer rather than blocking a student's answer.
(()=>{
 if(!window.BattleFiles)return;
 const pending=new Map();
 function fetchPart(part){
  if(pending.has(part))return pending.get(part);
  const job=new Promise(resolve=>{
   const script=document.createElement('script');
   script.src=BattleFiles[part];script.async=true;
   const timer=setTimeout(()=>{
    script.onload=script.onerror=null;script.remove();
    if(pending.get(part)===job)pending.delete(part);
    resolve(false)
   },7000);
   script.onload=script.onerror=e=>{
    clearTimeout(timer);script.remove();
    if(e.type==='error')pending.delete(part);
    resolve(e.type==='load')
   };
   document.head.append(script)
  });
  pending.set(part,job);return job
 }
 function prepare(){
  return fetchPart('metadata')
 }
 window.BattleArt={prepare,rigs:()=>fetchPart('rigs'),ready:()=>!!HeartMotion.footing};
 addEventListener('click',e=>{
  if(e.target.closest?.('#trail-walk,#forest-next-stop,#begin-encounter')&&
    !document.querySelector('#studio-trails[open]'))prepare()
 },true)
})();