// Stage effects share the live rig's hand, jaw, core and sole coordinates.
// Preserve the standard pose and simple hit marker when motion is reduced.
(()=>{
 'use strict';
 const {PI,sin,cos,abs,min,max,round}=Math,tau=PI*2;
 const clamp=v=>max(0,min(1,v)),wave=t=>sin(PI*clamp(t)),ramp=t=>{const x=clamp(t);return x*x*(3-2*x)};
 const inc=(a,b,t)=>ramp((t-a)/(b-a));
 function line(g,list,stroke,w){
  g.strokeStyle=stroke;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.beginPath();
  for(const v of list)g.lineTo(...v);
  g.stroke()
 }
 function halo(g,x,y,s,c,alpha){
  if(s<.01||alpha<.01)return;
  g.save();g.globalAlpha*=clamp(alpha);
  const grad=g.createRadialGradient(x,y,0,x,y,s);
  grad.addColorStop(0,c);grad.addColorStop(.42,c+'70');grad.addColorStop(1,c+'00');
  g.fillStyle=grad;g.fillRect(x-s,y-s,s*2,s*2);g.restore()
 }
 function facet(g,x,y,r,a,b,angle=0){
  g.save();g.translate(x,y);g.rotate(angle);
  g.beginPath();g.moveTo(-r*.43,0);g.lineTo(0,-r);g.lineTo(.43*r,0);g.lineTo(0,r);g.closePath();
  g.fillStyle=a;g.fill();g.lineWidth=1;g.strokeStyle=b;g.stroke();
  g.fillStyle=b;g.beginPath();g.moveTo(0,-r);g.lineTo(r*.43,0);g.lineTo(0,r*.4);g.fill();g.restore()
 }
 function flame(g,x,y,r,a,b,t){
  g.save();g.translate(x,y);g.scale(r,r);const s=sin(t*5);
  g.beginPath();g.moveTo(0,.11);g.bezierCurveTo(-.94,-.2,-.24,-.93,.25*s,-1.57);
  g.quadraticCurveTo(.11,-1.1,.33,-.81);g.quadraticCurveTo(.49,-.72,.44,-1.1);
  g.quadraticCurveTo(.75,-.29,0,.11);g.fillStyle=a;g.fill();
  g.beginPath();g.moveTo(0,.1);g.quadraticCurveTo(-.38,-.12,.03,-.95);
  g.quadraticCurveTo(.47,-.18,0,.1);g.fillStyle=b;g.fill();g.restore()
 }
 function shard(g,style,x,y,r,angle,t){
  const {shape,tone:a,edge:b}=style;
  if(shape==='crystal'){facet(g,x,y,r,a,b,angle);return}
  g.save();g.translate(x,y);g.rotate(angle);
  if(shape==='clock'){
   g.rotate(t*.91);g.beginPath();
   for(let i=0;i<32;i++){
    const rr=r*(i%4<2?1:.77),a=i*tau/32;
    g.lineTo(rr*cos(a),rr*sin(a))
   }
   g.closePath();g.fillStyle='#34514d';g.strokeStyle=b;g.lineWidth=1.5;g.fill();g.stroke();
   g.beginPath();g.arc(0,0,.43*r,0,tau);g.fillStyle=a;g.fill();
   line(g,[[0,-.68*r],[0,0],[.38*r,.28*r]],'#fff4bd',1.3)
  }else if(shape==='honey'){
   for(const s of [1,.66]){
    g.beginPath();for(let i=0;i<6;i++)g.lineTo(s*r*cos(i*PI/3),s*r*sin(i*PI/3));g.closePath();
    g.fillStyle=s===1?'#9c3b09':a;g.fill();g.strokeStyle=b;g.lineWidth=1.5;g.stroke()
   }
   line(g,[[-.5*r,0],[-.26*r,-.4*r],[.2*r,-.4*r]],'#ffffc6',1.5)
  }else if(shape==='lamp'){
   g.beginPath();g.ellipse(0,0,r*.64,r*.94,0,0,tau);g.fillStyle=a+'bc';g.fill();g.strokeStyle=b;g.lineWidth=1.7;g.stroke();
   line(g,[[-r*.65,-r*.64],[r*.65,-r*.64]],b,2);
   line(g,[[-r*.65,r*.64],[r*.65,r*.64]],b,2);
   facet(g,0,0,r*.62,b,'#fffeea')
  }else if(shape==='root'){
   const h=r*(1.06+.11*sin(t));
   line(g,[[0,r*.88],[0,.2*r],[-.34*r,-.47*h],[-.23*r,-h]],b,3);
   line(g,[[0,.31*r],[.47*r,-.18*h],[.63*r,-.64*h]],a,2.8);
   facet(g,.63*r,-.64*h,.44*r,a,b,.5);facet(g,-.23*r,-h,.41*r,a,b,-.26)
  }else if(shape==='leaf'){
   g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-r,-r,.14*r,-2*r);
   g.quadraticCurveTo(.93*r,-.46*r,0,0);g.fillStyle=a;g.fill();
   line(g,[[0,0],[0,-r],[.1*r,-1.8*r]],b,1.1)
  }else if(shape==='flame'){flame(g,0,0,r,a,b,t)}
  else if(shape==='spark'){
   const path=[[.43*r,-1.3*r],[-.48*r,.04*r],[.17*r,-.04*r],[-.38*r,1.17*r]];
   line(g,path,a,3.9);line(g,path,'#ffffff',1.4)
  }else if(shape==='thorn'){
   g.beginPath();g.moveTo(-r*.7,0);g.quadraticCurveTo(0,-2.3*r,r*.65,-1.8*r);
   g.quadraticCurveTo(.07*r,-.99*r,.24*r,0);g.closePath();g.fillStyle='#653c8c';g.fill();g.strokeStyle=a;g.lineWidth=2;g.stroke()
  }else if(shape==='wave'){
   g.beginPath();g.moveTo(-r,0);g.bezierCurveTo(-.08*r,-.06*r,-.25*r,-1.75*r,.92*r,-1.36*r);
   g.bezierCurveTo(.74*r,-1.42*r,.41*r,-.89*r,.8*r,-.24*r);g.closePath();g.fillStyle=a+'aa';g.fill();
   g.lineWidth=1.7;g.strokeStyle='#edfffd';g.stroke()
  }
  g.restore()
 }
 function space(r){
  const kind=r.boss.shape;
  return kind==='wave'?1.22:kind==='thorn'?.98:1.08
 }
 // Element marks rise out of the floor, opening toward the camera on death.
 // A phase change expands the ring while a charge pulls its marks inward.
 function crest(r,mode,from,t){
  const b=r.boss,g=r.g,z=r.z,v=r.time*.001,[x,y]=from,death=mode==='defeat',charge=mode==='charge';
  const fading=charge?1:wave(t);
  if(fading<.012)return;
  const phase=r.phase||1;
  const n=5+phase*2,W=space(r)*(charge?127+8*sin(v*3):death?64+145*t:112+58*t)*z;
  g.save();g.globalAlpha*=.86*fading;
  const theta=charge?v*.48:t*1.84;
  for(const k of [-1,1]){
   const w=W+k*5*z;
   g.beginPath();g.ellipse(x,y,w,w*.154,0,0,tau);g.lineWidth=1.6;g.strokeStyle=k>0?b.tone:b.edge+'a5';g.stroke()
  }
  for(let i=0;i<n;i++){
   const a=i*tau/n+theta,ox=x+W*cos(a),oy=y+W*.154*sin(a);
   const lift=charge?13*(1+sin(a*4+v*2)):death?96*wave(t)*(1+.63*sin(7.2*i)):21*wave(t);
   const size=(8+6*(1+sin(a*4)))*z;
   halo(g,ox,oy-lift,27*z,b.tone,.49);shard(g,b,ox,oy-lift,size,cos(a)*.43,v+i)
  }
  g.restore()
 }
 function burst(r,pose,t,mode){
  const g=r.g,b=r.boss,v=r.time*.001,z=r.z,[x,y]=pose.core,f=wave(t);
  if(f<.01)return;
  g.save();g.globalAlpha*=f;
  const die=mode==='defeat';
  halo(g,x,y,(43+84*f)*z,b.tone,.42);
  for(let j=0;j<15;j++){
   const angle=2.4*j+v*.12,length=(36+157*(1-(1-t)**2))*(.59+.42*cos(j*1.6))*z;
   const dir=sin(angle);
   const xx=x+length*cos(angle),yy=y+length*dir-(die?t*98*z:0);
   shard(g,b,xx,yy,z*(4+4*(j%3)),angle+.4*t,v+j)
  }
  g.restore()
 }
 function stance(r,pose,mode,t,x,floor){
  const b=r.boss;
  if(!b||!pose)return;
  const g=r.g,v=r.time*.001;
  if(mode==='shift'||mode==='entry'||mode==='defeat'){
   crest(r,mode,[x,floor],t);burst(r,pose,t,mode)
  }
  if(mode==='summon'){
   crest(r,'charge',[x,floor],t);
   halo(g,...pose.core,r.z*(45+26*(1+sin(v*3.8))),b.tone,.7);
   for(let i=0;i<3+r.phase;i++){
    const t=i*tau/(3+r.phase)+v*1.35;
    facet(g,pose.core[0]+r.z*66*cos(t),pose.core[1]+r.z*35*sin(t),
     r.z*(7+2*sin(3*t)),b.tone,b.edge,.22*sin(t))
   }
  }
  if(r.interruptedAt!=null){
   const t=(r.time-r.interruptedAt)/720;
   if(t<1)burst(r,pose,t,'defeat')
  }
 }
 // Keep the on-body signal visible. The final parry interval delivers every
 // effect to the declared guard point at exactly the same instant as damage.
 function cast(r,d,pose,travel,power){
  const g=r.g,b=r.boss,heavy=d.warning.kind==='eruption'||!!(b.moves&&d.warning.behavior?.heavy),v=r.time*.001;
  const [x,y]=b.shape==='wave'||b.shape==='spark'?pose.fist:pose.core;
  const c=b.tone;
  g.save();
  const glow=(heavy?67:40)*r.z;
  halo(g,x,y,glow*power,c,.76);
  const swirl=power*(1-travel);
  if(swirl>.05){
   g.save();g.globalAlpha=swirl;
   for(let i=0;i<(heavy?9:5);i++){
    const a=tau*i/(heavy?9:5)+r.time*.0025;
    shard(g,b,x+glow*.87*cos(a),y+glow*.72*sin(a),r.z*(6+7*swirl),a+.6,v+i)
   }
   g.restore()
  }
  if(!travel||d.hitAt!=null){g.restore();return}
  const u=inc(.12,1,travel);
  if(u>0)for(const [index,h] of d.homes.entries()){
   const [tx,ty]=d.spots?.[index]||[h.x+43,h.y-65],dx=tx-x,dy=ty-y;
   const arc=min((heavy?93:44)+index*21,max(0,min(ty,y)-r.h*.309));
   const at=k=>[x+dx*k,y+dy*k-sin(PI*k)*arc];
   const dest=at(u);
   g.save();g.globalAlpha=d.homes.length>2?.67:.93;
   const points=[];
   for(let j=0;j<=16;j++){
    const t=u*max(j/16,b.shape==='spark'?0:.66);
    const [xx,yy]=at(t);
    const dy=b.shape==='spark'?sin(j*7.91+round(v*15)*.91)*19*wave(j/16):
     b.shape==='wave'?sin(j*.72+v*5)*12*wave(j/16):b.shape==='thorn'?cos(2*j)*5*wave(j/16):0;
    points.push([xx,yy+dy])
   }
   const width=b.shape==='wave'?18:b.shape==='thorn'?9:6;
   line(g,points,c+'6e',width);line(g,points,b.edge,1.84);
   halo(g,...dest,heavy?38:27,c,.85);
   shard(g,b,dest[0],dest[1],heavy?20:15,cos(u*5)*.36,v);
   g.restore()
  }
  g.restore()
 }
 function resolve(r,d,age){
  if(age<0||age>=533||d.warning?.kind!=='eruption'&&!(r.boss.moves&&d.warning?.behavior?.heavy))return;
  const t=age/533,g=r.g,b=r.boss;
  for(const h of d.homes){
   g.save();g.globalAlpha=wave(t)**.65;
   for(let i=-2;i<=2;i++){
    const z=sin(PI*t)*(.83+.17*cos(i));
    shard(g,b,h.x+48+i*(13+t*18),h.y-6-12*t,z*(28-.8*i*i),i*.31,t*6+i)
   }
   g.restore()
  }
 }
 window.HeartRituals={stance,cast,resolve};
})();
