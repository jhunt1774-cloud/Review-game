// Practice-only fight. The selected lesson is read-only and no campaign state is loaded.
(()=>{
 // Positions in the duel's 1200-unit canvas. Leave a step between weapon tips.
 const stance={hero:405,guardian:795,walkLimit:311,hammer:243,claw:258};
 const knight=CityEnemies.rigs['vault-knight'],clips=ActorClips.brom;
 const dlg=document.createElement('dialog');
 dlg.id='hammer-duel';dlg.setAttribute('aria-label','Hammer duel');
 dlg.innerHTML=`<div class="hd-stage"><canvas width="1200" height="540"></canvas>
 <div class="hd-head"><div>Brom <b id="hd-hp"></b><meter max="100"></meter></div>
 <div id="hd-chain"></div><div>Vault Guardian <b id="hd-foe"></b><meter max="260"></meter></div></div>
 <div id="hd-call" role="status"></div></div>
 <div class="hd-bar"><button id="hd-quit">Leave</button><div id="hd-pad"></div><button id="hd-sound">Sound off</button></div>`;
 document.body.append(dlg);
 const $=id=>dlg.querySelector('#hd-'+id),canvas=dlg.querySelector('canvas'),ctx=canvas.getContext('2d');
 const art={},audio={},held=new Set(),meters=dlg.querySelectorAll('meter');
 let energyMode=false,preview=false,s,lesson,raf,previous,enabled=false,generation=0;
 const clamp=(v,l,h)=>Math.max(l,Math.min(v,h)),ease=v=>v*v*(3-2*v);
 const sources={floor:'assets/battle-rootbound-crypt.webp',guard:knight.image,poses:'assets/combat-poses/vault-knight.webp'};
 for(const k of ['idle','sprint','defend','parry','hurt','attack','counter','victory'])sources[k]='assets/actors/brom-'+k+'.webp';
 function sound(k){
  if(!enabled)return;
  const a=audio[k]??=new Audio('assets/'+({hammer:'audio-skills/brom-hammer-skill',hurt:'audio-combat-01/hero-hit-heavy',parry:'audio-victory/perfect-parry',win:'audio-victory/victory-fanfare'})[k]+'.mp3');
  a.volume=.38;a.currentTime=0;a.play().catch(()=>{$('sound').textContent='Audio unavailable'})
 }
 function silence(){for(const a of Object.values(audio))a.pause()}
 $('sound').onclick=()=>{enabled=!enabled;$('sound').textContent=enabled?'Sound on':'Sound off';if(!enabled)silence();else sound('parry')};
 function stop(){generation++;cancelAnimationFrame(raf);held.clear();silence();dlg.close()}
 $('quit').onclick=stop;dlg.oncancel=e=>{e.preventDefault();stop()};
 function button(label,fn,key=''){
  const b=document.createElement('button');b.textContent=label;b.dataset.key=key;b.onclick=fn;$('pad').append(b);return b
 }
 function phase(mode,call=''){
  if(mode==='ready'){s.def=null;s.running=false;s.air=s.lift=0}
  dlg.dataset.cue='';s.mode=mode;s.t=0;dlg.dataset.phase=mode;$('call').textContent=call;$('pad').replaceChildren();held.clear();
  $('hp').textContent=s.hp;meters[0].value=s.hp;$('foe').textContent=s.foe;meters[1].value=s.foe;
  if(energyMode){hud();return}
  $('chain').textContent='Momentum  '+s.chain+' / 5'
 }
 function message(t){const p=document.createElement('div');p.className='hd-text';p.textContent=t;$('pad').append(p)}
  function shuffle(list){
  for(let i=list.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]
  }
  return list
 }
 function study(){
  s.round++;s.energy=0;s.time=0;s.air=s.lift=0;s.x=stance.hero;s.y=stance.guardian;s.running=false;
  s.hits=s.streak=s.bonus=s.right=0;s.perfect=false;s.corrections=[];s.events=[];
  const ids=s.again.splice(0,5);
  while(ids.length<5){
   if(!s.deck.length)s.deck=shuffle(lesson.questions.map((_,i)=>i));
   const pool=ids.slice(Math.max(0,ids.length-lesson.questions.length+1));
   let i=s.deck.findIndex(n=>!pool.includes(n));
   if(i<0){s.deck=shuffle(lesson.questions.map((_,i)=>i));i=s.deck.findIndex(n=>!pool.includes(n))}
   ids.push(s.deck.splice(Math.max(0,i),1)[0])
  }
  s.items=ids;studyNext()
 }
 function studyNext(){
  if(!s.items.length&&!s.corrections.length){
   const wrong=5-s.right;
   s.energy=clamp(s.right*20-wrong*10+s.bonus,0,100);s.perfect=!wrong;
   phase('charged',s.perfect?'Perfect · Thunderquake unlocked':'Study round complete');
   message(s.right+'/5 first try · '+wrong+' corrected · '+(s.right*20)+' earned − '+(wrong*10)+' penalty'+(s.bonus?' + 10 streak':'')+' · '+s.energy+' energy');
   if(!s.energy)message('No attack energy. Dodge, block or parry until the next study round.');
   button('Fight · 15 seconds',()=>{s.time=15;opportunity()});return
  }
  const fix=!s.items.length,id=fix?s.corrections[0]:s.items[0],q=lesson.questions[id];
  phase('quiz',fix?'Correction · find the right answer':'Question '+(6-s.items.length)+' of 5');
  message(q.text);
  const order=shuffle(q.answers.map((_,i)=>i));
  if(s.positions[id]===order.indexOf(q.correct))order.push(order.shift());
  s.positions[id]=order.indexOf(q.correct);
  for(const [slot,index] of order.entries())button(q.answers[index],()=>{
   if(s.mode!=='quiz')return;
   const good=index===q.correct;
   if(!fix){
    s.items.shift();
    const event=s.preview?null:TeacherReports.record(s.report,q,good);
    if(good){s.correct++;s.right++;if(++s.streak===3)s.bonus=10}
    else{
     s.misses++;s.streak=0;s.corrections.push(id);s.events.push(event);
     if(!s.again.includes(id))s.again.push(id)
    }
   }else if(good){s.corrections.shift();TeacherReports.markCorrected(s.events.shift());s.fixed++}
   else s.retries++;
   if(good){studyNext();return}
   phase('review',fix?'Review again · no extra penalty':'−10 energy · streak reset');
   message('Correct answer: '+q.answers[q.correct]+(q.explanation?' · '+q.explanation:''));
   button(fix?'Try correction again':s.items.length?'Next question':'Start corrections',studyNext)
  },String(slot+1))
 }
 function opportunity(){
  if(s.time<=0)return study();
  if(s.energy<10)return wind();
  phase('ready','Choose an attack');controls(true)
 }
 function attacks(){
  for(const [name,k,cost,power] of [['Strike','f',10,1],['Double','g',20,2],['Leap','r',35,3],['Ultimate','t',75,4]]){
   const b=button(name+' · '+cost+' ['+k.toUpperCase()+']',()=>{
    if(s.mode!=='ready'||s.energy<cost||power===4&&!s.perfect)return;
    s.power=power;s.energy-=cost;strike(false)
   },k);
   b.disabled=s.energy<cost||power===4&&!s.perfect
  }
 }
 function hud(){
  const label=s.time>0?Math.ceil(s.time)+'s · '+s.energy+' energy':s.mode==='quiz'?'First try '+s.right+' / '+(5-s.items.length):'Round '+s.round;
  if($('chain').textContent!==label)$('chain').textContent=label
 }
 function quiz(){
  phase('quiz');s.lift=0;
  if(!s.retry.length&&!s.deck.length){
   s.deck=lesson.questions.map((_,i)=>i);
   for(let i=s.deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[s.deck[i],s.deck[j]]=[s.deck[j],s.deck[i]]}
   if(s.deck.length>1&&s.deck.at(-1)===s.last)s.deck.unshift(s.deck.pop())
  }
  const id=s.retry.shift()??s.deck.pop();s.last=id;
  const q=lesson.questions[id];message(q.text);
  q.answers.forEach((answer,i)=>button(answer,()=>{
   if(i!==q.correct){
    s.chain=0;s.misses++;s.retry.push(id);
    phase('review','Guard the next attack');
    message('Correct answer: '+q.answers[q.correct]+(q.explanation?' · '+q.explanation:''));
    button('Ready to defend',wind);return
   }
   s.correct++;s.chain++;s.power=s.chain>=5?4:s.chain>=3?3:s.chain>=2?2:1;
   phase('ready',['','Hammer strike','Double blow','Leaping smash','Thunderquake'][s.power]);
   message(s.power===1?'Step in for a bonus jab, or strike from range.':'Move into position or launch a running strike.');
   controls(true)
  },String(i+1)))
 }
 function controls(offense){
  for(const [label,k] of [['←','a'],['→','d']]){
   const b=button(label,()=>{},k);
   b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);held.add(k)};
   b.onlostpointercapture=()=>held.delete(k)
  }
  button('Jump · W',jump,'w');
  if(offense&&energyMode)attacks();
  else if(offense)button('Strike · F',()=>strike(false),'f');
  else for(const [label,k] of [['Block · Space',' '],['Dodge · Shift','shift'],['Parry · E','e']])button(label,()=>defend(k),k)
 }
 function jump(){if(!s.lift&&!s.def)s.air=.62}
 function strike(counter){
  s.jab=!energyMode&&!counter&&s.power===1&&s.y-s.x<=335&&!s.air;
  s.jumpStart=s.air;
  s.start=s.x;s.goal=Math.max(138,s.y-stance.hammer);s.counter=counter;s.hits=0;s.air=0;
  if(counter)s.power=3;
  phase('strike',counter?'Perfect parry · Crushing counter':'')
 }
 function wind(){
  s.alt=s.turn++%2;s.duration=s.alt?1.98:1.65;s.def=null;s.start=s.y;s.lock=null;s.air=0;s.lift=0;
  phase('wind',s.alt?'Overhead · watch the claw':'Low sweep · watch the approach');controls(false)
 }
 function defend(k){
  if(s.mode!=='wind'||s.def)return;
  const remaining=s.duration-s.t;
  s.def={k,at:s.t,ok:remaining<=({' ': .68,shift:.37,e:.17})[k]};
  $('call').textContent=s.def.ok?'':'Too early';
 }
 function impact(){
  const d=s.def,miss=Math.abs(s.y-s.x)>325||(!s.alt&&s.lift>60);
  if(!miss&&d?.ok&&d.k==='e'){sound('parry');s.fx=.24;s.parries++;if(energyMode&&!s.energy){s.loss=0;phase('recover','Perfect parry · safe');return}strike(true);return}
  const loss=miss?0:d?.ok?(d.k===' '?5:0):20;
  s.hp=Math.max(0,s.hp-loss);s.loss=loss;
  if(loss){sound(loss===5?'parry':'hurt');s.fx=.18}
  phase('recover',miss?'Out of reach':loss===5?'Blocked · −5':loss?'Hit · −20':'Dodged')
 }
 function finish(){
  if(energyMode)s.time=0;
  phase('done',s.hp?'Guardian defeated':'Training complete');
  if(s.hp)sound('win');
  message(s.correct+' correct · '+s.misses+' missed · '+s.parries+(s.parries===1?' perfect parry':' perfect parries'));
  if(energyMode)message(s.fixed+' corrected · '+s.retries+' extra attempts. First tries alone count toward accuracy.');
  button('Rematch',reset);button('Back to Arena',()=>{stop();document.getElementById('champions').showModal()})
 }
 function tick(dt){
  if(energyMode&&s.time>0){
   s.time=Math.max(0,s.time-dt);hud();
   if(s.mode==='ready'&&s.time<=0)return study();
   if(s.mode==='ready'&&s.t>2.4)return wind()
  }
  if(['intro','quiz','done','review','ready'].includes(s.mode)&&!(energyMode&&s.mode==='ready')&&!s.running&&!s.air&&!held.size&&s.t>2.2)return;
  s.t+=dt;s.fx=Math.max(0,s.fx-dt);
  const t=s.t;
  if(['ready','wind'].includes(s.mode)){
   s.air=Math.max(0,s.air-dt);s.lift=Math.sin(Math.PI*s.air/.62)*128;
   const dir=Number(held.has('d'))-Number(held.has('a'));s.running=!!dir&&!s.def;
   const prevX=s.x;
   if(s.running)s.x=clamp(s.x+dir*410*dt,138,Math.max(s.x,s.y-stance.walkLimit));
   s.running=s.x!==prevX;
   s.step=((s.step||0)+(s.x-prevX)/235+1)%1;
   if(!energyMode&&s.mode==='ready'&&s.power===1)$('call').textContent=s.y-s.x<=335&&!s.air?'Jab + hammer':'Hammer strike';
   if(s.mode==='wind'){
    const left=s.duration-t;
    if(left<.42&&s.lock===null)s.lock=s.x;
    const p=ease(clamp((t/s.duration-.31)/.69,0,1));
    s.y=Math.min(1050,Math.max(s.x+stance.claw-7,s.start+((s.lock??s.x)+stance.claw-s.start)*p));
    if(s.def?.k==='shift'&&s.def.ok)s.x=Math.max(138,s.x-460*dt);
    if(left<=0)impact()
   }
  }else if(s.mode==='strike'){
   s.x=s.start+(s.goal-s.start)*ease(Math.min(1,t/(s.jab?.19:.47)));
   if(s.jumpStart)s.lift=128*Math.sin(Math.PI*Math.max(0,s.jumpStart-t)/.62);
   else if(s.power>=3)s.lift=122*Math.sin(Math.PI*clamp((t-.19)/.69,0,1));
   const hits=s.jab?[.22,.87]:s.power===2?[.65,1.25]:[.87];
   if(s.hits<hits.length&&t>=hits[s.hits]){
    s.hits++;const damage=s.jab&&s.hits===1?6:s.counter?34:[0,24,19,51,93][s.power];
    s.foe=Math.max(s.counter?1:0,s.foe-damage);meters[1].value=s.foe;$('foe').textContent=s.foe;
    s.fx=.27;s.y=Math.min(1050,s.y+(s.jab&&s.hits===1?0:20));sound('hammer');$('call').textContent='−'+damage;
   }
   if(t>hits.at(-1)+.59){
    if(!s.foe)return finish();
    if(s.power===4&&!s.counter)s.chain=0;
    s.loss=0;phase('retreat')
   }
  }else if(['retreat','recover'].includes(s.mode)){
   s.lift=Math.max(0,s.lift-dt*500);
   if(t>.18){s.y+=(stance.guardian-s.y)*Math.min(1,dt*7);s.x+=(stance.hero-s.x)*Math.min(1,dt*7)}
   if(t>.89){
    if(!s.hp)return finish();
    if(energyMode&&s.time<=0)study();
    else if(s.mode==='retreat'&&!s.counter)wind();
    else if(energyMode)opportunity();else quiz()
   }
  }
 }
 function posOffset(f){return f>=2&&f<14?24:0}
 function draw(){
  const c=ctx,t=s.t,m=s.mode,w=m==='wind',r=m==='recover',hit=m==='strike',left=s.duration-t;
  const floor=449;
  c.drawImage(art.floor,0,0,1200,540);
  for(const x of [s.x,s.y]){
   c.fillStyle='#140e13a3';c.beginPath();c.ellipse(x,floor,97,14,0,0,Math.PI*2);c.fill()
  }
  let mode='defend',p=(1-Math.cos(s.clock*3.5))*.11;
  if(m==='done'){mode=s.hp?'victory':'hurt';p=Math.min(1,t/1.2)}
  else if(hit){
   mode=t<.37?(s.counter?'parry':'sprint'):s.power<=2?'attack':'counter';
   p=t<.37?(s.counter?.48+t:((t*2.9)%1)):s.power===2?((t-.37)/.6)%1:Math.min(1,(t-.37)/.96)
   if(s.jab&&t<.37){mode='parry';p=.28+.6*Math.min(1,t/.22)-.42*clamp((t-.25)/.12,0,1)}
   else if(t<.37&&s.counter){mode='parry';p=Math.min(.96,.51+t*2)}
   else if(t>=.37&&s.power>=3)p=t<.87?(t-.37)*1.16:.58+Math.min(.42,(t-.87)*.85);
  }else if(r&&s.loss===5&&t<.52){
   mode='defend';p=.34+.09*clamp(t/.09,0,1)-.35*clamp((t-.14)/.32,0,1)
  }else if(w&&s.def){
   mode=s.def.k==='e'?'parry':s.def.k===' '?'defend':'sprint';
   p=s.def.k==='shift'?1-((t-s.def.at)*2.7)%1:clamp((t-s.def.at)*4.8,0,s.def.k===' '?.34:.88)
  }else if(r&&s.loss&&t<.42){mode='hurt';p=t/.42}
  else if(s.lift>0||(['ready','wind'].includes(m)&&s.running)||(m==='retreat'&&t<.62)){mode='sprint';p=s.lift>0?.33:m==='retreat'?1-clamp((t-.18)/.44,0,1):s.step||0}
  const b=clips[mode],i=Math.min(b.frames.length-1,Math.floor(p*b.frames.length)),[x,y,width,height]=b.frames[i];
  const brace=r&&s.loss===5?Math.sin(Math.PI*clamp(t/.24,0,1)):0;
  c.save();c.translate(s.x-9*brace,floor-s.lift);c.scale(1.03,1.03);c.drawImage(art[mode],i%4*b.wide+1,Math.floor(i/4)*b.tall+1,width,height,x,y,width,height);c.restore();
  let f=Math.floor(s.clock*2)%2,sub=0;
  if(!s.foe)f=s.fx>0?14:15;
  else if(hit&&s.fx>0)f=s.fx>.12?12:13;
  else if(w||r&&t<.19){
   const progress=w?clamp(1-left/.45,0,.65):.66+t*1.6;
   f=w&&left>.45?(left>.88?2:3):(s.alt?8:4)+Math.min(3,Math.floor(progress*4));sub=Math.floor(progress*12)%3
  }
  c.save();c.translate(s.y,floor-(posOffset(f)));c.scale(1.15,1.15);
  const pos=CombatPoses[knight.image][1].indexOf(f);
  if(pos>=0){
   const n=pos*3+sub,a=art.poses.width/6;
   c.drawImage(art.poses,n%6*a,Math.floor(n/6)*a,a,a,-180,-326,360,360)
  }else{
   const a=knight.frameRects[f],k=art.guard.width/knight.sheetWidth;
   c.drawImage(art.guard,a.x*k,a.y*k,a.w*k,a.h*k,a.dx-180,a.dy-326,a.w*a.scale,a.h*a.scale)
  }
  c.restore();
  if(w&&left<.68&&!s.def){
   c.fillStyle=left<=.17?'#fffbc0':left<.37?'#ffe087':'#ffd2a1';c.shadowColor='#1c1212';c.shadowBlur=9;c.font='bold 25px Georgia';c.textAlign='center';
   const cue=left<=.17?'PARRY':left<.37?'DODGE':'BLOCK';dlg.dataset.cue=cue;c.fillText(cue,s.y,111);c.shadowBlur=0
  }
  if(s.fx>0){
   c.save();c.globalAlpha=Math.min(1,s.fx*6);c.translate((s.x+s.y)/2,hit&&s.power===4?floor:floor-114);
   c.strokeStyle=s.counter&&t<.3?'#c7ffff':'#ffe199';c.lineWidth=3;
   for(let j=0;j<11;j++){c.rotate(2.4);c.fillStyle=c.strokeStyle;c.beginPath();c.arc(16+Math.abs(Math.sin(j))*190*(.28-s.fx),0,2+s.fx*9,0,Math.PI*2);c.fill()}
   if(hit&&s.power===4){c.beginPath();c.ellipse(0,0,420*(1-s.fx/.28),38,0,0,Math.PI*2);c.stroke()}
   c.restore()
  }
 }
 function loop(now){
  const dt=clamp((now-previous)/1000,0,.05);previous=now;
  if(!document.hidden&&document.hasFocus()){s.clock+=dt;tick(dt);if(!s.drawn||now-s.drawn>(['quiz','intro','ready','review'].includes(s.mode)&&!s.running&&!s.air?80:30)||s.mode==='wind'){draw();s.drawn=now}}
  raf=requestAnimationFrame(loop)
 }
 function reset(){
  cancelAnimationFrame(raf);
  s={mode:'',t:0,x:stance.hero,y:stance.guardian,lift:0,chain:0,foe:260,hp:100,air:0,fx:0,clock:0,deck:[],retry:[],turn:0,correct:0,misses:0,parries:0};
  if(energyMode){
   Object.assign(s,{round:0,time:0,again:[],positions:{},fixed:0,retries:0,preview,report:{lesson}});
   phase('intro','Energy duel');
   message('Five questions · +20 correct, −10 missed. Three in a row earn +10. Fix misses before fighting. Only 5/5 unlocks the ultimate.');
   button('Start studying',study)
  }else{
  phase('intro','Hammer duel');message('Answer to strike. Move with A / D. Watch the approach: block early, dodge late or parry at contact.');button('Begin',quiz);
  }
  draw();previous=performance.now();raf=requestAnimationFrame(loop)
 }
 const norm=e=>({arrowleft:'a',arrowright:'d',arrowup:'w'})[e.key.toLowerCase()]||e.key.toLowerCase();
 dlg.addEventListener('keydown',e=>{
  e.stopPropagation();const k=norm(e);
  if(k==='Escape'||k==='Tab')return;
  const b=Array.from($('pad').children).find(el=>el.dataset.key===k);
  if(!b)return;
  e.preventDefault();if(e.repeat)return;
  if(k==='a'||k==='d')held.add(k);else b.click()
 });
 dlg.addEventListener('keyup',e=>{e.stopPropagation();held.delete(norm(e))});
 window.addEventListener('blur',()=>held.clear());
 window.HammerDuel=async (bank,energy=false,trial=false)=>{
  energyMode=energy;preview=trial;dlg.classList.toggle('hd-energy',energy);
  const g=++generation;lesson=bank;$('pad').replaceChildren();dlg.showModal();$('call').textContent='Preparing the duel…';
  try{
   await Promise.all(Object.entries(sources).map(async([k,path])=>{
    if(art[k])return;const img=new Image();img.src=path;await img.decode();art[k]=img
   }));
   if(g===generation)reset()
  }catch{if(g===generation)$('call').textContent='Artwork unavailable. Leave and retry.'}
 }
})();