(()=>{
 const $=id=>document.getElementById(id);
 $('load-lesson').onclick=()=>$('student-file').click();
 $('student-file').onchange=async ev=>{
  const file=ev.target.files[0];if(!file)return;
  try{
   if(file.size>400000)throw Error('Assignment exceeds 400 KB.');
   const lesson=JSON.parse((await file.text()).replace(/^\uFEFF/,''));
   if(!validLesson(lesson)||lesson.route!==undefined&&!['forest','campaign'].includes(lesson.route))throw Error('Choose an exported assignment file.');
   const {study=[],repeat=false}=lesson;delete lesson.study;delete lesson.repeat;
   if(!Array.isArray(study)||study.length>3||!study.every(x=>validLesson(x)))throw Error('Invalid study list.');
   if(!lesson.route)return GameModes.startTeacher(lesson);
   const id=await AssignmentLinks.identity(lesson);
   fileStudy=[...(repeat?[lesson]:[]),...study];render(fileStudy);
   if(lesson.route==='campaign'&&window.ClassJourney&&!new URLSearchParams(location.search).has('classic')){
    const heartId=await ClassJourney.key(id);
    if(GameModes.hasLinkedSave(id)&&!GameModes.hasLinkedSave(heartId)){
     // Files opened on an older release used the classic map. Keep that save accessible.
     const choice=document.createElement('div');
     choice.id='file-route-choice';
     choice.innerHTML='<p>You have progress on the original campaign map. Both saves will be kept.</p><button type="button">Continue original campaign</button><button type="button">Play The Emerald Heart</button>';
     document.getElementById('file-route-choice')?.remove();daily.append(choice);
     choice.querySelector('button').onclick=()=>{choice.remove();GameModes.continueLinked(id)};
     choice.lastChild.onclick=()=>ClassJourney.openFile(heartId,lesson);
     choice.querySelector('button').focus();return
    }
    return ClassJourney.openFile(heartId,lesson)
   }
   if(GameModes.hasLinkedSave(id))GameModes.continueLinked(id);else GameModes.startLinked(lesson,id);
   try{localStorage.setItem('forest-path-last-assignment-file',id)}catch{}
   window.dispatchEvent(new Event('assignmentfile'))
  }catch(e){$('save-note').textContent='Could not open assignment. '+e.message}
  finally{ev.target.value=''}
 };
 const title=$('title'),assignment=$('linked-assignment'),entry=title.querySelector('.teacher-entry');

 const home=document.createElement('section');
 home.id='class-home';
 home.innerHTML='<div id="daily"><span class="eyebrow">Today’s Adventure</span><h2>Ready for your quest?</h2><p>Open the link your teacher shared to play today’s assignment.</p></div><div id="study-card"><button id="open-practice" aria-expanded="false" type="button">Practice &amp; Review</button><p id="study-note"></p><div id="study-menu" hidden></div></div>';
 title.prepend(home);
 const daily=$('daily'),menu=$('study-menu'),toggle=$('open-practice');
 const load=$('load-lesson');load.textContent='Open assignment file';daily.append(load);
 home.insertBefore(assignment,daily);
 assignment.querySelector('.eyebrow').textContent='Today’s Adventure';
 const start=$('linked-assignment-start'),resume=$('linked-assignment-continue');
 function actions(){
  start.hidden=!resume.disabled;
  resume.hidden=resume.disabled;
  resume.textContent='Continue adventure';
  if(!start.disabled)start.textContent='Play adventure'
 }
 new MutationObserver(actions).observe(resume,{attributes:true,attributeFilter:['disabled']});
 actions();
 let generation=0,fileStudy=null;
 toggle.onclick=()=>{menu.hidden=!menu.hidden;toggle.setAttribute('aria-expanded',String(!menu.hidden))};
 function render(list,sample=false){
  menu.replaceChildren();menu.hidden=true;toggle.setAttribute('aria-expanded','false');
  const add=(name,play)=>{const b=document.createElement('button');b.textContent=name;b.onclick=play;menu.append(b)};
  for(const lesson of list)add(lesson.name+' · '+lesson.questions.length+' questions',async()=>{
   try{
    const id=await AssignmentLinks.identity(lesson);
    const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('independent-study:'+id));
    const key=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
    GameModes.startLinked({...lesson,independentStudy:true,route:'forest'},key)
   }catch{$('study-note').textContent='Could not open practice. Reopen your teacher’s link.'}
  });
  if(sample)add('Try Forest Quest',()=>$('forest-quest-start').click());
  toggle.disabled=!menu.childElementCount;
  $('study-note').textContent=toggle.disabled?'No extra practice in this assignment.':'Optional practice. This won’t count toward your assignment.'
 }
 async function sync(){
  const stamp=++generation,p=new URLSearchParams(location.hash.slice(1)),token=p.get('quest');
  daily.hidden=!!token;assignment.hidden=!token;
  if(!token)return render(fileStudy||[],!fileStudy);
  render([]);
  try{
   const extra=p.getAll('study');
   if(extra.length>3||location.hash.length>12000)throw Error();
   const main=await AssignmentLinks.decode(token);
   const list=await Promise.all(extra.map(x=>AssignmentLinks.decode(x)));
   if(stamp===generation)render(p.get('repeat')==='1'?[main,...list]:list)
  }catch{if(stamp===generation)$('study-note').textContent='Practice unavailable. Ask for the complete link.'}
 }
 const css=document.createElement('style');
 css.textContent=`
 #game #title>:not(#class-home,#title-world-map,#save-note){display:none!important}
 #game #title #title-world-map-open,#class-home [hidden]{display:none!important}
 #game #title #class-home{grid-column:1;grid-row:1;align-self:center;order:-5;width:100%;max-width:530px;min-width:0;z-index:2}
 #class-home>div,#class-home #linked-assignment:not([hidden]){margin:10px 0;padding:clamp(14px,2vw,24px);background:#102f2ef7;border:1px solid #ad9259;border-radius:16px;color:#fff0cf}
 #game #class-home #linked-assignment:not([hidden]),#game #class-home .title-actions{display:block!important}
 #class-home h2{font:600 28px/1.15 Georgia,serif;overflow-wrap:anywhere;margin:10px 0}
 #class-home p{font-size:15px;line-height:1.4;margin:8px 0}
 #class-home p:empty{display:none}
 #class-home button{width:100%;white-space:normal;overflow-wrap:anywhere;margin:4px 0}
 #class-home #open-practice{font:600 21px Georgia,serif;color:#ffe1a5;background:#264944}
 #class-home #study-menu{max-height:170px;overflow:auto}
 `;document.head.append(css);
 window.addEventListener('hashchange',sync);sync();GameModes.title()
})();
