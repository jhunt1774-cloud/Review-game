/* Relight the Road Home. The save owns the outcomes. Only the short
   journeys between landmarks live in memory. All artwork uses local paths. */
(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const ink='#372920',brass='#ffcf70',cream='#fff1c6';
 const still=()=>MotionPreference.reduced()||$('movement-mode')?.value==='still';
 const tau=2*Math.PI;
 function path(g,d,fill,stroke=ink,width=1.6){
  const p=new Path2D(d);
  if(fill){g.fillStyle=fill;g.fill(p)}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke(p)}
 }
 function oval(g,x,y,w,h,color){
  g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.fillStyle=color;g.fill()
 }
 function shade(g,x,y,xx,yy,a,b){
  const v=g.createLinearGradient(x,y,xx,yy);
  v.addColorStop(0,a);v.addColorStop(1,b);return v
 }
 function at(g,x,y,scale=1){
  g.save();g.translate(x,y);g.scale(scale,scale);g.lineJoin=g.lineCap='round'
 }
 function paper(g,x,y,k,angle=0){
  at(g,x,y,k);g.rotate(angle);
  path(g,'M-12 -8H12V8H-12Z',cream,'#73431f',1.5);
  path(g,'M-11 7L0 -2L11 7M-11 -7L0 2L11 -7',null,'#ac7541',1.2);
  oval(g,0,1,3,3,'#b02b1e');oval(g,-.7,0,1,.8,'#ff9c4d');
  g.restore()
 }
 // Distance sets the step phase. The planted boot travels backward under
 // the hips while the other toe lifts and the coat swings past it.
 function leg(g,x,h,phase,far){
  const step=Math.sin(phase),lift=Math.max(0,Math.cos(phase));
  const foot=x-11*step,y=-6*lift;
  const knee=(x+foot)/2-3-lift*6;
  const line='M'+x+' '+h+'L'+knee+' '+(h/2-3-lift*3)+'L'+foot+' '+(y-6);
  path(g,line,null,ink,10);path(g,line,null,far?'#413542':'#51485e',7);
  at(g,foot,y);
  path(g,'M-4 -13L5 -13L4 -3L5 0H-11Q-12 -4 -4 -6Z',far?'#563624':'#8e4927');
  path(g,'M-4 -12H4M-9 -3L-6 -4',null,far?'#b67744':'#e5a05a',1.6);g.restore()
 }
 // Small, lazy sprite cache shared by map and village. No second frame loop.
 const frames=new Map();
 function sprite(g,key,x,y,k,paint){
  if(!frames.has(key)){
   const canvas=document.createElement('canvas');canvas.width=224;canvas.height=224;
   const p=canvas.getContext('2d');p.scale(2,2);p.translate(56,98);
   p.lineJoin=p.lineCap='round';paint(p);frames.set(key,canvas)
  }
  g.drawImage(frames.get(key),x-56*k,y-98*k,112*k,112*k)
 }
 function courierAt(g,x,y,k,distance){
  const pose=distance==null?'courier':['stride','step','reach','step'][Math.floor(distance/12)%4];
  TrailArt.shadow(g,x,y,14*k);
  TrailArt.sprite(g,pose,x,y,79*k)
 }
 const crossing=[[1288,469],[1244,478],[1068,479],[1025,492],[977,532],[945,606],[908,648],[829,685],[707,707]];
 function along(points,distance){
  for(let i=1;i<points.length;i++){
   const [x,y]=points[i-1],dx=points[i][0]-x,dy=points[i][1]-y,len=Math.hypot(dx,dy);
   if(distance<=len)return [x+dx*distance/len,y+dy*distance/len];
   distance-=len
  }
  return null
 }
 // A restored world starts with delivered post. Only returning directly
 // from a bridge victory schedules the crossing.
 const trips=new WeakMap();
 function sound(name,pan=0,volume=.32){
  if(!document.hidden)window.StudioAmbience?.cue?.('road-'+name,pan,volume)
 }
 function victory(s){
  if(!s?.campaign)return;
  const c=s.campaign;
  if(s.phase==='victory'&&!s.champions&&c?.forestQuest&&c.battleNode==='m2'&&c.completed.includes('m2')&&
     !c.heartJourney&&!c.returnRoute&&!window.RavenValley&&!trips.has(c)){
   trips.set(c,{start:null})
  }
 }
 function bridge(g,screen,c,view,objects){
  const open=c.completed.includes('m2'),journey=trips.get(c);
  if(open&&!journey)return;
  let d=null,xy=crossing[0];
  if(open){
   if(still()||c.forestQuest.road?.onRoad||$('hearthvale').open){trips.delete(c);return}
   if($('game').dataset.scene!=='world')return;
   if(journey.start==null){
    journey.start=performance.now();sound('letter',.2,.46)
   }
   const t=(performance.now()-journey.start)/1000;
   if(t>.36)d=(t-.36)*85;
   xy=along(crossing,d||0);
   if(!xy){trips.delete(c);return}
  }
  const a=screen(xy[0]/15.36,xy[1]/10.24);
  const k=Math.max(.64,Math.min(1.12,.81*view.size.width/2217));
  if(a.x< -40||a.y< -6||a.x>view.width+40||a.y>view.height+105)return;
  objects.push({y:a.y,draw(){
   courierAt(g,a.x,a.y,k,d);
   if(!open&&a.x<view.width-31&&a.y>112){
    TrailArt.caption(g,'Courier','search',a.x,a.y-88*k)
   }
  }})
 }
 // Village coordinate system from the original 1080 × 607.5 painting.
 // Render on first opening and when a building or delivery changes.
 function villagers(g,flags,bread,letter){
  function place(id,x,y,w,h=w){TrailArt.shadow(g,x,y-1,.36*w);TrailArt.sprite(g,id,x,y,w,h)}
  if(flags[0]){
   place('orders',96,359,81);
   place('smith',193,364,103);
   glow(g,215,333,22)
  }
  if(flags[1])place('supper',911,331,109);
  if(flags[2]){
   place('letters',650,245,84);
   if(letter){
    place('post',738,248,92);
    glow(g,708,207,26)
   }
  }
  if(flags[3])place('water',669,362,89);
  if(bread)place('flour',994,342,62)
 }
 const messages=[
  ['Orders at the forge','The carter needs new horseshoes for the mill run. The smith has lit the forge and can strengthen your gear.'],
  ['Room at the inn','A traveler and a bard are sharing bread. “We followed the dragonflies out of the Hollow.” The shortcut to camp is open.'],
  ['Mail from Alderwick','The first letters made it across the bridge. “We’re safe at the mill. Tell everyone we’re coming home.”'],
  ['Water for Hearthvale','The weaver fills the first pail. The baker is next in line. By sunrise the village will have fresh bread again.']
 ];
 const news=['The carter’s first order is on the smith’s bench.','Two travelers are sharing supper at the inn.','The courier has delivered the first letters from Alderwick.','The spring flows again. Villagers are filling their pails.'];
 const earned=(c,id)=>[c,c.heartJourney,c.returnRoute].some(a=>a?.completed?.includes(id));
 function square(map,s){
  window.RiverlightTown?.paint(map,s);
  const c=s.campaign,flags=[0,1,2,3].map(i=>earned(c,'m'+i));
  const bread=deliveredFlour(c),letter=earned(c,'m19');
  const key=[...flags,bread,letter].map(Number).join('');
  let canvas=map.querySelector('.home-scene');
  if(canvas?.dataset.sceneKey===key)return;
  if(!canvas){
   canvas=document.createElement('canvas');canvas.className='home-scene';
   canvas.width=1620;canvas.height=912;canvas.setAttribute('aria-hidden','true')
  }
  const g=canvas.getContext('2d');g.setTransform(1.5,0,0,1.5,0,0);
  g.clearRect(0,0,1080,608);
  canvas.dataset.sceneKey=key;
  canvas.dataset.restored=flags.map(Number).join('');
  if(flags[2])canvas.dataset.mail='delivered';else delete canvas.dataset.mail;
  if(letter)canvas.dataset.letter='home';else delete canvas.dataset.letter;
  TrailArt.ready('smith',()=>{
   if(canvas.dataset.sceneKey===key)villagers(g,flags,bread,letter)
  });
  map.querySelector('.hv-work')?.after(canvas)
 }
 function post(body,c,i){
  window.RiverlightTown?.post(body,c,i);
  if(i===2&&earned(c,'m19')){ending(body);return}
  if(i===1&&deliveredFlour(c)){
   const note=document.createElement('p');note.className='home-post';
   note.textContent='The first flour cart from the repaired mill made it here. The innkeeper has fresh bread for the whole village.';
   body.append(note);return
  }
  const restored=earned(c,'m'+i);
  if(!restored&&i!==2)return;
  const [heading,story]=restored?messages[i]:['A courier is waiting','Clear Ancient Crossing so the courier can bring the letters home.'];
  const message=document.createElement('p');message.className='home-post';
  const title=document.createElement('strong');title.textContent=heading;
  message.append(title,document.createTextNode(story));body.append(message)
 }
 function headline(c){
  if(earned(c,'m19'))return 'Welcome home. The courier left a letter for you at the Guildhall.';
  if(deliveredFlour(c))return 'The first flour from the valley is here. Look by the inn.';
  const latest=c.completed.findLast(id=>/^m[0-3]$/.test(id));
  return latest?news[Number(latest[1])]:'The forge is cold. Clear Mossgate to bring the smith home.'
 }
 // Positions below are landmarks on a 2367 by 1578 reference view.
 // Convert them just once to map percentages. The camera supplies the
 // zoom and projection for people, light sources and their shadows alike.
 const route=(...points)=>points.map(([x,y])=>[x/23.67,y/15.78]);
 const cartRoad=route([1679,1297],[1765,1292],[1870,1254],[1949,1215],[2016,1156],[2024,1131],[2000,1096],[1955,1071]);
 const snowTrail=route([462,319],[397,338],[349,325],[305,289],[277,248],[238,222],[175,190],[112,167],[50,158]);
 const mineLamps=route([379,343],[318,320],[279,251],[203,245]);
 const street=route([1430,448],[1498,416],[1566,378],[1669,353],[1748,343],[1814,295]);
 const lamps=route([1133,212],[1300,279],[1503,394],[1600,478],[1630,468],[1692,525],[1732,512],[1801,209],[1880,198],[1940,206],[2040,224]);
 const events=new WeakMap();
 function begin(c,name){
  if(events.get(c)?.name===name)return;
  events.set(c,{name,start:null})
 }
 function elapsed(c,name,seconds){
  const event=events.get(c);
  if(event?.name!==name)return seconds;
  if($('game').dataset.scene!=='world'||c.dungeon)return 0;
  if(event.start==null){
   event.start=performance.now();
   sound(name==='flour'?'mill':name,name==='flour'?.32:-.24,name==='ferry'?.21:.34);
  }
  if(still()){events.delete(c);return seconds}
  const t=(performance.now()-event.start)/1000;
  // A pair of quiet wheel sounds, or a single answering signal. No timers
  // continue when the party changes maps, and a reload never repeats a cue.
  const beat=Math.floor(t/.74);
  if(name==='flour'&&beat!==event.beat&&(beat===1||beat===3))sound('wheel',.34,.13);
  if(name==='clock'&&t>=2.4&&!event.rang){event.rang=true;sound('signal',.24,.22)}
  event.beat=beat;
  if(t>=seconds)events.delete(c);
  return Math.min(seconds,t)
 }
 function spot(screen,points,i){return screen(...points[i])}
 function travel(points,distance){
  // Distances are measured in image pixels, accounting for the 3:2 aspect.
  for(let i=1;i<points.length;i++){
   const [x,y]=points[i-1],dx=points[i][0]-x,dy=points[i][1]-y;
   const len=Math.hypot(dx*23.67,dy*15.78);
   if(distance<=len)return [x+dx*distance/len,y+dy*distance/len];
   distance-=len
  }
  return points.at(-1)
 }
 function glow(g,x,y,r,strength=1){
  if(strength<=0)return;
  g.save();g.globalAlpha*=Math.min(1,strength);
  const light=g.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,'#fffed5');light.addColorStop(.14,'#ffdf70');
  light.addColorStop(.4,'#ffac39a0');light.addColorStop(1,'#f9741b00');
  g.fillStyle=light;g.fillRect(x-r,y-r,2*r,2*r);g.restore()
 }
 function sack(g,x,y,k){
  at(g,x,y,k);
  path(g,'M-11 -4Q-17 -13 -6 -26L-9 -32L-1 -31L5 -34L8 -31L5 -25Q16 -13 12 -4L14 0L3 -1Q-6 2 -14 0Z',shade(g,-7,-23,7,-3,'#fff6d3','#c49151'));
  path(g,'M-6 -26L5 -25M-7 -22L-4 -26',null,'#9b4924',2.7);
  path(g,'M0 -5V-20M0 -8L-6 -12M0 -11L5 -15M0 -14L-4 -18',null,'#865122',2);
  g.restore()
 }
 function cart(g,step){
  // Wheel travel and the carter's stride come from the same displacement.
  const phase=step*tau/12;
  oval(g,0,0,53,5,'#231b135a');
  at(g,-33,-1,.82);g.scale(-1,1);
  leg(g,-4,-26,phase,true);leg(g,4,-26,phase+Math.PI,false);
  g.translate(0,Math.cos(phase*2)*1.1);
  path(g,'M-14 -47Q-4 -54 7 -45L13 -24L-11 -20Z',shade(g,0,-46,4,-21,'#ca5729','#713527'));
  path(g,'M-12 -33L11 -31',null,ink,4);
  path(g,'M-13 -62Q6 -70 6 -53L-4 -47L-13 -50L-12 -55L-17 -55Z','#f5b577');
  path(g,'M6 -56Q-2 -60 -3 -56L-6 -50L-14 -52L-13 -46Q8 -41 6 -56Z','#754334');
  path(g,'M-20 -60L-15 -64Q-12 -76 5 -67L11 -59L5 -56L1 -62Z','#b8602c');
  path(g,'M-15 -63L4 -64',null,brass,2);oval(g,-10,-56,1.4,1.6,ink);
  path(g,'M0 -42L-6 -33L-21 -32',null,ink,10);
  path(g,'M0 -42L-6 -33L-21 -32',null,'#e48c48',7);
  oval(g,-22,-32,4,4,'#fabc77');g.restore();
  path(g,'M-20 -25L45 -22L40 -11H-2L-5 -20L-20 -21Z','#805032');
  sack(g,5,-23,.99);sack(g,32,-22,.93);sack(g,18,-26,1.12);
  path(g,'M-6 -25L46 -25L43 -14L-3 -15Z','#a65a2a');
  path(g,'M-4 -23L45 -23M-3 -18H43',null,brass,1.6);
  path(g,'M-1 -27L1 -13M39 -27L37 -13',null,ink,3);
  at(g,20,-13);g.rotate(phase);
  oval(g,0,0,14,14,ink);oval(g,0,0,11,11,'#6d3921');
  path(g,'M-10 0H10M0 -10V10M-7 -7L7 7M-7 7L7 -7',null,'#f4bf70',2);
  oval(g,0,0,4,4,ink);oval(g,0,0,2,2,brass);
  g.restore()
 }
 function flour(g,screen,c,k,objects){
  const d=Math.max(0,elapsed(c,'flour',7)-.18)*92;
  const pos=screen(...travel(cartRoad,d));
  const step=Math.floor(d/43*12)%12;
  objects.push({y:pos.y,draw(){
   at(g,pos.x,pos.y,k);if(d>440)g.scale(-1,1);
   sprite(g,'flour'+step,0,0,1,p=>cart(p,step));g.restore()
  }});
  const mill=spot(screen,cartRoad,0);
  objects.push({y:mill.y-18,draw(){sack(g,mill.x-22*k,mill.y-35*k,.97*k);sack(g,mill.x-1*k,mill.y-31*k,.85*k)}})
 }
 function rescue(g,screen,c,k,objects){
  const time=elapsed(c,'miners',7);
  for(const [i,p] of mineLamps.entries()){
   const a=screen(...p);
   if(time*77<i*60)break;
   objects.push({y:a.y,draw(){
    TrailArt.sprite(g,'light',a.x,a.y,35*k);
    glow(g,a.x,a.y-29*k,18*k)
   }})
  }
  for(let i=0;i<2;i++){
   const d=(time-.12-i*.83)*72;
   if(d<0)continue;
   const progress=Math.min(430-i*55,d),a=screen(...travel(snowTrail,progress));
   const lift=d>=430-i*55?0:Math.abs(Math.sin(d/8))*2;
   objects.push({y:a.y,draw(){
    TrailArt.shadow(g,a.x,a.y,13*k);
    TrailArt.sprite(g,i?'scout':'miner',a.x,a.y-lift,58*k)
   }})
  }
 }
 function city(g,screen,c,k){
  const t=elapsed(c,'clock',3.8);
  const axle=screen(1274/23.67,355/15.78);
  const turn=still()?0:performance.now()/4100;
  at(g,axle.x,axle.y,k);g.rotate(-.76);
  for(let i=0;i<2;i++){
   g.beginPath();g.ellipse(0,0,46,8+24*Math.abs(Math.sin(turn+i*1.6)),i*1.54,0,tau);
   g.strokeStyle='#704220';g.lineWidth=4;g.stroke();
   g.strokeStyle='#ffde82';g.lineWidth=2;g.stroke()
  }
  glow(g,0,0,52);g.restore();
  const run=Math.min(1,Math.max(0,(t-.2)/2.9));
  // The machine sends one ray down the steps. The lamps stay lit.
  if(run>0){
   g.save();
   g.beginPath();g.moveTo(axle.x,axle.y);
   const sweep=run*street.length;
   for(let i=0;i<sweep;i++){
    const b=screen(...street[i]),a=i?screen(...street[i-1]):axle;
    const f=Math.min(1,sweep-i);
    g.lineTo(a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f)
   }
   g.lineCap=g.lineJoin='round';g.globalAlpha=run<1?.84:.36;
   g.strokeStyle='#ffad3a77';g.lineWidth=9*k;g.stroke();
   g.strokeStyle='#fff1ac';g.lineWidth=2*k;g.stroke();g.restore()
  }
  for(const [i,p] of lamps.entries()){
   const a=screen(...p);
   glow(g,a.x,a.y,27*k,(t-.17*i)*2.8)
  }
  const top=screen(1978/23.67,77/15.78);
  glow(g,top.x,top.y,85*k,(t-1.8)*2);
  // A line of answering lamps traces the street to the stair.
  for(const [i,p] of street.entries()){
   const a=screen(...p);
   glow(g,a.x,a.y,17*k,(t-.56-i*.48)*5)
  }
 }
 function harbor(g,screen,k){
  const rock=screen(363/23.67,502/15.78);
  at(g,rock.x,rock.y,k);
  TrailArt.sprite(g,'light',0,0,46);
  const shine=still()?.85:.78+.22*Math.sin(performance.now()/550);
  glow(g,0,-38,55,shine);
  for(let i=0;i<5;i++)oval(g,2+i,18+i*4,11*shine-i,1,'#ffe092b8');
  g.restore()
 }
 function beacon(g,screen,c,k){
  const a=screen(255/23.67,965/15.78),t=elapsed(c,'ferry',4.4);
  at(g,a.x,a.y,k);
  g.save();g.rotate(still()?-.12:-.18+.13*Math.sin(performance.now()/2010));
  g.globalAlpha=Math.min(.86,t);
  path(g,'M3 -9L740 -72L740 72L3 9Z',shade(g,0,0,740,0,'#fff2a4c7','#ffd46600'),null);
  g.restore();glow(g,0,0,83,Math.min(1,t*2));
  path(g,'M-15 0H15M0 -16V16',null,'#ffffd8',2);g.restore()
 }
 function ferry(c){
  if(!c?.completed.includes('m15'))return 1;
  const u=Math.min(1,Math.max(0,(elapsed(c,'ferry',4.4)-.36)/4));
  return 1-(1-u)**2
 }
 function forge(g,screen,c,k){
  const flame=screen(454/23.67,130/15.78);
  at(g,flame.x,flame.y,k);
  glow(g,0,0,103);
  const t=still()?0:performance.now()/1900;
  for(let i=0;i<12;i++){
   const f=(t+i/12)%1;
   glow(g,Math.sin(i*9+f*3)*30,-135*f,9*(1-f)+2,1-f)
  }
  g.restore()
 }
 const deliveredFlour=c=>earned(c,'valley-mill-sluice')||
  [c.forestQuest,c.heartJourney?.quest,c.returnRoute?.quest].some(q=>q?.road?.valleyDone?.includes('valley-mill-sluice'));
 function ending(body){
  const letter=document.createElement('article');
  letter.className='home-letter';
  const heading=document.createElement('strong');heading.textContent='To the heroes who opened the bridge';
  const words=document.createElement('p');
  words.textContent='The first time we met, my bag was full of letters I couldn’t deliver. Tonight I crossed by lantern light. The miners saved you a seat, the miller sent flour, and the baker just pulled your bread from the oven.';
  const signature=document.createElement('em');signature.textContent='Welcome home.  — Your courier';
  letter.append(heading,words,signature);body.append(letter);sound('letter',0,.36)
 }
 function endingChoice(){
  const b=document.createElement('button');
  b.id='homecoming';b.type='button';b.textContent='Read your letter in Hearthvale';
  b.addEventListener('click',()=>{
   $('advance').click();
   if($('game').dataset.scene==='world')window.HearthvaleActions.openLetter?.()
  });
  $('advance').before(b)
 }
 function draw(g,screen,c,view,objects){
  if(!c||c.dungeon)return;
  const k=view.size.width/2367,layout=OpenPaintedMaps.layout;
  if(window.RavenValley){
   if(c.completed.includes('valley-mill-sluice'))flour(g,screen,c,k,objects);
  }else if(layout?.elderfall&&c.forestQuest&&!c.heartJourney){
   bridge(g,screen,c,view,objects)
  }else if(c.heartJourney){
   if(layout?.id==='region-1'&&c.mineRescue==='safe')rescue(g,screen,c,k,objects);
   if(layout?.id==='region-2'&&c.completed.includes('m11'))city(g,screen,c,k);
   if(layout?.id==='region-3'){
    if(c.completed.includes('m11'))harbor(g,screen,k);
    if(c.completed.includes('m15'))beacon(g,screen,c,k)
   }
   if(layout?.id==='region-4'&&c.completed.includes('m19'))forge(g,screen,c,k)
  }
 }
 window.RoadHome={draw,victory,square,post,headline,news,begin,ferry,endingChoice,crossing:c=>trips.has(c)}
})();
