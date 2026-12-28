// The snapshot format and score belong to the classroom. The route owns the world.
(()=>{
 const params=new URLSearchParams(location.search);
 const journey=params.get('journey');
 const slot='web-wizardry-assignment-'+journey;
 const onRoad=location.pathname.endsWith('/adventure.html');
 const home=()=>{const url=new URL('student.html',location.href);url.search=location.search;url.searchParams.delete('journey');url.searchParams.delete('fromFile');url.hash=location.hash;location.replace(url)};
 if(onRoad){
  if(!/^[a-f0-9]{64}$/.test(journey||'')){home();return}
  for(const suffix of ['','-backup']){
   try{
    const c=JSON.parse(localStorage.getItem(slot+suffix))?.campaign;if(!c)continue;
    window.RavenValley=c.forestQuest?.road?.region==='valley';
    window.HeartCampaign=!!c.heartJourney;break
   }catch{}
  }
 }
 async function key(id){
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('emerald-heart-v1:'+id));
  return Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')
 }
 // Large assignments stay out of the URL. Carry only the current file across the
 // same-tab navigation, then resume from the same slot as a teacher link.
 const transfer='forest-path-opening-file-v1';
 function openFile(id,lesson){
  const url=new URL('adventure.html',location.href);
  url.searchParams.set('journey',id);url.searchParams.set('fromFile','1');
  if(lesson)sessionStorage.setItem(transfer,JSON.stringify({id,lesson}));
  try{localStorage.setItem('forest-path-last-assignment-file',id)}catch{}
  location.assign(url)
 }
 async function fileLesson(){
  let pending,lesson;
  try{pending=JSON.parse(sessionStorage.getItem(transfer)||'null')}catch{}
  if(pending?.id===journey)lesson=pending.lesson;
  for(const suffix of ['','-backup']){
   if(window.validLesson(lesson))break;
   try{lesson=JSON.parse(localStorage.getItem(slot+suffix))?.lesson}catch{}
  }
  if(!window.validLesson(lesson))throw Error('Open your assignment file again.');
  return {...lesson,route:'campaign'}
 }
 // Only a previously submitted card can reopen automatically on reload.
 function pendingReview(s){
  const pending=s?.roadReview;
  if(!pending||!s.lesson||!Number.isInteger(pending.index)||pending.index<0||
   pending.index>=s.lesson.questions.length||pending.index+1!==s.qIndex)return null;
  return s.practiceReportRows?.some(r=>r.event===pending.event&&!r.correct&&!r.corrected)?pending:null
 }
 window.ClassJourney={key,onRoad,slot,home,openFile,pendingReview,
  open(id){
   const url=new URL('adventure.html',location.href);
   url.search=location.search;url.searchParams.set('journey',id);url.hash=location.hash;
   location.assign(url)
  },
  // A wrong first response counts once. Finding the correct answer still unlocks the reward.
  deal(s,fallback,stop){
   if(!s?.lesson)return {q:fallback,answer(){}};
   const bank=s.lesson.questions,i=s.qIndex;
   const session=s.learning??=ForestLearning.create();
   // Road stops need a correct response to open. If the tab closed after a
   // miss, resume the same question without spending another graded attempt.
   const pending=pendingReview(s);
   const retry=pending&&pending.stop===stop;
   const index=retry?pending.index:i;
   const q=ForestLearning.next(session,s.lesson,index,s.order[index%bank.length]);
   let event=retry?pending.event:null,submitted=!!retry;
   return {q,answer(choice){
    const correct=choice===q.correct;
    if(submitted){
     if(correct&&event){TeacherReports.markCorrected(event);delete s.roadReview}
     return
    }
    submitted=true;
    const outcome=ForestLearning.record(session,s.lesson,i,q,correct);
    if(!outcome.accepted)return;
    if(outcome.report){
     event=TeacherReports.record(s,q,correct);
     if(event&&!correct)s.roadReview={stop,index:i,event};
     else delete s.roadReview;
     if(correct)s.correct++;else s.wrong++
    }
    s.qIndex++;s.practice=null;
    if(outcome.completed)queueMicrotask(()=>TeacherReports.finish(s))
   }}
  },
  async launch(){
   try{
    const fromFile=params.get('fromFile')==='1';
    const lesson=fromFile?await fileLesson():await AssignmentLinks.decode(new URLSearchParams(location.hash.slice(1)).get('quest'));
    if(lesson.route==='forest'||await key(await AssignmentLinks.identity(lesson))!==journey)throw Error('Open your full assignment link.');
    ForestAdventure.slot=slot;
    if(GameModes.hasLinkedSave(journey))GameModes.continueLinked(journey);
    else if(ProgressCare.recover(slot,{...lesson,route:'forest'}))return;
    else GameModes.startLinked({...lesson,route:'forest'},journey);
    const game=document.getElementById('game');
    if(game.dataset.scene==='title')throw Error('The adventure could not start.');
    if(fromFile&&GameModes.hasLinkedSave(journey)&&localStorage.getItem(slot))sessionStorage.removeItem(transfer);
    new MutationObserver(()=>{if(game.dataset.scene==='title')home()}).observe(game,{attributes:true,attributeFilter:['data-scene']});
   }catch(error){
    const box=document.createElement('div');box.textContent=error.message+' ';
    const back=document.createElement('button');back.textContent='Return to assignment';back.onclick=home;
    box.append(back);document.getElementById('title').replaceChildren(box)
   }
  }
 };
})();