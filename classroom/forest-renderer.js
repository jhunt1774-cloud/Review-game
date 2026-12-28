// Cached terrain + a viewport-sized, depth-sorted scene. No external engine.
(()=>{'use strict';
const random=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n);};
window.ForestRenderer={terrain:null,trees:[],sprites:[],images:new Map(),last:0,
 creature(c,config,at,time,height=64,state='idle'){
 const image=this.image(config.image);if(!image.complete||!image.naturalWidth)return;
 const motion=config.states[state]||config.states.idle,frames=motion.frames,frame=config.frameRects[frames[Math.floor(time*(motion.fps||6))%frames.length]];if(!frame)return;
 const sx=image.naturalWidth/config.sheetWidth,sy=image.naturalHeight/config.sheetHeight,scale=height/config.frameHeight,rigScale=frame.scale||1;
   if(state==='walk'&&window.CreatureStride&&!MotionPreference.reduced()){
   const f=config.frameRects[frames[0]],s=f.scale||1;
   const name=window.CombatPoses?.[config.image]?.[0]||config.key||'';
   CreatureStride(c,image,[f.x*sx,f.y*sy,f.w*sx,f.h*sy],[at.x-config.frameWidth*scale/2+f.dx*scale,at.y-config.frameHeight*scale+f.dy*scale,f.w*s*scale,f.h*s*scale],name,time);
   return
  }
  c.drawImage(image,frame.x*sx,frame.y*sy,frame.w*sx,frame.h*sy,at.x-config.frameWidth*scale/2+frame.dx*scale,at.y-config.frameHeight*scale+frame.dy*scale,frame.w*rigScale*scale,frame.h*rigScale*scale);
 },
 image(path){if(this.images.has(path))return this.images.get(path);const image=new Image();image.src=window.RegionAssetManifest?.[path]||path;this.images.set(path,image);return image;},
 ellipse(c,x,y,rx,ry,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();},
 treeSprite(variant){const canvas=document.createElement('canvas');canvas.width=100;canvas.height=130;const c=canvas.getContext('2d');this.ellipse(c,53,116,34,10,'#06170c66');c.fillStyle='#65452b';c.fillRect(45,65,12,49);c.fillStyle='#aa8151';c.fillRect(46,80,3,30);const shade=c.createRadialGradient(35,35,3,50,68,65);shade.addColorStop(0,['#7eab51','#78a65c','#91ac55'][variant]);shade.addColorStop(.5,['#386b3a','#2e6848','#4c7439'][variant]);shade.addColorStop(1,'#123e2a');for(const [x,y,rx,ry]of [[49,35,27,28],[29,55,25,27],[70,53,23,28],[29,76,26,25],[66,80,28,26],[48,69,34,32]])this.ellipse(c,x,y,rx,ry,shade);for(let i=0;i<35;i++){const x=18+random(i,variant)*65,y=23+random(variant+2,i)*68;this.ellipse(c,x,y,2+random(i,7)*4,1.5,'#b6cc7855');}return canvas;},
 paintTerrain(c,width,height){ForestWorld.init();const tw=width/ForestWorld.width,th=height/ForestWorld.height;c.fillStyle='#284b31';c.fillRect(0,0,width,height);
  for(let y=0;y<ForestWorld.height;y++)for(let x=0;x<ForestWorld.width;x++){const v=ForestWorld.terrain(x,y),r=random(x,y),px=x*tw,py=y*th;if(v===0){c.fillStyle=['#32573b','#33583c','#31563a','#34593c'][Math.floor(r*4)];c.fillRect(px,py,tw+1,th+1);if(r>.6){c.strokeStyle='#65845455';c.beginPath();c.moveTo(px+tw*.3,py+th*.7);c.lineTo(px+tw*.4,py+th*.3);c.lineTo(px+tw*.5,py+th*.7);c.stroke();}}else if(v===2){c.fillStyle=['#286e7c','#2b7887','#2b7180'][Math.floor(r*3)];c.fillRect(px,py,tw+1,th+1);if(r>.5){c.strokeStyle='#a5d8d455';c.beginPath();c.moveTo(px+2,py+th*.4);c.lineTo(px+tw*.8,py+th*.4);c.stroke();}}else if(v===3){c.fillStyle='#564531';c.fillRect(px,py,tw+1,th+1);c.fillStyle=r>.5?'#c6a873':'#b59b6a';c.fillRect(px+1,py+2,tw-2,th-4);c.strokeStyle='#e1c28c';c.strokeRect(px+1,py+2,tw-2,th-4);}else{c.fillStyle=['#b39e6e','#b49f70','#b6a172','#b5a071'][Math.floor(r*4)];c.fillRect(px,py,tw+1,th+1);if(r>.6)this.ellipse(c,px+tw*.55,py+th*.6,tw*.15,th*.09,'#8c815e77');}}
 },
 ensure(){const chapter=ExploreRules.activeChapter||0;if(this.terrain&&this.chapter===chapter)return true;if(this.terrain){this.terrain.remove();this.overlay.remove();this.terrain=null;this.trees=[];this.painted=false;}this.chapter=chapter;const map=document.getElementById('forest-map'),scroll=map?.parentElement;if(!map||!scroll)return false;const base=document.createElement('canvas'),context=base.getContext?.('2d');if(!context)return false;base.id='forest-terrain';
  // A painted map supplies its own terrain, foliage and minimap during
  // upgrade. Do not generate a throwaway procedural world beneath it.
  const painted=window.OpenPaintedMaps?.enabled();
  if(painted)OpenPaintedMaps.build();
  const original=painted&&OpenPaintedMaps.layout?.elderfall;
  base.width=original?1536:2400;base.height=original?1024:1600;
  if(!painted)this.paintTerrain(context,base.width,base.height);
  map.insertBefore(base,map.firstChild);this.terrain=base;
  this.sprites=[0,1,2].map(i=>this.treeSprite(i));
  if(!painted){
  const spacing=window.DungeonRules?.active?5.6:this.chapter===2?5.2:this.chapter===3?4:3.2;for(let y=2;y<ForestWorld.height-1;y+=spacing)for(let x=1;x<ForestWorld.width-1;x+=spacing){const cx=Math.floor(x),cy=Math.floor(y);if(ForestWorld.terrain(cx,cy)!==0)continue;let clear=true;if(window.DungeonRules?.active){clear=false;for(let oy=-2;oy<=2;oy++)for(let ox=-2;ox<=2;ox++)if(ForestWorld.terrain(cx+ox,cy+oy)===1)clear=true;}else{for(let oy=-5;oy<=1&&clear;oy++)for(let ox=-3;ox<=3;ox++)if([1,2,3].includes(ForestWorld.terrain(cx+ox,cy+oy))){clear=false;break;}}if(!clear)continue;const at=ForestWorld.point(cx,cy),r=random(cx,cy);this.trees.push({x:at.x+(r-.5)*.5,y:at.y+(random(cy,cx)-.5)*.4,scale:.68+r*.38,variant:Math.floor(r*3)});}
  }
  const overlay=document.createElement('canvas');overlay.id='forest-scene';scroll.appendChild(overlay);this.overlay=overlay;this.context=overlay.getContext('2d');
  if(!painted){
   const mini=document.createElement('canvas');mini.width=180;mini.height=120;const mc=mini.getContext('2d');mc.drawImage(base,0,0,180,120);mc.fillStyle='#ffe5a0';for(const n of FOREST_NODES.filter(n=>n.chapter===this.chapter&&!n.hidden&&n.kind==='battle')){mc.beginPath();mc.arc(n.x*1.8,n.y*1.2,2.5,0,Math.PI*2);mc.fill();}this.minimap=mini.toDataURL();
  }
  MapWalkers.configs.forEach((config,i)=>{if(!window.PartyMotion?.mapSheet?.(i))this.image(config.image)});
  return true;
 },
 landmark(c,node,at,done,time){const x=at.x,y=at.y;this.ellipse(c,x,y,32,9,'#11251b55');c.save();c.translate(x,y);
  if(node.kind==='treasure'||node.kind==='loot'){c.fillStyle='#534028';c.fillRect(-17,-22,34,20);c.fillStyle=done?'#987b49':'#c6a15d';c.fillRect(-17,done?-37:-29,34,done?10:10);c.fillStyle='#f1cf82';c.fillRect(-17,-23,34,3);c.fillRect(-9,-29,3,27);c.fillRect(7,-29,3,27);c.fillRect(-3,-18,6,7);if(!done&&node.kind==='loot'){c.strokeStyle='#d9c4ff';c.globalAlpha=.6+Math.sin(time*2)*.2;c.beginPath();c.ellipse(0,-40,6,9,0,0,Math.PI*2);c.stroke();c.globalAlpha=1;}}
  else if(node.id==='merchant'){c.fillStyle='#503d28';c.fillRect(-42,-50,4,50);c.fillRect(38,-50,4,50);c.fillStyle='#c9ac73';c.beginPath();c.moveTo(-60,-5);c.lineTo(0,-85);c.lineTo(60,-5);c.closePath();c.fill();c.fillStyle='#574c35';c.beginPath();c.moveTo(-15,-5);c.lineTo(0,-60);c.lineTo(18,-5);c.fill();this.ellipse(c,70,-8,16,6,'#4c3b26');this.ellipse(c,70,-16,8,13,'#f7bd60');}
  else if(node.id==='shrine'){this.ellipse(c,0,-2,44,22,'#8baca0');this.ellipse(c,0,-5,35,15,'#71bfb3');this.ellipse(c,0,-6,23,8,'#b0e7cd');c.fillStyle='#d8f8da';c.fillRect(-3,-48,6,34);}
  else if(node.id==='m2'){/* Bridge planks are actual terrain, not painted over water. */}
  else if(node.id==='m3'){c.drawImage(this.sprites[0],-80,-190,160,208);for(const side of [-1,1]){c.strokeStyle='#836747';c.lineWidth=12;c.beginPath();c.moveTo(side*8,-15);c.lineTo(side*50,2);c.stroke();}const glow=c.createRadialGradient(0,-58,1,0,-58,35);glow.addColorStop(0,'#d4ffe0');glow.addColorStop(1,'#48c6a600');this.ellipse(c,0,-58,35,35,glow);c.fillStyle='#a1f5bd';c.beginPath();c.moveTo(0,-87);c.lineTo(14,-58);c.lineTo(0,-30);c.lineTo(-14,-58);c.closePath();c.fill();}
  else if(node.id==='m1'){this.ellipse(c,0,-22,48,35,'#72785c');this.ellipse(c,0,-16,29,29,'#142f26');}
  else if(node.id==='m0'||node.id==='ruins'){const stone=c.createLinearGradient(-50,-100,50,0);stone.addColorStop(0,'#b1b79b');stone.addColorStop(1,'#58695a');c.fillStyle=stone;c.beginPath();c.moveTo(-50,0);c.lineTo(-50,-52);c.bezierCurveTo(-50,-118,50,-118,50,-52);c.lineTo(50,0);c.lineTo(28,0);c.lineTo(28,-50);c.bezierCurveTo(28,-88,-28,-88,-28,-50);c.lineTo(-28,0);c.closePath();c.fill();c.strokeStyle='#394e40';c.lineWidth=2;for(const side of [-1,1])for(let i=0;i<4;i++){c.beginPath();c.moveTo(side<0?-50:28,-10-i*16);c.lineTo(side<0?-28:50,-10-i*16);c.stroke();}c.fillStyle='#6c9655';for(let i=0;i<8;i++)this.ellipse(c,-43+i*10,-84-Math.sin(i*.4)*14,8,4,'#6c9655');}
  if(done&&node.kind==='battle'){c.fillStyle='#b6e5b0';c.font='bold 25px system-ui';c.fillText('✓',-8,-105);}c.restore();
 },
 render(p,campaign,time=0,force=false){const map=document.getElementById('forest-map');if(!map)return;if(!ForestWorld.active(campaign.viewChapter)){map.dataset.rendered='false';if(this.overlay)this.overlay.hidden=true;return;}if(!this.ensure())return;if(map.dataset.rendered!=='true')map.dataset.rendered='true';const overview=document.getElementById('world-overview');if(this.paintedOverview!==overview||this.paintedMini!==this.minimap){overview.style.backgroundImage='url("'+this.minimap+'")';this.paintedOverview=overview;this.paintedMini=this.minimap;}// Movement already runs on requestAnimationFrame; skipping actor frames makes the scrolling terrain jitter against them.
this.last=Date.now();
  const view=this.cameraFrame||(()=>{const viewport=document.getElementById('map-viewport').getBoundingClientRect(),width=viewport.width||innerWidth,height=viewport.height||innerHeight,size=WorldCamera.size(this.chapter,width,height);return {width,height,size,camera:WorldCamera.follow(p,size,{width,height})};})(),{width,height,size,camera}=view,canvas=this.overlay,c=this.context;
  const travel=MapWalkers.configs.map((_,i)=>window.PartyMotion?.mapSheet?.(i));
  const ready=MapWalkers.configs.every((config,i)=>{if(travel[i])return true;const image=this.image(config.image);return image.complete&&image.naturalWidth;});if(map.dataset.canvasActors!==String(ready))map.dataset.canvasActors=String(ready);if(canvas.hidden===ready)canvas.hidden=!ready;if(!ready)return;const dpr=Math.min(window.VisualTrial?.mode==='light'?1:2,window.devicePixelRatio||1,Math.sqrt(1450000/Math.max(1,width*height))),pw=Math.round(width*dpr),ph=Math.round(height*dpr);if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;canvas.style.width=width+'px';canvas.style.height=height+'px';}c.setTransform?.(dpr,0,0,dpr,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.filter='none';c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.clearRect(0,0,width,height);const flat=(x,y)=>({x:x/100*size.width-camera.x,y:y/100*size.height-camera.y}),terrain=window.WildwoodBoard,raised=terrain?.raised(),toScreen=raised?(x,y)=>flat(x,terrain.projectY(x,y)):flat,objects=[];if(raised)toScreen.flat=flat;
  window.ForestRenewal?.scene(c,toScreen,campaign,view,time);
  window.RoadHome?.draw(c,toScreen,campaign,view,objects);
  for(const tree of this.trees){const at=toScreen(tree.x,tree.y);if(at.x< -100||at.x>width+100||at.y< -30||at.y>height+140)continue;objects.push({y:at.y,draw:()=>c.drawImage(this.sprites[tree.variant],at.x-50*tree.scale,at.y-119*tree.scale,100*tree.scale,130*tree.scale)});}
  for(const node of FOREST_NODES.filter(n=>n.chapter===this.chapter&&(window.DungeonRules?DungeonRules.visible(n):!n.hidden)&&!n.global||n.id==='merchant'&&!window.DungeonRules?.active).map(n=>n.global?{...n,...MapRoutes.graphs[this.chapter].points.get('merchant'),id:'merchant'}:n)){const done=campaign.completed.includes(node.id),near=ExploreRules.near(p,node,window.ExplorationLayout?.active()?4.5:12);if(!window.AuthoredFloors?.data[OpenPaintedMaps.layout?.id]&&!window.SideGeography?.get()&&!window.SearchSites?.sites.has(node.id)&&window.OpenPaintedMaps?.enabled()&&!done&&['loot','treasure','dungeon-cache'].includes(node.kind)){const at=toScreen(node.x,node.y),theme=OpenPaintedMaps.layout?.theme,cover=this.image(theme==='mountain'||theme==='mine'?'assets/map-mountain-rock.webp?v=9b24ba6704':theme==='coast'?'assets/map-detail-14.webp?v=25c63e149f':'assets/map-painted-ferns.webp?v=15b556a0e7');if(cover.complete&&cover.naturalWidth)objects.push({y:at.y,draw:()=>{c.save();c.globalAlpha=PaintedCover.alpha(Math.hypot((node.x-p.x)*1.5,node.y-p.y));ForestArt.fit(c,cover,at.x,at.y,70,48);c.restore()}});if(!ExploreRules.near(p,node,5))continue;}if(node.kind==='loot'&&!near&&!done&&!window.SearchSites?.sites.has(node.id)&&!window.AuthoredFloors?.data[OpenPaintedMaps.layout?.id])continue;const at=toScreen(node.x,node.y);if(at.x< -100||at.x>width+100||at.y< -10||at.y>height+150)continue;if(!window.WorldDoors?.replaces(node))objects.push({y:at.y,draw:()=>this.landmark(c,node,at,done,time)});if(node.kind==='battle'&&!window.ForestPatrols?.roams(campaign,node)&&!done&&(near||window.AuthoredFloors?.data[OpenPaintedMaps.layout?.id]&&ExplorationLayout.distance(p,node)<24)){const config=EnemyRoster.resolve(node.encounter,node.id),image=this.image(config.image),frame=config.frameRects[Math.floor(time*3)%4];if(image.complete&&image.naturalWidth){
    // Leave the lit opening visible beside a guard at the threshold.
    const guard=window.WorldDoors?.guardAt(node,at,view)||at;
    objects.push({y:guard.y+.5,draw:()=>window.HeartTracks?.draw(c,node.id,guard,time,window.ExplorationLayout?.enemySize||76)||this.creature(c,config,guard,time,window.ExplorationLayout?.enemySize||76,'idle')})
   }}}

  for(const hero of MapWalkers.renderers){const config=MapWalkers.configs[hero.index],at=toScreen(hero.position?.x??parseFloat(hero.el.style.left),hero.position?.y??parseFloat(hero.el.style.top)),row={north:0,south:1,east:2,west:3}[hero.direction],sourceRow=row+(config.rowOffset||0),rows=config.rows||4,frame=hero.frame,feet=config.feet?.[row*4+frame]||.92,scale=window.ExplorationLayout?.heroSize||64;objects.push({y:at.y,draw:()=>{c.save();c.globalAlpha*=hero.opacity??1;this.ellipse(c,at.x,at.y,12,4,'#071b1366');const visual=window.ForestVisuals?.enabled;if(visual){c.save();ForestVisuals.mapHero(c,hero,at);}let stepped=false;
   if(window.drawPartyStep){
    c.save();c.translate(at.x,at.y);c.scale(scale/70,scale/70);
    stepped=window.drawPartyStep(c,hero.index,row,0,0,hero.walking?hero.stride:0,hero.walking||'rest');c.restore()
   }
   if(!stepped&&travel[hero.index]==='loading'){
    // Keep a small marker on the actual footing until the full pose has decoded.
    const i=hero.index;
    this.ellipse(c,at.x,at.y-16,12,12,'#ffe3a0');this.ellipse(c,at.x,at.y-16,10,10,'#123432');
    c.save();c.fillStyle='#fff3ca';c.font='bold 13px system-ui';c.textAlign='center';
    c.fillText(HEROES[i].name[0],at.x,at.y-12);c.restore();stepped=true
   }
   const crop=config.travelCrops?.[row*4+frame];if(!stepped){
    const image=this.image(config.image);
    if(!image.complete||!image.naturalWidth){if(visual)c.restore();c.restore();return}
    if(crop)c.drawImage(image,crop.x,crop.y,crop.w,crop.h,at.x-scale/2+crop.left*scale,at.y-scale*feet+crop.top*scale,crop.width*scale,crop.height*scale);else c.drawImage(image,frame*image.naturalWidth/4,sourceRow*image.naturalHeight/rows,image.naturalWidth/4,image.naturalHeight/rows,at.x-scale/2,at.y-scale*feet,scale,scale);}if(visual)c.restore();c.restore();}});}
  window.HeartExpansion?.follower(c,objects,toScreen,campaign,time);
  window.RoamingWorld?.scene(c,objects,toScreen,campaign,time);
  window.LayeredFoliage?.scene(c,objects,toScreen,p,time);
  const patrol=document.getElementById('forest-patrol');if(patrol&&!patrol.hidden){const at=toScreen(parseFloat(patrol.style.left),parseFloat(patrol.style.top)),config=EnemyRoster.resolve(this.chapter*4),image=this.image(config.image),frame=config.frameRects[Math.floor(time*4)%4];if(Number.isFinite(at.x)&&image.complete&&image.naturalWidth)objects.push({y:at.y,draw:()=>window.HeartTracks?.draw(c,'road'+this.chapter,at,time,72,patrol)||this.creature(c,config,at,time,72,'walk')});}
  window.ScenicSeals?.scene(c,objects,toScreen,campaign,time);
  window.OpenPaintedMaps?.scene(c,objects,toScreen,p);window.RootboundExplore?.scene(c,objects,toScreen,p);window.MineExpansion?.escort(c,objects,toScreen,time,campaign);window.PaintedCover&&PaintedCover.world(c,objects,toScreen,p);window.WorldDoors?.paint(c,toScreen,view,objects);objects.sort((a,b)=>a.y-b.y).forEach(o=>o.draw());window.WorldDoors?.labels(c,view);if(MouseNavigation.path.length){const goal=MouseNavigation.path[MouseNavigation.path.length-1],at=toScreen(goal.x,goal.y);c.strokeStyle='#ffe7a0';c.lineWidth=2;c.beginPath();c.ellipse(at.x,at.y,12,7,0,0,Math.PI*2);c.stroke();}
 },
 stop(){if(this.overlay)this.overlay.hidden=true;}
};
})();
