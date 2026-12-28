// Use a separate movement queue for a side trip. The main road can be
// restored at exactly the same spot, even if this visit starts on Mill Road.
(() => {
 'use strict';
 const {point,distance}=GuildMaps;
 const resident=yard=>yard?point(290,390):point(1424,490);
 const dirs={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',
  KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right'};
 const facing=(dx,dy)=>Math.abs(dx)*1.5>Math.abs(dy)?(dx>0?2:3):(dy>0?1:0);
 const still=()=>MotionPreference.reduced()||document.getElementById('movement-mode')?.value==='still';
 const picture=(src,ready)=>{
  const img=new Image();img.onload=ready;img.src=src;return img
 };
 class GuildWalk {
  constructor(s,map,frame,pos,ui){
   this.state=s;this.ui=ui;this.map=map;this.frame=frame;
   this.world=GuildMaps.floor(map);
   const at=pos&&this.world.walkable(pos)?pos:map.entry;
   this.p={x:at.x,y:at.y};this.direction=Number.isInteger(pos?.direction)&&pos.direction>=0&&pos.direction<=3?pos.direction:map.face;
   this.keys=new Set();this.path=[];this.history=[];this.stride=0;this.last=0;this.lastWrite=0;
   this.pins=new Map();this.ctx=frame.querySelector('canvas').getContext('2d');
   this.spark=()=>{if(!this.closed)this.request()};
   this.actors=[];this.party();
   this.delivered=map===GuildMaps.maps.yard?s.campaign.guild?.shipped:s.campaign.guild?.bell;
   this.sprites=picture('assets/guild/harbor.webp',this.spark);
   this.npc=picture(PARTY_V3[map===GuildMaps.maps.yard?'nessa':'tavi'].travelImage,this.spark);
   const background=frame.querySelector('img');
   background.onload=()=>{frame.classList.add('ready');this.spark()};
   background.onerror=()=>ui.message('The painting could not load. Return to the trail and try again.');
   background.src=map.background;
   frame.onclick=e=>{
    if(e.target.closest('button'))return;
    const r=frame.getBoundingClientRect();
    const p={x:(e.clientX-r.left)*100/r.width,y:(e.clientY-r.top)*100/r.height};
    // A player can investigate the visible keeper or millwright directly.
    const yard=map===GuildMaps.maps.yard;
    const actual=resident(yard);
    if(!this.state.campaign.activeRoster.includes(yard?'nessa':'tavi')&&
       Math.abs(p.x-actual.x)<2.5&&p.y>=actual.y-7.5&&p.y<=actual.y+1.2){
     this.visit(yard?'workshop':'light');return
    }
    this.go(p)
   };
   for(const site of Object.values(map.stops)){
    const b=document.createElement('button');
    b.type='button';b.dataset.stop=site.id;b.className='gr-mark';b.setAttribute('aria-label',site.name);
    b.style.cssText='left:'+site.x/15.36+'%;top:'+site.y/10.24+'%;width:'+site.w/15.36+'%;height:'+site.h/10.24+'%';
    if(site.y<162)b.classList.add('low');
    if(site.x<216)b.classList.add('east');
    if(site.x>1312)b.classList.add('west');
    b.onclick=()=>this.visit(site.id);
    const label=document.createElement('span');label.textContent=site.name;
    b.append(label);this.pins.set(site.id,b);frame.append(b)
   }
   this.river=window.Riverlight?.bind(this);
   this.seed();
   window.addEventListener('party-art-ready',this.spark);
   this.tick=this.tick.bind(this);
   this.request()
  }
  party(){
   this.order=MapWalkers.order().slice(0,4);
   this.actors=MapWalkers.configs.slice(0,4).map((cfg,i)=>{
    const previous=this.actors[i];
    return previous?.src===cfg.image?previous:{src:cfg.image,cfg,img:picture(cfg.image,this.spark)}
   });
   if(this.ctx)this.request()
  }
  seed(){
   // Pick a clear road behind the leader. In a tight corner, follow the
   // bend back to a wider part of the path instead of hiding companions.
   const at=this.p;
   const back=[Math.PI/2,-Math.PI/2,Math.PI,0][this.direction];
   let longest=[],best=0;
   for(const angle of [0,.48,-.48,1,-1,1.57,-1.57,2.1,-2.1,Math.PI]){
    const theta=back+angle;
    const end={x:at.x+Math.cos(theta)*14,y:at.y+Math.sin(theta)*21};
    const goal=this.world.walkable(end)?end:this.world.nearest(end,5);
    if(!goal||distance(goal,at)<17.2)continue;
    const route=GuildMaps.path(this.world,at,goal);
    if(!route.length)continue;
    let length=0,last=at;
    const row=[{p:at,facing:this.direction}];
    for(const p of route){
     const d=distance(last,p);length+=d;
     const face=facing(last.x-p.x,last.y-p.y);
     row.push({p,facing:face});last=p
    }
    if(length>best&&length<38){best=length;longest=row}
    if(best>19)break
   }
   this.history=longest.length?longest:[{p:at,facing:this.direction}]
  }
  request(){
   if(this.closed||this.raf||!this.tickBound)return;
   this.raf=requestAnimationFrame(this.tick)
  }
  show(){
   this.tickBound=true;this.request()
  }
  snapshot(){return {x:+this.p.x.toFixed(5),y:+this.p.y.toFixed(5),direction:this.direction}}
  visit(id){
   const site=this.map.stops[id];if(!site||this.closed||this.pins.get(id)?.hidden)return;
   this.go(site.p,site)
  }
  go(target,site=null){
   const dest=this.world.walkable(target)?target:this.world.nearest(target,3);
   if(!dest){this.ui.message('Follow the light stone path or choose a landmark.');return}
   const path=GuildMaps.path(this.world,this.p,dest);
   if(!path.length){this.ui.message('There’s no clear path from here.');return}
   this.keys.clear();this.tap=null;this.path=path;this.target=site;this.last=0;this.rerouted=false;
   if(this.near(dest,1.1)){this.finish();return}
   this.ui.moving(site);this.request()
  }
  near(p,r=5.4){return distance(this.p,p)<r}
  nearby(){
   return Object.values(this.map.stops).filter(s=>!this.pins.get(s.id)?.hidden&&this.near(s.p,6.3))
    .sort((a,b)=>distance(a.p,this.p)-distance(b.p,this.p))[0]
  }
  key(e,pressed){
   if(this.closed||e.ctrlKey||e.altKey||e.metaKey)return;
   const dir=dirs[e.code]||dirs[e.key];
   if(dir){
    e.preventDefault();e.stopImmediatePropagation();
    if(pressed){
     if(!this.keys.size){
      // Retain a quick key tap even when keyup precedes the next paint.
      this.path=[];this.target=null;this.tap=dir;this.last=0;this.ui.moving(null)
     }
     this.keys.add(dir)
    }else this.keys.delete(dir);
    this.request()
   }else if(pressed&&e.code==='KeyE'){
    e.preventDefault();e.stopImmediatePropagation();
    if(e.repeat)return;
    const site=this.nearby();
    if(!site){this.ui.message('Move closer or choose a landmark.');return}
    this.target=site;this.finish()
   }
  }
  stop(){
   this.path=[];this.keys.clear();this.tap=null;this.target=null;this.last=0;
   this.moving=false;this.ui.persist(this.snapshot());this.request()
  }
  finish(){
   const site=this.target;
   this.stop();this.ui.arrive(site||null,this.nearby())
  }
  close(){
   if(this.raf)cancelAnimationFrame(this.raf);
   this.closed=true;this.keys.clear();
   window.removeEventListener('party-art-ready',this.spark)
  }
  advance(dt){
   let budget=dt*27;
   while(this.path.length&&budget>0){
    const goal=this.path[0],d=distance(this.p,goal);
    const f=d?Math.min(budget/d,1):1;
    const q={x:this.p.x+(goal.x-this.p.x)*f,y:this.p.y+(goal.y-this.p.y)*f};
    if(!this.world.stepClear(this.p,q)){
     if(!this.rerouted){
      this.rerouted=true;
      this.path=this.world.route(this.p,this.path.at(-1),false)||[];
      if(this.path.length)break
     }
     this.target=null;this.path=[];break
    }
    this.p=q;budget-=d;
    if(f===1)this.path.shift()
   }
  }
  tick(now){
   this.raf=null;if(this.closed)return;
   // Keep the first frame immediate. On high-refresh displays, budget
   // movement by time and keep enough path history for the last follower.
   if(this.last&&now-this.last<(still()?30:15)){this.request();return}
   const dt=this.last?Math.min(.055,(now-this.last)/1000):.016;
   this.last=now;
   const tap=this.tap;this.tap=null;
   const active=this.keys.size||tap||this.path.length,before=this.p;
   if(this.keys.size||tap){
    const down=d=>this.keys.size?this.keys.has(d):tap===d;
    const x=+down('right')-down('left'),y=+down('down')-down('up');
    this.p=this.world.move(this.p,x,y,dt*19/ExploreRules.speed)
   }else if(this.path.length)this.advance(dt);
   const moved=distance(before,this.p);
   if(moved>.001){
    this.direction=facing(this.p.x-before.x,this.p.y-before.y);
    this.stride=(this.stride+moved*.395)%4;this.moving=true;
    this.history.unshift({p:this.p,facing:this.direction});
    if(this.history.length>235)this.history.length=235;
    if(now-this.lastWrite>1550){this.ui.persist(this.snapshot());this.lastWrite=now}
   }
   if(this.keys.size||this.path.length)this.request();
   else if(active||this.moving)this.finish();
   if(!this.closed)this.draw()
  }
  slots(){
   let length=0,index=1;
   const slots=[{p:this.p,facing:this.direction,rank:0,alpha:1}];
   for(let rank=1;rank<4;rank++){
    const goal=rank*5.52;
    while(index<this.history.length){
     const a=this.history[index-1],b=this.history[index],gap=distance(a.p,b.p);
     if(length+gap>=goal){
      const t=(goal-length)/gap;
      const p={x:a.p.x+t*(b.p.x-a.p.x),y:a.p.y+t*(b.p.y-a.p.y)};
      slots.push({p,facing:a.facing,rank,alpha:1});break
     }
     length+=gap;index++
    }
   }
   return slots
  }
  water(g,c,yard,scale){
   const flags=c.guild,loaded=flags.loaded,delivered=yard?flags.shipped:flags.bell;
   if(!this.sprites.naturalWidth)return;
   const now=performance.now();
   if(delivered&&!this.delivered&&!still())this.arrival=now;
   this.delivered=delivered;
   const t=this.arrival&&!still()?Math.min(1,(now-this.arrival)/(yard?2900:2400)):1;
   const u=t*t*(3-2*t);
   const paint=(id,x,y,w,h=w)=>g.drawImage(this.sprites,id%2*224,(id>>1)*224,224,224,x-w/2,y-h*.97,w,h);
   function wake(x,y,size){
    g.save();g.translate(x,y);g.rotate(-.18);
    g.fillStyle='#03242f59';g.beginPath();g.ellipse(0,0,size*.36,size*.085,0,0,Math.PI*2);g.fill();
    g.strokeStyle='#d4fffab8';g.lineWidth=2;
    g.beginPath();g.ellipse(0,0,size*.4,size*.11,0,.3,2.9);g.stroke();
    g.restore()
   }
   g.save();g.scale(scale,scale);
   if(yard){
    if(loaded&&(!delivered||t<1)){
     const x=1021-144*u,y=900+270*u;
     wake(x,y-19,130);paint(1,x,y,137,125);
    }
    if(flags.light){
     TrailArt.shadow(g,1076,811,20);paint(0,1076,811,101);
     TrailArt.gleam(g,1077,742,31)
    }
   }else if(delivered){
    paint(3,827,236,53,58);
    const x=504+353*u,y=439+76*u;
    const size=87+41*u;
    wake(x,y-16,size);
    g.save();g.translate(x,y);g.scale(-1,1);paint(2,0,0,size);g.restore()
   }
   g.restore();
   if(t<1)this.request()
  }
  draw(){
   const g=this.ctx,c=this.state.campaign,slots=this.slots(),k=1800/1536;
   const motion=this.moving&&!still(),size=86;
   g.clearRect(0,0,1536,1024);
   g.save();g.scale(1/k,1/k);
   if(this.path.length){
    g.save();g.lineWidth=5;g.lineCap='round';g.strokeStyle='#fff0aa';g.setLineDash([2,17]);
    g.shadowColor='#332210';g.shadowBlur=4;
    g.beginPath();g.moveTo(this.p.x*18,this.p.y*12);
    for(const p of this.path)g.lineTo(p.x*18,p.y*12);
    g.stroke();g.restore()
   }
   const yard=this.map===GuildMaps.maps.yard,active=c.activeRoster.includes(yard?'nessa':'tavi');
   this.water(g,c,yard,k);
   this.river?.paint(g,k);
   const cast=slots.slice();
   if(!active)cast.push({p:resident(yard),npc:true});
   if(yard){
    GuildRoads.icon(g,2,290*k,777*k,87*k);
    if(c.guild?.cut&&!c.guild?.loaded)GuildRoads.icon(g,3,1139*k,375*k,75*k)
   }else{
    if(!c.guild?.rope)GuildRoads.icon(g,6,218*k,506*k,67*k);
    if(c.guild?.bell)TrailArt.gleam(g,829*k,170*k,20*k)
    if(c.activeRoster.includes('tavi')&&!c.guild?.pearl&&distance(this.p,this.map.stops.pool.p)<15)TrailArt.gleam(g,286*k,942*k,21*k)
   }
   cast.sort((a,b)=>a.p.y-b.p.y||b.rank-a.rank);
   for(const f of cast){
    const x=f.p.x*18,y=f.p.y*12;
    const role=this.order[f.rank],actor=this.actors[role];
    g.save();g.translate(x,y);g.scale(size/70,size/70);
    g.fillStyle='#17211b78';g.beginPath();g.ellipse(0,0,19,5.8,0,0,Math.PI*2);g.fill();
    if(f.npc){
     if(this.npc.naturalWidth)g.drawImage(this.npc,480,160,160,160,-37,-70,74,74)
    }else if(actor?.img.naturalWidth){
     const {img,cfg}=actor,w=img.naturalWidth/4,h=img.naturalHeight/(cfg.rows||4);
     const n=motion?StudioTravel.frame(this.stride,role,true):HEROES[role].guildHero?3:0;
     if(!window.drawPartyStep?.(g,role,f.facing,0,0,motion?this.stride:0,motion||'rest',yard?'yard':'tidebell')){
      g.drawImage(img,n*w,(f.facing+(cfg.rowOffset||0))*h,w,h,-35,-70*(cfg.feet?.[f.facing*4+n]||.95),70,70)
     }
    }
    g.restore()
   }
   window.HeartExpansion?.roadFriend(g,c,slots,motion,size,this.world);
   g.restore()
  }
 }
 window.GuildWalk=GuildWalk;
})();
