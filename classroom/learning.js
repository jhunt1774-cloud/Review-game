// Host owns persistence and UI. Only record() decides whether a response is reportable.
(()=>{'use strict';
const norm=s=>s.trim().toLowerCase().replace(/\s+/g,' ');
const skill=q=>JSON.stringify([q.topic,q.standard||q.topic,!!q.standardMeta?.vocabulary]);
function create(seed=crypto.getRandomValues(new Uint32Array(1))[0]){
 return {version:1,seed,answered:0,right:0,extra:0,extraRight:0,skills:{},recent:[],formats:[]}
}
function shuffle(q){
 const choices=q.answers.map((answer,i)=>({answer,right:i===q.correct}));
 for(let i=choices.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [choices[i],choices[j]]=[choices[j],choices[i]]
 }
 return {...q,answers:choices.map(c=>c.answer),correct:choices.findIndex(c=>c.right)}
}
function next(session,lesson,index,source,math=globalThis.MiddleSchoolMath){
 const bank=lesson.questions,original=bank[source];
 if(index<bank.length)return {...original,variation:'original'};
 const shape=s=>norm(s).replace(/\d+(?:\.\d+)?/g,'#');
 const blocked=new Set([...bank.map(q=>norm(q.text)),...session.recent]);
 const eligible=q=>q.topic==='Math'&&!q.standardMeta?.vocabulary&&Object.hasOwn(math?.plans||{},q.standard);
 if(lesson.strategy!=='repeat'&&eligible(original)){
  const candidates=[original];
  if(lesson.strategy==='adaptive'&&session.extra%2===0){
   const weak=bank.filter(eligible).filter(q=>session.skills[skill(q)]?.balance<0);
   if(weak.length)candidates.unshift(weak[session.extra%weak.length])
  }
  for(const src of new Set(candidates)){
   const trend=session.skills[skill(src)]?.balance||0;
   const level=lesson.strategy==='adaptive'&&trend<0?'support':lesson.strategy==='adaptive'&&trend>=3?'challenge':
    ({beginner:'support',advanced:'challenge'}[src.difficulty]||'practice');
   let best;
   for(let i=0;i<12;i++){
    try{
     const seed=(session.seed+Math.imul(index+1,7919)+i*997)>>>0;
     const batch=math.generate({code:src.standard,level,seed,count:40});
     for(const q of batch.questions){
      if(q.standard!==src.standard||blocked.has(norm(q.text))||!q.explanation||q.answers.length!==4||
         new Set(q.answers.map(norm)).size!==4||!globalThis.MathAnswerChecks.verified(q))continue;
      best??=q;
      if(!session.formats.slice(-3).includes(q.mathFormat)&&shape(q.text)!==shape(original.text)){best=q;break}
     }
     if(best)break
    }catch{break}
   }
   if(best)return shuffle({...best,variation:'generated',standardMeta:{version:src.standardMeta?.version,format:best.mathFormat}})
  }
 }
 // Unknown skills and vocabulary stay within the teacher's original wording.
 return shuffle({...original,variation:'review'})
}
function record(session,lesson,index,q,correct){
 if(index!==session.answered+session.extra)return {accepted:false,report:false};
 const assigned=index<lesson.questions.length&&!lesson.independentStudy;
 const key=skill(q),stats=session.skills[key]??={balance:0,attempts:0};
 stats.attempts++;stats.balance=Math.max(-3,Math.min(4,stats.balance+(correct?1:-2)));
 if(assigned){session.answered++;if(correct)session.right++}
 else{session.extra++;if(correct)session.extraRight++}
 session.recent.push(norm(q.text));if(session.recent.length>128)session.recent.shift();
 session.formats.push(q.mathFormat||q.standardMeta?.format||'');if(session.formats.length>4)session.formats.shift();
 return {accepted:true,report:assigned,completed:assigned&&session.answered===lesson.questions.length}
}
globalThis.ForestLearning=Object.freeze({create,next,record});
})();
