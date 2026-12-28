// All repairs are local, untimed and reversible. Only a finished repair
// reaches the save callback. No question, combat or reward event is fired.
(() => {
 'use strict';
 function start(t,method,id,host,ui,complete){
  const {el,btn,clue}=ui,other=method===t.makers[1];
  const rule=el('p','','rl-rule'),bench=el('div','','rl-bench');
  const tools=el('div','','rl-tools'),info=el('p','','rl-feedback');
  info.setAttribute('role','status');
  const reset=btn('Start over',()=>restart(),'reset','rl-text');
  const row=el('div','','rl-reset');row.append(info,reset);
  host.append(rule,bench,tools,row);
  const say=txt=>{info.textContent=txt};
  let restart;
  if(t.id==='fox'){
   const marks=['Frost','Blossom','Leaves fall','High sun'];
   // A smith works forward around the wheel. A spell unwinds it.
   // Each hero recognizes a different starting mark on the metal.
   const first={brom:1,dain:0,orin:2,nessa:3,seren:0,maelin:3,nyra:1,eldric:2}[id];
   const seasons=['winter','spring','autumn','summer'],cycle=[1,3,2,0];
   const order=cycle.map((_,i)=>cycle[(cycle.indexOf(first)+(other?-i:i)+4)%4]);
   rule.textContent=(other?'Light the four carvings in reverse season order.':'Fasten the four clasps in season order.')+
    ' Begin in '+seasons[first]+'.';
   const picks=[],choices=[];
   const steps=el('div','','rl-sequence');
   bench.append(steps);
   function draw(){
    steps.replaceChildren(...order.map((_,i)=>el('span',marks[picks[i]]||String(i+1),picks[i]!=null?'rl-set':'')));
    choices.forEach((b,i)=>b.setAttribute('aria-pressed',String(picks.includes(i))))
   }
   function add(i){
    if(picks.length===4)picks.length=0;
    if(picks.includes(i)){say('That clasp is already in place.');return}
    picks.push(i);draw();
    if(picks.length<4){say(picks.length+' of 4 in place');return}
    if(picks.every((v,j)=>v===order[j]))complete();
    else say('The silk twists. Try a fresh order.')
   }
   for(const [i,m]of marks.entries()){
    const b=btn(m,()=>add(i),'clasp-'+i);choices.push(b);tools.append(b)
   }
   restart=()=>{picks.length=0;draw();say('Choose the first season.')};
   clue(host,'The tree blooms before the hottest days. Its leaves fall as the weather cools.')
  }
  if(t.id==='bird'){
   // The axe sets leverage with notches. A bow uses two cord lengths.
   // All setups can be balanced within four moves, without overshooting
   // the physical ends of the beam.
   const [start,left,right]={
    thorin:[4,3,2],branna:[1,3,5],rowan:[7,5,3],
    lira:[-4,2,3],kestrel:[5,3,4],aeris:[-2,4,3],iden:[-1,5,2],tavi:[-7,3,5]
   }[id];
   let tilt=start;
   rule.textContent=other?'Balance both wings by adjusting the cords. The two knots pull by different amounts.':
    'Center the weight to level the wings. Each notch on the beam is one step.';
   const scale=el('div','','rl-scale'),bar=el('div','','rl-beam'),weight=el('span','','rl-weight');
   for(let j=-7;j<=7;j++)bar.append(el('i',j===0?'0':'',j===0?'center':''));
   bar.append(weight);scale.append(bar);bench.append(scale);
   function draw(){
    weight.style.left=((tilt+7.5)*100/15)+'%';
    bar.style.setProperty('--tilt',tilt*1.6+'deg');
    say(Math.abs(tilt)+' steps '+(tilt>0?'right':'left')+' of center')
   }
   function shift(d){
    if(Math.abs(tilt+d)>7){say('That would run off the end. Try the other side.');return}
    tilt+=d;
    if(!tilt)complete();else draw()
   }
   tools.append(btn('Left '+left,()=>shift(-left),'left'),btn('Right '+right,()=>shift(right),'right'));
   restart=()=>{tilt=start;draw()};
   clue(host,'You can cross the center and come back. The wings will hold when the weight lands exactly on zero.')
  }
  if(t.id==='hare'){
   const [size,count]={
    thorin:[9,3],branna:[10,2],rowan:[11,3],
    brom:[11,2],orin:[10,3],dain:[9,2],nessa:[12,2]
   }[id];
   const lengths=[2,3,4,5,7];
   const pieces=[],picked=new Set(),strip=el('div','','rl-strip');
   const tally=()=>[...picked].reduce((total,n)=>total+n,0);
   rule.textContent='Span exactly '+size+' holes using '+count+' pieces. Each piece can be used once. Tap a piece again to remove it.';
   bench.append(strip);
   function draw(){
    let slots=[];
    for(const n of picked)for(let i=0;i<n;i++)slots.push(n);
    strip.replaceChildren(...Array.from({length:size},(_,i)=>el('i','','rl-n'+(slots[i]||0))));
    pieces.forEach((b,i)=>b.setAttribute('aria-pressed',String(picked.has(lengths[i]))));
    const gap=size-tally();
    say(Math.abs(gap)+(gap>0?' holes left':gap<0?' holes too long':' holes left')+' · '+picked.size+' of '+count+' pieces')
   }
   for(const n of lengths){
    const b=btn(String(n),()=>{
     if(picked.has(n))picked.delete(n);
     else if(picked.size===count){say('Remove a piece to make room.');return}
     else picked.add(n);
     draw()
    },'piece-'+n);
    b.setAttribute('aria-label','Piece spanning '+n+' holes');
    pieces.push(b);tools.append(b)
   }
   tools.append(btn('Fit brace',()=>{
    if(picked.size===count&&tally()===size)complete();
    else if(picked.size!==count)say('The brace needs '+count+' pieces.');
    else say(tally()>size?'The brace sticks out. Try a shorter piece.':'There’s a gap. Try a longer piece.')
   },'fit','rl-primary'));
   restart=()=>{picked.clear();draw()};
   clue(host,'Choose one piece, then count how many empty holes the other pieces need to cover.')
  }
  if(t.id==='whale'){
   // Each navigator finds a different crossing. Tavi follows the ebb
   // through a sandbar. Maelin's light can pass through a tidal pool.
   const charts={
    tavi:['S.~~','**..','..#*'],lira:['S.#*','#*..','..#~'],
    iden:['S.#*','.#..','.*.#'],kestrel:['S..*','~.#.','*..*'],
    aeris:['S#.*','...~','.#.*'],seren:['*..~','.#*.','~.#S'],
    maelin:['*#~.','.#~.','*.~S'],nyra:['~*.*','..#.','.**S'],
    eldric:['*.*.','~.#.','*..S']
   };
   const layout=charts[id],cells=layout.join(''),grid=el('div','','rl-chart'),tiles=[];
   const route=[cells.indexOf('S')],targets=[...cells].flatMap((v,i)=>v==='*'?[i]:[]);
   const xy=i=>[i%4,Math.floor(i/4)];
   const adjacent=(a,b)=>{
    const [x,y]=xy(a),[u,v]=xy(b);
    return Math.abs(x-u)+Math.abs(y-v)===1
   };
   const ink=other?'light':'boat';
   rule.textContent='Guide the '+ink+' to all '+targets.length+' stars. Move one space up, down or sideways. Avoid the reefs.'+
    (id==='tavi'?' The tide is out. Cross the sand.':id==='maelin'?' Your light can cross tidal pools.':'');
   bench.append(grid);grid.setAttribute('role','group');grid.setAttribute('aria-label','Sea chart');
   const names=['Open water','Reef','Star','Star visited'];
   function draw(){
    const at=route.at(-1);
    tiles.forEach((b,i)=>{
     const [x,y]=xy(i),tidal=cells[i]==='~'&&['maelin','tavi'].includes(id),reef=!tidal&&'#~'.includes(cells[i]),star=targets.includes(i);
     const kind=reef?1:star?route.includes(i)?3:2:0;
     b.dataset.tile=at===i?'here':route.includes(i)?'wake':reef?'reef':star?'star':tidal?'tide':'water';
     b.textContent=at===i?other?'✦':'⛵︎':reef?'▲':star?'★':route.includes(i)?'•':tidal?'≈':'';
     b.setAttribute('aria-label',(at===i?'Your '+ink:tidal?'Tidal crossing':names[kind])+', row '+(y+1)+', column '+(x+1));
     b.disabled=reef
    });
    say(targets.filter(i=>route.includes(i)).length+' of '+targets.length+' stars reached')
   }
   for(let i=0;i<cells.length;i++){
    const b=btn('',()=>{
     if(!adjacent(i,route.at(-1))){say('Choose a neighboring space.');return}
     route.push(i);draw();
     if(targets.every(n=>route.includes(n)))complete()
    },'tile-'+i);
    tiles.push(b);grid.append(b)
   }
   tools.append(btn('Undo step',()=>{if(route.length>1)route.pop();draw()},'undo'));
   restart=()=>{route.length=1;draw()};
   clue(host,'The triangles are reefs. You can return along your own wake to reach another star.')
  }
  restart()
 }
 window.RiverlightRepairs={start}
})();
