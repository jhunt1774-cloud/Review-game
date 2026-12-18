// Assignment snapshots travel in the URL fragment; no repository write or backend.
(()=>{'use strict';
const $=id=>document.getElementById(id),LIBRARY='web-wizardry-set-library-v1',SITE='web-wizardry-share-site-v1',MAX_LINK=12000,MAX_BYTES=400000;
const compact=p=>[p.name,p.difficulty,p.pace||'standard',p.questions.map(q=>[q.topic,q.text,q.answers,q.correct,q.explanation,q.standard||null,q.subject||null,q.difficulty||null,...(q.standardMeta?[q.standardMeta]:[])]),...(p.route==="forest"?["forest"]:[]),...(["adaptive","repeat"].includes(p.strategy)?[p.strategy]:[])];
function expand(a){const strategy=Array.isArray(a)&&["adaptive","repeat"].includes(a.at(-1))?a.pop():"auto";if(!Array.isArray(a)||(a.length!==4 && !(a.length===5 && a[4]==="forest"))||!Array.isArray(a[3]))throw Error('Invalid assignment link.');const p={version:1,strategy,...(a[4]?{route:'forest'}:{}),name:a[0],difficulty:a[1],pace:a[2],questions:a[3].map((q,id)=>{if(!Array.isArray(q)||![5,6,8,9].includes(q.length))throw Error('Invalid question in assignment link.');return {id,topic:q[0],text:q[1],answers:q[2],correct:q[3],explanation:q[4],...(q[5]?{standard:q[5]}:{}),...(q[6]?{subject:q[6]}:{}),...(q[7]?{difficulty:q[7]}:{}),...(q[8]&&typeof q[8]==='object'?{standardMeta:q[8]}:{})};})};if(!validLesson(p))throw Error('This assignment link contains invalid questions.');return p;}
function bytes64(bytes){let s='';for(let i=0;i<bytes.length;i++)s+=String.fromCharCode(bytes[i]);return btoa(s).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');}
function from64(s){if(!/^[A-Za-z0-9_-]+$/.test(s))throw Error('Invalid assignment link.');const bin=atob(s.replaceAll('-','+').replaceAll('_','/'));return Uint8Array.from(bin,c=>c.charCodeAt(0));}
async function bounded(stream){const reader=stream.getReader(),chunks=[];let total=0;try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>MAX_BYTES){await reader.cancel();throw Error('Assignment exceeds the supported size.');}chunks.push(value);}}finally{reader.releaseLock();}const out=new Uint8Array(total);let offset=0;chunks.forEach(c=>{out.set(c,offset);offset+=c.length;});return out;}
async function encode(p){if(!validLesson(p))throw Error('Choose at least one valid question first.');const bytes=new TextEncoder().encode(JSON.stringify(compact(p)));if(bytes.length>MAX_BYTES)throw Error('This set is too large to share in a link. Split it into smaller sets.');if(typeof CompressionStream!=='undefined'){return 'g1.'+bytes64(await bounded(new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'))));}return 'j1.'+bytes64(bytes);}
async function decode(token){if(token.length>MAX_LINK)throw Error('Assignment link is too long.');const parts=token.split('.');if(parts.length!==2||!['g1','j1'].includes(parts[0]))throw Error('This assignment link format is not supported.');let bytes=from64(parts[1]);if(parts[0]==='g1'){if(typeof DecompressionStream==='undefined')throw Error('Update your browser to open this assignment link.');bytes=await bounded(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')));}if(bytes.length>MAX_BYTES)throw Error('Assignment exceeds the supported size.');return expand(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));}
async function identity(p){const bytes=new TextEncoder().encode(JSON.stringify(compact(p))),digest=await crypto.subtle.digest('SHA-256',bytes);return [...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join('');}
function baseAddress(s){const u=new URL(s);if((u.protocol!=='https:'&&!(u.protocol==='http:'&&u.origin===location.origin&&['127.0.0.1','localhost'].includes(u.hostname)))||u.username||u.password)throw Error('Enter the HTTPS address of your published game.');if(u.pathname.endsWith('/teacher.html'))u.pathname=u.pathname.slice(0,-12)+'student.html';u.hash='';u.search='';return u.href;}
async function link(p,base){const target=new URL(baseAddress(base)),minutes=Number(document.getElementById('beta-time')?.value);
 if([10,20,40].includes(minutes))target.searchParams.set('minutes',minutes);
 const url=target.href+'#quest='+await encode(p);if(url.length>MAX_LINK)throw Error('This set creates a very long link. Use fewer or shorter questions, or share an assignment file.');return url;}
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
const section=document.createElement('section');section.className='teacher-box set-library';section.id='teacher-share-panel';section.innerHTML='<span class="eyebrow">4 · SAVE & SHARE</span><h3>Your sets & student links</h3><p>Save your reviewed draft, then create its student link for Google Classroom. Adding a saved set keeps existing assignment questions. Each link keeps its questions and difficulty. No website update is needed when you create a new set.</p><label>Student route for links and assignment files<select id="assignment-route"><option value="forest">Forest Quest · four encounters</option><option value="campaign">Full campaign</option></select></label><label>Published game address<input id="published-game-url" type="url" placeholder="https://yourname.github.io/your-game/"></label><div class="preset-buttons"><button id="save-question-set">Save current set to library</button><button id="make-assignment-link">Create student link for current set</button></div><p id="share-message" role="status" aria-live="polite"></p><label>Student assignment link<textarea id="student-link" readonly rows="3"></textarea></label><div class="preset-buttons"><button id="copy-assignment-link" disabled>Copy student link</button><a id="try-assignment-link" hidden target="_blank" rel="noopener">Try student link ↗</a></div><div id="saved-question-sets"></div><p class="small">Your library is saved in this browser. Keep exported assignment files as backups. Shared links carry the question set themselves and continue working even if your local library is cleared. Editing a saved set creates an updated link; previously shared links keep their original questions.</p>';
$('teacher').appendChild(section);
function notify(t){$('share-message').textContent=t;}
let library=[],snapshot=null,locked=false;
const packedKey=LIBRARY+'-packed',dirtyKey=LIBRARY+'-backup-needed';
function pack(reviews){
 const ids=new Map(),questions=[];
 const rows=reviews.map(r=>({...r,questions:r.questions.map(q=>{
  const text=JSON.stringify(q);
  if(!ids.has(text)){ids.set(text,questions.length);questions.push(q)}
  return ids.get(text)
 })}));
 return JSON.stringify({version:1,questions,rows})
}
function readRaw(){return localStorage.getItem(packedKey)??localStorage.getItem(LIBRARY)}
function writeLibrary(rows){
 if(locked||readRaw()!==snapshot)throw Error('Library unavailable or changed in another window. Export this draft and reload.');
 const text=pack(rows);
 try{localStorage.setItem(packedKey,text)}catch{throw Error('Browser storage full or unavailable. Export this review and back up your library.')}
 snapshot=text;
 try{localStorage.setItem(dirtyKey,'1')}catch{}
}
try{
 snapshot=readRaw();
 const saved=JSON.parse(snapshot);
 if(Array.isArray(saved))library=saved.filter(p=>validLesson(p));
 else if(saved){
  if(saved.version!==1)throw Error();
  const rows=saved.rows.map(r=>({...r,questions:r.questions.map(i=>saved.questions[i])}));
  if(!rows.every(validLesson))throw Error();
  library=rows
 }
}catch{locked=true}
const localPreview=['127.0.0.1','localhost'].includes(location.hostname);
try{$('published-game-url').value=localPreview?baseAddress(location.href):(localStorage.getItem(SITE)||baseAddress(location.href));}catch{$('published-game-url').value='';}
function routeCaption(){
 const forest=$('assignment-route').value==='forest';
 $('export-lesson').textContent=forest?'Download Forest Quest file':'Download campaign file';
}
routeCaption();
$('assignment-route').addEventListener('change',routeCaption);
$('published-game-url').addEventListener('input',()=>{
 clearLink('Game address changed. Create a new student link.');
});
function forSharing(p){
 const draft={...p};
 delete draft.route;
 if($('assignment-route').value==='forest')draft.route='forest';
 return draft;
}
window.AssignmentLinks.forSharing=forSharing;
$('assignment-route').addEventListener('change',()=>clearLink('Route changed. Create a new student link.'));
async function create(p){
 const address=$('published-game-url').value, requestedDraft=JSON.stringify(p);
 const revision=clearLink('Preparing student link…');
 try{
  const base=baseAddress(address),url=await link(forSharing(p),base);
  if(revision!==linkRevision)return;
  if($('published-game-url').value!==address||JSON.stringify(TeacherMode.current())!==requestedDraft){
   throw Error('The draft or game address changed. Create a new student link.');
  }
  $('student-link').value=url;
  $('copy-assignment-link').disabled=false;
  $('try-assignment-link').href=url;
  $('try-assignment-link').hidden=false;
  try{localStorage.setItem(SITE,base);}catch{}
  if(new URL(url).protocol==='http:'){notify('Local preview only. This link works on this computer. For students, use the HTTPS address hosting this version or download the file.');return;}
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
const FOLDERS=LIBRARY+'-folders';
function checkPath(path){
 if(typeof path!=='string'||path.length>1024||path.split('/').some(s=>!s.trim()||s!==s.trim()||s.length>80||/[\\\x00-\x1f]/.test(s)))throw Error('Use a folder name of 1–80 characters without slashes.');
 return path
}
function parent(path){return path.split('/').slice(0,-1).join('/')}
function tree(){
 const data=JSON.parse(localStorage.getItem(FOLDERS)||'{"paths":[],"locations":{}}');
 return data
}
function writeTree(data){localStorage.setItem(FOLDERS,JSON.stringify(data));try{localStorage.setItem(dirtyKey,'1')}catch{}}
function storeBoth(next,data){
 const old=localStorage.getItem(FOLDERS);
 writeTree(data);
 try{writeLibrary(next)}
 catch(err){if(old===null)localStorage.removeItem(FOLDERS);else localStorage.setItem(FOLDERS,old);throw err}
 library=next;renderLibrary()
}
function requireFolder(data,path){
 if(path!==''&&!data.paths.includes(path))throw Error('Folder no longer exists. Reopen My reviews.')
}
function createFolder(base,name){
 const data=tree();requireFolder(data,base);
 if(name.includes('/'))throw Error('Create one folder at a time.');
 const path=checkPath((base?base+'/':'')+name.trim());
 if(data.paths.some(x=>x.toLowerCase()===path.toLowerCase()))throw Error('That folder already exists here.');
 data.paths.push(path);writeTree(data);return path
}
function moveReview(id,path){
 const data=tree();requireFolder(data,path);
 if(!library.some(p=>p.libraryId===id))throw Error('Open a saved review first.');
 if(path)data.locations[id]=path;else delete data.locations[id];
 writeTree(data)
}
function changeFolder(path,name){
 const data=tree();requireFolder(data,path);
 if(!path)throw Error('Choose a folder first.');
 const inside=x=>x===path||x.startsWith(path+'/');
 if(name===null){
  if(data.paths.some(p=>p!==path&&inside(p))||library.some(p=>inside(data.locations[p.libraryId]||'')))throw Error('Move the contents first. Only empty folders can be removed.');
  data.paths=data.paths.filter(x=>x!==path);writeTree(data);return parent(path)
 }
 if(name.includes('/'))throw Error('Use a name without slashes.');
 const target=checkPath((parent(path)?parent(path)+'/':'')+name.trim());
 if(data.paths.some(x=>x!==path&&x.toLowerCase()===target.toLowerCase()))throw Error('That name is already in use.');
 const rename=x=>inside(x)?checkPath(target+x.slice(path.length)):x;
 data.paths=data.paths.map(rename);
 for(const id of Object.keys(data.locations))data.locations[id]=rename(data.locations[id]);
 writeTree(data);return target
}
function backup(){
 const data=tree();
 const locations=library.map(p=>data.locations[p.libraryId]||'');
 return JSON.stringify({format:'forest-path-reviews',version:2,reviews:library,folders:data.paths,locations})
}
function restore(text,commit=false){
 const data=JSON.parse(text);
 if(data?.format!=='forest-path-reviews'||![1,2].includes(data.version)||!Array.isArray(data.reviews))throw Error('Choose a Forest Path review backup.');
 const folders=tree(),before=folders.paths.length;
 const paths=data.version===1?[]:data.folders;
 if(!Array.isArray(paths)||(!paths.length&&!data.reviews.length)||data.version===2&&(!Array.isArray(data.locations)||data.locations.length!==data.reviews.length))throw Error('Invalid folder backup.');
 for(const path of paths.map(checkPath).sort((a,b)=>a.length-b.length)){
  requireFolder(folders,parent(path));if(!folders.paths.includes(path))folders.paths.push(path)
 }
 const next=library.slice();
 const content=q=>JSON.stringify({...q,libraryId:undefined});
 let renamed=0;
 for(const [index,item] of data.reviews.entries()){
  const path=data.version===1?'':data.locations[index];requireFolder(folders,path);
  if(!validLesson(item)||!item.name.trim())throw Error('Invalid review in backup. Nothing was restored.');
  const saved=structuredClone(item);
  const base=item.name;
  let number=2;
  while(next.some(q=>q.name===saved.name)){
   if(next.some(q=>q.name===saved.name&&content(q)===content(saved)&&(folders.locations[q.libraryId]||'')===path))break;
   saved.name=base.slice(0,87)+' (copy '+(number++)+')';
  }
  if(next.some(q=>q.name===saved.name))continue;
  if(saved.name!==base)renamed++;
  saved.libraryId='saved:'+crypto.randomUUID();
  if(path)folders.locations[saved.libraryId]=path;
  next.push(saved);
 }
 const added=next.length-library.length;
 const created=folders.paths.length-before;
 if(commit&&(added||created))storeBoth(next,folders);
 return {added,renamed,created}
}
function update(original,p){
 const id=original?.libraryId;
 const index=library.findIndex(item=>item.libraryId===id);
 if(!id?.startsWith('saved:')||index<0)throw Error('Open a saved review first.');
 if(!validLesson(p)||!p.name.trim())throw Error('Give your review a name and at least one valid question.');
 if(JSON.stringify(original)!==JSON.stringify(library[index]))
  throw Error('The library changed. Export your draft and reopen the latest review.');
 if(library.some(item=>item.libraryId!==id&&item.name.trim().toLowerCase()===p.name.trim().toLowerCase()))
  throw Error('Another review uses that name. Choose a different name.');
 const next=library.slice();
 next[index]={...structuredClone(p),name:p.name.trim(),libraryId:id};
 writeLibrary(next);library=next;renderLibrary();
 return entries().find(item=>item.id===id)
}
window.TeacherSetLibrary={entries,backupNeeded:()=>locked?'Storage unavailable. Export your work.':localStorage.getItem(dirtyKey)?'Changes since last backup. Back up your reviews.':'',backedUp:()=>localStorage.removeItem(dirtyKey),backup,restore,update,tree,parent,createFolder,moveReview,changeFolder,save(p,path=''){
 if(!validLesson(p))throw Error('Choose at least one valid question first.');
 const saved=structuredClone(p);saved.libraryId='saved:'+crypto.randomUUID();
 const base=saved.name;let number=2;while(library.some(q=>q.name===saved.name))saved.name=base.slice(0,88)+' (copy '+(number++)+')';
 const next=[...library,saved],data=tree();requireFolder(data,path);if(path)data.locations[saved.libraryId]=path;storeBoth(next,data);return entries().find(s=>s.id===saved.libraryId);
},delete(id){
 if(id.startsWith('builtin:'))throw Error('Built-in sets cannot be deleted.');
 if(!library.some(p=>p.libraryId===id))throw Error('Saved set no longer exists.');
 const next=library.filter(p=>p.libraryId!==id),data=tree();delete data.locations[id];storeBoth(next,data);
}};
$('save-question-set').onclick=()=>{try{TeacherSetLibrary.save(TeacherMode.current());notify('A separate copy was saved to the device library.');}catch(e){notify(e.message+' Export the assignment to keep a backup.');}};
$('make-assignment-link').onclick=()=>create(TeacherMode.current());$('copy-assignment-link').onclick=async()=>{try{await navigator.clipboard.writeText($('student-link').value);notify('Student link copied. Paste it into your Google Classroom assignment.');}catch{$('student-link').focus();$('student-link').select();notify('Select and copy the link above using Ctrl+C.');}};renderLibrary();
const assigned=document.createElement('section');assigned.id='linked-assignment';assigned.className='assignment-card';assigned.hidden=true;assigned.innerHTML='<span class="eyebrow">YOUR ASSIGNED QUEST</span><h2 id="linked-assignment-name"></h2><p id="linked-assignment-details"></p><div class="title-actions"><button id="linked-assignment-start" class="primary">Start assigned quest →</button><button id="linked-assignment-continue">Continue this assignment</button></div><p id="linked-assignment-status" role="status" aria-live="polite"></p>';
$('title').insertBefore(assigned,$('title').querySelector('.title-actions'));let current=null,currentId=null,loadVersion=0,confirmed=false;
async function openLink(){const version=++loadVersion,token=new URLSearchParams(location.hash.slice(1)).get('quest');assigned.hidden=!token;current=null;currentId=null;confirmed=false;$('linked-assignment-start').textContent='Start assigned quest →';if(!token)return;$('linked-assignment-start').disabled=true;$('linked-assignment-continue').disabled=true;$('linked-assignment-name').textContent='Loading your assignment…';$('linked-assignment-details').textContent='';$('linked-assignment-status').textContent='';try{const p=await decode(token),id=await identity(p);if(version!==loadVersion)return;current=p;currentId=id;$('linked-assignment-name').textContent=p.name;$('linked-assignment-details').textContent=`${p.route==='forest'?'Forest Quest · four encounters':'Full campaign'} · ${p.questions.length} questions · ${p.difficulty} practice · ${p.pace||'standard'} battles`;$('linked-assignment-start').disabled=false;refreshContinue();}catch(e){if(version===loadVersion){$('linked-assignment-name').textContent='Assignment could not load';$('linked-assignment-status').textContent=e.message+' Ask your teacher for the full assignment link.';}}}
function refreshContinue(){if(currentId)$('linked-assignment-continue').disabled=!GameModes.hasLinkedSave(currentId);}
$('linked-assignment-start').onclick=()=>{if(!current)return;if(GameModes.hasLinkedSave(currentId)&&!confirmed){confirmed=true;$('linked-assignment-start').textContent='Confirm restart assignment';$('linked-assignment-status').textContent='This assignment already has progress. Continue it, or click again to restart.';return;}GameModes.startLinked(current,currentId);confirmed=false;refreshContinue();};$('linked-assignment-continue').onclick=()=>{if(currentId)GameModes.continueLinked(currentId);};
const originalTitle=GameModes.title;GameModes.title=()=>{originalTitle();refreshContinue();};window.addEventListener('hashchange',openLink);openLink();
})();
