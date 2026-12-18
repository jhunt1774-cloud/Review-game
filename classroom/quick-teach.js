// Keep TeacherMode as the one assignment draft. Never edit library entries in place.
(()=>{
 const $=id=>document.getElementById(id),teacher=$('teacher'),home=$('workspace-home');
 if(!home||document.documentElement.hasAttribute('data-raven-road'))return;
 const main=document.createElement('section');main.id='quick-teach';
 teacher.querySelector('.teacher-heading p').textContent='Start with a worksheet, pick saved questions or write your own.';
 main.innerHTML=`
 <div id="qt-drop" style="border:2px dashed #bb9957;border-radius:12px;padding:12px;margin:10px 0;background:#18382f">
 <strong>Make a lesson from a worksheet</strong>
 <input type="file" id="qt-file-picker" accept=".pdf,.docx,.txt" hidden>
 <button type="button" id="qt-choose">Choose a file</button>
 <label>Drop a PDF or Word file here, or paste questions below
 <textarea id="qt-direct" rows="2" style="width:100%;box-sizing:border-box;min-height:3em" placeholder="Copy questions and choices from Word, then press Ctrl + V here"></textarea></label>
 <button id="qt-read" hidden>Review questions</button><span id="qt-hint" role="status"></span>
 </div>
 <div class="qt-top"><button id="my-reviews">My reviews</button><button id="question-library">Question library</button><button id="skill-open">Choose standards</button><button id="qt-pick">Browse banks</button><button id="qt-write">Write a question</button><button id="qt-import">Other imports</button><button id="qt-paste" hidden>Paste questions</button><button id="qt-results">Results</button><button id="qt-more">Advanced tools</button></div>
 <div class="qt-columns">
 <section><div id="qt-library"><div id="review-tools" hidden>
 <p>Saved in this browser. Keep a backup before changing devices or clearing browser data.</p>
 <button id="review-backup">Back up all reviews</button> <button id="review-restore">Restore backup</button>
 <input hidden type="file" id="review-input" accept=".json"><p role="status" id="review-note"></p></div>
 <div id="standards-tools" hidden>
 <label>1. Subject<select id="skill-subject"><option>Math</option></select></label>
 <label>2. Grade level<select id="skill-grade"><option>4</option><option>5</option><option selected>6</option><option>7</option><option>8</option><option value="HS">High school (9–12)</option></select></label>
 </div><div id="question-tools" hidden>
 <label>Source<select id="question-source"><option value="forms">Math practice · Grades 4–8</option><option selected value="saved">My reviews</option><option value="all">All questions</option><option value="built">Built-in only</option></select></label>
 <label>Subject<select id="question-topic"></select></label>
 <label>Grade<select id="bank-grade"><option value="">Any grade</option><option>4</option><option>5</option><option>6</option><option>7</option><option>8</option><option value="HS">High school</option></select></label><button id="question-add">Add selected</button><button id="question-all">Select matches</button><button id="question-reset">Clear selection</button>
 <p id="question-count" role="status"></p></div>
 <label><span id="search-caption">Find questions</span><input id="qt-search" type="search" placeholder="Bank, subject or question text"></label><div id="qt-list"></div>
 <div id="skill-footer" hidden>
 <strong>4. Questions per standard</strong>
 <div id="skill-counts" style="display:flex;flex-wrap:wrap;gap:6px 16px;margin:6px 0;max-height:130px;overflow:auto"></div>
 <button id="skill-even" type="button" hidden>Split evenly</button>
 <div class="qt-top"><label>Total questions<input id="skill-total" type="number" min="1" max="40" value="6" required></label>
 <button id="skill-make" class="primary">Add questions</button></div>
 <p id="skill-note" role="status"></p>
 <a id="skill-official" style="color:inherit" target="_blank" rel="noopener noreferrer">Ohio subject guide ↗</a>
 </div></div>
 <form id="qt-form" hidden><label>Topic<select id="qt-topic"></select></label>
 <label>Question<textarea id="qt-text" required maxlength="1000" rows="2"></textarea></label>
 <fieldset><legend>Select the correct answer</legend>${[0,1,2,3].map(i=>'<div class="qt-answer"><input type="radio" name="right" required value="'+i+'" aria-label="Mark '+ 'ABCD'[i]+' correct"><input required maxlength="300" aria-label="Answer '+ 'ABCD'[i]+'" placeholder="Answer '+ 'ABCD'[i]+'" id="qt-a'+i+'"></div>').join('')}</fieldset>
 <label>Explanation (optional)<input id="qt-why" maxlength="1500"></label><button id="qt-submit" class="primary">Add to bank</button> <button type="button" hidden id="qt-cancel">Cancel</button></form></section>
 <section><div class="qt-top"><strong id="qt-count"></strong><button id="qt-empty">New review</button></div>
 <details id="history-options"><summary>Practice options · class and question history</summary>
 <label>Class<select id="history-room"></select></label>
 <label>Group or learner code (optional)<input id="history-group" maxlength="48" placeholder="Period 2 or anonymous code"></label>
 <label style="display:flex;align-items:center;gap:8px"><input style="width:auto;margin:0" type="checkbox" id="history-words" checked> Vocabulary · up to 1 in 5 questions</label>
 <label>Balance<select id="history-level"><option value="">Automatic</option><option value="0">Prefer foundational</option><option value="1">Prefer application</option><option value="2">Prefer challenge</option></select></label>
 <label style="display:flex;align-items:center;gap:8px"><input style="width:auto;margin:0" type="checkbox" id="history-new" checked> Only unassigned questions</label>
 <label style="display:flex;align-items:center;gap:8px"><input style="width:auto;margin:0" type="checkbox" id="history-missed"> Prioritize selected skills missed in class reports</label>
 <p>Local history counts created student links and assignment downloads. Saved reviews are reserved separately. Reset for a new year or use a new group code.</p>
 <button id="history-reset">Reset group history</button> <button id="history-allow">Clear exclusions</button></details>
 <small id="history-note" role="status"></small>
 <label>Review name<input id="qt-name" maxlength="80"></label><small id="save-path"></small>
 <div id="qt-selected"></div>
 <p id="qt-status" role="status"></p>
 <div class="qt-top"><button id="qt-try">Preview questions</button><button id="qt-save">Save review</button><button id="qt-fresh" hidden>Fresh copy</button><button id="qt-save-copy" hidden>Save as copy</button><button id="qt-share" class="primary">Assign</button><button id="qt-download">Export bank</button></div>
 <div id="qt-links" hidden><label>Student activity<select id="qt-mode"><option value="quest">Forest Quest · 4 encounters</option><option value="campaign">Full RPG campaign</option><option value="champions">Champions Arena</option></select></label><label id="qt-timing">Link reminder<select id="qt-duration"></select></label><label id="extension-options">After assigned questions<select id="extension-mode"><option value="auto">Fresh math when supported · repeat other items</option><option value="adaptive">Adaptive math · focus on missed skills</option><option value="repeat">Repeat only my questions</option></select><small>Extra practice never changes the assigned score.</small></label><details id="study-options"><summary>Practice &amp; Review · optional</summary><label><input type="checkbox" id="study-repeat" style="width:auto"> Let students practice this review separately</label><div id="study-picks" style="max-height:140px;overflow:auto"></div></details><button id="qt-file" class="primary">Download assignment</button><button id="qt-arena" hidden>Try in Arena</button><p class="small" id="qt-note"></p>
 <button id="qt-make">Create student link</button><input readonly id="qt-url" aria-label="Student link" hidden><button id="qt-copy" hidden>Copy link</button>
 <button id="qt-options">More assignment options</button></div>
 <p class="small">Saved banks stay on this device. Export a bank for reuse or assign it to students.</p></section></div>`;
 home.before(main);
 $('qt-library').after($('qt-links'));
 function closeSharing(){
  if(!$('qt-links').hidden){$('qt-library').hidden=false;$('qt-links').hidden=true}
  $('qt-share').setAttribute('aria-expanded','false')
 }
 const back=document.createElement('button');back.textContent='Quick setup';back.id='qt-back';
 teacher.querySelector('.teacher-heading').append(back);
 const say=text=>$('qt-status').textContent=text;
 const draft=()=>TeacherMode.current();
 const key=q=>q.standardMeta?.practiceFamily||q.text.trim().toLowerCase().replace(/\s+/g,' ')+JSON.stringify(q.standardMeta?.mathModel||q.mathModel||null);
 function button(text,fn){const el=document.createElement('button');el.type='button';el.textContent=text;el.onclick=fn;return el}
 let opened=null;
 function refresh(){
  invalidate();const d=draft(),n=d.questions.length;closeSharing();
  window.ReviewRecovery?.track(d,opened);
  $('qt-count').textContent=n+' question'+(n===1?'':'s');
  $('qt-name').value=d.name;
  folders.destination(opened);
  $('qt-save').textContent=opened?'Update review':'Save review';
  $('qt-fresh').hidden=!opened||!n;
  window.ReviewHistoryUI?.summary();
  $('qt-save-copy').hidden=!opened;$('qt-save-copy').disabled=!n;
  for(const k of ['save','download','share','arena','try'])$('qt-'+k).disabled=!n;
  $('qt-selected').replaceChildren(...d.questions.map((q,i)=>{
   const row=document.createElement('div');row.className='qt-line';
   const label=document.createElement('details'),prompt=document.createElement('summary');prompt.textContent=(i+1)+'. '+q.text;label.append(prompt);
   const diagram=MathModels.render(q);if(diagram)label.append(diagram);
   q.answers.forEach((text,j)=>{const a=document.createElement(j===q.correct?'strong':'div');a.textContent=(j===q.correct?'✓ ':'')+text;label.append(a)});
   const remove=button('×',()=>{const now=draft();now.questions.splice(i,1);if(now.questions.length)TeacherMode.load(now);else{TeacherMode.clear();$('lesson-name').value=now.name;$('qt-name').dataset.edited='1'}refresh();say('Removed from the draft.')});
   remove.setAttribute('aria-label','Remove question '+(i+1));if(q.standardMeta?.sourceId||q.standardMeta?.practiceFamily){
    label.append(button('Replace',()=>replaceItems(i)),button('Exclude from group',()=>{if(editing)return say('Finish editing first.');builder.exclude(q);remove.click();builder.summary()}))
   }
   row.append(label,button('Edit',()=>edit(q,i)),remove);return row
  }));
  if(!n)$('qt-selected').textContent='Add questions, then check the answers and save your review.';
 }
 function add(questions,name){
  const d=draft(),seen=new Set(d.questions.map(key)),before=d.questions.length;
  for(const q of questions)if(!seen.has(key(q))){seen.add(key(q));d.questions.push({...structuredClone(q),id:d.questions.length})}
  if(!before&&name&&(!$('qt-name').dataset.edited))d.name=name;
  if(!validLesson(d)){say('Check your question and answers, or start a smaller bank.');return false}
  if(d.questions.length===before){say('These questions are already in your draft.');return false}
  TeacherMode.load(d);refresh();say('Added '+(d.questions.length-before)+' new question'+(d.questions.length-before===1?'':'s')+'.');return true
 }
 let view='banks';
 const chosen=new Map();
 $('question-library').onclick=()=>{
  const topics=[...new Set(TeacherSetLibrary.entries().concat(window.ForestReviewBanks||[]).flatMap(s=>s.topics))].sort();
  $('question-topic').replaceChildren(new Option('Any subject',''),...topics.map(t=>new Option(t,t)));
  showView('questions')
 };
 $('bank-grade').onchange=$('question-source').onchange=$('question-topic').onchange=browse;
 $('question-reset').onclick=()=>{chosen.clear();browse()};
 $('question-add').onclick=()=>{
  if(add([...chosen.values()],'Combined review')){chosen.clear();browse()}
 };
 function questions(all,term,out){
  const scope=$('question-source').value,topic=$('question-topic').value;
  if(scope==='forms')all=builder.manual();
  const matches=new Map(),used=new Set(draft().questions.map(key));
  for(const s of all){
   if(scope==='saved'&&s.builtin||scope==='built'&&!s.builtin)continue;
   for(const q of s.lesson.questions){
    const grade=q.standardMeta?.grade||q.mathGrade||s.grades?.length===1&&s.grades[0];
    if($('bank-grade').value&&String(grade)!==$('bank-grade').value)continue;
    const tags=[s.lesson.name,q.topic,q.standard,q.difficulty,grade&&'Grade '+grade].filter(Boolean).join(' · ');
    if(topic&&topic!==q.topic||!(tags+' '+q.text).toLowerCase().includes(term))continue;
    if(!matches.has(key(q)))matches.set(key(q),{q,tags})
   }
  }
  for(const id of used)chosen.delete(id);
  function count(){
   $('question-add').disabled=!chosen.size;
   $('question-count').textContent=matches.size+' matches · '+chosen.size+' selected across searches';
  }
  count();
  $('question-all').onclick=()=>{for(const [id,{q}] of matches)if(!used.has(id))chosen.set(id,q);browse()};
  const rows=[...matches];let offset=0;
  function more(){
   for(const [id,{q,tags}] of rows.slice(offset,offset+40)){
    const row=document.createElement('label'),box=document.createElement('input'),meta=document.createElement('small');
    box.type='checkbox';box.style.width='auto';box.disabled=used.has(id);box.checked=box.disabled||chosen.has(id);
    box.onchange=()=>{if(box.checked)chosen.set(id,q);else chosen.delete(id);count()};
    meta.textContent=tags+' · Answer: '+q.answers[q.correct];
    row.append(box,' '+q.text,document.createElement('br'),meta);out.append(row);
   }
   offset+=40;
   if(offset<rows.length){const next=button('Show more',()=>{next.remove();more()});out.append(next)}
  }
  more();
  if(!rows.length)out.textContent='Save a review or choose All questions to include built-in banks.'
 }
 const builder=ReviewBuilder({draft,browse,showView,add});
 window.ReviewHistoryUI=builder;
 function replaceItems(i){
  if(editing)return say('Finish editing first.');
  try{
   const d=draft(),all=i===undefined;
   const next={...d,questions:builder.fresh(d.questions,i)};
   if(all)next.name=d.name.slice(0,68)+' (fresh)';
   if(!validLesson(next))throw Error('Check the review size.');
   TeacherMode.load(next);if(all)opened=null;refresh();
   say(all?'Fresh draft ready. Save to keep both reviews.':'Question replaced in this draft.')
  }catch(err){say(err.message)}
 }
 $('qt-fresh').onclick=()=>replaceItems();
 function showView(mode){
  $('standards-tools').hidden=$('skill-footer').hidden=mode!=='skills';
  $('search-caption').textContent=mode==='skills'?'3. Choose standards':mode==='reviews'?'Search all folders':'Find questions';
  $('qt-search').placeholder=mode==='skills'?'Search by skill or standard (optional)':'Review, subject or question text';
  $('standards-tools').style.cssText=mode==='skills'?'display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px;align-items:end':'';
  $('skill-note').style.gridColumn='1/-1';
  view=mode;$('question-tools').hidden=mode!=='questions';$('review-tools').hidden=mode!=='reviews';
  $('qt-search').value='';openList();browse();if(mode==='skills')$('skill-subject').focus()
 }
 const folders=reviewFolders({browse,button});
 $('my-reviews').onclick=()=>showView('reviews');
 $('review-backup').onclick=()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([TeacherSetLibrary.backup()],{type:'application/json'}));
  a.download='Forest-Path-Reviews-'+new Date().toISOString().slice(0,10)+'.json';
  a.click();TeacherSetLibrary.backedUp();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  $('review-note').textContent='Keep the downloaded file somewhere safe. It contains your saved reviews and answer keys.'
 };
 $('review-restore').onclick=()=>$('review-input').click();
 $('review-input').onchange=async ev=>{
  const file=ev.target.files[0];if(!file)return;
  ev.target.value='';
  try{
   if(file.size>128000000)throw Error('Backup too large.');
   const text=await file.text(),plan=TeacherSetLibrary.restore(text);
   if(!plan.added&&!plan.created){$('review-note').textContent='All reviews are already saved.';return}
   if(!confirm('Add '+plan.added+' review(s) and '+plan.created+' folders? '+plan.renamed+' will receive a new name. Existing reviews stay unchanged.'))return;
   const result=TeacherSetLibrary.restore(text,true);$('qt-search').value='';browse();
   $('review-note').textContent='Restored '+result.added+' review(s) and '+result.created+' folders.'
  }catch(err){$('review-note').textContent='Restore failed. '+err.message}
 };
 function browse(){
  const term=$('qt-search').value.trim().toLowerCase(),out=$('qt-list');out.replaceChildren();
  const all=TeacherSetLibrary.entries().concat(window.ForestReviewBanks||[]).sort((a,b)=>Number(a.builtin)-Number(b.builtin));
  if(view==='skills')return builder.list(out,term);
  if(view==='questions')return questions(all,term,out);
  $('review-backup').disabled=!all.some(s=>!s.builtin);
  const folder=view==='reviews'?folders.render(all,opened):null;
  for(const item of all){
   if(folder&&(item.builtin||(!term&&folder.location(item.id)!==folders.current())))continue;
   const d=item.lesson,qs=d.questions;
   const matched=((folder?folder.location(item.id)+' ':'')+d.name+' '+item.topics.join(' ')).toLowerCase().includes(term)?qs:qs.filter(q=>key(q).includes(term));
   if(!matched.length)continue;
   const row=document.createElement('details'),title=document.createElement('summary');
   title.textContent=d.name+' · '+matched.length+(item.builtin?'':' · Saved');
   if(view==='reviews'){
    const line=document.createElement('div');line.className='qt-line';
    const label=document.createElement('strong');label.textContent=(term&&folder.location(item.id)?folder.location(item.id)+' / ':'')+d.name+' · '+qs.length;
    line.append(label,button('Open',()=>{
     if(draft().questions.length&&!confirm('Replace the current draft? Unsaved edits will be lost.'))return;
     opened=d;TeacherMode.load(structuredClone(d));refresh();say('Editing '+d.name+'. Use Save as copy to keep both versions.');
     $('qt-share').scrollIntoView({block:'center'})
    }),button('Combine',()=>add(qs,d.name)),folder.move(item));out.append(line);continue
   }
   row.append(title,button('Add '+matched.length+' to draft',()=>add(matched,d.name)));
   row.ontoggle=()=>{if(!row.open||row.dataset.loaded)return;row.dataset.loaded='1';
    for(const q of matched)row.append(button('+  '+q.text,()=>add([q],d.name)))};
   out.append(row)
  }
  if(!out.children.length)out.textContent=folder&&!term?'No reviews directly in this folder.':'No matching questions. Try a shorter search or write one.';
 }
 function quick(){if(editing)stopEdit();teacher.classList.add('qt-simple');refresh();$('skill-open').click()}
 function advanced(){opened=null;watch.takeRecords();teacher.classList.remove('qt-simple')}
 back.onclick=quick;
 const zone=$('qt-drop'),source=$('qt-direct'),picker=$('qt-file-picker');
 function openReview(file){
  if(editing){$('qt-hint').textContent='Finish editing the current question first.';return}
  if(file&&!/\.(pdf|docx|txt)$/i.test(file.name)){
   $('qt-hint').textContent='Choose a PDF, DOCX or TXT. For CSV and JSON, use Import file.';return
  }
  if(!file&&!source.value.trim())return;
  $('qt-hint').textContent='';
  DocumentQuestions.start(main,file,source.value);
 }
 $('qt-choose').onclick=()=>picker.click();
 picker.onchange=()=>{if(picker.files.length)openReview(picker.files[0]);picker.value=''};
 zone.ondragover=ev=>{ev.preventDefault();zone.style.borderColor='#fff'};
 zone.ondragleave=()=>zone.style.borderColor='';
 zone.ondrop=ev=>{
  ev.preventDefault();zone.ondragleave();
  if(ev.dataTransfer.files.length!==1){$('qt-hint').textContent='Drop one worksheet at a time.';return}
  openReview(ev.dataTransfer.files[0])
 };
 source.onpaste=ev=>{
  const text=ev.clipboardData?.getData('text/plain');
  if(!text)return;
  ev.preventDefault();
  source.setRangeText(text,source.selectionStart,source.selectionEnd,'end');
  $('qt-read').hidden=false;
  openReview()
 };
 source.oninput=ev=>{
  $('qt-read').hidden=!source.value.trim();
  if(ev.inputType==='insertFromPaste')openReview()
 };
 $('qt-read').onclick=()=>openReview();
 $('qt-paste').title='Paste a quiz or spreadsheet';
 $('qt-more').onclick=()=>{advanced();TeacherWorkspace.view('home')};
 $('qt-paste').onclick=()=>{$('qt-import').click();DocumentQuestions.paste()};
 $('qt-import').onclick=()=>{advanced();$('workspace-import').click()};
  const review=document.createElement('dialog');review.id='qt-preview';
 review.setAttribute('aria-label','Practice questions without scoring');
 review.innerHTML='<form method="dialog"><button>Close preview</button></form><p class="small">Teacher preview · No score recorded</p><strong id="qt-number"></strong><h3 id="qt-prompt"></h3><div id="qt-answers"></div><p role="status" id="qt-check"></p><button id="qt-prev">Previous</button> <button id="qt-next">Next</button>';
 document.body.append(review);
 function preview(i){
  const items=draft().questions,q=items[i];if(!q)return;
  $('qt-number').textContent='Question '+(i+1)+' of '+items.length;
  review.querySelector('.math-model')?.remove();
  const diagram=MathModels.render(q);
  if(diagram){diagram.style.cssText='max-width:420px;margin:8px auto';$('qt-prompt').after(diagram)}
  if(Number.isInteger(q.standardMeta?.depth))$('qt-number').textContent+=' · '+['Foundational','Application','Challenge'][q.standardMeta.depth];
  $('qt-prompt').textContent=q.topic==='Math'?MathModels.notation(q.text):q.text;$('qt-check').textContent='';
  $('qt-answers').replaceChildren(...q.answers.map((answer,j)=>button(q.topic==='Math'?MathModels.notation(answer):answer,()=>{
   $('qt-check').textContent=(j===q.correct?'Correct. ':'Correct answer: '+q.answers[q.correct]+'. ')+(q.explanation||'');
   $('qt-answers').children[q.correct].classList.add('qt-right')
  })));
  $('qt-prev').disabled=i===0;$('qt-prev').onclick=()=>preview(i-1);
  $('qt-next').textContent=i===items.length-1?'Done':'Next';
  $('qt-next').onclick=()=>i===items.length-1?review.close():preview(i+1);
  if(!review.open)review.showModal()
 }
 $('qt-try').onclick=()=>preview(0);
 $('qt-results').onclick=()=>{advanced();TeacherWorkspace.view('results')};
 let editing=null;
 function stopEdit(){
  editing=null;$('qt-form').reset();$('qt-submit').textContent='Add to bank';$('qt-cancel').hidden=true;
 }
 function edit(q,i){
  stopEdit();editing={index:i,original:JSON.stringify(q)};
  $('qt-write').click();$('qt-topic').value=q.topic;$('qt-text').value=q.text;
  q.answers.forEach((a,j)=>$('qt-a'+j).value=a);
  $('qt-form').elements.right.value=String(q.correct);$('qt-why').value=q.explanation||'';
  $('qt-submit').textContent='Update draft';$('qt-cancel').hidden=false;
  say('Editing question '+(i+1)+'. The original bank stays unchanged.')
 }
 $('qt-cancel').onclick=()=>{stopEdit();$('qt-pick').click();say('Edit canceled.')};
 function route(){
  invalidate();
  const mode=$('qt-mode').value,arena=mode==='champions',offline=location.protocol==='file:';
  $('extension-options').hidden=arena;
  $('extension-mode').onchange=invalidate;
  $('study-options').hidden=arena;
  $('qt-file').hidden=arena;$('qt-make').hidden=offline;
  $('qt-arena').hidden=!arena;$('qt-timing').hidden=arena||offline;
  $('qt-note').textContent=(offline?(arena?'Arena links need a hosted game.':'Download the assignment. Students open the game and choose Load assignment file.'):'Links contain questions and answer keys. Share only with your class.')+
   (arena?'':' Students select Download my results, then send you the file to import in Student results.');
  if(!arena){
   $('assignment-route').value=mode==='campaign'?'campaign':'forest';
   $('assignment-route').dispatchEvent(new Event('change'))
  }
 }
 $('qt-duration').innerHTML=$('beta-time').innerHTML;
 $('qt-duration').onchange=()=>{invalidate();$('beta-time').value=$('qt-duration').value;$('beta-time').dispatchEvent(new Event('change'))};
 function practiceList(){
  if($('qt-mode').value==='champions')return [];
  const list=[...$('study-picks').querySelectorAll('input:checked')].map(x=>x.lesson);
  if(list.length>3)throw Error('Choose up to three saved practice reviews.');
  return list
 }
 $('qt-file').onclick=()=>{
  const d=draft();if(!validLesson(d))return say('Review the draft before assigning it.');
  d.route=$('qt-mode').value==='campaign'?'campaign':'forest';
  try{d.strategy=$('extension-mode').value;d.study=practiceList();d.repeat=$('study-repeat').checked}catch(e){return say(e.message)}
  download(d,'-'+d.route);builder.record(d.questions);say('Assignment downloaded. Students can open it with Load assignment file.')
 };
 let revision=0;
 function invalidate(){revision++;$('qt-url').value='';$('qt-copy').hidden=$('qt-url').hidden=true}
 $('qt-share').onclick=()=>{
  if(!$('qt-links').hidden){closeSharing();return}
  if(editing)return say('Update or cancel your question before assigning.');
  $('qt-library').hidden=$('qt-form').hidden=true;$('qt-links').hidden=false;
  $('qt-share').setAttribute('aria-expanded','true');
  $('study-repeat').checked=false;
  $('study-options').open=false;
  const picks=$('study-picks');picks.replaceChildren();
  for(const item of TeacherSetLibrary.entries().filter(x=>!x.builtin)){
   const box=document.createElement('input'),label=document.createElement('label');
   box.type='checkbox';box.style.width='auto';box.lesson=item.lesson;
   label.append(box,' '+item.lesson.name+' · '+item.lesson.questions.length+' questions');picks.append(label)
  }
  $('study-options').onchange=invalidate;
  route();$('qt-duration').value=$('beta-time').value;
  $('qt-mode').focus({preventScroll:true});main.scrollIntoView({block:'start'})
 };
 $('qt-mode').onchange=route;
 $('qt-make').onclick=async()=>{
  invalidate();const token=revision;
  try{
   if(location.protocol==='file:')throw Error('Choose Download assignment to share a file from this computer.');
   const lesson=draft();if($('qt-mode').value!=='champions')lesson.strategy=$('extension-mode').value;if($('qt-mode').value==='quest')lesson.route='forest';
   let url=await AssignmentLinks.link(lesson,location.href);
   if($('qt-mode').value!=='champions'&&$('study-repeat').checked)url+='&repeat=1';
   for(const item of practiceList())url+='&study='+(await AssignmentLinks.link(item,location.href)).split('#quest=')[1];
   if(url.length>12000)throw Error('The class link is too long. Choose fewer practice reviews or questions.');
   if(token!==revision)return;
   $('qt-url').value=url.replace('#quest=',$('qt-mode').value==='champions'?'#champions=':'#quest=');
   $('qt-url').hidden=$('qt-copy').hidden=false;builder.record(lesson.questions);
   say('Ready to copy. Share only with your class. Links include answer keys.')
  }catch(err){say(err.message)}
 };
 $('qt-copy').onclick=async()=>{try{await navigator.clipboard.writeText($('qt-url').value);say('Link copied.')}catch{$('qt-url').select();say('Press Ctrl+C to copy.')}};
 $('qt-options').onclick=()=>{advanced();TeacherWorkspace.view('content');TeacherSetup.show(3);$('make-assignment-link').scrollIntoView({block:'center'})};
 $('qt-pick').onclick=()=>showView('banks');
 function openList(){closeSharing();if(editing)stopEdit();$('qt-library').hidden=false;$('qt-form').hidden=true;if(view!=='skills')$('qt-search').focus()};
 $('qt-write').onclick=()=>{closeSharing();$('qt-library').hidden=true;$('qt-form').hidden=false;$('qt-text').focus()};
 $('qt-topic').innerHTML=$('custom-topic').innerHTML;
 $('qt-search').oninput=browse;
 $('qt-name').oninput=()=>{$('lesson-name').value=$('qt-name').value;$('qt-name').dataset.edited='1';invalidate();AssignmentLinks.invalidate()};
 $('qt-empty').onclick=()=>{if(draft().questions.length&&!confirm('Clear this draft? Saved banks will stay on this device.'))return;
 opened=null;chosen.clear();stopEdit();TeacherMode.clear();delete $('qt-name').dataset.edited;refresh();if(view!=='skills')$('skill-open').click();say('')};
 $('qt-form').onsubmit=ev=>{
  ev.preventDefault();const answers=[0,1,2,3].map(i=>$('qt-a'+i).value.trim()),text=$('qt-text').value.trim();
  if(!text||answers.some(x=>!x)||new Set(answers.map(x=>x.toLowerCase())).size!==4)return say('Enter a question and four different answers.');
  if(editing){
   const d=draft(),i=editing.index;
   if(JSON.stringify(d.questions[i])!==editing.original)return say('Draft changed. Cancel and reopen this question.');
   if(d.questions.some((q,j)=>j!==i&&key(q)===key({text})))return say('This question is already in the draft.');

   d.questions[i]={...(d.questions[i].topic===$('qt-topic').value&&d.questions[i].text===text?d.questions[i]:{}),id:i,topic:$('qt-topic').value,text,answers,correct:Number(new FormData(ev.target).get('right')),explanation:$('qt-why').value.trim()};
   if(!validLesson(d))return say('Check the question and selected answer.');
   TeacherMode.load(d);stopEdit();refresh();$('qt-pick').click();say('Question updated in the draft.');return
  }
  if(add([{topic:$('qt-topic').value,text,answers,correct:Number(new FormData(ev.target).get('right')),explanation:$('qt-why').value.trim()}])){
   const topic=$('qt-topic').value;ev.target.reset();$('qt-topic').value=topic;$('qt-text').focus()
  }
 };
 function download(d,suffix){
  if(!validLesson(d))return say('Check the bank before downloading.');
  const file=URL.createObjectURL(new Blob([JSON.stringify(d,null,2)],{type:'application/json'}));
  const link=document.createElement('a');link.href=file;link.download=(d.name.replace(/[^a-zA-Z0-9 _-]/g,'').trim()||'question-bank')+suffix+'.json';
  link.click();setTimeout(()=>URL.revokeObjectURL(file),30000);
 }
 $('qt-download').onclick=()=>{download(draft(),'');say('Use Import file to open this bank on another device.')
 };
 function saveReview(copy){
  if(editing)return say('Finish editing the question first.');
  try{
   const d=draft();if(!$('qt-name').value.trim())return say('Name the review first.');
   if(opened&&!copy&&!confirm('Update “'+opened.name+'” with these '+d.questions.length+' questions?'))return;
   const saved=opened&&!copy?TeacherSetLibrary.update(opened,d):TeacherSetLibrary.save(d,folders.current());
   opened=saved.lesson;TeacherMode.load(opened);refresh();$('qt-search').value='';browse();
   say('Saved “'+opened.name+'” on this device.')
  }catch(err){say(err.message)}
 }
 $('qt-save').onclick=()=>saveReview(false);
 $('qt-save-copy').onclick=()=>saveReview(true);
 window.ForestReviewDraft={folder:folders.current,use:saved=>{opened=saved},append:qs=>add(qs)};
 $('qt-arena').onclick=()=>window.Champions.open(draft());
 for(const b of teacher.querySelectorAll('[id^=workspace-],#teacher-set-manager button'))b.addEventListener('click',advanced,true);
 window.ReviewRecovery?.init({refresh,open:d=>{opened=null;TeacherMode.load(d);refresh();browse()}});
 const watch=new MutationObserver(()=>{if(!teacher.hidden)quick()});watch.observe(teacher,{attributes:true,attributeFilter:['hidden']});
})();