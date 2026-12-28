/* Fast play is the existing brief-story preference; full story stays available in Settings. */
(() => {
 'use strict';const Q=ForestAdventure,$=id=>document.getElementById(id),labels={m0:'Gate',m1:'Hollow',m2:'Bridge',m3:'Heart',merchant:'Camp'};
 const F=window.ForestFastPlay={state:null,homes:new Map(),openingBattleQueued:false,fast(s=this.state){return Q.active(s)&&StoryPacing.brief();},
  warmOpeningBattle(c){
   if(this.openingBattleQueued||this.state?.phase!=='world'||c.viewChapter!==0||Q.next(c)!=='m0'||navigator.connection?.saveData)return;
   const map=$('forest-map');
   if(map.dataset.artLoading!=='false'||map.dataset.canvasActors!=='true')return;
   this.openingBattleQueued=true;
   void RegionLoader.warm(0,0,'m0');
  },
  sync(s){this.state=s;const fast=this.fast(s);$('game').dataset.forestFast=String(fast);if(!$('forest-location-map'))this.create();$('forest-location-map').hidden=!fast;if(!fast){for(const [button,home]of this.homes){home.marker.before(button);button.onclick=home.action;home.marker.remove();}this.homes.clear();return;}
   $('forest-follow').textContent='Ask for a clue';$('forest-trail-board').dataset.compact='true';$('explore-tip').textContent=Q.complete(s.campaign)?'Forest restored. Explore or return to camp.':'Click to explore or use WASD or the arrow keys.';$('world-objective').textContent=Q.complete(s.campaign)?'Forest restored':'Next: '+(labels[Q.next(s.campaign)]||'Explore');
   for(const id of ['world-changes','open-world-atlas'])if($(id)&&$(id).parentElement!==$('camp-shortcuts')){const button=$(id),marker=document.createComment('world control');button.before(marker);this.homes.set(button,{marker,action:button.onclick});$('camp-shortcuts').append(button);}
   for(const id of ['forest-return','forest-canopy','forest-recap']){const button=$(id);if(button.parentElement!==$('forest-camp-welcome')){const action=button.onclick,marker=document.createComment('camp travel');button.before(marker);this.homes.set(button,{marker,action});button.onclick=()=>{if($('map-dialog').open)$('close-map-dialog').click();action();};$('forest-camp-welcome').append(button);}}
   const next=Q.next(s.campaign),travel=$('forest-next-stop');
   travel.hidden=!labels[next]||Q.complete(s.campaign)||next==='m3'&&!Q.available(s.campaign,{id:next});
   if(!travel.hidden){
    travel.textContent='Clue · '+labels[next];
    travel.setAttribute('aria-expanded','false');$('forest-tip').hidden=true;$('forest-tip').dataset.clue='';
    travel.disabled=!Q.available(s.campaign,FOREST_NODES.find(n=>n.id===next));
   }
   // Only cleared places become return destinations.
   for(const button of $('forest-location-map').querySelectorAll('[data-place]')){
    const id=button.dataset.place,cleared=s.campaign.completed.includes(id);
    button.hidden=button.disabled=!cleared;button.dataset.done=String(cleared);
    button.title=cleared?'Return to '+button.textContent:'';
    if(!cleared)button.style.display='none';else button.style.removeProperty('display')
   }
  },
  create(){const box=document.createElement('aside');box.id='forest-location-map';box.setAttribute('aria-label','Forest progress');box.innerHTML='<button id="forest-mini-toggle" aria-expanded="true">Forest map −</button><button type="button" id="forest-next-stop" aria-controls="forest-tip" hidden></button><div id="forest-tip" aria-live="polite" hidden style="padding:9px 12px;background:#122d26;color:#ffedc3;font:600 14px/1.35 system-ui"></div><div id="forest-mini-body"><div id="forest-mini-ground"><i id="forest-mini-party" aria-label="Your party"></i></div><div id="forest-mini-stops"></div></div>';$('map-viewport').append(box);
   $('forest-next-stop').onclick=()=>{
    const s=this.state;
    if(!this.fast(s)||s.phase!=='world'||Q.complete(s.campaign))return;
    const next=Q.next(s.campaign);
    if(labels[next])Q.clue(next);
   };
   for(const [id,label]of Object.entries(labels)){const b=document.createElement('button');b.type='button';b.dataset.place=id;b.textContent=label;b.className='forest-mini-place';b.onclick=()=>{if(this.state?.campaign.completed.includes(id))Q.walkTo(id)};$('forest-mini-ground').append(b);}for(const [id,label]of [['forest-supplies','Supplies'],['forest-spirit','Spirit'],['forest-ranger','Ranger']]){const b=document.createElement('button');b.dataset.place=id;b.textContent=label;b.onclick=()=>{if(this.state?.campaign.completed.includes(id))Q.walkTo(id)};$('forest-mini-stops').append(b);}$('forest-mini-toggle').onclick=()=>{const body=$('forest-mini-body');body.hidden=!body.hidden;$('forest-mini-toggle').setAttribute('aria-expanded',String(!body.hidden));$('forest-mini-toggle').textContent=body.hidden?'Forest map +':'Forest map −';};},
  map(c,p){if(!this.fast())return;this.warmOpeningBattle(c);const mini=$('forest-mini-ground'),background=$('world-overview').style.backgroundImage;if(mini.style.backgroundImage!==background)mini.style.backgroundImage=background;if(this.layoutGraph!==MapRoutes.graphs[0]||this.layoutMini!==mini){
    this.layoutGraph=MapRoutes.graphs[0];this.layoutMini=mini;
    for(const b of mini.querySelectorAll('[data-place]')){
     const n=b.dataset.place==='merchant'?this.layoutGraph.points.get('merchant'):FOREST_NODES.find(n=>n.id===b.dataset.place);
     b.style.left=n.x+'%';b.style.top=n.y+'%';
    }
   }
   const party=$('forest-mini-party'),x=p.x.toFixed(2)+'%',y=p.y.toFixed(2)+'%';
   if(x!==this.partyX||y!==this.partyY||party!==this.pin){
    this.pin=party;this.partyX=x;this.partyY=y;party.style.left=x;party.style.top=y;
   }
  },
  prologue(){if(!this.fast())return;$('prologue-text').replaceChildren();const p=document.createElement('p');p.textContent='Dark roots bind the forest’s Guardian. Lead your party through three encounters, then free the Emerald Heart. Explore for help along the way.';$('prologue-text').append(p);const appearance=$('hero-creation').querySelector('.hero-appearance');if(appearance&&!appearance.closest('details')){const details=document.createElement('details'),summary=document.createElement('summary');summary.textContent='Appearance & traits';appearance.before(details);details.append(summary,appearance);}for(const [i,b]of [...$('hero-creation').querySelectorAll('.forest-role-choice')].entries())b.querySelector('small').textContent=['Break armor · boost allies','Draw attacks · protect allies','Mark targets · set up hits','Heal allies · cast spells'][i];},
  result(){if(!this.fast())return;const s=this.state;if(s.phase==='victory'){$('result-copy').textContent='Path cleared. Claim your reward and keep moving.';$('advance').textContent='Keep going';const detail=$('item-reward-art')?.querySelector('small');if(detail)detail.textContent=detail.textContent.replace('Equip at camp','Equip below');}if(s.phase==='complete'){$('result-copy').textContent='The Guardian is free. The forest is safe.';for(const id of ['forest-ending-allies'])$(id)?.remove();const recap=$('reward').querySelector('.forest-finish');if(recap&&!recap.closest('details')){const details=document.createElement('details'),summary=document.createElement('summary');summary.textContent='Run summary';recap.before(details);details.append(summary,recap);}}}
 };
 for(const method of ['prologue','world','arrival','result','presentChallenge']){const old=Q[method];Q[method]=function(s,...args){const result=old.call(this,s,...args);F.sync(s);if(method==='prologue')F.prologue();if(method==='result')F.result();if(method==='presentChallenge'&&F.fast(s))$('forest-battle-goal').open=false;if(method==='arrival'&&F.fast(s)&&s.phase==='arrival')$('begin-encounter').click();return result;};}
 const guide=JourneyGuide.update;JourneyGuide.update=function(s,p,frame){if(!F.fast(s))guide.call(this,s,p,frame);else this.state=s;F.map(s.campaign,p);};
 const marker=ExplorationPolish.marker;ExplorationPolish.marker=function(c,n,...args){const names={...labels,'forest-supplies':'Supplies','forest-spirit':'Spirit','forest-ranger':'Ranger'};return marker.call(this,c,F.fast()&&names[n.id]?{...n,name:names[n.id]}:n,...args);};
 const interact=Q.interact;Q.interact=function(s,n,...args){const result=interact.call(this,s,n,...args);if(F.fast(s)){const p=$('mine-choice')?.querySelector('.forest-character-card p');const copy=[...($('mine-choice')?.children||[])].find(el=>el.tagName==='P');if(copy)copy.textContent=n.id==='forest-ranger'?'Rescue Rowan: 2 focus and help against rootfire.':n.id==='forest-spirit'?'Choose a shield for the first Guardian strike, or 2 potions.':'Take 2 potions instead of the spirit’s shield.';const buttons=$('mine-choice')?.querySelectorAll('button');if(buttons?.length){buttons[0].textContent=n.id==='forest-ranger'?'Free Rowan':n.id==='forest-spirit'?'Take spirit shield':'Take 2 potions';if(n.id==='forest-ranger'&&buttons.length>2)buttons[1].textContent=buttons[1].disabled?'Healing not needed':'Rescue + heal all 40% · 1 potion';buttons[buttons.length-1].textContent='Leave';}if(p)p.textContent=n.id==='forest-ranger'?'Cut the roots. I know how to break the Guardian’s bindings.':'Free me. My blessing will shield the Guardian’s first strike.';}return result;};
 const briefOption=$('story-mode')?.querySelector('option[value=brief]');if(briefOption)briefOption.textContent='Fast play';
 const story=StoryPacing.set;StoryPacing.set=function(...args){const result=story.apply(this,args);if(F.state)F.sync(F.state);return result;};
 const sync=RouteGuide.sync;RouteGuide.sync=function(...args){const result=sync.apply(this,args);if(F.fast()&&MouseNavigation.path.length)$('explore-tip').textContent='Walking · Esc to stop';return result;};
})();
