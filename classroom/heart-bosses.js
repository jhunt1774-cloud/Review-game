// Data and response rules for the five chapter finales and the optional mine.
// All attacks still use the standard defense clock. Codes for hit order are
// shared with HeartTactics. Damage is divided between the hits when they land.
(()=>{
 'use strict';
 const books={
  m3:{tone:'#86f5a8',edge:'#ffcf61',shape:'leaf',counter:'block',boon:'bark',
   rotations:['LSCL','SLLSC','LSCS'],aim:['actor','front','strong'],
   phases:[
    ['Thorn lash','c','Sweeping roots','H','Rootfire','sS'],
    ['Branch hook','C','Bark split','hC','Rootfire fan','Ss'],
    ['Crown rake','Cc','Uproot','Hh','Heart eruption','sSs']
   ]},
  m7:{tone:'#81dfff',edge:'#eeedff',shape:'spark',counter:'dodge',boon:'wing',
   rotations:['LSCL','LSCLL','LSCS'],aim:['front','back','weak'],
   phases:[
    ['Raking talons','c','Wing buffet','HC','Thunder dive','sS'],
    ['Sky rake','Cs','Crosswind','Sc','Forked bolt','SsS'],
    ['Storm fang','cs','Rolling thunder','sCh','Thunderheart','sSs']
   ]},
  m11:{tone:'#db96ff',edge:'#ffac78',shape:'thorn',counter:'parry',boon:'siphon',
   rotations:['LLSC','SLCL','LSCS'],aim:['back','strong','actor'],
   phases:[
    ['Siphoning vine','s','Thorn lattice','Sc','Eclipse bloom','Ss'],
    ['Shadow siphon','Ss','Snaring hooks','Cs','Stolen light','sSs'],
    ['Ember siphon','sS','Night bloom','sCs','Black sunrise','SsS']
   ]},
  m15:{tone:'#62e5ef',edge:'#ffe1a2',shape:'wave',counter:'block',boon:'tide',
   rotations:['SLLSC','LSCL','SLCLS'],aim:['front','actor','back'],
   phases:[
    ['Chain slam','h','Tidal sweep','Hs','Storm surge','sS'],
    ['Reef breaker','hC','Riptide','Sh','Tidal wall','sSs'],
    ['Lantern bite','cs','Tempest arc','HsH','Maelstrom','SsS']
   ]},
  m19:{tone:'#ffae4b',edge:'#fff596',shape:'flame',counter:'parry',boon:'furnace',
   rotations:['LLSC','SLCL','LSCS'],aim:['strong','back','actor'],
   phases:[
    ['Basalt fall','h','Furnace sweep','Hh','Sunforge burst','sS'],
    ['Pouring metal','sH','Cinder wave','Hs','Molten rain','SsS'],
    ['Sun hammer','hSh','Flame wheel','sHc','Solar crown','sSs']
   ]},
  'frostmine-overseer':{tone:'#9fceff',edge:'#ebafff',shape:'crystal',counter:'dodge',boon:'prism',
   rotations:['LSCL','SLCL','LLSC'],aim:['front','strong','back'],
   phases:[
    ['Quartz hammer','h','Crystal sweep','H','Prism shower','Ss'],
    ['Ice mallet','hS','Shatter wave','Sh','Frozen beam','sS'],
    ['Prism bolt','sH','Glass teeth','Hsh','Prism break','SsS']
   ]}
 };
 const roles={axe:0,blunt:1,piercing:2,fire:3},weapon={axe:'axe',blunt:'hammer',piercing:'arrows',fire:'fire'};
 const answers={bark:'Block the last hit to soften the next blow',
  wing:'Dodge the last hit to clip a wing',siphon:'Parry the last hit to stop the next drain',
  tide:'Block the last hit to cover an ally',furnace:'Parry the last hit to cool the forge',
  prism:'Dodge the last hit to scatter the shards'};
 const payoffs={bark:'Bark cracked · 20% less damage',wing:'Wing clipped · one fewer hit',siphon:'No healing from this attack',
   tide:'Wave blocked · one ally spared',furnace:'Forge cooled · 25% less damage',prism:'Shards scattered · one fewer hit'};
 const old={plan:BossRules.plan,pattern:BossRules.pattern,pending:BossRules.pending,valid:BossRules.valid};
 const active=s=>!!(s&&books[s.campaign?.battleNode]&&(window.HeartBattle?.enabled(s)||window.HeartBattle?.sameTurn?.(s)));
 function book(s){return books[s?.campaign?.battleNode]}
 function kind(s,phase){
  if(!active(s))return;
  const list=book(s).rotations[phase];
  return {L:'lash',S:'sweep',C:'charge'}[list[(s.turn-1)%list.length]]
 }
 function cue(id,phase){
  return (id==='m3'?BossRules.phases:BossChapters.sets[id].phases)[phase]
 }
 function weakness(id,phase){
  const t=cue(id,phase),hero=roles[t.weak];
  return {i:hero,weapon:weapon[t.weak]||t.weak,name:t.name,hero:HEROES[hero]?.name||'ally'}
 }
 function lead(s,rule,alive,defaultHero){
  if(s.campaign.roleTaunt&&alive.includes(1))return 1;
  if(rule==='front')return alive[0];
  if(rule==='back')return alive.at(-1);
  if(rule==='actor'&&alive.includes(s.actor))return s.actor;
  if(rule==='weak'||rule==='strong')return [...alive].sort((a,b)=>(rule==='weak'?1:-1)*(s.hp[a]-s.hp[b])||a-b)[0];
  return alive.includes(defaultHero)?defaultHero:alive[0]
 }
 function remember(s,p,steps){
  if(!active(s)||!p.signature||!steps.length||steps.length!==p.signature.strokes.length)return;
  const f=s.campaign.heartFight,b=book(s),last=steps.at(-1);
  if(!f)return;
  if(last.grade!=='miss'&&last.action===b.counter)f.cover={until:s.turn+1,boon:b.boon};
  else delete f.cover
 }
 function tune(s,p,e){
  if(!active(s)||!p.boss)return p;
  const id=s.campaign.battleNode,kit=book(s),k=p.kind,phase=BossRules.phase(s.enemyHp,e.hp);
  const alive=s.hp.map((h,i)=>h>0?i:-1).filter(i=>i>=0);
  if(!alive.length||!s.enemyHp)return p;
  const list=kit.phases[phase];
  const target=lead(s,kit.aim[phase],alive,p.target);
  const count=Math.min(p.targets.length,alive.length),pivot=alive.indexOf(target);
  const targets=Array.from({length:count},(_,i)=>alive[(pivot+i)%alive.length]);
  let damage=p.damage,leech=!!p.leech;
  let name=k==='charge'?'Charging '+list[4]:k==='interrupted'?'Interrupted':list[k==='lash'?0:k==='sweep'?2:4];
  let strokes=damage>0?list[k==='lash'?1:k==='sweep'?3:5]:'';
  const cover=s.campaign.heartFight?.cover;
  let reward='';
  // The benefit lasts for one response. A harmless charge does not consume it.
  if(damage&&cover?.until>=s.turn&&cover.until<=s.turn+1&&cover.boon===kit.boon){
   const boon=kit.boon;
   if(boon==='tide'&&targets.length>1){targets.pop();reward=payoffs.tide}
   else if(boon==='siphon'&&leech){leech=false;reward=payoffs.siphon}
   else if(['wing','prism'].includes(boon)&&strokes.length>1){
    strokes=strokes.slice(0,-1);damage=Math.max(1,Math.round(.8*damage));reward=payoffs[boon]
   }else{
    const cool=boon==='furnace';
    damage=Math.max(1,Math.round((cool?.75:.8)*damage));
    reward=cool?payoffs.furnace:boon==='bark'?payoffs.bark:'Protected · 20% less damage'
   }
  }
  const signature={version:1,strokes,reward};
  const swing=HeartTactics.stroke({signature});
  if(p.forestRanger)name='Ranger aid · '+name;
  return {...p,bossId:id,target,targets,phase,damage,leech,name,signature,
    effect:swing?.effect||p.effect||'enemy-spell',attackVariant:swing?.alternate??false}
 }
 BossRules.plan=function(s,e,...args){return tune(s,old.plan.call(this,s,e,...args),e)};
 BossRules.pattern=function(p){
  const plan=old.pattern.call(this,p);
  if(!p.signature?.strokes)return plan;
  return {...plan,name:p.name,actions:HeartTactics.actions(p.signature.strokes)}
 };
 BossRules.pending=function(p,...args){
  const saved=old.pending.call(this,p,...args);
  if(p.signature)saved.signature={...p.signature};
  return saved
 };
 BossRules.valid=function(p){
  if(!old.valid.call(this,p))return false;
  const v=p.signature;
  if(v===undefined)return true;
  return !!(v&&p.boss&&books[p.bossId]&&v.version===1&&typeof v.strokes==='string'&&
    (p.damage>0?/^[cChHsS]{1,3}$/.test(v.strokes):v.strokes==='')&&
    (p.resolvedSteps?.length||0)<=v.strokes.length&&typeof v.reward==='string'&&v.reward.length<80)
 };
 function stop(s,cast,weak,labels){
  if(!active(s)||!s.campaign.guardianCharge||!cast.good)return;
  // A full-energy art can stop a charge even if the weakness belongs to a
  // different teammate. The original forest challenge still requires a weakness.
  if(weak||cast.tier===2||s.campaign.stagger===3){
   if(cast.tier===2&&!weak)labels.push('Ultimate stopped the charge');
   s.campaign.stagger=3;
   window.HeartStage?.interrupt?.()
  }
 }
 const $=id=>document.getElementById(id);
 function present(s,p,show){
  if(!active(s))return false;
  const arena=$('arena'),id=s.campaign.battleNode,b=book(s);
  const phase=Number(arena.dataset.bossPhase)||0,info=weakness(id,phase);
  const panel=$('boss-status');
  const prime=p.charging||p.kind==='charge',release=p.kind==='eruption'&&p.damage>0;
  const stopped=!p.damage&&!prime;
  const list=(p.targets||[p.target]).filter(i=>s.hp[i]>0),who=list.length===1?HEROES[list[0]].name:list.length===s.hp.filter(h=>h>0).length?'Party':list.length+' heroes';
  const done=p.resolvedSteps?.length||0;
  const n=Math.max(0,((p.signature?.strokes||'').length||BossRules.pattern(p).actions.length)-done);
  const harm=s.pendingEnemy?p.damage:DefenseRules.damage(p.damage,true);
  const automatic=$('defense-mode')?.value==='assisted';
  const change=p.signature?.reward;
  const preferred=info.hero+' · '+info.weapon;
  const style='Phase '+(phase+1)+'/3 · '+info.name+' · Weak to '+info.weapon;
  if(panel){panel.hidden=false;panel.textContent=style;panel.dataset.danger=prime||release?'yes':'no';panel.title='Weak to '+preferred}
  const ended=!list.length&&!prime&&!stopped;
  const brief=prime?'Charge only':stopped?'No attack':ended?'Attack ended':!n?'Attack complete':n+(done?' left':n===1?' hit':' hits')+' → '+who;
  let status=automatic?'Auto block is on · 75% less damage':'Bonus · '+answers[b.boon].replace('the last hit',n+done===1?'this hit':'hit '+(n+done));
  if(change)status=change;
  if(p.leech&&!automatic&&!change)status='Damage heals Nightroot · Guard every hit';
  if(prime)status='Next turn · '+info.weapon+' or an ultimate stops it';
  let action;
  if(release){
   status=automatic?'Auto block is on':n===1?'Hold Space to block':'Hold Space through all '+n+' hits';
   if(!s.pendingEnemy){
    const ready=s.hp[info.i]>0&&!s.campaign.acted.includes(info.i);
    if(s.actor===info.i)status='Answer correctly · '+info.hero+' can interrupt';
    else if(ready){
     status='Switch to '+info.hero+' · Stop with '+info.weapon;
     action=()=>{
      const picker=$('acting-hero');
      if(picker.disabled||picker.options[info.i]?.disabled||s.pendingEnemy)return;
      $('combat-action').value='attack';
      picker.value=String(info.i);
      picker.dispatchEvent(new Event('change',{bubbles:true}));
      if(s.actor===info.i)document.querySelector('[data-art="0"]')?.focus({preventScroll:true})
     }
    }else if(s.campaign.focus>=3){
     status='Select ultimate · Stop the charge';
     action=()=>{
      const power=document.querySelector('[data-art="2"]');
      if(power&&!power.disabled&&!s.pendingEnemy){power.click();power.focus({preventScroll:true})}
     }
    }
   }
  }
  if(stopped)status=p.name==='Interrupted · phase change'?'Phase changed · Charge canceled':'Attack interrupted · No damage';
  if(!n&&!prime&&!stopped)status=p.actualLoss?p.actualLoss+' HP lost':'No damage taken';
  if(ended)status=s.campaign.potions?'Select a fallen hero to use a potion':'No more hits this turn';
  const hint=style+'. '+(stopped||ended||!n?status:prime?'No defense needed this turn. '+status:
    p.name+' against '+list.map(i=>HEROES[i].name).join(' and ')+'. '+harm+' damage each before defense. '+status+'.');
  const details=$('enemy-attack-details');
  if(details)details.textContent=hint;
  if($('enemy-warning'))$('enemy-warning').textContent=hint;
  show({action,title:stopped?'Interrupted':p.name,detail:brief,status,hint,alert:stopped||change?'soft':prime||release?'heavy':'normal'});
  return true
 }
 function response(p){return p?.signature&&p.boss?books[p.bossId]?.counter:null}
 function bonus(p){
  const b=p?.signature&&books[p.bossId];
  if(!b)return;
  return {
   bark:'cut the next attack’s damage by 20%',
   wing:'shorten the next combo by one hit',
   prism:'scatter one hit from the next combo',
   tide:'spare one ally on a group attack',
   siphon:'stop the next attack from healing Nightroot',
   furnace:'cut the next attack’s damage by 25%'
  }[b.boon]
 }
 window.HeartBosses={active,kind,book,remember,stop,present,weakness,response,bonus};
})();
