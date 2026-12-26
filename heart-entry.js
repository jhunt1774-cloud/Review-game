(() => {
  const card=document.querySelector('#forest-quest-card');
  if(!card||new URLSearchParams(location.hash.slice(1)).has('quest')||new URLSearchParams(location.search).has('map'))return;
  const actions=card.querySelector('.forest-quest-actions');
  const link=document.createElement('a');
  link.id='heart-journey';
  link.href='classroom/quest-preview.html';
  link.textContent='Play adventure →';
  card.querySelector('.eyebrow').textContent='THE EMERALD HEART · 17 AREAS';
  card.querySelector('p').textContent='Explore freely. Answer to attack.';
  actions.before(link);
  const short=document.createElement('span');
  short.id='heart-short';
  short.textContent='SHORT QUEST · 4 ENCOUNTERS';
  actions.before(short);
  document.getElementById('start').textContent='Start classic campaign →';
  document.getElementById('title-world-map-open').textContent='Classic campaign map';
  const style=document.createElement('style');
  style.textContent=`
  #title #heart-journey{display:inline-block;text-decoration:none;margin:5px 0 14px;padding:13px 24px;border:1px solid #ffeab2;border-radius:8px;background:linear-gradient(#ffe8ac,#e1ae55);color:#172a22;font:750 18px system-ui;box-shadow:0 4px 14px #0004}
  #title #heart-journey:is(:hover,:focus-visible){outline:3px solid #fff1c4;outline-offset:3px}
  #heart-short{display:block;letter-spacing:1.6px;font:700 12px system-ui;color:#bde5cd}
  #title #forest-quest-card .forest-quest-actions{margin:7px 0}
  #title #forest-quest-start.primary{background:#163f34;border:1px solid #9cc9af;color:#fff0cb;padding:9px 14px;font:650 15px system-ui}
  #title #forest-quest-card h2{max-width:10em;font-size:clamp(44px,8.6vh,76px);margin:6px 0}
  #game #title:not([hidden]){padding-top:62px;padding-bottom:12px}
  `;
  document.head.append(style);
})();


(()=>{
 const a=document.querySelector('#heart-journey'),box=document.querySelector('.forest-quest-actions');
 if(!a||!box)return;
 const d=document.createElement('details');d.innerHTML='<summary style="cursor:pointer;color:#ffe6aa;padding:7px">More ways to play</summary>';
 box.before(d);d.append(document.getElementById('heart-short'),box,document.getElementById('forest-quest-note'));
 const title=document.getElementById('title');
 const css=document.createElement('style');
 css.textContent='#game #title:has(#forest-quest-card details:not([open])) :is(#start,#continue,#title-world-map-open){display:none!important}';
 document.head.append(css);
 for(const p of title.querySelectorAll(':scope > p.small'))p.hidden=true;
 const join=document.getElementById('load-lesson');
 if(join){
  const original=join.onclick;
  join.textContent='Join class';
  join.onclick=()=>location.assign('classroom/student.html');
  const legacy=document.createElement('button');
  legacy.type='button';legacy.textContent='Open a classic assignment file';legacy.onclick=original;d.append(legacy)
 }
 const teacher=document.getElementById('teacher-open');
 if(teacher){
  const classic=document.createElement('button');
  classic.type='button';classic.textContent='Classic teacher tools';classic.onclick=teacher.onclick;d.append(classic);
  teacher.onclick=()=>location.assign('classroom/teacher.html')
 }
 try{if(localStorage.getItem('web-wizardry-studio-quest-preview-v1'))a.textContent='Continue adventure →'}catch{}
})();