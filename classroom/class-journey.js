// The snapshot format and score belong to the classroom. The route owns the world.
(()=>{
 const params=new URLSearchParams(location.search);
 const journey=params.get('journey');
 const slot='web-wizardry-assignment-'+journey;
 const onRoad=location.pathname.endsWith('/adventure.html');
 const home=()=>{const url=new URL('student.html',location.href);url.search=location.search;url.searchParams.delete('journey');url.hash=location.hash;location.replace(url)};
 if(onRoad){
  if(!/^[a-f0-9]{64}$/.test(journey||'')){home();return}
  try{
   const c=JSON.parse(localStorage.getItem(slot))?.campaign;
   window.RavenValley=c?.forestQuest?.road?.region==='valley';
   window.HeartCampaign=!!c?.heartJourney
  }catch{}
 }
 async function key(id){
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('emerald-heart-v1:'+id));
  return Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')
 }
 window.ClassJourney={key,onRoad,slot,home,
  open(id){
   const url=new URL('adventure.html',location.href);
   url.search=location.search;url.searchParams.set('journey',id);url.hash=location.hash;
   location.assign(url)
  },
  // A wrong first response counts once. Finding the correct answer still unlocks the reward.
  deal(s,fallback){
   if(!s?.lesson)return {q:fallback,answer(){}};
   const bank=s.lesson.questions,i=s.qIndex;
   const session=s.learning??=ForestLearning.create();
   const q=ForestLearning.next(session,s.lesson,i,s.order[i%bank.length]);
   let event,submitted=false;
   return {q,answer(choice){
    const correct=choice===q.correct;
    if(submitted){if(correct&&event)TeacherReports.markCorrected(event);return}
    submitted=true;
    const outcome=ForestLearning.record(session,s.lesson,i,q,correct);
    if(!outcome.accepted)return;
    if(outcome.report){
     event=TeacherReports.record(s,q,correct);
     if(correct)s.correct++;else s.wrong++
    }
    s.qIndex++;s.practice=null
   }}
  },
  async launch(){
   try{
    const lesson=await AssignmentLinks.decode(new URLSearchParams(location.hash.slice(1)).get('quest'));
    if(lesson.route==='forest'||await key(await AssignmentLinks.identity(lesson))!==journey)throw Error('Open your full assignment link.');
    ForestAdventure.slot=slot;
    if(GameModes.hasLinkedSave(journey))GameModes.continueLinked(journey);
    else if(localStorage.getItem(slot))throw Error('Your saved adventure could not open. Your progress has been kept.');
    else GameModes.startLinked({...lesson,route:'forest'},journey);
    const game=document.getElementById('game');
    if(game.dataset.scene==='title')throw Error('The adventure could not start.');
    new MutationObserver(()=>{if(game.dataset.scene==='title')home()}).observe(game,{attributes:true,attributeFilter:['data-scene']});
   }catch(error){
    const box=document.createElement('div');box.textContent=error.message+' ';
    const back=document.createElement('button');back.textContent='Return to assignment';back.onclick=home;
    box.append(back);document.getElementById('title').replaceChildren(box)
   }
  }
 };
})();