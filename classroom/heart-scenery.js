// Coordinates above the floor seam are fractions of the painted source, before cropping.
// These glints, drafts, flecks and responses are rendered behind combat on the same camera.
// They have no input listeners or independent animation clock.
(()=>{
 'use strict';
 const {sin,cos,PI,min,max,round,floor}=Math;
 const frac=x=>x-floor(x),seed=i=>frac(sin(9.364*i+17.73)*3563.42);
 const leaf=['#d1b64c','#a5bb59','#d9d279','#829650'],ash=['#efa05d','#f6d389','#c17a55','#fff0be'],
   ice=['#9de6ff','#bba8fb','#d7f6ff','#ffffff'],sand=['#fed9a2','#b89160','#f7cb82','#fff3bf'],
   rock=['#c49f6a','#8f7252','#fbe5b8','#d8c9a4'],salt=['#93dcf9','#bddff1','#fffcf5','#81bbc8'],
   night=['#dfacfa','#b389d6','#f5cae7','#ffc692'];
 const scene={
  'battle-forest-mossgate-hd':{air:'leaves',dust:leaf,shaft:[.39,.04,.17,.43],ripples:[[.70,.41,.055]]},
  'battle-forest-hollow-hd':{air:'flies',dust:leaf,shaft:[.39,.01,.55,.40],ripples:[[.648,.459,.085]],lamps:[[.821,.329,16]]},
  'battle-forest-crossing-hd':{air:'drift',dust:rock,ripples:[[.524,.461,.083]],falls:[[.372,.316,.061,.093],[.727,.29,.035,.105]]},
  'battle-forest-guardian-hd':{air:'leaves',dust:leaf,lights:[[.506,.25,74,'#a4ffad'],[.109,.468,39,'#99ffe2'],[.895,.47,39,'#99ffe2']],ripples:[[.525,.521,.08]],falls:[[.418,.442,.18,.046]]},
  'battle-forest-ruins-hd':{air:'leaves',dust:rock,falls:[[.608,.34,.032,.094]]},
  'battle-forest-camp-hd':{air:'drift',dust:sand,fires:[[.831,.418,.65]],lamps:[[.783,.317,20],[.85,.318,20]]},
  'battle-amber-hollow':{air:'flies',dust:leaf,lamps:[[.09,.103,29],[.138,.274,24],[.89,.065,35],[.937,.283,35]],shaft:[.656,0,.452,.452]},
  'battle-clockwork-garden':{air:'drift',dust:rock,falls:[[.553,.394,.045,.14]],lights:[[.102,.55,29,'#64b4ff'],[.89,.53,29,'#64b4ff']]},
  'battle-frostmine':{air:'ice',dust:ice,lights:[[.319,.433,48,'#8eafff'],[.64,.519,35,'#98c8ff']],fires:[[.66,.293,.7]]},
  'battle-lantern-grotto':{air:'flies',dust:sand,lamps:[[.081,.145,27],[.126,.144,27],[.229,.173,18],[.307,.161,28]],ripples:[[.621,.431,.136],[.77,.322,.112]]},
  'battle-rootbound-crypt':{air:'drift',dust:rock,fires:[[.057,.326,.64],[.944,.325,.64]],falls:[[.441,.372,.029,.158]],lights:[[.661,.294,31,'#9bffdf']]},
  'mountain-scenes-0':{air:'leaves',dust:leaf,shaft:[.65,.02,.42,.53]},
  'mountain-scenes-1':{air:'snow',dust:ice,lights:[[.169,.345,52,'#5aabff'],[.919,.423,49,'#54cdff']]},
  'mountain-scenes-2':{air:'drift',dust:rock,shaft:[.497,0,.295,.472]},
  'mountain-scenes-3':{air:'ice',dust:ice,lamps:[[.107,.142,28],[.402,.267,27],[.779,.528,23],[.924,.259,29]],
   lights:[[.55,.275,61,'#72e5ff'],[.276,.481,41,'#8cf3ff']]},
  'mountain-scenes-4':{air:'storm',dust:ice,lights:[[.414,.336,42,'#88dfff'],[.546,.29,52,'#57aeff'],[.754,.345,41,'#7edaff']]},
  'mountain-scenes-5':{air:'drift',dust:sand,fires:[[.364,.476,.54]]},
  'beacon-scenes-0':{air:'veil',dust:night,lights:[[.229,.231,41,'#db76ff'],[.869,.312,42,'#ea7eff']]},
  'beacon-scenes-1':{air:'drift',dust:rock,shaft:[.88,.016,.53,.555]},
  'beacon-scenes-2':{air:'cinders',dust:rock,fires:[[.239,.365,1],[.336,.405,.55],[.685,.406,.55],[.788,.365,1]],
   falls:[[.156,.309,.045,.118],[.869,.32,.048,.11]]},
  'beacon-scenes-3':{air:'veil',dust:night,lights:[[.499,.301,81,'#ffbe52'],[.057,.368,47,'#d38bff'],[.95,.366,47,'#d78eff']]},
  'beacon-scenes-4':{air:'cinders',dust:night,fires:[[.136,.454,.83],[.87,.448,.84],[.258,.5,.39],[.74,.498,.4]],lights:[[.502,.308,89,'#c084ff']]},
  'beacon-scenes-5':{air:'drift',dust:rock,lights:[[.504,.318,103,'#ffd989']],fires:[[.049,.513,.37],[.953,.51,.37]]},
  'coast-scenes-0':{air:'drift',dust:sand,ripples:[[.624,.407,.086],[.663,.503,.146],[.581,.595,.169]],lights:[[.623,.302,85,'#ffbb71']]},
  'coast-scenes-1':{air:'spray',dust:salt,ripples:[[.643,.547,.101],[.731,.62,.13]],falls:[[.33,.407,.02,.12],[.921,.47,.016,.163]]},
  'coast-scenes-2':{air:'spray',dust:rock,ripples:[[.893,.47,.059],[.859,.607,.056]],lights:[[.705,.142,28,'#fff2bd']]},
  'coast-scenes-3':{air:'spray',dust:salt,ripples:[[.536,.642,.114]],lights:[[.562,.394,53,'#f6b5ff'],[.951,.303,43,'#e784ff']]},
  'coast-scenes-4':{air:'storm',dust:salt,lamps:[[.409,.106,68]],lights:[[.05,.347,47,'#42eafa'],[.877,.409,55,'#42eafa']],spray:[[.658,.659,.082],[.345,.604,.04],[.754,.66,.058]]},
  'coast-scenes-5':{air:'drift',dust:rock,ripples:[[.514,.511,.055],[.37,.575,.05]],lamps:[[.653,.108,49]]},
  'highlands-battle':{air:'leaves',dust:leaf,lights:[[.35,.163,97,'#ffbb66']]},
  'highlands-sanctum':{air:'cinders',dust:ash,fires:[[.047,.313,1],[.195,.324,.82],[.517,.458,.55],[.752,.38,.53],[.933,.358,.86]],
   lights:[[.217,.15,39,'#ffab46'],[.82,.166,38,'#ffab46']]}
 };
 function pool(g,x,y,r,color,alpha){
  if(r<1||alpha<=.004)return;
  const p=g.createRadialGradient(x,y,0,x,y,r);
  p.addColorStop(0,color);p.addColorStop(.41,color+'76');p.addColorStop(1,color+'00');
  g.save();g.globalAlpha*=min(1,alpha);g.fillStyle=p;g.fillRect(x-r,y-r,2*r,2*r);g.restore()
 }
 function stroke(g,x1,y1,x2,y2,w,c){
  g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.lineWidth=w;g.strokeStyle=c;g.stroke()
 }
 function drift(g,x,y,r,theta,color,leafy){
  g.save();g.translate(x,y);g.rotate(theta);g.fillStyle=color;
  if(leafy){
   const z=r*(.47+.19*cos(3*theta));
   g.beginPath();g.moveTo(-r,0);g.quadraticCurveTo(r*.08,-z*2,r,0);g.quadraticCurveTo(-r*.17,z,-r,0);g.fill();
   stroke(g,-r,.3,r*.57,-.31,.86,'#fff1a380')
  }else{
   g.beginPath();g.moveTo(-r,0);g.lineTo(.27*r,-r*.95);g.lineTo(.9*r,0);g.lineTo(-r*.2,r*.57);g.fill()
  }
  g.restore()
 }
 // Estimate the principal source in the painting. Rays through the open
 // canopy are parallel. A brazier, crystal or opening can sit between teams.
 function keyLight(key,style){
  const cool=style.air==='storm'||style.air==='snow'||style.air==='ice';
  if(style.shaft){
   const [sx,,ex]=style.shaft;
   return {side:Math.sign(ex-sx)||1,depth:.93,amount:.63,source:'shaft'}
  }
  const points=[...(style.lights||[]),...(style.lamps||[]),
    ...(style.fires||[]).map(([x,y,p])=>[x,y,p*38])].sort((a,b)=>b[2]-a[2]);
  const source=points[0];
  if(source){
   const [x,y,p]=source;
   return {x,amount:min(.61,.36+p/275)*(cool?.82:1),depth:.84+.56*y,source:'lamp'}
  }
  return {x:/coast/.test(key)?.62:.41,depth:.9,amount:cool?.32:.41,source:'sky'}
 }
 function painter(key,detail){
  const style=detail?{dust:key==='highlands-bell'||key==='highlands-foundry'?ash:rock,...scene[key],...detail}:scene[key];
  if(!style)return;
  const events=[],wind=[],swirl=style.air,colors=style.dust;
  const count=swirl==='leaves'?11:swirl==='storm'||swirl==='snow'?39:22;
  const raining=swirl==='storm';
  for(let i=0;i<count;i++)wind.push([seed(i),seed(i+117),seed(i+222),seed(i+510)]);
  let next=0;
  function kick(x,y,level,at,type='foot'){
   if(![x,y,at].every(Number.isFinite))return;
   if(events.length===12)events.shift();
   events.push({x,y,at,w:min(level,1.65),kind:type,dir:next++%2?-1:1});
  }
  function paint(r){
   const g=r.g,time=r.time/1000,{w,h}=r,[row,,sky,wide]=r.terrain;
   const seam=round(h*.515),top=max((seam+1)/row,h*sky);
   const X=x=>w*(.5+wide*(x-.5)),Y=y=>seam+top*(y-row);
   const scale=min(1.43,max(.57,h/695));
   const surge=events.reduce((m,a)=>max(m,a.w*max(0,1-(r.time-a.at)/910)),0);
   const focus=!!r.duel||!!r.job;
   // The canopy and the surf are clipped to the far side of the playable ledge.
   g.save();g.beginPath();g.rect(0,0,w,seam-1);g.clip();
   g.globalAlpha=focus?.62:.93;
   const base=g.globalAlpha;
   const addLight=([x,y,rad,c],i)=>pool(g,X(x),Y(y),scale*rad*(1+.07*sin(time*2+i)),c||'#ffc15a',
    .26+.098*sin(time*2.1+i*1.23)+.036*cos(time*6.3+i)+.17*surge);
   style.lights?.forEach(addLight);style.lamps?.forEach(addLight);
   if(style.shaft){
    const [x,y,b,v]=style.shaft;
    const dx=sin(time*.48)*13;
    g.save();
    const glow=g.createLinearGradient(0,Y(y),0,Y(v)+21);
    glow.addColorStop(0,'#fff2b735');glow.addColorStop(1,'#fff2bb00');g.fillStyle=glow;
    for(const i of [-1,0,2]){
     const gap=i*31;
     g.beginPath();g.moveTo(X(x)+gap,Y(y));g.lineTo(X(x)+gap+17,Y(y));
     g.lineTo(X(b)+dx+gap+59,Y(v));g.lineTo(X(b)+dx+gap-21,Y(v));g.fill()
    }
    g.restore()
   }
   g.lineCap='round';
   // The orrery is painted into the conservatory. Points of reflected light
   // travel on three tilted rings, dimming on the far side of the instrument.
   if(style.orbit){
    const [cx,cy,a,b]=style.orbit;
    const x=X(cx),y=Y(cy),A=X(cx+a)-x,B=Y(cy+b)-y;
    g.save();
    for(const [i,q] of [[0,-.41],[1,.145],[2,-.95]]){
     const u=(time*(.37+.063*i)+2.21*i)*(i===1?-1:1);
     const depth=.5+.5*sin(u);
     const dx=cos(u)*A*(1-.11*i),dy=sin(u)*B*(i===1?.31:.46);
     const px=x+dx*cos(q)-dy*sin(q),py=y+dx*sin(q)+dy*cos(q);
     g.globalAlpha=base*(.19+.57*depth)*(.89+.1*sin(2*time+i));
     const rad=scale*(1.36+depth*1.9);
     pool(g,px,py,rad*4,'#fdf5b7',.9);
     g.fillStyle='#fffcde';g.beginPath();g.arc(px,py,rad,0,PI*2);g.fill()
    }
    g.restore()
   }
   // New wisps are brightest at the edge of the vent, then cool, slow
   // and expand. Use source coordinates to keep each at its own depth.
   for(const [x,y,s] of style.vents||[]){
    g.save();
    for(let i=0;i<5;i++){
     const u=frac(time*.287+i*.2+seed(round(x*951)));
     const rise=1-(1-u)*(1-u);
     const px=X(x+s*(.49*u+.06*sin(6*u+i)));
     const py=Y(y-s*(1.12*rise+.64*u));
     const radius=scale*(3+15*u)*s/.04;
     pool(g,px,py,radius,'#ffedd7',.32*sin(PI*u)*(.9+.18*surge))
    }
    g.restore()
   }
   // A successful counter travels through the nearby glade or crystal vein.
   // Only celebrate after contact and behind the fighters.
   if(style.echo)for(const event of events){
    if(event.kind!=='parry')continue;
    g.save();
    const age=r.time-event.at;
    for(const [i,[x,y,c]] of style.echo.entries()){
     const f=(age-37*i)/486;
     if(f<0||f>1)continue;
     const a=sin(PI*f),px=X(x),py=Y(y);
     g.globalAlpha=base*a;
     pool(g,px,py,(18+a*16)*scale,c,.66);
     const length=scale*(1+8*a);
     stroke(g,px-length,py,px+length,py,1.25*scale,'#fff5cb');
     stroke(g,px,py-length*1.3,px,py+length*1.3,1.1*scale,'#fffde5')
    }
    g.restore()
   }
   if(style.bell&&r.kill){
    const [cx,cy,radius]=style.bell;
    const strike=Math.max(0,(r.time-r.defeatAt-157)/1000);
    // The clapper and bronze rim have the same projection as the far wall.
    // Draw the moving air behind the cast. The bell itself stays solid.
    if(strike>0&&strike<2.28){
     const x=X(cx),y=Y(cy),span=w*radius;
     const power=Math.exp(-strike*2.3)*Math.min(1,strike*13);
     g.save();
     pool(g,x,y,span*.46,'#ffda84',power*.82);
     for(let i=0;i<3;i++){
      const u=(strike-i*.28)/1.63;
      if(u<=0||u>=1)continue;
      const f=Math.sqrt(u);
      g.globalAlpha=base*(1-u)*(1-i*.17)*Math.min(1,u*11);
      g.lineWidth=scale*(2.2-u*1.36);
      g.strokeStyle=i===1?'#ffd790':'#fff3af';
      for(const side of [-1,1]){
       const tilt=side===1?0:PI,range=.44+u*.28;
       g.beginPath();
       g.ellipse(x,y-span*.19,span*(.52+2.66*f),span*(.45+f*.7),0,tilt-range,tilt+range);
       g.stroke()
      }
     }
     g.restore()
    }
   }
   for(const [a,b,size] of style.ripples||[]){
    const span=w*size;
    for(let i=0;i<12;i++){
     const v=frac(seed(i+8)+time*(.3+seed(i)*.26));
     const x=X(a)+(2*seed(i+117)-1)*span+v*8,y=Y(b)+(seed(i+64)-.5)*scale*24;
     g.globalAlpha=base*(.36+surge*.16)*sin(PI*v);
     stroke(g,x,y,x+min(18,span*.2)*sin(PI*v),y+cos(i*v)*.7,scale*(1+(i%2)*.61),'#f6fcfa')
    }
   }
   for(const [a,b,width,height] of style.falls||[]){
    for(let i=0;i<15;i++){
     const v=frac(seed(i)*.85+time*(.95+.35*seed(33+i)));
     const x=X(a+seed(10+i)*width),y=Y(b+v*height);
     g.globalAlpha=base*.38*sin(PI*v);stroke(g,x,y,x-.4,Y(b+min(1,v+.32)*height),1+2*seed(i+3),'#cdf7ff')
    }
   }
   for(const [a,b,s] of style.fires||[]){
    const x=X(a),y=Y(b),z=s*scale;
    g.globalAlpha=base;pool(g,x,y,71*z,'#ff9c3e',.36+.07*sin(time*9+a*100)+.09*surge);
    for(let i=0;i<6;i++){
     const v=frac(time*(.44+seed(i)*.53)+seed(i+21)+a);
     g.globalAlpha=base*sin(PI*v)*.84;
     const xx=x+z*(sin(v*7+i)+1)*v*10+z*24*(seed(i+5)-.5);
     stroke(g,xx,y-z*65*v,xx+.5,y-z*65*v+2.1,1.5*z,'#ffe579')
    }
   }
   for(const [a,b,s] of style.spray||[]){
    for(let i=0;i<21;i++){
     const v=frac(time*.49+seed(i)*.26+3*a);
     const px=X(a)+w*s*(seed(i+18)-.5)*(v*1.71+.3),py=Y(b)-scale*sin(v*PI)*(31+seed(i+43)*62);
     g.globalAlpha=base*(.27+.08*surge)*sin(v*PI);stroke(g,px,py,px+.5,py+scale*3,2.2,'#eafaff')
    }
   }
   for(let i=0;i<wind.length;i++){
    const [a,b,c,d]=wind[i],lift=['flies','veil','cinders','spray','ice'].includes(swirl);
    const v=frac(b+time*(.052+.071*d)*(raining?8:swirl==='drift'?.48:1));
    const px=w*frac(a+(raining?-.121*v:.093*v)+sin(d*8+time*.98)*.011),py=seam*(lift?1-v:v);
    const color=swirl==='flies'?'#ffe597':raining?'#e8f3ff':colors[i%4];
    g.globalAlpha=base*(.37+.31*c)*sin(PI*v);
    if(raining)stroke(g,px,py,px+3*scale,py-9*scale,.73,'#bddfffc7');
    else if(swirl==='leaves')drift(g,px,py,scale*(3.5+3.9*d),time*(.43+.87*c)+c*9,color,true);
    else{
     if(swirl==='flies'||swirl==='veil'){
      g.globalAlpha*=.8+.2*cos(time*3+i);pool(g,px,py,10*scale,color,.83)
     }
     const radius=scale*(.8+1.44*c);
     g.fillStyle=swirl==='snow'?'#ffffff':color;
     g.beginPath();g.arc(px,py,radius,0,PI*2);g.fill()
    }
   }
   g.restore();
   for(let j=events.length-1;j>=0;j--){
    const {x,y,at,w:power,kind,dir}=events[j],v=(r.time-at)/(430+power*(colors===leaf?510:274));
    if(v>=1){events.splice(j,1);continue}
    if(v<0)continue;
    // A foot dislodges a small handful, a landing or a hammer blow makes a larger fan.
    const width=scale*power;
    for(let i=0;i<round(3+9*power);i++){
     const a=seed(i+37),b=seed(i+80),vx=kind==='dig'?-25-a*74:dir*(a-.45)*188;
     const dx=x+vx*width*(.08+.92*v),dy=y+width*((b-.56)*26*v-(18+72*b)*4*v*(1-v));
     g.save();g.globalAlpha*=min(1,1.38*(1-v))*(.72+.28*a);
     const color=kind==='parry'&&i%2===1?'#ffe3a5':colors[i%4];
     drift(g,dx,dy,(.74+b*1.1)*min(4,1.55+width*2.11),a*7+dir*v*(4+7*b),color,colors===leaf);g.restore()
    }
   }
  }
  return {keyLight:keyLight(key,style),paint,kick,clear(){events.length=0},snapshot(){return {art:key,detail:!!detail,weather:swirl,bursts:events.length,total:next}}}
 }
 window.HeartScenery={painter};
})();
