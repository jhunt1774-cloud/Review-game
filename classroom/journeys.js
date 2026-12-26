// Alternate routes stay opt-in. Assignment links always target the regular title.
(()=>{
 const q=new URLSearchParams(location.search);
 const routes=[
  ['index.html','Forest Path','Four encounters or the original full campaign'],
  ['index.html?map=wildwood&terrain=valley','River Valley','Play Forest Quest for the bridge, orchard and relics'],
  ['index.html?art=studio','Fallswood','Start adventure on the Studio map'],
  ['index.html?maps=frostpeak','Frostpeak campaign','Start adventure to reach the painted pass and mine'],
  ['frostpeak-walk.html','Frostpeak expedition','Explore the mountain directly in a separate preview'],
  ['index.html?swordPreview=1','Painted swordsman','Try a new warrior animation with the regular saves']
 ];
 const launch=document.createElement('button');
 launch.id='journeys-open';launch.type='button';launch.textContent='Choose a map';
 const panel=document.createElement('dialog');
 panel.id='journeys';panel.setAttribute('aria-labelledby','journeys-title');
 panel.innerHTML='<form method="dialog"><button aria-label="Close map selection">Close</button></form><h2 id="journeys-title">Explore Forest Path</h2><p>For a teacher assignment, use the link or file your teacher sent.</p><nav></nav>';
 for(const [url,name,description] of routes){
  const a=document.createElement('a');a.href=url;
  const current=new URL(url,location.href).search===location.search&&url.startsWith('index');
  if(current)a.setAttribute('aria-current','page');
  const label=document.createElement('strong');label.textContent=name+(current?' · Current':'');
  const note=document.createElement('span');note.textContent=description;
  a.append(label,note);panel.querySelector('nav').append(a);
 }
 document.body.append(panel);
 document.querySelector('#continue-teacher').after(launch);
 launch.onclick=()=>panel.showModal();
 const resume=document.createElement('button');
 resume.type='button';resume.id='resume-file';resume.textContent='Continue last file';resume.hidden=true;
 const daily=document.getElementById('daily');
 if(daily)daily.append(resume);else launch.before(resume);
 const last='forest-path-last-assignment-file';
 function refresh(){
  try{const id=localStorage.getItem(last);resume.hidden=!id||!GameModes.hasLinkedSave(id);
   resume.onclick=async()=>{
    const saved=JSON.parse(localStorage.getItem('web-wizardry-assignment-'+id)||'null');
    if(window.ClassJourney&&saved?.lesson?.route==='forest'){
     const original=await AssignmentLinks.identity({...saved.lesson,route:'campaign'});
     if(await ClassJourney.key(original)===id)return ClassJourney.openFile(id)
    }
    GameModes.continueLinked(id)
   };
  }catch{resume.hidden=true;}
 }
 window.addEventListener('assignmentfile',refresh);
 refresh();
})();
