// Shared encounter identity, with much smaller plates for the map. This layer
// only draws the positions from ForestWorld. It never steers or starts a fight.
(()=>{
 'use strict';
 const M=window.HeartMotion,manifest=M?.trails;
 if(!manifest)return;
 const pages=new Map(),missing=new Set(),paths=new WeakMap();
 const maxPages=7;
 function page(id){
  let item=pages.get(id);
  if(item)pages.delete(id);
  else{
   if(missing.has(id))return null;
   const image=new Image(),file='track-'+id+'.webp';
   item={image,ready:false,started:performance.now()};
   image.decoding='async';
   image.onload=()=>{
    const info=manifest.models[id];
    item.ready=image.naturalWidth===info.width&&image.naturalHeight===info.height;
    if(!item.ready)missing.add(id);
    image.onload=image.onerror=null
   };
   image.onerror=()=>{missing.add(id);image.onload=image.onerror=null};
   image.src='assets/heart-battle/trails/'+file+'?v='+M.versions[file]
  }
  pages.set(id,item);
  while(pages.size>maxPages)pages.delete(pages.keys().next().value);
  return item.ready?item.image:null
 }
 function features(room){
  const id=manifest.rooms[room];
  if(typeof id==='string'&&manifest.models[id])return [id,manifest.models[id]]
 }
 function inside(p,w,h,pad=110){return p.x>-pad&&p.x<w+pad&&p.y>-pad&&p.y<h+pad}
 function box(g){
  const view=window.ForestRenderer?.cameraFrame;
  return view||{width:g.canvas.width,height:g.canvas.height}
 }
 function remember(actor,at,view,time,model,height){
  const x=actor.position?.x??parseFloat(actor.style?.left),y=actor.position?.y??parseFloat(actor.style?.top);
  const w=(view.size?.width||1800)/100,h=(view.size?.height||1200)/100;
  let trail=paths.get(actor);
  if(!trail||time<trail.at||time-trail.at>.5){
   trail={x,y,phase:0,at:time,moving:0,face:actor.facing||-1,crumbs:[{x,y}]};
   paths.set(actor,trail)
  }
  const distance=Math.hypot((x-trail.x)*w,(y-trail.y)*h);
  if(distance>.002&&distance<60){
   trail.moving=time+.085;
   if(model.step)trail.phase=(trail.phase+distance/(model.step*height/model.scale))%1;
   if(Math.abs(x-trail.x)>.0002)trail.face=Math.sign(x-trail.x)
  }
  if(actor.type==='hunter'){
   const v=trail.crumbs[0];
   if(Math.hypot((x-v.x)*w,(y-v.y)*h)>3){
    trail.crumbs.unshift({x,y});if(trail.crumbs.length>18)trail.crumbs.pop()
   }
  }
  trail.x=x;trail.y=y;trail.at=time;
  return trail
 }
 // Place the smaller hunter along the path actually taken. Near its spawn,
 // prefer a nearby walkable point on the same side of the chapter gate.
 function companion(actor,campaign,toScreen){
  const p=actor.position,trail=paths.get(actor),view=window.ForestRenderer?.cameraFrame;
  const w=(view?.size?.width||1800)/100,h=(view?.size?.height||1200)/100;
  const legal=q=>ForestWorld.walkable(q)&&RoamingWorld.line(p,q,campaign);
  const project=q=>toScreen(q.x,q.y);
  if(trail){
   let a=p,left=29;
   for(const b of trail.crumbs){
    const len=Math.hypot((a.x-b.x)*w,(a.y-b.y)*h);
    if(len>58)break;
    if(len>=left){
     const t=left/len,q={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};
     if(legal(q))return project(q);
     break
    }
    left-=len;a=b
   }
  }
  const face=trail?.face||actor.facing||1;
  for(const [dx,dy] of [[-26,9],[-26,-9],[24,9],[24,-9],[0,22],[0,-22]]){
   const q={x:p.x+face*dx/w,y:p.y+dy/h};
   if(legal(q))return project(q)
  }
  return null
 }
 function stamp(g,image,model,at,height,frame,right){
  const [sx,sy,w,h,ax,ay]=frame,scale=height/model.scale;
  const pivot=ax+model.center;
  g.save();g.translate(at.x,at.y);if(right)g.scale(-1,1);
  const shade=(x,y,w,h,ink)=>{
   g.fillStyle=ink;
   g.beginPath();g.ellipse(x,y,w,h,0,0,2*Math.PI);g.fill()
  };
  shade(0,-.8,height*.33,height*.071,'rgba(24,15,19,.40)');
  for(let i=6;i<frame.length;i+=2){
   const foot=(frame[i]-model.center)*scale;
   shade(foot,-.25,Math.max(3,frame[i+1]*scale+1.6),1.7,'rgba(22,12,17,.58)')
  }
  g.drawImage(image,sx,sy,w,h,-pivot*scale,-ay*scale,w*scale,h*scale);
  g.restore()
 }
 function draw(g,room,at,time,height,actor=null,second=false){
  const body=features(room);
  if(!body||!Number.isFinite(at.x+at.y+time+height))return false;
  const view=box(g);
  if(!inside(at,view.width,view.height))return true;
  const [id,model]=body,image=page(id);
  if(!image)return false;
  const still=window.MotionPreference?.reduced?.();
  const tail=actor&&!second?remember(actor,at,view,time,model,height):actor?paths.get(actor):null;
  const alert=actor?.mode==='alert',patrol=tail&&tail.moving>time;
  const clips=model.clips;
  const clip=alert?'load':patrol&&clips.stride?'stride':'idle';
  const frames=clips[clip];
  const phase=still?(alert ? .99 : 0):alert?Math.min(.99,(actor.timer||0)/.52):
   clip==='stride'?(tail.phase+(second ? .43 : 0))%1:(time*.57+(second ? .31 : 0))%1;
  const frame=frames[Math.max(0,Math.floor(phase*frames.length))];
  const right=alert&&actor.lastSeen?actor.lastSeen.x>actor.position.x:tail?tail.face>0:at.x<view.width*.5;
  stamp(g,image,model,at,height,frame,right);return true
 }
 // The vault moves a world canvas beneath the same camera that presents
 // combat. These coordinates are in the 1800 by 1200 source image, so do
 // not apply viewport culling or a second camera offset.
 function plate(room){
  const body=features(room);if(!body)return null;
  const id=body[0];
  if(page(id))return 'ready';
  if(missing.has(id))return null;
  return performance.now()-pages.get(id).started<2000?'loading':null
 }
 function warm(room){
  const body=features(room);
  if(body)page(body[0])
 }
 function seal(g,room,x,y,height,time,progress=null){
  const body=features(room);
  if(!body)return false;
  const [id,model]=body,image=page(id);
  if(!image)return false;
  const c=model.clips,rest=window.MotionPreference?.reduced?.();
  const moving=!rest&&progress!=null&&progress<.92&&c.stride;
  const frames=moving||c.idle;
  const f=rest?0:moving?progress/.92:time*.57%1;
  stamp(g,image,model,{x,y},height,frames[Math.floor(f*frames.length)],false);return true
 }
 function clearness(at,hw,hh,tx,ty,radius=19){
  const view=window.ForestRenderer?.cameraFrame;
  if(!view||!window.TrailStudy?.partyBoxes)return 1;
  const x=at.x+tx,y=at.y+ty;
  let nearest=45;
  for(const p of TrailStudy.partyBoxes(view)){
   const dx=Math.max(0,Math.abs(x-p.x)-p.size*.48-hw);
   const dy=Math.max(0,p.y-p.size*1.1-y-hh,y-p.y-3-hh);
   nearest=Math.min(nearest,Math.hypot(dx,dy))
  }
  const u=Math.min(1,nearest/radius);
  return u*u*(3-2*u)
 }
 window.HeartTracks={draw,companion,plate,warm,seal,clearness,snapshot:()=>({ready:[...pages].filter(([,p])=>p.ready).map(([id])=>id),missing:[...missing],held:pages.size})}
})();
