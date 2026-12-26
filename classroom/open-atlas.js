(() => {
  const url=new URL(location.href);
  if(url.searchParams.get('atlas')!=='1')return;
  url.searchParams.delete('atlas');
  history.replaceState(null,'',url);
  const start=()=>{
    const route=document.getElementById('raven-route');
    if(!route)return;
    const watch=new MutationObserver(check);
    function check(){
      if(document.querySelector('dialog[open]'))return;
      if(route.hidden){
        if(window.JourneyGuide?.state?.campaign?.heartJourney && JourneyGuide.state.phase==='world' && !JourneyGuide.state.campaign.dungeon){
          watch.disconnect();JourneyGuide.openAtlas();
        }
        return;
      }
      watch.disconnect();
      route.click();
    }
    watch.observe(route,{attributes:true,attributeFilter:['hidden']});
    setTimeout(()=>watch.disconnect(),8000);
    check();
  };
  window.addEventListener('load',start,{once:true});
})();

// Compact student controls. Use the original action handlers and save slot.
(()=>{
 if(!document.documentElement.hasAttribute('data-full-quest'))return;
 const $=id=>document.getElementById(id),game=$('game'),doc=document.documentElement;
 const quick=()=>!$('study-classic').checked;
 const settings=document.createElement('label');
 settings.innerHTML='<input id="study-classic" type="checkbox"> Choose attacks manually';
 const battleOptions=$('battle-options');
 if(battleOptions){settings.className='audio-check';battleOptions.append(settings)}
 else $('audio-settings').querySelector('summary').after(settings);
 try{$('study-classic').checked=localStorage.getItem('asterfall.manual')==='yes'}catch{}
 const meter=document.createElement('div');meter.id='study-xp';game.append(meter);
 const bar=document.createElement('nav');bar.id='study-trail';bar.setAttribute('aria-label','Adventure shortcuts');
 const style=document.createElement('style');
 style.textContent=`
 #study-trail,#study-xp{display:none}
 html[data-study]:not(:has(dialog[open])) #game[data-scene=world] #study-xp{display:flex;align-items:center;gap:10px;position:absolute;z-index:12;left:4%;bottom:3%;color:#ffe7a3;background:#102824ed;padding:9px 14px;border-radius:12px;font:700 14px system-ui;pointer-events:none}
 #study-xp progress{width:min(130px,12vw);height:10px;accent-color:#7ee3ba}
 html[data-study] #game[data-scene=world] #mill-road{display:none!important}
 html[data-study] #game #study-trail button{cursor:pointer}
 @media(max-width:720px){html[data-study] #game #study-xp{font-size:11px;left:1%;padding:4px}#study-xp progress{display:none}}
 html[data-study] :is(#game[data-scene=world],#studio-trails.journey) #study-trail{display:flex;gap:5px;position:absolute;z-index:70;top:56px;left:50%;transform:translateX(-50%);max-width:96%;padding:5px;background:#0c2227ec;border:1px solid #ae9157;border-radius:14px;box-shadow:0 4px 12px #0005;align-items:center}
 #study-trail button{min-height:38px;border:1px solid #65887b;background:#184139;color:#fff1c5;font:700 15px system-ui;border-radius:9px;padding:6px 14px;white-space:nowrap}
 #study-trail button[data-go]{background:#ffdf94;color:#27210f;border-color:#fff2c5}
 #study-trail button:is(:hover,:focus-visible){outline:3px solid white}
 #study-trail button:disabled{opacity:.62}
 #study-trail small{color:#f5ecce;font:700 14px system-ui;white-space:nowrap;padding:0 6px}
 html[data-study] #game #progress,html[data-study] #game #forest-battle-goal,html[data-study] #game #vault-practice,
 html[data-study] #game[data-scene=world][data-forest-fast=true] #explore-tip,html[data-study] #game[data-scene=world] #forest-location-map,
 html[data-study] :is(#open-map-party,#relic-open,#village-open,#raven-route){display:none!important}
 html[data-study] #game[data-scene=world] #study-trail:empty,html[data-study]:has(dialog[open]) #study-trail{display:none!important}
 html[data-study] #game[data-scene=world]:has(#audio-settings[open]) #study-trail{visibility:hidden}
 @media(max-width:800px){#study-trail button{padding:4px 7px;font-size:13px}#study-trail small{display:none}}
 `;
 document.head.append(style);game.append(bar);
 const button=(name,fn,go=false)=>{const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=fn;if(go)b.dataset.go='';bar.append(b);return b};
 const map=()=>{if($('studio-trails')?.open)return window.openJourneyAtlas();if($('raven-route')&&!$('raven-route').hidden)$('raven-route').click();else JourneyGuide.openAtlas()};
 const onward=()=>{map();if($('raven-atlas')?.open)$('raven-next')?.click()};
 ﻿ // A single route indicator for both the painted world and the Mill Road canvas.
 const arrow=document.createElement('div');
 arrow.id='trail-compass';arrow.setAttribute('aria-hidden','true');
 arrow.innerHTML='<svg viewBox="0 0 40 40" width="36" height="36"><path d="M36 20 5 5 12 20 5 35Z" fill="#ffcf62" stroke="#182624" stroke-width="3" stroke-linejoin="round"/><path d="M31 20 10 10 14 20Z" fill="#fff1b8"/></svg>';
 const portal=document.createElement('button');portal.type='button';portal.id='trail-cross';portal.hidden=true;
 game.append(portal);$('world').append(arrow);
 const heading=document.createElement('small');heading.id='trail-heading';
 heading.setAttribute('role','status');const sheet=document.createElement('style');sheet.textContent=`
 html[data-study] #game #world-controls #explore-pad{grid-column:2!important;grid-row:1}
 html[data-study] #game #world-controls .map-toolbar{grid-column:3!important;grid-row:1}
 html[data-study] #studio-trails.journey[open]{grid-template-rows:0 minmax(0,1fr) 0!important}
 html[data-study] #studio-trails.journey canvas{grid-area:2/1;min-height:0;mask-image:none}
 html[data-study] #studio-trails.journey > div[role=status]{display:none}
 html[data-study] #studio-trails:has(section:not([hidden])) #trail-compass{display:none}
 html[data-study] #game[data-scene=world] #study-trail{top:12px}
 html[data-study] #raven-atlas #raven-next[data-walk]{display:none!important}
 #trail-compass{position:absolute;pointer-events:none;z-index:10;width:36px;height:36px;filter:drop-shadow(0 2px 2px #11251caa)}
 #trail-compass[hidden],#trail-cross[hidden]{display:none!important}
 html[data-study] :is(#story-direction,#story-target-pin,#story-road-sign,#open-world-atlas,#world-control-copy,#open-quest-board,#world-changes,.chapter-navigation,#forest-location-map,#road-beacon,#road-guide,#vault-action,#trail-stop,#forest-follow,#forest-trail-board,#travel-offer){display:none!important}
 html[data-study] #world .map-toolbar #crypt-interact[data-proximity]{display:none!important}
 html[data-study] #studio-trails.journey :is(.trail-title,#road-beacon,#road-guide,#trail-gate,#vault-action){display:none!important}
 html[data-study] #studio-trails.journey #study-trail:not([hidden]){display:flex!important;top:12px}
 html[data-study] #studio-trails.journey:has(section:not([hidden])) #study-trail{display:none!important}
 html[data-study] #study-trail small#trail-heading{display:block;overflow:hidden;text-overflow:ellipsis;max-width:46vw}
 html[data-study] #game #study-trail{top:12px}
 #trail-cross{position:absolute;left:50%;bottom:17%;transform:translateX(-50%);z-index:40;color:#19281f;background:#ffdf94;font:bold 15px system-ui;padding:10px 18px;border-radius:10px}
 #game:not([data-scene=world]) #trail-cross,html:has(dialog[open]) #trail-cross{display:none!important}
 html[data-study] #game #world-controls{grid-template-columns:minmax(0,1fr) auto minmax(150px,26vw)!important}
 @media(max-width:940px){html[data-study] #game #study-trail{top:52px}}
 `;document.head.append(sheet);

 const walk=document.createElement('button');
 walk.id='trail-walk';walk.type='button';walk.hidden=true;
 sheet.textContent+=`
 #study-trail #trail-walk[hidden]{display:none!important}
 #study-trail #trail-walk{background:linear-gradient(#ffebae,#e8b858);border-color:#ffeab4;color:#182c24;min-width:78px}
 #study-trail #trail-walk[data-moving=true]{background:#803d2a;color:#fff4db;border-color:#ebb78a}
 #trail-compass{border-radius:50%;background:#0b2729cf;box-shadow:0 0 0 1px #f5dda5,0 2px 6px #081c16}
 #trail-compass svg{display:block}
 html[data-study] #game[data-scene=world] #study-trail{top:9px}
 @media(max-width:1150px){html[data-study] #game[data-scene=world] #study-trail{top:49px}}
 @media(max-width:650px){html[data-study] #study-trail small#trail-heading{max-width:30vw}}
 `;
 let origin=null,roadControl=null;
 function updateWalk(s,p,t,near,caption){
  const moving=MouseNavigation.path.length>0;
  origin=p;
  const hide=JourneyGuide.traveling||(!moving&&(!t||near));
  showWalk(hide,moving,caption)
 }
 function showWalk(hide,moving,caption){
  if(walk.hidden!==hide)walk.hidden=hide;
  if(walk.dataset.moving!==String(moving)||walk.title!==caption){
   walk.dataset.moving=String(moving);
   walk.title=caption;
   walk.textContent=moving?'■ Stop':'Walk →';walk.setAttribute('aria-keyshortcuts',moving?'Escape':'Enter');
   walk.setAttribute('aria-label',moving?'Stop walking':'Walk toward '+caption);
  }
 }
 walk.onclick=()=>{
  if($('studio-trails')?.open){
   if(roadControl)roadControl.toggle();
   return
  }
  if(game.dataset.scene!=='world'||JourneyGuide.traveling||document.querySelector('dialog[open]'))return;
  if(MouseNavigation.path.length){MouseNavigation.clear();return}
  const c=routing?.campaign,t=routing?.target;
  if(!c||!origin||!t||JourneyGuide.state?.campaign!==c)return;
  if(isDoor(t)){
   if(t.exitLabel&&Math.hypot((origin.x-t.x)*1.5,origin.y-t.y)<=1.45){cross(t);return}
   armed.add(t.id)
  }
  const path=MouseNavigation.route(c.viewChapter,origin,t,!RegionGates.open(c.viewChapter,c.completed));
  if(!path?.length){notify('No open path. Check the map for another way.');return}
  // The grid route begins at the middle of the occupied tile. On
  // resuming, skip that point only when the next edge is also legal.
  if(path.length>1&&window.ForestWorld?.active(c.viewChapter)){
   const a=ForestWorld.cell(origin),b=ForestWorld.cell(path[0]);
   const gates=RegionGates.open(c.viewChapter,c.completed)?[]:[RegionGates.gate(c.viewChapter)];
   if(a.x===b.x&&a.y===b.y&&ForestWorld.stepClear(origin,path[1],gates))path.shift()
  }
  ForestAdventure.optionalFocus=null;
  JourneyGuide.routeCache=null;
  MouseNavigation.path=path;
 };

 // The two keyboard shortcuts follow the same path and collision checks as Walk.
 document.addEventListener('keydown',event=>{
  if(event.defaultPrevented||event.repeat||event.ctrlKey||event.metaKey||event.altKey||
    game.dataset.scene!=='world'||walk.hidden||!walk.getClientRects().length||
    document.querySelector('dialog[open],#audio-settings[open],#study-tools')||
    event.target.closest?.('input,select,textarea,summary,[contenteditable]'))return;
  const moving=walk.dataset.moving==='true';
  if(moving?event.key!=='Escape':event.key!=='Enter'||event.target.closest?.('button,a'))return;
  event.preventDefault();walk.click()
 });
 // Keep the direction of the next path segment. Place the pointer beyond
 // the party, or just beside it when another hero or the screen edge is close.
 function bearing(x,y,dx,dy,w,h,heroes){
  const theta=Math.atan2(dy,dx),lo=w<=1150?119:76;
  let best,score=Infinity;
  const consider=(dist,offset)=>{
   const cx=Math.max(24,Math.min(w-24,x+Math.cos(theta+offset)*dist));
   const cy=Math.max(lo,Math.min(h-26,y+Math.sin(theta+offset)*dist));
   const ax=cx-x,ay=cy-y,range=Math.hypot(ax,ay);
   const forward=(ax*dx+ay*dy)/(Math.hypot(dx,dy)*Math.max(1,range));
   let cost=Math.abs(dist-74)*.39+Math.abs(offset)*8+(1-forward)*94;
   if(cy>h-116&&cx<140)cost+=90;
   if(range<54)cost+=6*(54-range);
   for(const f of heroes){
    const rx=Math.max(0,Math.abs(cx-f.x)-f.size*.50);
    const ry=Math.max(0,f.y-f.size*1.14-cy,cy-f.y-4);
    const free=Math.hypot(rx,ry);
    if(free<25)cost+=800+(25-free)*6;
    else if(free<32)cost+=32-free
   }
   if(cost<score){best={x:cx,y:cy};score=cost}
  };
  for(const shift of [0,.36,-.36,.72,-.72,1.05,-1.05,1.53,-1.53,2.42,-2.42,Math.PI]){
   for(const distance of [74,96,120,150,185]){
    consider(distance,shift);
    if(score<.01)return best
   }
   if(score<7)break
  }
  return best
 }
 function partyBoxes({camera,size}){
  const out=[],depth=window.WildwoodBoard,raised=depth?.raised?.();
  for(const a of window.MapWalkers?.renderers||[]){
   const p=a.position;
   if(!p||a.opacity===0)continue;
   const y=raised?depth.projectY(p.x,p.y):p.y;
   out.push({x:p.x*size.width/100-camera.x,y:y*size.height/100-camera.y,size:window.ExplorationLayout?.heroSize||64})
  }
  return out
 }
 function point(host,x,y,dx,dy,width,height,party=[]){
  if(arrow.parentNode!==host)host.append(arrow);
  const len=Math.hypot(dx,dy);
  arrow.hidden=!len||!Number.isFinite(len);if(arrow.hidden)return;
  const here=bearing(x,y,dx,dy,width,height,party);
  arrow.style.left=here.x+'px';arrow.style.top=here.y+'px';
  arrow.style.transform='translate(-50%,-50%) rotate('+Math.atan2(dy,dx)+'rad)'
 }
 const names={m0:'Mossgate',m1:'Whispering Hollow',m2:'Ancient Crossing',m3:'Forest Guardian','valley-timber-yard':'Timber yard','valley-mill-sluice':'Mill sluice','valley-quarry-glass':'Quarry lens','valley-ridge-beacon':'Ridge beacon'};
 const gates={m0:'Gate',m1:'Hollow',m2:'Bridge',m3:'Heart'};
 function routeHeading(c,t,caption){
  if(!t||c.returnRoute)return caption;
  if(t.id==='forest-ranger')return 'Optional · Rescue Rowan';
  const cleared=!c.heartJourney&&!window.RavenValley&&c.completed.findLast(id=>gates[id]);
  if(gates[t.id]&&!c.heartJourney&&!window.RavenValley)return (Number(t.id[1])+1)+'/4 · '+caption;
  if(isDoor(t))return 'Walk through · '+caption.replace(/^(Enter |Travel to |Cross to )/,'');
  const next=t.exitLabel||t.kind==='region-link'?caption:'Next · '+caption;
  return cleared?gates[cleared]+' cleared · '+next:next
 }
 function goal(c){
  const r=c.forestQuest?.road;
  if(c.heartJourney)return JourneyGuide.target(c);
  if(c.returnRoute)return null;
  const node=id=>FOREST_NODES.find(n=>n.id===id);
  if(window.RavenValley){
   const id=Object.keys(names).find(k=>k.startsWith('valley-')&&!c.completed.includes(k));
   return id?node(id):{...node('valley-ridge-beacon'),exitLabel:'Cross to Frostpeak'}
  }
  if(!ForestAdventure.gorgeClear(c))return node(ForestAdventure.next(c));
  if(!r?.completed)return {id:'mill-crossing',name:'Alderwick Mill',x:1244/15.36,y:472/10.24,exitLabel:'Enter Mill Road'};
  return c.completed.includes('m3')?{...node('m3'),exitLabel:r.fragment?'Travel to Wildwood':'Open chest'}:node('m3')
 }
 function cross(target){
  if(target.id==='mill-crossing'){window.MillRoad.enterTrail();return}
  if(target.kind==='region-link'){
   const picker=$('chapter-picker');picker.value=String(target.to);picker.dispatchEvent(new Event('change'));return
  }
  onward()
 }
 // Draw the threshold in terrain space, before the party is composited.
 const isDoor=n=>n&&(['dungeon','dungeon-exit','region-link'].includes(n.kind)||n.exitLabel&&n.exitLabel!=='Open chest');
 let doors=[],trail=[],lastPlace='',armed=new Set();
 window.WorldDoors={
  paint(ctx,screen){
   if(!window.TrailDoorway)return;
   for(const p of trail){
    const a=screen(p.x,p.y);
    ctx.save();ctx.translate(a.x,a.y);ctx.rotate(p.angle);
    ctx.beginPath();ctx.moveTo(-4,-5);ctx.lineTo(3,0);ctx.lineTo(-4,5);
    ctx.lineWidth=5;ctx.strokeStyle='#302716aa';ctx.stroke();
    ctx.lineWidth=2.5;ctx.strokeStyle='#ffe28d';ctx.stroke();ctx.restore()
   }
   for(const d of doors){
    const a=screen(d.x,d.y);
    const back=d.kind==='dungeon-exit';
    TrailDoorway(ctx,a.x,a.y,back?'Way back':d.exitLabel?.replace(/^(Enter |Travel to |Cross to )/,'')||d.name||d.task,back?'back':'open',1.16)
   }
  },
  pick(q,frame){
   const picked=doors.find(d=>Math.abs(q.x-d.x)*frame.size.width/100<65&&(q.y-d.y)*frame.size.height/100>=-140&&(q.y-d.y)*frame.size.height/100<14);if(picked)armed.add(picked.id);return picked||q
  },
  step(q,offer,interactNearby){
   if(document.querySelector('dialog[open]'))return false;
   for(const d of doors){
    const dist=Math.hypot((d.x-q.x)*1.5,d.y-q.y);
    if(dist>3.6)armed.add(d.id);
    if(!armed.has(d.id)||dist>1.45)continue;
    if(d.exitLabel){MouseNavigation.clear();cross(d)}
    else if(offer&&offer.id===d.id)interactNearby();
    else continue;
    armed.delete(d.id);return true
   }
   return false
  }
 };
 function drawRoute(c,p,t){
  const place=[c.viewChapter,c.dungeon?.id,!!window.RavenValley].join('/');
  if(lastPlace!==place){armed.clear();lastPlace=place}
  doors=FOREST_NODES.filter(n=>n.chapter===c.viewChapter&&['dungeon','dungeon-exit'].includes(n.kind)&&DungeonRules.visible(n)&&DungeonRules.allowed(c,n));
  if(isDoor(t)&&!doors.some(d=>d.id===t.id))doors.push(t);
  for(const d of doors)if(Math.hypot((p.x-d.x)*1.5,p.y-d.y)>3.6)armed.add(d.id);
  trail=[];
  if(!t||JourneyGuide.traveling)return;
  const a=JourneyGuide.nextPoint(c,p,t);
  if(!a)return;
  const points=JourneyGuide.routeCache?.points||[a];
  let nearest=0,best=Infinity;
  points.forEach((b,i)=>{const d=Math.hypot((b.x-p.x)*1.5,b.y-p.y);if(d<best){nearest=i;best=d}});
  let prev=p,walked=0,next=7;
  for(let i=nearest;i<points.length&&next<30;i++){
   const b=points[i],dx=(b.x-prev.x)*1.5,dy=b.y-prev.y,len=Math.hypot(dx,dy);
   while(next<=walked+len&&next<30&&len){
    const f=(next-walked)/len,x=prev.x+dx*f/1.5,y=prev.y+dy*f;
    if(Math.hypot((x-t.x)*1.5,y-t.y)>3)trail.push({x,y,angle:Math.atan2(dy,dx)});
    next+=3.1
   }
   walked+=len;prev=b
  }
 }
 let last='',routing=null;
 function worldGuide(s,p,frame){
  const c=s.campaign;
  if($('studio-trails')?.open||game.dataset.scene!=='world')return;
  const optional=MouseNavigation.path.length&&ForestAdventure.optionalTarget(c);
  const signature=[optional?.id,c.viewChapter,c.dungeon?.id,c.completed.length,c.forestQuest?.road?.completed,c.forestQuest?.road?.fragment,c.mineRescue,c.returnRoute?.resume?.viewChapter].join('/');
  if(last!==signature||routing?.campaign!==c){
   last=signature;routing={campaign:c,target:optional||goal(c)};JourneyGuide.routeCache=null;
  }
  const t=routing.target;drawRoute(c,p,t);

  const caption=t?.exitLabel||names[t?.id]||t?.task||t?.name||'Free exploration';
  const instruction=routeHeading(c,t,caption);
  if(heading.textContent!==instruction)heading.textContent=instruction;
  const near=t&&Math.hypot((p.x-t.x)*1.5,p.y-t.y)<(t.id==='mill-crossing'?1.9:t.exitLabel||t.kind==='region-link'?3.35:1.65);
  updateWalk(s,p,t,near&&!isDoor(t),caption);
  const offer=!!(near&&!isDoor(t)&&(t.exitLabel||t.kind==='region-link'));
  if(offer!==!portal.hidden)portal.hidden=!offer;
  if(offer&&portal.targetNode!==t){portal.targetNode=t;portal.textContent=caption;portal.onclick=()=>cross(t)}
  if(!t||near||isDoor(t)&&Math.hypot((p.x-t.x)*1.5,p.y-t.y)<9||JourneyGuide.traveling){arrow.hidden=true;return}
  const aim=JourneyGuide.nextPoint(c,p,t);
  if(!aim){arrow.hidden=true;return}
  const {size,camera,width,height}=frame;
  point($('world'),p.x*size.width/100-camera.x,p.y*size.height/100-camera.y,(aim.x-p.x)*size.width,(aim.y-p.y)*size.height,width,height,partyBoxes(frame))
 }
 const original=JourneyGuide.update;
 JourneyGuide.update=function(s,p,frame){
  this.state=s;
  if(!s?.campaign||!frame)return original.call(this,s,p,frame);
  worldGuide(s,p,frame)
 };
 function roadGuide(panel,text,at,aim,party=[],controls=null){
  roadControl=controls;
  if(bar.parentNode!==panel){panel.append(bar);refresh()}
  if(heading.textContent!==text)heading.textContent=text;
  if(controls)showWalk(!controls.moving&&!aim,controls.moving,'the next stop. '+text);
  if(!aim){arrow.hidden=true;return}
  point(panel,at.x,at.y,aim.x-at.x,aim.y-at.y,panel.clientWidth,panel.clientHeight,party)
 }
 function leaveRoad(){roadControl=null;
  game.append(bar);$('world').append(arrow);arrow.hidden=true;last='';refresh()
 }


 function refresh(){
  if(window.TrailStudy)TrailStudy.destination=null;doc.toggleAttribute('data-study',true);last='';
  if(game.dataset.scene!=='world')return;
  const s=window.HearthvaleActions?.current()||ForestFastPlay.state;if(!s?.campaign)return;
  const c=s.campaign,r=c.forestQuest?.road;
  bar.replaceChildren();
  const fill=document.createElement('progress');fill.max=120;fill.value=Math.max(0,Math.min(120,s.xp-120*(s.level-1)));fill.setAttribute('aria-label','Level progress');
  meter.replaceChildren('Lv. '+s.level,fill,s.xp+' XP · '+s.gold+' gold');
  const studio=$('studio-trails')?.open;
  bar.append(heading);
  if(!studio||roadControl)bar.append(walk);
  if(c.returnRoute&&!studio)button('Resume',onward);
  button('Map',map);
  button('More ▾',()=>{
   if($('study-tools')){$('study-tools').remove();return}
   const group=document.createElement('div');group.id='study-tools';group.style.cssText='position:absolute;top:105%;right:0;background:#10282a;padding:6px;display:grid;gap:4px;border-radius:10px';
   bar.append(group);
   const choices=studio?[['raven-book','Journal'],['road-sound',$('road-sound').textContent],['trail-return','Back to gorge']]:[['village-open','Village & pets'],['open-map-party','Party & gear'],['relic-open','Field guide'],['open-quest-board','Quests'],['world-changes','Changes']];
   if(studio&&s.lesson&&!s.lesson.independentStudy&&s.practiceReportRows?.length){
    group.append(button('Download my results',()=>{group.remove();TeacherReports.download()}))
   }
   for(const [id,name] of choices){
    if(!$(id)||$(id).hidden)continue;
    group.append(button(name,()=>{group.remove();$(id).click()}))
   }
  })
 }
 function notify(text){
  const n=document.createElement('div');n.setAttribute('role','status');n.textContent=text;
  n.style.cssText='position:absolute;bottom:17%;left:50%;transform:translateX(-50%);background:#122d2b;color:#ffe3a2;font:700 16px system-ui;border:1px solid #d4ad65;border-radius:12px;padding:10px 18px;pointer-events:none;z-index:55';
  $('world').append(n);setTimeout(()=>n.remove(),3400)
 }
 window.TrailStudy={quick,partyBoxes,refresh,notify,roadGuide,leaveRoad};
 $('study-classic').onchange=()=>{try{localStorage.setItem('asterfall.manual',quick()?'no':'yes')}catch{}refresh()};
 new MutationObserver(refresh).observe(game,{attributes:true,attributeFilter:['data-scene']});
 addEventListener('load',()=>setTimeout(refresh,100));refresh()
})();
