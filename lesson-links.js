// Assignment snapshots travel in the URL fragment; no repository write or backend.
(()=>{'use strict';
const $=id=>document.getElementById(id),LIBRARY='web-wizardry-set-library-v1',SITE='web-wizardry-share-site-v1',MAX_LINK=12000,MAX_BYTES=400000;
const compact=p=>[p.name,p.difficulty,p.pace||'standard',p.questions.map(q=>[q.topic,q.text,q.answers,q.correct,q.explanation,q.standard||null,q.subject||null,q.difficulty||null,...(q.standardMeta?[q.standardMeta]:[])])];
function expand(a){if(!Array.isArray(a)||a.length!==4||!Array.isArray(a[3]))throw Error('Invalid assignment link.');const p={version:1,name:a[0],difficulty:a[1],pace:a[2],questions:a[3].map((q,id)=>{if(!Array.isArray(q)||![5,6,8,9].includes(q.length))throw Error('Invalid question in assignment link.');return {id,topic:q[0],text:q[1],answers:q[2],correct:q[3],explanation:q[4],...(q[5]?{standard:q[5]}:{}),...(q[6]?{subject:q[6]}:{}),...(q[7]?{difficulty:q[7]}:{}),...(q[8]&&typeof q[8]==='object'?{standardMeta:q[8]}:{})};})};if(!validLesson(p))throw Error('This assignment link contains invalid questions.');return p;}
function bytes64(bytes){let s='';for(let i=0;i<bytes.length;i++)s+=String.fromCharCode(bytes[i]);return btoa(s).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');}
function from64(s){if(!/^[A-Za-z0-9_-]+$/.test(s))throw Error('Invalid assignment link.');const bin=atob(s.replaceAll('-','+').replaceAll('_','/'));return Uint8Array.from(bin,c=>c.charCodeAt(0));}
async function bounded(stream){const reader=stream.getReader(),chunks=[];let total=0;try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>MAX_BYTES){await reader.cancel();throw Error('Assignment exceeds the supported size.');}chunks.push(value);}}finally{reader.releaseLock();}const out=new Uint8Array(total);let offset=0;chunks.forEach(c=>{out.set(c,offset);offset+=c.length;});return out;}
async function encode(p){if(!validLesson(p))throw Error('Choose at least one valid question first.');const bytes=new TextEncoder().encode(JSON.stringify(compact(p)));if(bytes.length>MAX_BYTES)throw Error('This set is too large to share in a link. Split it into smaller sets.');if(typeof CompressionStream!=='undefined'){return 'g1.'+bytes64(await bounded(new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'))));}return 'j1.'+bytes64(bytes);}
async function decode(token){if(token.length>MAX_LINK)throw Error('Assignment link is too long.');const parts=token.split('.');if(parts.length!==2||!['g1','j1'].includes(parts[0]))throw Error('This assignment link format is not supported.');let bytes=from64(parts[1]);if(parts[0]==='g1'){if(typeof DecompressionStream==='undefined')throw Error('Update your browser to open this assignment link.');bytes=await bounded(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')));}if(bytes.length>MAX_BYTES)throw Error('Assignment exceeds the supported size.');return expand(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));}
async function identity(p){const bytes=new TextEncoder().encode(JSON.stringify(compact(p))),digest=await crypto.subtle.digest('SHA-256',bytes);return [...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join('');}
function baseAddress(s){const u=new URL(s);if(u.protocol!=='https:'||u.username||u.password)throw Error('Enter the HTTPS address of your published game.');u.hash='';u.search='';return u.href;}
async function link(p,base){const url=baseAddress(base)+'#quest='+await encode(p);if(url.length>MAX_LINK)throw Error('This set creates a very long link. Use fewer or shorter questions, or share an assignment file.');return url;}
let linkRevision=0;
function clearLink(message){
 const revision=++linkRevision;
 $('student-link').value='';
 $('copy-assignment-link').disabled=true;
 $('try-assignment-link').hidden=true;
 $('try-assignment-link').removeAttribute('href');
 notify(message);
 return revision;
}
window.AssignmentLinks={encode,decode,identity,link,invalidate(){if($('student-link'))clearLink('Draft changed. Create a new student link when your set is ready.');}};
const section=document.createElement('section');section.className='teacher-box set-library';section.id='teacher-share-panel';section.innerHTML='<span class="eyebrow">4 · SAVE & SHARE</span><h3>Your sets & student links</h3><p>Save your reviewed draft, then create its student link for Google Classroom. Adding a saved set keeps existing assignment questions. Each link keeps its questions and difficulty. No website update is needed when you create a new set.</p><label>Published game address<input id="published-game-url" type="url" placeholder="https://yourname.github.io/your-game/"></label><div class="preset-buttons"><button id="save-question-set">Save current set to library</button><button id="make-assignment-link">Create student link for current set</button></div><p id="share-message" role="status" aria-live="polite"></p><label>Student assignment link<textarea id="student-link" readonly rows="3"></textarea></label><div class="preset-buttons"><button id="copy-assignment-link" disabled>Copy student link</button><a id="try-assignment-link" hidden target="_blank" rel="noopener">Try student link ↗</a></div><div id="saved-question-sets"></div><p class="small">Your library is saved in this browser. Keep exported assignment files as backups. Shared links carry the question set themselves and continue working even if your local library is cleared. Editing a saved set creates an updated link; previously shared links keep their original questions.</p>';
$('teacher').appendChild(section);
function notify(t){$('share-message').textContent=t;}
let library=[];
try{const saved=JSON.parse(localStorage.getItem(LIBRARY));if(Array.isArray(saved))library=saved.filter(p=>validLesson(p)).slice(0,30);}catch{}
try{$('published-game-url').value=localStorage.getItem(SITE)||(location.protocol==='https:'?baseAddress(location.href):'https://jhunt1774-cloud.github.io/Review-game/');}catch{$('published-game-url').value='https://jhunt1774-cloud.github.io/Review-game/';}
$('published-game-url').addEventListener('input',()=>{
 clearLink('Game address changed. Create a new student link.');
});
async function create(p){
 const address=$('published-game-url').value, requestedDraft=JSON.stringify(p);
 const revision=clearLink('Preparing student link…');
 try{
  const base=baseAddress(address),url=await link(p,base);
  if(revision!==linkRevision)return;
  if($('published-game-url').value!==address||JSON.stringify(TeacherMode.current())!==requestedDraft){
   throw Error('The draft or game address changed. Create a new student link.');
  }
  $('student-link').value=url;
  $('copy-assignment-link').disabled=false;
  $('try-assignment-link').href=url;
  $('try-assignment-link').hidden=false;
  try{localStorage.setItem(SITE,base);}catch{}
  notify(`Link ready for “${p.name}” · ${p.questions.length} questions. Students open it and choose Start assigned quest. The published game must include this link-sharing update.`);
 }catch(e){if(revision===linkRevision)notify(e.message);}
}
// Built-ins live in source code, never in the deletable device library.
const builtinDefinitions=[
 ['HTML Basics',['HTML'],null,'beginner',[7]],['CSS Basics',['CSS'],null,'beginner',[7]],
 ['CSS Selectors',['CSS'],'Selectors','intermediate',[7]],['CSS Layout',['CSS'],'Layout & responsive design','intermediate',[7]],
 ['Grade 6 · CS foundations',['Computer basics','Algorithms','Programming'],null,'advanced',[6]],
 ['Grade 7 · Web development',['HTML','CSS'],null,'advanced',[7]],
 ['Grade 8 · Tinkercad',['3D design'],null,'advanced',[8]],
 ...CS_DOMAINS.filter(d=>!['Math'].includes(d)).map(d=>[d+' practice',[d],null,'advanced',[6,7,8]])
];
const builtins=builtinDefinitions.map(([name,domains,subject,difficulty,grades],i)=>({
 id:'builtin:'+i,builtin:true,grades,topics:domains,
 lesson:{version:1,name,difficulty,pace:'standard',questions:QuestionGenerator.catalog.filter(q=>domains.includes(q.topic)&&(!subject||q.subject===subject)&&(difficulty!=='beginner'||q.difficulty==='beginner')&&(difficulty==='advanced'||q.difficulty!=='advanced')).map((q,id)=>({...q,id}))}
})).filter(s=>validLesson(s.lesson));
for(const set of EXPRESS_SETS)builtins.push({id:'builtin:course:'+set.lesson,builtin:true,grades:[6,7,8],topics:['Programming'],lesson:JSON.parse(JSON.stringify(set))});
if(CS_BANK.some(q=>q.standard))builtins.push({id:'builtin:ohio',builtin:true,grades:[8],topics:[...new Set(CS_BANK.filter(q=>q.standard).map(q=>q.topic))],lesson:{version:1,name:'Ohio Grade 8 · Standards practice',difficulty:'intermediate',pace:'standard',questions:CS_BANK.filter(q=>q.standard).map((q,id)=>({...q,id}))}});
// Preserve existing saved snapshots and give each copy a stable identity.
const usedIds=new Set();library=library.map((p,i)=>{let id=p.libraryId;if(typeof id!=='string'||!id.startsWith('saved:')||usedIds.has(id)){id='saved:legacy:'+i;while(usedIds.has(id))id+=':copy';}usedIds.add(id);return {...p,libraryId:id};});
function entries(){return [...builtins.map(s=>structuredClone(s)),...library.map(p=>({id:p.libraryId,builtin:false,grades:[],topics:[...new Set(p.questions.map(q=>q.topic))],lesson:structuredClone(p)}))];}
function renderLibrary(){window.TeacherSets?.render();}
window.TeacherSetLibrary={entries,save(p){
 if(!validLesson(p))throw Error('Choose at least one valid question first.');
 if(library.length>=30)throw Error('The device library holds 30 saved sets. Export a backup and delete an unneeded saved copy before adding another.');
 const saved=structuredClone(p);saved.libraryId='saved:'+crypto.randomUUID();
 const base=saved.name;let number=2;while(library.some(q=>q.name===saved.name))saved.name=base.slice(0,88)+' (copy '+(number++)+')';
 const next=[...library,saved];localStorage.setItem(LIBRARY,JSON.stringify(next));library=next;renderLibrary();return entries().find(s=>s.id===saved.libraryId);
},delete(id){
 if(id.startsWith('builtin:'))throw Error('Built-in sets cannot be deleted.');
 if(!library.some(p=>p.libraryId===id))throw Error('Saved set no longer exists.');
 const next=library.filter(p=>p.libraryId!==id);localStorage.setItem(LIBRARY,JSON.stringify(next));library=next;renderLibrary();
}};
$('save-question-set').onclick=()=>{try{TeacherSetLibrary.save(TeacherMode.current());notify('A separate copy was saved to the device library.');}catch(e){notify(e.message+' Export the assignment to keep a backup.');}};
$('make-assignment-link').onclick=()=>create(TeacherMode.current());$('copy-assignment-link').onclick=async()=>{try{await navigator.clipboard.writeText($('student-link').value);notify('Student link copied. Paste it into your Google Classroom assignment.');}catch{$('student-link').focus();$('student-link').select();notify('Select and copy the link above using Ctrl+C.');}};renderLibrary();
const assigned=document.createElement('section');assigned.id='linked-assignment';assigned.className='assignment-card';assigned.hidden=true;assigned.innerHTML='<span class="eyebrow">YOUR ASSIGNED QUEST</span><h2 id="linked-assignment-name"></h2><p id="linked-assignment-details"></p><div class="title-actions"><button id="linked-assignment-start" class="primary">Start assigned quest →</button><button id="linked-assignment-continue">Continue this assignment</button></div><p id="linked-assignment-status" role="status" aria-live="polite"></p>';
$('title').insertBefore(assigned,$('title').querySelector('.title-actions'));let current=null,currentId=null,loadVersion=0,confirmed=false;
async function openLink(){const version=++loadVersion,token=new URLSearchParams(location.hash.slice(1)).get('quest');assigned.hidden=!token;current=null;currentId=null;confirmed=false;$('linked-assignment-start').textContent='Start assigned quest →';if(!token)return;$('linked-assignment-start').disabled=true;$('linked-assignment-continue').disabled=true;$('linked-assignment-name').textContent='Loading your assignment…';$('linked-assignment-details').textContent='';$('linked-assignment-status').textContent='';try{const p=await decode(token),id=await identity(p);if(version!==loadVersion)return;current=p;currentId=id;$('linked-assignment-name').textContent=p.name;$('linked-assignment-details').textContent=`${p.questions.length} questions · ${p.difficulty} practice · ${p.pace||'standard'} battles`;$('linked-assignment-start').disabled=false;refreshContinue();}catch(e){if(version===loadVersion){$('linked-assignment-name').textContent='Assignment could not load';$('linked-assignment-status').textContent=e.message+' Ask your teacher for the full assignment link.';}}}
function refreshContinue(){if(currentId)$('linked-assignment-continue').disabled=!GameModes.hasLinkedSave(currentId);}
$('linked-assignment-start').onclick=()=>{if(!current)return;if(GameModes.hasLinkedSave(currentId)&&!confirmed){confirmed=true;$('linked-assignment-start').textContent='Confirm restart assignment';$('linked-assignment-status').textContent='This assignment already has progress. Continue it, or click again to restart.';return;}GameModes.startLinked(current,currentId);confirmed=false;refreshContinue();};$('linked-assignment-continue').onclick=()=>{if(currentId)GameModes.continueLinked(currentId);};
const originalTitle=GameModes.title;GameModes.title=()=>{originalTitle();refreshContinue();};window.addEventListener('hashchange',openLink);openLink();
})();
