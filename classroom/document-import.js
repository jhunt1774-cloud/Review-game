// Local document extraction. Files and extracted text are not uploaded to a service.
(()=>{'use strict';
const $=id=>document.getElementById(id);
function pastedRows(text){
 const rows=text.trim().split(/\r?\n/).filter(line=>line.trim()).map(line=>line.split('\t').map(x=>x.trim()));
 if(!rows.length||rows[0].length<5)return null;
 const heading=rows[0].map(x=>x.toLowerCase().replace(/[:.]/g,'').trim());
 const header=heading.some(x=>['question','question text','prompt'].includes(x));
 const at=(pattern,i)=>header?heading.findIndex(x=>pattern.test(x)):i;
 const prompt=at(/^(question( text)?|prompt)$/,0),answer=at(/^(correct( answer)?|answer( key)?|key)$/,5),why=at(/^(explanation|feedback)$/,6);
 const cols='abcd'.split('').map((x,i)=>at(new RegExp('^(?:(?:option|answer|choice) *)?['+x+(i+1)+']$'),i+1));
 if(header)rows.shift();
 if(cols.includes(-1)||rows.some(row=>row.length<5||row.length>7&&!header))return {questions:[],notes:['Use one row per question with columns Question, A, B, C, D, Correct and optional Explanation.']};
 const questions=rows.map((row,i)=>{
  const answers=cols.map(j=>row[j]||''),key=row[answer]||'';
  const correct=/^[A-D]$/i.test(key)?key.toUpperCase().charCodeAt(0)-65:answers.indexOf(key);
  return {number:i+1,text:row[prompt]||'',answers,correct:key?correct:-1,explanation:row[why]||''}
 });
 return {questions,notes:['Verify the answer key. Use A, B, C or D for correct answers.']}
}

function answerIndex(letter){return 'ABCDFGHI'.indexOf(letter.toUpperCase())%4}
// Word may omit automatic list markers when text is copied or extracted.
function wordBlocks(text){
 const lines=text.split('\n').map(x=>x.trim()).filter(Boolean);
 for(let i=0;i+4<lines.length;i++){
  if(!/\?$/.test(lines[i]))continue;
  const options=lines.slice(i+1,i+5);
  if(options.some(x=>/^(?:\(?[a-df-i][.):]|\d+[.)]\s|(?:correct\s+)?answer\b|explanation:)|\?$/i.test(x)))continue;
  if(lines[i+5]&&!/^(?:(?:correct\s+)?answer\b|explanation:|(?:question\s*)?\d+[.)]|.*\?$)/i.test(lines[i+5]))continue;
  for(let j=0;j<4;j++)lines[i+1+j]='ABCD'[j]+'. '+options[j].replace(/^[•●○▪]\s*/,'');
  i+=4
 }
 return lines.join('\n')
}
function worksheetLines(text){
 // Separate labels that a word processor or PDF placed on the same line.
 const pieces=text.replace(/\r\n?/g,'\n').replace(/\u00a0/g,' ')
  .split(/\banswer\s+key\b\s*:?/i);
 const body=wordBlocks(pieces.shift()).replace(/^[ \t_—–-]*(?=\d+[.)])/gm,'').replace(/^(?:Powered by Cognero|Page\s+\d+\s*$).*$/gim,'')
  .replace(/(^|\s)(?:Q(?:uestion)?\s*#?\s*(\d{1,3})[.):\-]?|#?(\d{1,3})[.):]|\((\d{1,3})\))\s*(?=\S)/gim,
   (all,space,q,n,p,offset,s)=>{
    if(n&&/[.:]$/.test(all)&&/\d/.test(s[offset+all.length]))return all;
    if(space&&space!=='\n'&&!q&&!p&&!/\n\s*$/.test(s.slice(Math.max(0,offset-6),offset))&&!/^\s/.test(all.slice(1))&&!/\s$/.test(all))return all;
    return '\n'+(q||n||p)+'. ';
   })
  .replace(/(^|\s)(\*?[ \t]*)(?:\(([A-DF-I])\)|([A-DF-I])[.):])\s*(?=\S)/gim,
    (_,space,star,a,b)=>'\n'+star.trim()+(a||b).toUpperCase()+'. ')
  .replace(/\s+((?:correct\s+)?answer\s*[:=]|explanation\s*:)/gi,'\n$1')
  .replace(/((?:correct\s+)?answer)\s*[:=]\s*\(?([A-DF-I])\)?(?=\s|$)/gi,'$1: $2');
 const key=pieces.join('\n').replace(/(\d+)\s*[,=]\s*([a-df-i])\b/gi,'$1. $2').replace(/(\d+)\s*(?:[.)\-:]|\s)\s*\(?([A-DF-I])\b/gi,'$1. $2');
 return (body+(pieces.length?'\nAnswer Key\n'+key:'')).split('\n');
}
function parse(text){
 if(text.includes('\t')&&!/^(?:\d+[.)]\s+)?[^\n]*\?\s*$/m.test(text)){const fromSheet=pastedRows(text);if(fromSheet)return fromSheet}
 const remember=(number,letter)=>{
  const n=Number(number),value=letter.toUpperCase();
  if(keys.has(n)&&keys.get(n)!==value){keys.set(n,null);notes.push('Conflicting answer key for question '+n+'. Choose manually.')}
  else keys.set(n,value)
 };
 const questions=[],keys=new Map(),notes=[];let current=null,lastChoice=-1,keyMode=false;let instruction='';const lines=worksheetLines(text);
for(const raw of lines){const line=raw.trim();if(!line)continue;
if(/^(?:what|how|which)\b.*\beach\b.*\?$/i.test(line)&&!/^\d/.test(line)&&lines.some(l=>/^\d+\.\s+\d/.test(l))){instruction=line+' ';continue;}if(/^answer\s*key\b/i.test(line)){keyMode=true;for(const m of line.matchAll(/(\d+)\s*[.)\-:]\s*([A-DF-I])\b/gi))remember(m[1],m[2]);continue;}if(keyMode){for(const m of line.matchAll(/(\d+)\s*[.)\-:]\s*([A-DF-I])\b/gi))remember(m[1],m[2]);continue;}
const explanation=line.match(/^Explanation\s*:\s*(.*)$/i);if(explanation&&current){current.explanation=explanation[1];lastChoice=-1;continue;}const answer=line.match(/^(?:correct\s+answer|answer)\s*:\s*([A-DF-I])\b/i);if(answer&&current){current.markers.push(answerIndex(answer[1]));lastChoice=-1;continue;}
const choice=line.match(/^\s*(\*)?\s*([A-DF-I])[.)]\s+(.+)$/i);if(choice&&current){lastChoice=answerIndex(choice[2]);current.answers[lastChoice]=choice[3].replace(/\s*(?:\(correct\)|✓)\s*$/i,'');if(choice[1]||/\(correct\)|✓\s*$/i.test(choice[3]))current.markers.push(lastChoice);continue;}
const question=line.match(/^(?:Question\s+)?(\d+)[.)]\s+(.+)$/i);if(question){if(instruction&&(!/^\d/.test(question[2])||question[2].includes('?')))instruction='';current={number:Number(question[1]),text:instruction+question[2],answers:['','','',''],correct:-1,explanation:'',markers:[]};questions.push(current);lastChoice=-1;continue;}
if(/\?$/.test(line)&&(!current||current.answers.every(Boolean))){current={number:questions.length+1,text:line,answers:['','','',''],correct:-1,explanation:'',markers:[]};questions.push(current);lastChoice=-1;continue;}
if(current){if(lastChoice>=0)current.answers[lastChoice]+=' '+line;else current.text+=' '+line;}}
for(const q of questions){
 if(/\b(?:table|graph|diagram|figure|chart|picture)\b/i.test(q.text))notes.push('Question '+q.number+' refers to a visual. Check that the data is in the question.');
 if(q.answers.some(x=>!x.trim()))notes.push('Question '+q.number+' needs all four choices.');
}
const numbers=new Map();questions.forEach(q=>numbers.set(q.number,(numbers.get(q.number)||0)+1));for(const q of questions){const marked=[...q.markers];if(keys.get(q.number)&&numbers.get(q.number)===1)marked.push(answerIndex(keys.get(q.number)));const unique=[...new Set(marked)];q.correct=unique.length===1&&keys.get(q.number)!==null?unique[0]:-1;if(unique.length>1)notes.push('Conflicting answer marks for question '+q.number+'.');if(numbers.get(q.number)>1)notes.push('Repeated question number '+q.number+': verify its answer manually.');delete q.markers;}return {questions,notes:[...new Set(notes)]};}
let pdfLibrary,wordLibrary;
async function loadPdfReader(){
 if(location.protocol!=='file:'){
  const pdf=await import('./document-libs/pdf.mjs');
  pdf.GlobalWorkerOptions.workerSrc=new URL('./document-libs/pdf.worker.mjs',location.href).href;
  return pdf;
 }
 // file: cannot import a sibling ES module. Load just the packaged PDF.js
 // sources, never the uploaded document, as JS. Use its in-page worker.
 const sources=await new Promise((resolve,reject)=>{
  const tag=document.createElement('script');
  tag.src='offline-pdf-reader.js';
  tag.onload=()=>{resolve(window.ForestPdfSources);delete window.ForestPdfSources;tag.remove()};
  tag.onerror=()=>{tag.remove();reject(Error('Offline PDF reader missing. Open the latest Studio build or paste the questions.'))};
  document.head.append(tag)
 });
 const moduleFrom=async source=>{
  const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
  try{return await import(url)}finally{URL.revokeObjectURL(url)}
 };
 await moduleFrom(sources.worker);
 return moduleFrom(sources.reader)
}
// A PDF may store the numerator and denominator as separate text runs.
function fractionRows(items){
 const runs=items.filter(i=>i.str?.trim()).map(i=>({i,x:i.transform[4],y:i.transform[5],h:i.height||10}));
 const labels=runs.filter(r=>/^[a-df-i][.)]$/i.test(r.i.str.trim()));
 if(!labels.length||runs.length>3000)return items;
 const skip=new Set(),combined=new Map();
 for(const label of labels){
  const {x,y,h}=label;
  const next=labels.filter(r=>r.x>x&&Math.abs(r.y-y)<h*.35);
  const end=Math.min(x+7*h,...next.map(r=>r.x));
  const near=runs.filter(r=>r.x>x&&r.x<end&&Math.abs(r.y-y)<h*1.12);
  const top=near.filter(r=>r.y>y+h*.24),bottom=near.filter(r=>r.y<y-h*.24);
  if(top.length!==1||bottom.length!==1||near.length!==2)continue;
  const a=top[0].i,b=bottom[0].i;
  if(Math.abs(a.transform[4]+a.width/2-b.transform[4]-b.width/2)>h*.55)continue;
  if(![a,b].every(i=>/^\$?\d+(?:\.\d+)?(?:\s*[a-z]+)?$/i.test(i.str.trim())))continue;
  skip.add(a);skip.add(b);
  combined.set(label.i,{...label.i,str:label.i.str.trim()+' '+a.str.trim()+'/'+b.str.trim(),hasEOL:true});
 }
 return items.filter(i=>!skip.has(i)).map(i=>combined.get(i)||i);
}
async function pdfText(file,progress){if(!pdfLibrary)pdfLibrary=await loadPdfReader();let task;try{task=pdfLibrary.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,useSystemFonts:true});const doc=await task.promise;if(doc.numPages>100)throw Error('This PDF has more than 100 pages. Import a smaller section.');let text='';for(let page=1;page<=doc.numPages;page++){progress('Reading PDF page '+page+' of '+doc.numPages+'…');const p=await doc.getPage(page),content=await p.getTextContent();let lastY=null;for(const item of fractionRows(content.items)){if(!('str'in item))continue;const y=item.transform[5];if(lastY!==null&&Math.abs(y-lastY)>3)text+='\n';text+=item.str+(item.hasEOL?'\n':' ');lastY=item.hasEOL?null:y;}text+='\n';p.cleanup();if(text.length>500000)throw Error('The extracted text is too large. Import a smaller section.');}if(text.replace(/\s/g,'').length<30)throw Error('This PDF has little readable text and may be scanned. Scanned pages need OCR; paste recognized text below or use a text-based PDF/DOCX.');return text;}catch(error){if(error.name==='PasswordException')throw Error('Password-protected PDFs are not supported. Use an unlocked copy.');throw error;}finally{await task?.destroy();}}
async function docxText(file){if(!wordLibrary)wordLibrary=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='./document-libs/mammoth.browser.js';script.onload=()=>resolve(window.mammoth);script.onerror=()=>{wordLibrary=null;reject(Error('Word reader could not load. Check that the document-libs folder was uploaded alongside index.html.'));};document.head.append(script);});const mammoth=await wordLibrary,result=await mammoth.extractRawText({arrayBuffer:await file.arrayBuffer()});if(result.value.length>500000)throw Error('The extracted Word text is too large. Import a smaller section.');return result.value;}
const panel=document.createElement('section');panel.className='teacher-box';panel.id='document-review';panel.hidden=true;panel.innerHTML='<h3>Review questions</h3><div id="lesson-actions" hidden><label>Lesson name<input id="lesson-title" maxlength="80"></label><button id="lesson-create" class="primary">Save lesson</button><button id="lesson-stop">Back</button><button id="lesson-fix">Next missing answer</button></div><p>Check each question and its correct answer before adding it to your bank.</p><p id="document-status" role="status"></p><label>Subject for these questions<select id="document-subject"></select></label><details id="document-source"><summary>View or edit source text</summary><label>Paste or edit questions<textarea id="document-text" rows="8" maxlength="500000"></textarea></label><p class="small">Recognized format: numbered questions, choices A–D or F–I inline or on separate lines, and Answer: B or an Answer Key section. For other layouts, edit the extracted text or add questions below. Tables and multiple columns may need correction.</p><div class="preset-buttons"><button id="document-parse">Find questions in this text</button></div></details><div class="preset-buttons"><button id="document-add-question">Add a question manually</button></div><div id="document-questions"></div><div class="preset-buttons"><button id="document-replace" class="primary">Use reviewed questions · replace draft</button><button id="document-append">Add to current review</button><button id="document-cancel">Close without importing</button></div>';
$('teacher').insertBefore(panel,$('teacher-subjects').parentElement);for(const domain of CS_DOMAINS){const option=document.createElement('option');option.value=domain;option.textContent=domain;$('document-subject').append(option);}
let draft=[],filename='Document questions',reading=false;
const anchor=document.createComment('worksheet review');
panel.before(anchor);
const style=document.createElement('style');
style.textContent='#quick-teach.reviewing #document-review>p:not([id]),#quick-teach.reviewing #document-source:not([open])+.preset-buttons{display:none} #quick-teach.reviewing #document-questions{max-height:none;overflow:visible} #quick-teach.reviewing #document-questions textarea{min-height:2.4em!important;padding:6px} #quick-teach.reviewing #lesson-actions:not([hidden]){display:flex;align-items:end;gap:8px;flex-wrap:wrap} #quick-teach.reviewing #lesson-actions label{flex:1;min-width:200px} #quick-teach.reviewing > :not(#document-review){display:none!important} #quick-teach #document-review:not([hidden]){display:block!important} #quick-teach.reviewing #document-replace,#quick-teach.reviewing #document-cancel{display:none!important} #document-questions select:invalid{outline:2px solid #b65e21}';
document.head.append(style);
function start(main,file,text){
 if(text.length>500000&&!file){$('qt-hint').textContent='Paste a smaller section of the worksheet.';return}
 if(reading||main.classList.contains('reviewing'))return;
 main.append(panel);main.classList.add('reviewing');panel.hidden=false;
 $('lesson-actions').hidden=false;
 $('lesson-title').value=(file?file.name.replace(/\.[^.]+$/,''):text.split(/\r?\n/).find(x=>x.trim())||'Review').trim().slice(0,80);
 $('document-append').hidden=!TeacherMode.current().questions.length;
 if(file){
  draft=[];render();$('document-text').value='';$('document-source').open=false;
  $('lesson-stop').disabled=true;
  $('teacher-file').onchange({target:{files:[file]}}).finally(()=>{$('lesson-stop').disabled=false});
 }else{
  paste();$('document-text').value=text;find()
 }
 panel.scrollIntoView({block:'start'})
}
function finish(){
 panel.hidden=true;
 if($('lesson-actions').hidden)return;
 $('lesson-actions').hidden=true;
 $('document-append').hidden=false;
 $('quick-teach').classList.remove('reviewing');anchor.after(panel)
}
$('lesson-stop').onclick=()=>{if(!reading){finish();draft=[];$('qt-direct').select();$('qt-drop').scrollIntoView({block:'start'})}};
function missing(){
 const selects=Array.from($('document-questions').querySelectorAll('select'));
 const unanswered=selects.filter(s=>s.value==='-1');
 $('lesson-fix').hidden=!unanswered.length;
 $('lesson-fix').textContent='Choose answers ('+unanswered.length+')';
 $('lesson-fix').onclick=()=>{unanswered[0]?.scrollIntoView({block:'center'});unanswered[0]?.focus()};
 $('lesson-create').disabled=!draft.length;
}
$('lesson-create').onclick=()=>{
 if(reading)return;
 try{
  const lesson=reviewed();
  lesson.name=$('lesson-title').value.trim()||'Review';
  if(TeacherMode.current().questions.length&&!confirm('Open this lesson in place of your current draft? Unsaved draft edits will be lost.'))return;
  const saved=TeacherSetLibrary.save(lesson,window.ForestReviewDraft?.folder()||'');
  TeacherMode.load(saved.lesson);window.ForestReviewDraft?.use(saved.lesson);finish();$('qt-back').click();
  $('qt-direct').value='';$('qt-read').hidden=true;
  $('qt-status').textContent='Saved “'+saved.lesson.name+'” on this device. Preview or assign it now.';
  $('qt-share').scrollIntoView({block:'center'});$('qt-share').focus()
 }catch(error){
  status(error.message,true);
  const n=error.message.match(/question (\d+)/i);
  if(n){const card=$('document-questions').children[Number(n[1])-1];card?.scrollIntoView({block:'center'});if(/choose the correct/i.test(error.message))card?.querySelector('select').focus()}
  else panel.scrollIntoView({block:'start'})
 }
};
function status(text,failed=false){$('document-status').textContent=text;$('import-status').textContent=text;$('import-status').dataset.result=failed?'error':'success';}
function render(){const box=$('document-questions');box.replaceChildren();for(const [i,q]of draft.entries()){const card=document.createElement('fieldset'),legend=document.createElement('legend');legend.textContent='Question '+(i+1);card.append(legend);card.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:12px 0;min-width:0';const field=(title,value,update)=>{const label=document.createElement('label'),input=document.createElement('textarea');label.textContent=title;input.rows=title==='Question'?2:1;input.style.cssText='width:100%;min-height:2.5em;box-sizing:border-box';if(!title.startsWith('Answer'))label.style.gridColumn='1/-1';input.value=value;input.maxLength=title==='Question'?1000:title.startsWith('Explanation')?1500:300;input.oninput=()=>update(input.value);label.append(input);card.append(label);};field('Question',q.text,v=>q.text=v);q.answers.forEach((a,j)=>field('Answer '+String.fromCharCode(65+j),a,v=>q.answers[j]=v));const label=document.createElement('label'),select=document.createElement('select');label.textContent='Correct answer · required';for(const [value,text]of [['-1','Choose the correct answer'],['0','A'],['1','B'],['2','C'],['3','D']]){const option=document.createElement('option');option.value=value;option.textContent=text;select.append(option);}select.value=String(q.correct);select.onchange=()=>{q.correct=Number(select.value);missing()};label.style.gridColumn='1/-1';label.append(select);card.append(label);field('Explanation (optional)',q.explanation,v=>q.explanation=v);const remove=document.createElement('button');remove.textContent='Remove this question';remove.onclick=()=>{draft.splice(i,1);render();};card.append(remove);box.append(card);}missing(); $('document-replace').disabled=$('document-append').disabled=!draft.length;}
function find(){const result=parse($('document-text').value);if(result.questions.length>500){draft=[];render();status('Import up to 500 questions at a time.',true);return}draft=result.questions;render();$('document-source').open=!draft.length;if(draft.length)panel.scrollIntoView({block:'start'});status(draft.length?'Found '+draft.length+' questions. Check the answers below. Check any fractions. '+result.notes.join(' '):result.notes[0]||'No question pattern found. Edit the text into numbered questions with A–D choices, or add questions manually.');}
function reviewed(){if(!draft.length)throw Error('Add at least one question.');const questions=draft.map((q,i)=>({...q,id:i,topic:$('document-subject').value,explanation:q.explanation.trim()||'Review the correct answer.'}));for(const [i,q]of questions.entries()){if(!q.text.trim()||q.answers.some(a=>!a.trim()))throw Error('Question '+(i+1)+' needs text and four answer choices.');if(new Set(q.answers.map(a=>a.trim().toLowerCase())).size!==4)throw Error('Check for duplicate answers on question '+(i+1)+'.');if(q.correct<0||q.correct>3)throw Error('Choose the correct answer for question '+(i+1)+'.');}const lesson={version:1,name:filename.replace(/\.[^.]+$/,'').slice(0,100),difficulty:'intermediate',pace:$('teacher-pace').value||'standard',questions};if(!validLesson(lesson))throw Error('The set exceeds question or text limits. Shorten it before importing.');return lesson;}
$('document-text').addEventListener('input',event=>{
 if(event.inputType==='insertFromPaste'&&!draft.length&&!reading)find();
});
$('document-parse').onclick=find;$('document-add-question').onclick=()=>{draft.push({text:'',answers:['','','',''],correct:-1,explanation:''});render();};$('document-cancel').onclick=()=>{panel.hidden=true;draft=[];status('Document review closed. Your assignment was not changed.');};
for(const [id,append]of [['document-replace',false],['document-append',true]])$(id).onclick=()=>{try{const lesson=reviewed();if(!append&&TeacherMode.current().questions.length&&!confirm('Replace the questions in this draft? Saved banks stay unchanged.'))return;if(append){if(TeacherMode.current().questions.length+lesson.questions.length>500)throw Error('Adding this set would exceed 500 questions.');if(window.ForestReviewDraft&&!$('lesson-actions').hidden){
 const before=TeacherMode.current().questions.length;
 if(!ForestReviewDraft.append(lesson.questions))throw Error('No new questions added. Check for duplicates.');
 lesson.questions.length=TeacherMode.current().questions.length-before
}else QuestionGenerator.add(lesson.questions,'Reviewed document questions');}else{window.ForestReviewDraft?.use(null);TeacherMode.load(lesson);}finish();$('qt-back')?.click();if($('qt-status'))$('qt-status').textContent='Imported '+lesson.questions.length+' reviewed questions.';status('Imported '+lesson.questions.length+' reviewed questions from '+filename+'.');}catch(error){status(error.message,true);}};
const oldHandler=$('teacher-file').onchange;$('teacher-file').accept='.pdf,.docx,.txt,.csv,.json';$('teacher-file').onchange=async event=>{const file=event.target.files[0];if(!file)return;if(/\.(csv|json)$/i.test(file.name))return oldHandler(event);if(reading)return;reading=true;$('import-lesson').disabled=true;$('document-cancel').disabled=true;try{if(file.size>15*1024*1024)throw Error('Documents must be smaller than 15 MB.');filename=file.name;panel.hidden=false;panel.scrollIntoView?.({block:'start',behavior:'smooth'});draft=[];render();$('document-text').value='';$('document-subject').value=QuestionGenerator.banks()[0]||'HTML';status('Reading '+file.name+'…');let text;if(/\.pdf$/i.test(file.name))text=await pdfText(file,status);else if(/\.docx$/i.test(file.name))text=await docxText(file);else if(/\.txt$/i.test(file.name))text=await file.text();else throw Error('Use PDF, DOCX, TXT, CSV or JSON. Save older .doc files as .docx. Pictures need OCR and are not supported in this version.');if(text.length>500000)throw Error('The extracted text is too large. Import a smaller section.');$('document-text').value=text;find();}catch(error){status('Document import: '+error.message,true);}finally{reading=false;$('import-lesson').disabled=false;$('document-cancel').disabled=false;event.target.value='';}};
const readSelected=async()=>{const input=$('teacher-file');if(!input.files?.length){$('import-status').textContent='Choose a file first using the file control above.';return;}$('import-status').textContent='Opening '+input.files[0].name+'…';try{await input.onchange({target:input});}catch(error){$('import-status').textContent='Import could not start: '+error.message;window.GameDiagnostics?.report(error);}};
$('read-selected-file').onclick=readSelected;
$('import-lesson').onclick=()=>{$('import-status').textContent='Choose a PDF, DOCX, TXT, CSV or JSON file. If it does not open automatically, click Read selected file.';$('teacher-file').click();};
function paste(){
 if(reading)return;
 filename='Pasted questions';draft=[];render();panel.hidden=false;
 $('document-text').value='';
 $('document-source').open=true;
 $('document-text').placeholder='1. Which number is even?\nA. One\nB. Two\nC. Three\nD. Five\nAnswer: B';
 status('Paste a quiz below, or copy spreadsheet rows with columns Question, A, B, C, D, Correct and optional Explanation. Recognized questions open automatically.');
 $('document-text').focus();panel.scrollIntoView({block:'start'})
}
window.DocumentQuestions={start,paste,parse,reviewed,extractPdf:pdfText,extractDocx:docxText,readSelected};
})();
