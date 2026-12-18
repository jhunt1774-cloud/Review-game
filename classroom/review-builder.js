// The teacher picks skills. Form numbers and source IDs stay internal.
window.ReviewBuilder=function({draft,browse,showView,add}){
 const $=id=>document.getElementById(id),subject=$('skill-subject'),grade=$('skill-grade'),make=$('skill-make'),note=$('skill-note');
 const skills=new Map(),gradeValue=()=>grade.value==='HS'?'HS':Number(grade.value);
 const total=$('skill-total'),alloc=$('skill-counts'),amounts=new Map();
 let custom=false;
 const limit=()=>Math.min(500,40*Math.max(1,skills.size));
 const clear=document.createElement('button');
 clear.id='skill-clear';clear.type='button';clear.textContent='Clear selections';
 alloc.before(clear);
 clear.onclick=()=>{skills.clear();amounts.clear();custom=false;total.value=6;browse();$('qt-search').focus()};
 const title=s=>s.code||s.lesson.name.split(' · ').pop();
 const valid=n=>Number.isInteger(n)&&n>=1&&n<=40;
 function distribute(){
  amounts.clear();
  const n=Number(total.value),size=skills.size;
  let i=0;
  for(const s of skills.values())amounts.set(s.id,Math.floor(n/size)+(i++<n%size?1:0))
 }
 function status(){
  total.max=limit();clear.hidden=!skills.size;clear.textContent="Clear selections ("+skills.size+")";
  total.readOnly=custom;$('skill-even').hidden=!custom;
  const n=Number(total.value);
  const ok=custom?[...amounts.values()].every(valid)&&n<=500:Number.isInteger(n)&&n<=limit()&&n>=skills.size;
  make.disabled=!skills.size||!ok;
  if(skills.size)note.textContent=!ok?(custom?'Use 1–40 questions per selection, up to 500 total.':'Choose a total of at least '+skills.size+' and at most '+limit()+'.'):custom?'Adding '+n+' questions using your counts.':'Edit any count or change the total to split evenly.'
 }
 function counts(){
  if(!skills.size)custom=false;
  if(!custom)distribute();
  alloc.replaceChildren();
  for(const s of skills.values()){
   const label=document.createElement('label'),input=document.createElement('input');
   label.style.cssText='display:flex;align-items:center;gap:8px;margin:0;color:#f6dfac;font-weight:bold';
   input.type='number';input.min=1;input.max=40;input.value=amounts.get(s.id);input.dataset.code=title(s);
   input.setAttribute('aria-label','Questions for '+title(s));input.style.cssText='width:74px;margin:0;min-height:34px';
   input.oninput=()=>{custom=true;amounts.set(s.id,Number(input.value));sum();status()};
   const row=document.createElement('div'),remove=document.createElement('button');
   row.style.cssText='display:flex;align-items:center;gap:4px;flex:1 1 185px;min-width:0';
   label.style.flex='1';label.style.justifyContent='space-between';input.style.flex='none';
   remove.type='button';remove.textContent='×';remove.dataset.remove=title(s);
   remove.title='Remove '+title(s)+' from selection';remove.setAttribute('aria-label',remove.title);
   remove.style.cssText='padding:0;width:34px;min-height:34px;font-size:20px;flex:none;margin:0';
   remove.onclick=()=>{
    const index=[...alloc.children].indexOf(row);
    skills.delete(s.id);amounts.delete(s.id);
    if(custom)sum();
    if(!skills.size)total.value=6;
    browse();
    ((alloc.children[index]||alloc.lastElementChild)?.querySelector('button')||$('qt-search')).focus()
   };
   label.append(title(s),input);row.append(label,remove);alloc.append(row)
  }
  status()
 }
 function sum(){total.value=[...amounts.values()].reduce((a,b)=>a+b,0)}
 total.oninput=total.onchange=()=>{if(!custom)counts()};
 $('skill-even').onclick=()=>{custom=false;total.value=Math.min(limit(),Math.max(skills.size,Number(total.value)||6));counts()};
 const directory=OhioStandardsData.directory;
 const pick=()=>Math.floor(Math.random()*100);
 let form=pick(),banks=PracticeForms.build(form);
 const manual=()=>banks;
 function randomize(items){
  const result=items.slice();
  for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]]}
  return result
 }
 function reset(){
  custom=false;total.value=6;amounts.clear();skills.clear();$('qt-search').value='';browse()
 }
 $('skill-open').onclick=()=>{
  const value=subject.value;
  subject.replaceChildren(...Object.keys(directory).filter(x=>x!=='All Ohio standards').sort().map(x=>new Option(x,x)));
  subject.value=value;custom=false;total.value=6;amounts.clear();skills.clear();showView('skills')
 };
 subject.onchange=grade.onchange=reset;
 function list(out,term){
  const g=gradeValue(),sub=subject.value;
  $('skill-official').href=directory[sub];
  const sources=OhioStandardsData.sources.filter(s=>s.subject===sub);
  // Use the same current-edition preference as the advanced Ohio workspace.
  const source=sources.find(s=>String(s.version)!=='2026')||sources[0];
  const rows=OhioStandards.filter({grade:g,subject:sub,sourceId:source?.id}).filter(r=>!term||[r.code,r.label,r.practiceLabel,MiddleSchoolMath.plans[r.code]?.label].join(' ').toLowerCase().includes(term));
  const ready=rows.filter(OhioStandards.available);
  const topics=banks.filter(s=>sub==='Math'&&s.grades.includes(g)&&s.lesson.name.toLowerCase().includes(term));
  const count=ready.length+topics.length;
  function sync(){
   counts();if(skills.size)return;
   make.disabled=!skills.size;
   note.textContent=count?'Choose one or more skills.':term?'No match. Try another search.':'No built-in practice here yet. Import a worksheet or write your own questions.'
  }
  function choice(id,label,item){
   const line=document.createElement('label'),box=document.createElement('input');
   line.style.cssText='display:flex;align-items:center;gap:9px;margin:0;padding:6px 3px;cursor:pointer;line-height:1.35';
   box.type='checkbox';box.value=item.code||id;box.checked=skills.has(id);box.style.cssText='width:17px;height:17px;flex:none;margin:0;accent-color:#c49c4e';
   box.onchange=()=>{if(box.checked){skills.set(id,item);if(custom)amounts.set(id,1)}else{skills.delete(id);amounts.delete(id)}if(custom){sum();if(!skills.size)total.value=6}sync()};
   line.append(box,label);out.append(line)
  }

  for(const r of ready){
   const plan=sub==='Math'&&MiddleSchoolMath.plans[r.code];
   choice(r.id,r.code+' · '+(plan?.label||r.practiceLabel||r.label),r)
  }
  if(topics.length){
   const heading=document.createElement('strong');heading.textContent='Mixed practice';out.append(heading);
   for(const bank of topics)choice(bank.id,bank.lesson.name.split(' · ').pop(),bank)
  }
  if(rows.length>ready.length){
   const more=document.createElement('details'),title=document.createElement('summary');
   title.textContent='Reference only · '+(rows.length-ready.length)+' codes';more.append(title);
   for(const r of rows.filter(r=>!OhioStandards.available(r))){
    const a=document.createElement('a');a.href=OhioStandards.source(r.source).url+'#page='+r.page;a.target='_blank';a.rel='noopener noreferrer';a.style.cssText='display:block;color:inherit;padding:6px';a.textContent=r.code+' · '+r.label;more.append(a)
   }
   out.append(more)
  }
  sync()
 }
 // Authored difficulty by task family within each five-item bank.
 const depthMap=['10000','01211','01012','11001','01101','01112','01211','02012','11210','10011','00101','11112','11112','01011','01211','11112','00012','11211','01212','01111'];
 function level(q){
  const meta=q.standardMeta||{};
  if(Number.isInteger(meta.depth))return meta.depth;
  if(meta.practiceFamily){
   const [row,i]=meta.practiceFamily.split(':').slice(-2).map(Number);
   return Number(depthMap[row]?.[i]??1)
  }
  const f=meta.format||q.mathFormat||'';
  if(/reason|explain|compare|spot-|error|incorrect|reverse|justify|interpret|critique|choose-units/.test(f))return 2;
  if(/^(find|what is|simplify|evaluate|calculate|solve|write|which fraction)/i.test(q.text)&&!meta.mathModel)return 0;
  return 1
 }
 const shape=q=>q.standardMeta?.practiceFamily||q.mathConcept||q.standardMeta?.concept||q.text.toLowerCase().replace(/\d+(?:\.\d+)?/g,'#').replace(/\s+/g,' ');
 const norm=q=>q.text.trim().toLowerCase().replace(/\s+/g,' ');
 const hash=s=>{let a=2166136261,b=5381;for(const ch of s){a=Math.imul(a^ch.charCodeAt(0),16777619);b=Math.imul(b,33)^ch.charCodeAt(0)}return (a>>>0).toString(36)+'-'+(b>>>0).toString(36)};
 const id=q=>'q-'+hash(norm(q)+JSON.stringify(q.standardMeta?.mathModel||null));
 const family=q=>q.standardMeta?.practiceFamily||q.standardMeta?.format||shape(q);
 const scope=$('history-group'),room=$('history-room');
 function workspace(){return JSON.parse(localStorage.getItem('web-wizardry-teacher-workspace-v1')||'{}')}
 function rooms(){
  const old=room.value;
  room.replaceChildren(new Option('General practice',''));
  for(const r of workspace().classes||[])room.add(new Option(r.name,r.id));
  room.value=old;if(room.selectedIndex<0)room.selectedIndex=0
 }
 rooms();room.onfocus=rooms;
 const key=()=> 'forest-usage-1:'+hash(JSON.stringify([room.value,scope.value.trim().toLowerCase()]));
 const history=()=>JSON.parse(localStorage.getItem(key())||'{"used":{},"recent":{},"excluded":{}}');
 const write=h=>localStorage.setItem(key(),JSON.stringify(h));
 function record(questions){
  try{
   const h=history(),now=Date.now();
   for(const q of questions){h.used[id(q)]=now;h.recent[hash(family(q))]=now}
   write(h);summary()
  }catch{alert('Assignment created. History could not be saved on this device.')}
 }
 function summary(){
  const h=history(),qs=draft().questions,n=qs.filter(q=>h.used[id(q)]).length;
  $('history-note').textContent=(room.selectedOptions[0]?.textContent||'General practice')+(scope.value.trim()?' · '+scope.value.trim():'')+' · '+(qs.length-n)+' new · '+n+' previously assigned · '+Object.keys(h.excluded).length+' excluded'
 }
 room.onchange=scope.oninput=summary;
 $('history-reset').onclick=()=>{if(confirm('Clear assignment history for this group on this device? Reviews and exclusions will stay.')){const h=history();write({used:{},recent:{},excluded:h.excluded});summary()}};
 $('history-allow').onclick=()=>{const h=history();h.excluded={};write(h);summary()};
 function exclude(q){const h=history();h.excluded[id(q)]=1;write(h)}
 const saved=()=>new Set(TeacherSetLibrary.entries().filter(s=>!s.builtin).flatMap(s=>s.lesson.questions.map(id)));
 function pool(s){
  if(s.lesson)return s.lesson.questions;
  const base=OhioStandards.generate({id:s.id,count:40,level:'practice'}).questions;
  if(s.subject==='Math'&&[7,8].includes(s.grade)){
   const keys=new Set(base.map(norm));
   for(const level of ['practice','support','challenge'])for(let i=1;i<=12;i++){
    for(const q of OhioStandards.generate({id:s.id,count:40,level,seed:i*943}).questions){
     if(keys.has(norm(q)))continue;
     keys.add(norm(q));q.standardMeta.depth=['support','practice','challenge'].indexOf(level);
     q.standardMeta.itemId=id(q);base.push(q)
    }
   }
  }
  return [...base,...MorePractice(s.code,base[0]),...(s.subject==='Math'?SkillWords(s.code,base[0]):ClassPractice.words(s.code,base[0])),...(s.subject==='Math'?SixPractice.bank(s.code,base[0]):[])].map(q=>({...q,standardMeta:{...q.standardMeta}}))
 }
 function source(q){
  const m=q.standardMeta;
  if(m?.practiceFamily)return banks.find(b=>b.lesson.questions.some(x=>family(x)===family(q)));
  if(!m?.sourceId)return;
  return OhioStandardsData.standards.find(s=>s.source===m.sourceId&&s.code===m.code&&(!s.grade||s.grade===m.grade))
 }
 function selector(current,replacing=false){
  const h=history(),past=saved(),used=new Set(current.map(id)),texts=new Set(current.map(norm)),times=new Map(),counts=[0,0,0],positions=[0,0,0,0];
  const keys=new Set(),byLevel=new Map();
  const signature=q=>family(q)+'|'+q.answers.slice().sort().join('|');
  for(const q of current){keys.add(signature(q));if(!replacing)times.set(family(q),1)}
  const reports=workspace().reports||[],missed=new Set(reports.filter(r=>!r.correct&&r.classId===room.value).map(r=>r.standard));
  const pref=$('history-level').value,strict=$('history-new').checked;
  let reused=0;
  function pick(group,target,exact=false,word=false){
   let best,score=Infinity;
   for(const q of group){
    if(!!q.standardMeta?.vocabulary!==word)continue;
    const k=id(q),f=String(family(q)),l=level(q),old=h.used[k],prior=times.get(f)||0;
    if(keys.has(signature(q))||used.has(k)||texts.has(norm(q))||h.excluded[k]||(old&&strict)||(!old&&past.has(k))||
       (prior&&!q.standardMeta?.itemId&&!replacing)||new Set(q.answers.map(a=>a.trim().toLowerCase())).size!==4||!q.explanation?.trim())continue;
    if(exact&&target!==undefined&&target!==l)continue;
    const local=byLevel.get(group)||[0,0,0];
    const reserve=q.topic==='Math'&&f.startsWith('extra-')&&group.some(x=>x.standardMeta?.mathModel)?2:0;
    const cost=(f.startsWith('alternate-')?100:0)+reserve+(old?1e6+old/1e10:0)+prior*24+(target!==undefined?Math.abs(l-target)*60:pref?Math.abs(l-Number(pref))*50:counts[l]*8+local[l]*12)+(h.recent[hash(f)]||0)/1e11+Math.random();
    if(cost<score){score=cost;best=q}
   }
   if(!best)return;
   const k=id(best),f=String(family(best)),l=level(best),m=best.standardMeta||{};
   if(h.used[k])reused++;
   keys.add(signature(best));times.set(f,(times.get(f)||0)+1);used.add(k);texts.add(norm(best));counts[l]++;const local=byLevel.get(group)||[0,0,0];local[l]++;byLevel.set(group,local);
   const answers=best.answers.slice(),answer=answers.splice(best.correct,1)[0];
   const correct=randomize([0,1,2,3]).sort((a,b)=>positions[a]-positions[b])[0];positions[correct]++;
   answers.splice(correct,0,answer);
   return {...best,answers,correct,...(best.topic==='Math'?{difficulty:['beginner','intermediate','advanced'][l]}:{}),standardMeta:{...m,itemId:m.itemId||k,depth:l,representation:m.mathModel?.kind||'text',subskill:m.subskill||m.skillLabel||best.standard||best.subject||best.topic}}
  }
  return {pick,counts,missed,reused:()=>reused,remaining:groups=>new Set(groups.flat().filter(q=>q.standardMeta?.itemId&&!used.has(id(q))&&!past.has(id(q))&&!h.used[id(q)]&&!h.excluded[id(q)]).map(id)).size}
 }
 function fresh(qs,index){
  const sel=selector(qs,true),out=structuredClone(qs),groups=new Map();
  for(const [i,q] of qs.entries()){
   if(index!==undefined&&index!==i)continue;
   const s=source(q);
   if(!s)throw Error('Question '+(i+1)+' has no matching skill bank. Use Replace on individual bank questions.');
   if(!groups.has(s.id))groups.set(s.id,s.lesson?PracticeForms.build((form+1)%100).find(b=>b.id===s.id).lesson.questions:pool(s));
   const group=groups.get(s.id);
   const candidates=s.lesson?group.filter(x=>family(x)===family(q)):group;
   const replacement=(q.standardMeta?.vocabulary&&sel.pick(candidates,level(q),true,true))||sel.pick(candidates,level(q),true);
   if(!replacement)throw Error('No matching alternative for question '+(i+1)+'. Your draft is unchanged.');
   out[i]={...replacement,id:i}
  }
  return out
 }
 make.onclick=()=>{
  try{
   const count=Number($('skill-total').value);
   if(!skills.size)throw Error('Choose at least one skill.');
   if(!custom)distribute();
   if(custom&&(![...amounts.values()].every(valid)||count>500))throw Error('Check the question counts.');
   if(!custom&&(!Number.isInteger(count)||count>limit()))throw Error('Check the total question count.');
   if(count<skills.size)throw Error('Choose at least '+skills.size+' questions to include every selection.');
   const current=draft().questions,existing=current.slice();
   for(const s of TeacherSetLibrary.entries())if(!s.builtin)existing.push(...s.lesson.questions);
   const past=new Set(existing.map(q=>q.text)),items=[];
   const sel=selector(current),selected=[...skills.values()];
   if($('history-missed').checked)selected.sort((a,b)=>Number(sel.missed.has(b.code))-Number(sel.missed.has(a.code)));
   const byId=new Map();
   if(selected.some(s=>s.lesson)){
    form=(form+1+Math.floor(Math.random()*99))%100;
    banks=PracticeForms.build(form);
    for(const b of banks)byId.set(b.id,b.lesson.questions)
   }
   const groups=selected.map(s=>{
    if(s.lesson){
     const candidates=byId.get(s.id).slice();
     for(let i=0;i<candidates.length;i++){
      if(!past.has(candidates[i].text))continue;
      for(let step=1;step<100;step++){
       const alt=PracticeForms.build((form+step)%100).find(b=>b.id===s.id).lesson.questions[i];
       if(!past.has(alt.text)){candidates[i]=alt;break}
      }
     }
     return randomize(candidates)
    }
    return pool(s)
   });
   const missing=[],counts=sel.counts;
   const limits=selected.map(s=>amounts.get(s.id)),added=selected.map(()=>0);
   if(current.length+count>500)throw Error('The draft limit is 500 questions. Reduce your counts.');
   const wanted=$('history-words').checked?Math.floor(count/5):0;
   // Rotate vocabulary separately. Five selected skills must not always
   // give the same skill the first slot of every five-question cycle.
   let words=0,last=-5,nextWord=0,nextTask=0;
   const exhausted=new Set();
   function take(word){
    const start=word?nextWord:nextTask;
    for(let step=0;step<groups.length;step++){
     const i=(start+step)%groups.length,slot=i+':'+word;
     if(added[i]>=limits[i]||exhausted.has(slot))continue;
     const q=word?sel.pick(groups[i],0,true,true):sel.pick(groups[i]);
     if(!q){exhausted.add(slot);continue}
     if(word){words++;last=items.length;nextWord=i+1}
     else nextTask=i+1;
     items.push(q);added[i]++;return true
    }
    return false
   }
   while(items.length<count){
    if(words<wanted&&items.length-last>=5&&take(true))continue;
    if(!take(false))break
   }
   groups.forEach((g,i)=>{if(added[i]<limits[i])missing.push(title(selected[i])+' '+added[i]+'/'+limits[i])});
   if(items.length&&!add(items,(gradeValue()==='HS'?'High school':'Grade '+gradeValue())+' '+subject.value+' review'))throw Error('Could not add this group. Check the draft size.');
   note.textContent=items.length+' of '+count+' added. '+(missing.length?'Short by selection · '+missing.join(', ')+'. ':'')+(items.length<count?'Reduce the requested counts or choose another standard.':'Review the answers before assigning.')
   if(subject.value==='Math'&&items.length)note.textContent+=' Foundational '+counts[0]+' · Application '+counts[1]+' · Challenge '+counts[2];
   if(groups.some(g=>g.some(q=>q.standardMeta?.itemId)))note.textContent+=' · '+sel.remaining(groups)+' unused bank items left';
   if(words)note.textContent+=' · '+words+' vocabulary';
   if(sel.reused())note.textContent+=' · '+sel.reused()+' previously assigned';
   summary()
  }catch(err){note.textContent=err.message}
 };
 return {list,manual,fresh,record,exclude,summary}
};
