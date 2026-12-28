// Original painted assets; shared cache, unchanged terrain/collision authority.
(()=>{'use strict';
window.ForestArt={paths:{oak:'assets/map-painted-oak.webp?v=4de94aa3a4',pine:'assets/map-painted-pine.webp?v=f6f7729b8a',ferns:'assets/map-painted-ferns.webp?v=15b556a0e7',rocks:'assets/map-painted-rocks.webp?v=5a6cb4c88f',gate:'assets/map-painted-gate.webp?v=60b1ef417f',camp:'assets/map-painted-camp.webp?v=beb0e5eca3',cave:'assets/map-painted-cave.webp?v=daa6921a12',ancient:'assets/map-painted-ancient-tree.webp?v=fec79ef70f',closed:'assets/map-painted-chest-closed.webp?v=6e088e53ce',open:'assets/map-painted-chest-open.webp?v=712c5bb145',moonwell:'assets/map-painted-moonwell.webp?v=c3139f41e5',rune:'assets/map-painted-runestone.webp?v=286a9c7d67',grass:'assets/map-painted-grass.webp?v=51ef253098',path:'assets/map-painted-path.webp?v=517a44b699',water:'assets/map-painted-water.webp?v=4192689e30',wood:'assets/map-painted-wood.webp?v=b39e190b7c'},
 image(key){return ForestRenderer.image(this.paths[key]);},
 fit(c,image,x,y,w,h){if(!image?.complete||!image.naturalWidth||!image.naturalHeight)return false;const scale=Math.min(w/image.naturalWidth,h/image.naturalHeight);c.drawImage(image,x-image.naturalWidth*scale/2,y-image.naturalHeight*scale,image.naturalWidth*scale,image.naturalHeight*scale);return true;},
 sprite(key){const canvas=document.createElement('canvas');canvas.width=100;canvas.height=130;const c=canvas.getContext('2d');ForestRenderer.ellipse(c,50,119,28,7,'#10271b55');this.fit(c,this.image(key),50,119,100,120);return canvas;},
 upgrade(){const r=ForestRenderer;if(r.painted)return;this.failed??=new Set();const images=Object.keys(this.paths).map(key=>{const image=this.image(key);if(!image._paintedTracked){image._paintedTracked=true;image.onerror=()=>this.failed.add(key);}return image;}),ready=images.every(image=>image.complete&&image.naturalWidth),status=document.getElementById('map-travel-status');if(!ready){if(status)status.textContent=this.failed.size?'Painted map files are missing. Upload the assets folder from this update.':'Loading painted forest artwork…';return;}r.painted=true;if(status)status.textContent='';r.paintTerrain(r.terrain.getContext('2d'),r.terrain.width,r.terrain.height);r.sprites=[this.sprite('oak'),this.sprite('pine'),this.sprite('oak')];for(const tree of r.trees)tree.scale*=r.chapter===2?1.65:1.2;const mini=document.createElement('canvas');mini.width=180;mini.height=120;const c=mini.getContext('2d');c.drawImage(r.terrain,0,0,180,120);c.fillStyle='#ffe6ab';for(const n of FOREST_NODES.filter(n=>n.chapter===r.chapter&&n.kind==='battle'&&!n.hidden)){c.beginPath();c.arc(n.x*1.8,n.y*1.2,2,0,Math.PI*2);c.fill();}r.minimap=(location.protocol==='file:' ? (window.OpenPaintedMaps?.sceneAsset?.()||'assets/routes-region-0.webp') : mini.toDataURL());document.getElementById('forest-map').dataset.art='painted';document.getElementById('world-style').textContent='Map: painted world';},
 paint(c,width,height){const tw=width/ForestWorld.width,th=height/ForestWorld.height,patterns={};for(const name of ['grass','path','water','wood'])patterns[name]=c.createPattern(this.image(name),'repeat');c.fillStyle=patterns.grass;c.fillRect(0,0,width,height);
  // Blend cached terrain edges once; navigation still uses the authoritative grid.
  for(const type of [2,1,3]){const mask=document.createElement('canvas');mask.width=width;mask.height=height;const m=mask.getContext('2d');m.fillStyle='#fff';for(let y=0;y<ForestWorld.height;y++)for(let x=0;x<ForestWorld.width;x++)if(ForestWorld.terrain(x,y)===type)m.fillRect(x*tw,y*th,tw+1,th+1);const layer=document.createElement('canvas');layer.width=width;layer.height=height;const l=layer.getContext('2d');l.fillStyle=patterns[type===1?'path':type===2?'water':'wood'];l.fillRect(0,0,width,height);l.globalCompositeOperation='destination-in';l.filter=type===3?'none':'blur(5px)';l.drawImage(mask,0,0);c.drawImage(layer,0,0);}
  for(let y=0;y<ForestWorld.height;y++)for(let x=0;x<ForestWorld.width;x++){if(ForestWorld.terrain(x,y)!==0)continue;const random=Math.sin(x*127.1+y*311.7)*43758.5453,part=random-Math.floor(random);if(part>.994)this.fit(c,this.image(part>.997?'rocks':'ferns'),x*tw+tw/2,y*th+th,32,22);}

 },
 landmark(c,node,at,done,time){let key=null,w=120,h=120;if(node.kind==='loot'){key='rune';w=45;h=55;}else if(node.kind==='treasure'){key=done?'open':'closed';w=53;h=49;}else if(node.id==='m0'||node.id==='ruins'){key='gate';w=node.id==='m0'?165:180;h=155;}else if(node.id==='merchant'){key='camp';w=190;h=145;}else if(node.id==='m1'){key='cave';w=150;h=120;}else if(node.id==='m3'){key='ancient';w=220;h=230;}else if(node.id==='shrine'){key='moonwell';w=115;h=90;}if(!key)return;c.save();if(done&&node.kind==='loot')c.globalAlpha=.45;this.fit(c,this.image(key),at.x,at.y,w,h);c.restore();}
};
const renderer=ForestRenderer,oldPaint=renderer.paintTerrain,oldLandmark=renderer.landmark,oldRender=renderer.render;
renderer.paintTerrain=function(c,w,h){return this.painted?ForestArt.paint(c,w,h):oldPaint.call(this,c,w,h);};
renderer.landmark=function(c,node,at,done,time){return this.painted?ForestArt.landmark(c,node,at,done,time):oldLandmark.call(this,c,node,at,done,time);};
renderer.render=function(p,c,time,force){
 if(ForestWorld.active(c.viewChapter)){
  ForestArt.select?.(c.viewChapter);
  const map=document.getElementById('forest-map');
  if(this.ensure())ForestArt.upgrade();
  const loading=String(!this.painted);
  if(map.dataset.artLoading!==loading)map.dataset.artLoading=loading;
  if(!this.painted)return
 }
 return oldRender.call(this,p,c,time,force)
};
})();

