// Classroom-only additions. Do not write to any campaign save slot.
(()=>{
 const $=id=>document.getElementById(id), game=$('game');
 const style=document.createElement('style');
 style.textContent=`
 #beta-guide{max-width:min(28rem,90vw);background:#122b32;color:#fff3da;border:2px solid #c9a45e;border-radius:18px;padding:1.5rem;line-height:1.5}
 #beta-guide::backdrop{background:#08161adc}
 #beta-guide strong,#beta-guide h2{color:#ffda8a}
 #beta-guide button{margin:.35rem}
 #beta-clock{position:fixed;top:4px;left:50%;transform:translateX(-50%);z-index:5000;background:#13282f;color:#ffe1a0;padding:.3rem .65rem;border-radius:1rem;font:600 14px system-ui;pointer-events:none}
 #beta-clock.due{position:static;transform:none;margin:auto;display:block;pointer-events:auto}
 #beta-clock[hidden]{display:none}
 `;
 document.head.append(style);
 const params=new URLSearchParams(location.search);
 const minutes=Number(params.get('minutes'));
 const valid=n=>[10,20,40].includes(n);
 const picker=document.createElement('label');
 picker.innerHTML='Session reminder for shared links <select id="beta-time"><option value="0">Unlimited</option><option value="10">10 minutes · Quick review</option><option value="20">20 minutes · Classroom quest</option><option value="40">40 minutes · Adventure</option></select>';
 $('assignment-route')?.closest('label')?.after(picker);
 picker.querySelector("select").onchange=()=>$('assignment-route').dispatchEvent(new Event('change'));
 const clock=document.createElement('output');
 clock.id='beta-clock';clock.hidden=true;clock.setAttribute('aria-live','off');
 document.body.append(clock);
 let deadline=0;
 const key='fp-beta-deadline:'+location.pathname+':'+minutes+':'+Array.from(location.hash).reduce((h,c)=>(31*h+c.charCodeAt(0))>>>0,0);
 function tick(){
  const scene=game.dataset.scene;
  if(deadline&&scene==='title'){deadline=0;try{sessionStorage.removeItem(key)}catch{}}
  if(!valid(minutes)||!scene||['title','teacher'].includes(scene)){clock.hidden=true;return}
  if(!deadline){
   try{deadline=Number(sessionStorage.getItem(key))}catch{}
   if(!deadline){deadline=Date.now()+minutes*60000;try{sessionStorage.setItem(key,String(deadline))}catch{}}
  }
  const left=Math.ceil((deadline-Date.now())/60000);
  if(left<=0){
   const parent=$(scene);
   if(!parent||!['world','result','road','journey','arrival'].includes(scene)){clock.hidden=true;return}
   if(clock.parentNode!==parent)parent.prepend(clock);
   clock.className='due';clock.setAttribute('aria-live','polite');
   if(clock.hidden||!clock.textContent.startsWith('Time'))clock.textContent='Time to wrap up · Finish this activity and show your teacher your progress.';
  }else {if(clock.parentNode!==document.body)document.body.append(clock);clock.className='';clock.setAttribute('aria-live','off');clock.textContent=left+' min left'}
  clock.hidden=false
 }
 if(valid(minutes)){tick();setInterval(tick,1000)}
 if(document.documentElement.hasAttribute('data-full-quest')||!$('journeys'))return;
 const panel=document.createElement('dialog');panel.id='beta-guide';
 const steps=[
 ['Restore the Emerald Heart','Follow the roads from the forest to Frostpeak. Open the world map to find the next objective. Look behind brush for optional treasure. Upgrades equip automatically.','Where can you find your next destination?','World map','Equipment'],
 ['Lead the party','Click a clear path to walk. Choose a move and answer a question to attack. If you miss, read the explanation and find the correct answer.','What powers your attack?','A correct answer','Moving faster'],
 ['Watch the enemy','Start with Space to block. Shift dodges closer to impact. Press E just before contact for a counter. Two perfect parries in a row call an ally. You can also tap a defense.','Which defense has the widest timing window?','Space · Block','E · Parry']
 ];
 let i=0;
 function step(){
  const [title,body,prompt,right,wrong]=steps[i];
  panel.innerHTML='<strong>TRAIL GUIDE &nbsp; '+(i+1)+' / 3</strong><h2 id="beta-heading">'+title+'</h2><p>'+body+'</p><p>'+prompt+'</p><div></div><p role="status"></p><button id="skip-guide">Back</button>';
  panel.setAttribute('aria-labelledby','beta-heading');
  for(const answer of i===1?[wrong,right]:[right,wrong]){
   const b=document.createElement('button');b.textContent=answer;
   b.onclick=()=>{
    if(answer!==right){panel.querySelector('[role=status]').textContent='Look at the tip above and try again.';return}
    if(++i<steps.length){step();return}
    panel.close(); location.assign('quest-preview.html')
   };panel.querySelector('div').append(b)
  }
  $('skip-guide').onclick=()=>panel.close();
  panel.querySelector('button').focus()
 }
 document.body.append(panel);
 const nav=$('journeys').querySelector('nav');
 const link=document.createElement('a');link.href='quest-preview.html';
 link.innerHTML='<strong>The Emerald Heart</strong><span>Start or resume the connected adventure · separate save</span>';
 nav.prepend(link);
 const guide=document.createElement('button');guide.id='beta-learn';guide.textContent='Learn to play · Emerald Heart';
 guide.onclick=()=>{i=0;step();panel.showModal()};
 const launch=document.createElement('button');
 launch.textContent='Start or resume · Full quest';
 launch.onclick=()=>location.assign('quest-preview.html');
 const intro=document.querySelector('#title .subtitle');
 const box=document.createElement('div');
 box.style.cssText='display:flex;gap:.4rem;flex-wrap:wrap;margin-bottom:.5rem';
 box.append(guide,launch);
 guide.textContent='Learn to play';
 intro.after(box);
 const feedback=document.createElement('details');
 feedback.innerHTML='<summary>Class feedback · share with your teacher</summary><p>Which part was fun? Where did you get stuck? Tell your teacher the map, what you tried, and what happened. Leave out names and sign-in information. This page sends no feedback online.</p>';
 $('journeys-open').after(feedback);
})();