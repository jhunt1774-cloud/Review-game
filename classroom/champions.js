(()=>{
 if(document.documentElement.hasAttribute('data-raven-road'))return;
 const $=id=>document.getElementById(id),dlg=document.createElement('dialog');
 dlg.id='champions';dlg.setAttribute('aria-labelledby','champ-title');
 dlg.innerHTML=`<button id="champ-close" aria-label="Close">×</button><div class="eyebrow">SURVIVAL · FIVE ROUNDS</div><h2 id="champ-title">Champions Arena</h2>
 <div id="champ-setup"><p>Choose one hero. Beat four challengers, then face the guardian. Each victory grants a level and restores up to 24 HP.</p>
 <div id="champ-cards"></div><label>Question bank<select id="champ-bank"></select></label>
 <p class="small">A separate practice run. Your adventure stays where you left it.</p>
 <button class="primary" id="champ-start">Enter the arena</button> <button id="champ-duel">Hammer Duel</button> <button class="primary" id="champ-energy">Energy Duel · Brom</button></div>
 <section id="champ-score" hidden><h3></h3><p></p><button class="primary" id="champ-next"></button> <button id="champ-home">Main menu</button></section>`;
 const badge=document.createElement('div');badge.id='champ-badge';badge.innerHTML='<strong id="champion-round"></strong><button id="champ-exit">End run</button>';
 document.body.append(dlg);$('progress').before(badge);
 const launch=document.createElement('button');launch.id='champ-launch';launch.textContent='Champions Arena';launch.className='primary';
 $('beta-learn').parentElement.prepend(launch);
 let hero=0,sets=[],fromTeacher=false,linked=null;
 function select(i){hero=i;Array.from($('champ-cards').children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))}
 HEROES.slice(0,4).forEach((h,i)=>{
  const b=document.createElement('button');b.innerHTML='<img alt="" src="assets/forest-hero-'+['thorin','brom','lira','seren'][i]+'.webp"><strong></strong>';
  b.querySelector('strong').textContent=h.name;b.onclick=()=>select(i);$('champ-cards').append(b)
 });
 function open(draft,assigned=false){
  linked=assigned?draft:null;fromTeacher=!!draft&&!assigned;sets=assigned?[]:window.TeacherSetLibrary?TeacherSetLibrary.entries().map(x=>x.lesson):EXPRESS_SETS.filter(validLesson).map(q=>structuredClone(q));if(draft)sets.unshift(draft);
  $('champ-bank').replaceChildren(...sets.map((d,i)=>new Option((!i&&draft?(assigned?'Assigned · ':'Current draft · '):'')+d.name+' ('+d.questions.length+')',i)));
  select(hero);$('champ-setup').hidden=false;$('champ-score').hidden=true;dlg.showModal()
 }
 function leave(){dlg.close();ArenaBattle.leave();if(fromTeacher)TeacherMode.open()}
 function finish(s){
  const a=s.champions,won=s.phase==='victory',more=won&&a.round<4;
  $('champ-setup').hidden=true;$('champ-score').hidden=false;
  const panel=$('champ-score');
  panel.querySelector('h3').textContent=more?'Round '+(a.round+1)+' won':won?'Arena champion!':'Run complete';
  panel.querySelector('p').textContent=(a.round+Number(won))+' of 5 wins · '+s.correct+' correct · '+s.wrong+' missed'+(more?' · Level '+(s.level+1)+' and up to 24 HP restored next round.':'');
   panel.querySelector('details')?.remove();
  if(a.missed?.length){
   const review=document.createElement('details'),summary=document.createElement('summary');
   summary.textContent='Review missed questions ('+a.missed.length+')';review.append(summary);
   for(const q of a.missed){
    const item=document.createElement('p'),answer=document.createElement('strong');
    answer.textContent=q.answer;item.append(q.text+' ',answer,' '+(q.why||''));review.append(item)
   }
   panel.append(review)
  }
  $('champ-next').textContent=more?'Next challenger':'Play again';
  $('champ-next').onclick=()=>{dlg.close();if(more)ArenaBattle.next();else{ArenaBattle.leave();open(fromTeacher?s.lesson:linked,!!linked)}};
  $('champ-home').textContent=fromTeacher?'Back to teacher':'Main menu';
  dlg.showModal()
 }
 $('champ-close').onclick=()=>{if($('champ-score').hidden)dlg.close();else leave()};
 dlg.oncancel=ev=>{ev.preventDefault();$('champ-close').click()};
 $('champ-home').onclick=leave;
 $('champ-exit').onclick=()=>{if(!ArenaBattle.canExit()){alert('Finish this move first.');return}if(confirm('End this arena run? Your adventure is unchanged.'))leave()};
 $('champ-start').onclick=()=>{const d=sets[$('champ-bank').selectedIndex];if(!validLesson(d))return;dlg.close();ArenaBattle.begin(d,hero)};
 $('champ-energy').onclick=()=>{const d=sets[$('champ-bank').selectedIndex];dlg.close();HammerDuel(d,true,fromTeacher)};
 $('champ-duel').onclick=()=>{const d=sets[$('champ-bank').selectedIndex];dlg.close();HammerDuel(d)};
 launch.onclick=()=>open();window.Champions={open,finish};
 async function assigned(){
  const code=new URLSearchParams(location.hash.slice(1)).get('champions');
  if(!code)return;
  try{
   if(code.length>12000)throw Error();
   const lesson=await AssignmentLinks.decode(code);
   if(!validLesson(lesson))throw Error();
   open(lesson,true)
  }catch{alert('This Arena link could not be read. Ask your teacher for a new link.')}
 }
 assigned()
})();