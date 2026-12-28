// Studio adventure only. Equipment is derived from the real owned inventory.
// The four-bit assignment table keeps shared armor and charms unique.
window.ReviewGear=(()=>{
 const active=document.documentElement.hasAttribute('data-raven-road')||
  document.documentElement.hasAttribute('data-vault-scale')||!!window.StudioForest;
 if(active)document.documentElement.classList.add('review-gear');
 const slots=['weapon','armor','accessory'];
 const score=item=>item.damage*10+item.hp*2+item.guard*700+item.skill*420;
 function assign(c,slot){
  const inv=c.equipmentLoot,table=Array(16);
  table[0]={value:0,ids:[null,null,null,null]};
  const options=inv.owned.map(id=>EquipmentLoot.get(id)).filter(i=>i&&i.slot===slot);
  for(const item of options){
   for(let mask=15;mask>=0;mask--){
    if(!table[mask])continue;
    for(let i=0;i<4;i++){
     const bit=1<<i;
     if(mask&bit||item.role!==null&&item.role!==i)continue;
     const g=c.progression.gear[i],old=inv.loadouts[i][slot];
     const base=slot==='accessory'&&g.accessory?({vigor:40,ward:42}[g.accessory]||45):0;
     const gain=score(item)-base;
     if(gain<=0)continue;
     const value=table[mask].value+gain+(old===item.id ? .01 : 0);
     const k=mask|bit;
     if(table[k]&&table[k].value>=value)continue;
     const ids=table[mask].ids.slice();ids[i]=item.id;table[k]={value,ids}
    }
   }
  }
  const best=table.reduce((a,b)=>b&&b.value>a.value?b:a);
  best.ids.forEach((id,i)=>{
   inv.loadouts[i][slot]=id;
   if(id&&slot==='accessory')c.progression.gear[i].accessory=null
  })
 }
 const checked=new WeakMap();
 function sync(s,max){
  if(!active||!s?.campaign?.equipmentLoot||!['victory','complete','world','prologue'].includes(s.phase))return;
  const c=s.campaign,inv=c.equipmentLoot;
  window.HeartLegends?.sync(s);
  if(!c.progression?.gear||!c.talents||!c.runeLevels)return;
  const limits=s.hp.map((_,i)=>max(i));
  const signature=()=>JSON.stringify([inv.owned,inv.loadouts,c.progression.gear.map(g=>g.accessory),c.manualSlots]);
  if(checked.get(c)!==signature()){
   for(const slot of slots)if(c.manualSlots?.[slot]!==true)assign(c,slot);
   checked.set(c,signature());
   // Refresh portraits and travel art when the existing automatic assignment changes.
   const eq=window.EquipmentAppearance;
   if(eq?.data&&eq.current===s){
    eq.applyCached(s);
    void eq.prepare(s).catch(error=>{checked.delete(c);console.error('Gear refresh failed',error)})
   }
  }
  const order=['power','vitality','insight'];
  for(let used=Object.values(c.talents).reduce((a,b)=>a+b,0);used<Math.min(9,s.level-1);used++){
   const k=order.reduce((a,b)=>c.talents[a]<=c.talents[b]?a:b);c.talents[k]++
  }
  const choices=c.runeLevels.flatMap((_,i)=>['power','vitality'].map(kind=>({i,kind})));
  while(c.runes>0 && c.bankRunes!==true){
   choices.sort((a,b)=>c.runeLevels[a.i][a.kind]-c.runeLevels[b.i][b.kind]);
   if(!choices.some(({i,kind})=>TacticalRules.runeUpgrade(c,i,kind)))break
  }
  if(s.phase==='world'){
   SkillPaths.ensure(s);
   for(let i=0;i<4;i++){
    const path=[0,1,2];
    for(let n=0;n<9&&SkillPaths.available(s,i)>0;n++){
     path.sort((a,b)=>c.skillPaths.ranks[i][a]-c.skillPaths.ranks[i][b]);
     if(!path.some(j=>SkillPaths.learn(s,i,j,true)))break
    }
   }
  }
  s.hp.forEach((hp,i)=>{if(hp>0){
   const cap=max(i);s.hp[i]=Math.min(cap,hp+Math.max(0,cap-limits[i]))
  }})
 }
 function detail(c,item){
  const i=c.equipmentLoot.loadouts.findIndex(l=>l[item.slot]===item.id);
  return (i<0?'Stored':HEROES[i].name+' equipped')+' / '+EquipmentLoot.describe(item)
 }
 function book(s){
  if(!active||!s?.campaign?.equipmentLoot)return;
  const c=s.campaign,inv=c.equipmentLoot;
  const panel=document.getElementById('equipment-inventory');
  if(!panel)return;
  const grid=document.createElement('section');grid.className='gear-pages';
  inv.loadouts.forEach((set,i)=>{
   const page=document.createElement('article'),title=document.createElement('h3');title.textContent=HEROES[i].name;page.append(title);
   for(const slot of slots){
    const item=EquipmentLoot.get(set[slot]);if(!item)continue;
    const line=document.createElement('div'),text=document.createElement('span');
    text.textContent=item.name+' / '+EquipmentLoot.describe(item);
    line.append(ItemArt.image(item,46),text);page.append(line)
   }
   if(page.children.length===1)page.append('Starting gear');
   grid.append(page)
  });
  const extra=document.createElement('details'),summary=document.createElement('summary');
  const stored=inv.owned.map(k=>EquipmentLoot.get(k)).filter(item=>item&&!inv.loadouts.some(l=>l[item.slot]===item.id));
  summary.textContent='Stored items ('+stored.length+')';extra.append(summary);
  for(const item of stored){const p=document.createElement('p');p.textContent=item.name+' / '+EquipmentLoot.describe(item);extra.append(p)}
  panel.replaceChildren(grid,extra)
 }
 function reward(s){
  const c=s.campaign,card=document.getElementById('item-reward-art');
  if(!card||!c.lastEquipmentDrop)return;
  const item=EquipmentLoot.catalog.find(i=>i.source===c.battleNode&&c.equipmentLoot.owned.includes(i.id));
  if(!item)return;
  const text=document.createElement('div'),name=document.createElement('strong'),stats=document.createElement('small');
  name.textContent=item.name+' / '+item.rarity;
  stats.textContent=detail(c,item);text.append(name,stats);
  card.replaceChildren(ItemArt.image(item,66),text)
 }
 if(active)document.addEventListener('DOMContentLoaded',()=>{
  const b=document.getElementById('open-map-party');
  if(b)b.textContent='Book'
 });
 return {active,sync,detail,book,reward}
})();

const defenseFeedbackTimers=new Map();
function showHeroDefenseFeedback(index,result,damage=null){if(window.DefenseFeedback)return DefenseFeedback.show(index,result,damage);
 const arena=document.getElementById('arena'),actor=document.getElementById('hero-'+index);if(!actor)return;
 const existing=document.getElementById('hero-defense-result'),id=existing&&existing.dataset.hero!==String(index)?'hero-defense-result-'+index:'hero-defense-result';let popup=document.getElementById(id);if(!popup){popup=document.createElement('div');popup.id=id;popup.className='hero-defense-result';popup.dataset.hero=String(index);popup.setAttribute('role','status');popup.setAttribute('aria-live','polite');arena.appendChild(popup);}
 const a=actor.getBoundingClientRect(),b=arena.getBoundingClientRect();
 popup.style.left=Math.max(120,Math.min(b.width-120,a.left+a.width/2-b.left))+'px';
 popup.style.top=Math.max(100,a.top-b.top+15)+'px';popup.dataset.grade=result.grade;
 const heading=result.grade==='perfect'?'PERFECT!':result.grade==='guard'?'GUARDED':result.label?.startsWith('Too early')?'TOO EARLY':result.label?.startsWith('Too late')?'TOO LATE':result.label?.startsWith('Wrong')?'WRONG DEFENSE':'HIT';
 popup.replaceChildren();const title=document.createElement('strong');title.textContent=heading;popup.appendChild(title);
 const detail=document.createElement('span');detail.textContent=damage===null?(result.grade==='perfect'?'Perfect timing':result.grade==='guard'?'Damage reduced':result.label||'Defense missed'):(damage===0?'0 HP LOST':'−'+damage+' HP');popup.appendChild(detail);
 popup.hidden=false;clearTimeout(defenseFeedbackTimers.get(index));defenseFeedbackTimers.set(index,setTimeout(()=>{popup.hidden=true;},1800));
}
function placeEnemyDefenseCue(){
 const arena=document.getElementById('arena'),enemy=document.getElementById('enemy-art'),cue=document.getElementById('attack-cue'),a=enemy.getBoundingClientRect(),b=arena.getBoundingClientRect();
 arena.appendChild(cue);cue.classList.add('scene-defense-cue');cue.style.left=Math.max(125,Math.min(b.width-125,a.left+a.width/2-b.left))+'px';cue.style.top=Math.max(110,a.top-b.top-95)+'px';cue.hidden=false;
}
(()=>{'use strict';
const localStorage=window.ProgressStorage||window.localStorage;
const $=id=>document.getElementById(id),encounters=FOREST_ENCOUNTERS,nodes=FOREST_NODES;
let menuHero=null,travelOffer=null;
let patrolRenderer=null,patrolTime=0,patrolCooldown=0;
let firstStep=0;
let explorationEpoch=0,walkingSaveTime=0,walkingTime=0;
let explorationFrame=null,explorationTime=0,explorationDistance=0,lastDiscovery=null,directDiscovery=false;const movementKeys=new Set();
let pendingBattleRewards=[];
const defaultCampaignSlot='web-wizardry-v1', campaignSlot=window.StudioForest?.slot||window.FrostpeakCampaignMine?.campaignSlot||defaultCampaignSlot;
let replacedQuest=null;
let KEY=campaignSlot,state=null,question=null,busy=false,renderers=[],destination=null,reviewTimer=null,reviewTick=null,reviewPending=false,enemyRenderer=null,battleEpoch=0;
const audio=window.StudioAmbience=new CombatAudio(),skills=['Sundering axe · expose armor for two hits','Challenge · draw the next attack and shield it','Hunter’s mark · empower the next teammate hit','Healing light · restore an ally and strike'];

const blockController=new BlockController({panel:$('enemy-defense'),block:$('block-button'),jump:$('jump-button'),dodge:$('dodge-button'),parry:$('parry-button'),skip:$('take-hit'),title:$('defense-title'),message:$('defense-message'),meter:$('block-meter'),marker:$('block-marker'),history:$('defense-history'),enemy:$('enemy-art'),cue:$('attack-cue'),cueAction:$('attack-cue-action'),cuePhase:$('attack-cue-phase'),mode:$('defense-mode')});
try{$('defense-mode').value=localStorage.getItem('web-wizardry-defense-mode-v2')||'guided';if(!['guided','timed','assisted'].includes($('defense-mode').value))$('defense-mode').value='guided';}catch{$('defense-mode').value='guided';}
$('defense-mode').onchange=()=>{try{localStorage.setItem('web-wizardry-defense-mode-v2',$('defense-mode').value);}catch{}};
function learningSession(){
 if(!state.lesson||state.champions)return null;
 if(!state.learning){
  const n=state.lesson.questions.length,i=state.qIndex;
  state.learning=ForestLearning.create();
  state.learning.answered=state.lesson.independentStudy?0:Math.min(i,n);
  state.learning.extra=i-state.learning.answered;
  state.learning.right=Math.min(state.correct,state.learning.answered);
  if(i>n)state.learning.legacy=true
 }
 return state.learning
}
function bank(){return state?.lesson?.questions||QUESTIONS;}
function campaign(s){if(!s.campaign){const completed=Array.from({length:s.encounter},(_,i)=>'m'+i);if(['victory','complete'].includes(s.phase))completed.push('m'+s.encounter);s.campaign={completed,battleNode:'m'+s.encounter,potions:3,upgrades:[0,0,0,0],focus:0,shield:0,campStage:-1,journal:[]};}if(!s.campaign.location)s.campaign.location=s.campaign.battleNode||'entry';TacticalRules.defaults(s.campaign);RosterSystem.defaults(s.campaign);Progression.defaults(s.campaign);QuestBoard.defaults(s.campaign);if(s.campaign.viewChapter===undefined)s.campaign.viewChapter=Math.min(JOURNEY_CHAPTERS.length-1,Math.floor(s.campaign.completed.filter(id=>/^m\d+$/.test(id)).length/4));if(s.phase==='complete'&&!ForestAdventure.active(s)&&!s.campaign.completed.includes('m'+(encounters.length-1))){s.phase='victory';s.campaign.nextChapter=Math.min(JOURNEY_CHAPTERS.length-1,Math.floor((s.encounter+1)/4));}return s.campaign;}
function stage(){let i=0;while(i<encounters.length&&state.campaign.completed.includes('m'+i))i++;return i;}
function chapter(){return JOURNEY_CHAPTERS[state.campaign.viewChapter??Math.min(JOURNEY_CHAPTERS.length-1,Math.floor(stage()/4))];}
function camp(){const n=nodes.find(n=>n.id==='merchant'),[x,y]=chapter().camp;return {...n,x,y};}
function encounter(){const e={...encounters[state.encounter]},n=nodes.find(n=>n.id===state.campaign.battleNode);if(n?.enemy)Object.assign(e,n.enemy);else if(n?.optional)Object.assign(e,{name:n.name,enemy:'Elder Thornfang',hp:230,damage:27,xp:70,gold:45,treasure:'Relic of the ancient hunters'});const pace=state.lesson?.pace||'standard';const rank=Math.floor(state.encounter/4);e.hp=Math.round(e.hp*(1+rank*.15)*(pace==='challenge'?1.2:1));e.damage=Math.round(e.damage*(state.campaign.completed.includes('reef')?.9:1)*(1+rank*.12)*(pace==='practice'?.6:pace==='challenge'?1.3:1));if(state.champions){e.hp=[36,54,72,88,125][state.champions.round];e.damage=Math.max(5,Math.round(e.damage*.55));return e}return ForestAdventure.encounter(state,e);}
// The valley scripts register these nodes only after a valley reload.
const valleyStops=new Set(['valley-apple-harvest','valley-cider-press','valley-timber-yard','valley-mill-sluice','valley-quarry-glass','valley-ridge-beacon','valley-wagon-delivery','wildwood-tailrace-cache','wildwood-herbalist-cache','wildwood-watch-cache','wildwood-meadow-cache','wildwood-mill-cache','wildwood-ruin-cache','wildwood-overlook-cache','wildwood-river-cache']);
function valleyStop(c,id){return document.documentElement.hasAttribute('data-full-quest')&&c.forestQuest?.road?.region==='valley'&&valleyStops.has(id)}
function decodeSave(raw,slot=KEY){try{const s=JSON.parse(raw),qs=s?.lesson?.questions||QUESTIONS;if(s&&s.version===1&&Array.isArray(qs)&&qs.length&&(!Array.isArray(s.order)||s.order.length!==qs.length||new Set(s.order).size!==qs.length||s.order.some(x=>!Number.isInteger(x)||x<0||x>=qs.length))){s.order=qs.map((_,i)=>i);s.practice=null;s.practiceCycle=Math.floor((s.qIndex||0)/qs.length);}if(s&&Number.isInteger(s.level)&&s.level>20)s.level=20;if(!s||s.version!==1||!Number.isInteger(s.encounter)||s.encounter<0||s.encounter>=encounters.length||!['prologue','arrival','world','battle','victory','defeat','complete'].includes(s.phase)||!Array.isArray(s.hp)||s.hp.length!==4||s.hp.some(x=>!Number.isFinite(x)||x<0)||!Number.isFinite(s.enemyHp)||!Number.isInteger(s.level)||s.level<1||s.level>20||!Number.isFinite(s.xp)||!Number.isFinite(s.gold)||!Number.isInteger(s.qIndex)||s.qIndex<0||!Array.isArray(s.order)||s.order.length!==qs.length||new Set(s.order).size!==qs.length||s.order.some(x=>!Number.isInteger(x)||x<0||x>=qs.length)||!Array.isArray(s.treasure)||!Number.isInteger(s.actor)||s.actor<0||s.actor>3||s.lesson&&!window.validLesson?.(s.lesson))return null;if(!Number.isInteger(s.practiceCycle)||s.practiceCycle<0)s.practiceCycle=Math.floor(s.qIndex/qs.length);if(!Array.isArray(s.recentPractice)||s.recentPractice.some(t=>typeof t!=='string'))s.recentPractice=[];s.recentPractice=s.recentPractice.slice(-30);if(s.practice&&!PracticeQuestions.valid(s.practice.question))s.practice=null;const c=campaign(s);if(slot==='web-wizardry-wildwood-valley-v1')window.WildwoodValley?.migrate(c);if(s.phase==='complete'&&!ForestAdventure.active(s)&&!RequiredStory.complete(c))s.phase='victory';if(c.pendingJourney&&(!nodes.some(n=>n.id===c.pendingJourney.to&&!n.hidden)||!Number.isInteger(c.pendingJourney.chapter)||c.pendingJourney.chapter<0||c.pendingJourney.chapter>=JOURNEY_CHAPTERS.length)){delete c.pendingJourney;delete c.resumeRoad;}if(!Array.isArray(c.completed)||c.completed.some(id=>!nodes.some(n=>n.id===id)&&!valleyStop(c,id))||!Array.isArray(c.upgrades)||c.upgrades.length!==4||c.upgrades.some(x=>x!==0&&x!==1)||!Number.isInteger(c.potions)||c.potions<0||c.potions>99||!Number.isInteger(c.focus)||c.focus<0||c.focus>3||!Number.isInteger(c.shield)||c.shield<0||c.shield>1||!Array.isArray(c.journal)||!Number.isInteger(c.campStage)||!nodes.some(n=>n.id===c.battleNode)||!Array.isArray(c.acted)||c.acted.some(i=>!Number.isInteger(i)||i<0||i>3)||!Number.isInteger(c.streak)||c.streak<0||!Number.isInteger(c.stagger)||c.stagger<0||c.stagger>3||!['power','vitality','insight'].every(k=>Number.isInteger(c.talents[k])&&c.talents[k]>=0&&c.talents[k]<=3)||![0,1].includes(c.ward)||![null,'blessing','spirit'].includes(c.moonwellChoice)||![null,'accepted','recovered','complete'].includes(c.courierQuest)||!Number.isInteger(c.viewChapter)||c.viewChapter<0||c.viewChapter>=JOURNEY_CHAPTERS.length)return null;if(!ForestAdventure.valid(s))return null;
 window.TeacherReports?.recoverRows?.(s);
 if(s.practiceReportRows!==undefined){
  if(!Array.isArray(s.practiceReportRows)||s.practiceReportRows.length>500||s.practiceReportRows.some(r=>!r||r.session!==s.practiceReportId))return null;
  s.practiceReportRows=TeacherReports.validateReport({format:'asterfall-practice-report',version:1,attempts:s.practiceReportRows})
 }
 if(s.learning){
  const l=s.learning;
  if(!s.lesson||![l.answered,l.right,l.extra].every(n=>Number.isInteger(n)&&n>=0)||l.right>l.answered||l.answered>s.lesson.questions.length||l.answered+l.extra!==s.qIndex||!Array.isArray(l.recent)||!Array.isArray(l.formats)||!l.skills)return null
 }
 if(s.studyRetry!==undefined&&(!Array.isArray(s.studyRetry)||s.studyRetry.length>12||s.studyRetry.some(x=>!Number.isInteger(x?.due)||!PracticeQuestions.valid(x.question))))s.studyRetry=[];
 if(s.pendingEscape&&(!EscapeRules.valid(s.pendingEscape)||s.phase!=='battle'||s.pendingEnemy))return null;if(s.pendingEnemy&&(!CombatTiming.validSteps(s.pendingEnemy)||!BossRules.valid(s.pendingEnemy)||!DefenseRules.validPending(s.pendingEnemy)||!Number.isInteger(s.answerActor)||s.answerActor<0||s.answerActor>3))return null;if(c.dungeon&&!DungeonRules.validContext(c)){delete c.dungeon;delete c.explorePosition;c.location='entry';}return s;}catch{return null;}}
function readSave(){try{for(const suffix of ['', '-backup']){const raw=(!suffix&&ProgressCare.unsaved(KEY))||localStorage.getItem(KEY+suffix);if(!raw)continue;const recovered=decodeSave(raw);if(!recovered)continue;const normalized=JSON.stringify(recovered);if(!ProgressCare.unsaved(KEY)&&(suffix||normalized!==raw)){try{const old=localStorage.getItem(KEY);if(old!==null&&old!==normalized)localStorage.setItem(KEY+'-before-update',old);localStorage.setItem(KEY,normalized);}catch{}}return recovered;}return null;}catch{return null;}}
function save(){
 // Mill Road and the Guildhall checkpoint on pagehide. An imported save
 // already in this slot must survive the outgoing scene's final frame.
 if(replacedQuest&&state===replacedQuest)return;
 if(state?.champions&&KEY!==arenaKey)return;if(state?.phase==='world')for(const change of WorldConsequences.scan(state))discoveryNotice('World restored',change);if(state?.phase==='world'&&state.campaign.questBoard){for(const message of QuestBoard.scan(state))discoveryNotice('Contract complete',message);QuestBoard.tracker($('pinned-quest'),state);}if(state?.campaign?.progression)for(const id of state.campaign.completed){Progression.collect(state.campaign,id);const found=EquipmentLoot.collect(state.campaign,id);if(found){log('Found equipment: '+found+'.');if(state.phase==='world')discoveryNotice('Equipment found',ReviewGear.active?found:found+' · Added to your inventory. Equip at camp.');}}SkillPaths.ensure(state);ReviewGear.sync(state,maxHp);RosterSystem.sync(state);
 const raw=JSON.stringify(state);
 try{
  ProgressCare.write(localStorage,KEY,raw,decodeSave);
  ProgressCare.saved(KEY)
 }catch{ProgressCare.failed(KEY,raw)}
}
function cancelReview(){window.HeartBattle?.clearReview();window.BattleHud?.review(false);clearTimeout(reviewTimer);clearInterval(reviewTick);reviewTimer=reviewTick=null;reviewPending=false;}
async function finishReview(){
 if(!reviewPending)return;cancelReview();battleQuestion(false);
 const handoff=window.TeacherReports?.finish?.(state);if(handoff)await handoff;
 if(state.phase==='battle'){
  if(!await enemyTurn())return;
  if(state.phase!=='battle'){result();return;}
  busy=false;update();ask();
 }else{busy=true;try{if(state.phase==='victory'||state.phase==='complete')await departure();}finally{result();}}
}
function showAnswerExplanation(text){
 const panel=$('question-panel');let details=panel._explanation;
 if(!details){details=document.createElement('details');details.id='answer-explanation';const summary=document.createElement('summary');summary.textContent='Why?';const copy=document.createElement('p');details.append(summary,copy);details._copy=copy;details.ontoggle=()=>{if(details.open&&reviewPending){clearTimeout(reviewTimer);clearInterval(reviewTick);$('next-question').textContent='Continue';}};($('battle-review')||panel).append(details);panel._explanation=details;}
 details.open=false;details._copy.textContent=text;details.hidden=!text;
}

const reviewMode=$('review-mode');
if(reviewMode){
 try{reviewMode.checked=localStorage.getItem('asterfall.waitForReview')==='yes';}catch{}
 reviewMode.onchange=()=>{
  try{localStorage.setItem('asterfall.waitForReview',reviewMode.checked?'yes':'no');}catch{}
  if(reviewMode.checked&&reviewPending){
   clearTimeout(reviewTimer);clearInterval(reviewTick);$('next-question').textContent='Continue';
  }
 };
}
function review(detail,corrected){cancelReview();battleQuestion(false);window.BattleHud?.review(true);reviewPending=true;$('feedback').textContent=StoryPacing.summary(detail,16)+' Answer: '+question.answers[question.correct]+'.';if(window.TrailStudy&&state.pendingEnemy){
 $('feedback').textContent=state.pendingEnemy.correct?(detail.includes('Second try!')||detail.includes('Five in a row!')||detail.includes('Ten in a row!')?detail.split('. ')[0]:'Correct!'):'Answer: '+question.answers[question.correct]+(question.explanation?' · '+StoryPacing.summary(question.explanation,17):'');
 }showAnswerExplanation(question.explanation);$('next-question').hidden=false;if(window.HeartBattle?.review(state,question,corrected))return;
if(reviewMode?.checked){$('next-question').textContent=state.phase==='battle'?window.HeartBattle?.enabled(state)&&!state.pendingEnemy?.damage?'Next turn':'Continue to defense':'See result';return;}
const fast=!!window.ForestFastPlay?.fast(state);let left=window.TrailStudy&&state.pendingEnemy?.correct?1:fast?(state.phase==='complete'?3:state.phase==='victory'||state.pendingEnemy?.correct?2:5):5;const delay=left*1000;const label=()=>{$('next-question').textContent=(state.phase==='battle'?window.HeartBattle?.enabled(state)&&!state.pendingEnemy?.damage?'Next turn':'Enemy turn':'Result')+' · '+left+'s · Continue';};label();reviewTick=setInterval(()=>{left=Math.max(0,left-1);label();},1000);reviewTimer=setTimeout(finishReview,delay);}
function show(id){if(id!=='battle')window.HeartBattle?.exit();audio.cancelRewards?.();if(!['battle','result','journey'].includes(id))pendingBattleRewards=[];window.DefenseFeedback?.clear();window.BattleCelebration?.clear();travelOffer=null;if(id!=='world'&&JourneyGuide.ui?.dialog.open)JourneyGuide.ui.dialog.close();if(id!=='world')RootboundExplore.clear();if(id!=='battle')CombatTelegraph.clear();if(id!=='world')DungeonRules.closePuzzle();if(id!=='world'){clearDiscoveryNotices();ForestRenderer.stop();}if(id!=='battle')VisualTrial.stop();stopExploration();closeHeroMenu();if($('map-dialog').open)$('map-dialog').close();cancelReview();audio.setScene(id,state?.campaign?.viewChapter??0,{boss:id==='battle'&&BossRules.active(state),dungeon:!!state?.campaign?.dungeon});$('game').dataset.scene=id;window.TeacherPlaytestUI?.sync();if(id!=='battle'){const cue=$('attack-cue');if(cue)cue.hidden=true;for(const id of ['hero-defense-result',...HEROES.map((_,i)=>'hero-defense-result-'+i)]){const popup=document.getElementById(id);if(popup)popup.hidden=true;}battleEpoch++;blockController.cancel();enemyRenderer?.destroy();renderers.forEach(r=>r.destroy());}for(const [parent,scene] of [['prologue-party','prologue'],['arrival-party','arrival'],['journey-party','journey'],['map-party','world'],['road-party','road']])if(id!==scene)$(parent)._storyRenderers?.forEach(r=>r.destroy());['title','prologue','arrival','journey','world','road','battle','result','teacher'].forEach(x=>$(x).hidden=x!==id);}
function maxHp(i){return HEROES[i].maxHp+(state.level-1)*12+state.campaign.talents.vitality*8+state.campaign.runeLevels[i].vitality*8+Progression.hp(state.campaign,i);}
function shuffled(){
 const randomized=randomQuestionOrder(),qs=bank();
 const vocabulary=[],practice=[];
 for(const i of randomized)(qs[i].standardMeta?.vocabulary===true?vocabulary:practice).push(i);
 if(!vocabulary.length||!practice.length)return randomized;
 // Uniformly space the short checks even for a combined or edited lesson.
 let v=0,p=0;
 return randomized.map((_,i)=>i===Math.floor(v*qs.length/vocabulary.length)?vocabulary[v++]:practice[p++])
}
function randomQuestionOrder(){const a=bank().map((_,i)=>i);for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
// Scoped to the existing combat engine. No writes to adventure slots.
const arenaKey='forest-path-champions-v1';
function arenaRound(){
 const a=state.champions,c=state.campaign;
 state.encounter=[0,1,2,4,3][a.round];
 c.battleNode='m'+state.encounter;c.location=c.battleNode;
 c.acted=[];c.shield=0;c.stagger=0;c.focus=2;c.battlePerfects=0;
 delete state.pendingEnemy;delete state.pendingEscape;delete state.practice;
 state.phase='battle';state.actor=a.hero;state.turn=1;delete state.campaign.heroChain;state.enemyHp=encounter().hp;
 state.hp=state.hp.map((hp,i)=>i===a.hero?Math.min(maxHp(i),hp+(a.round?24:0)):0);
 PartyRoles.reset(c);
 document.body.dataset.champion=a.hero;
 document.getElementById('champion-round').textContent='Round '+(a.round+1)+' / 5 · '+HEROES[a.hero].name;

 save();battle()
}
window.ArenaBattle={
 begin(lesson,hero){
  if(!validLesson(lesson)||!Number.isInteger(hero)||hero<0||hero>3)return;
  KEY=arenaKey;start(structuredClone(lesson),false,hero)
 },
 next(){
  if(KEY!==arenaKey||state.phase!=='victory'||state.champions.round>=4)return;
  state.champions.round++;state.level++;arenaRound()
 },
 canExit(){return !busy||state?.phase!=='battle'},
 leave(){
  if(KEY!==arenaKey)return;
  battleEpoch++;cancelReview();busy=false;blockController?.dismiss();
  delete document.body.dataset.champion;KEY=campaignSlot;title()
 }
};
function start(lesson=null,forestQuest=false,champion=null){lastDiscovery=null;state={version:1,...(forestQuest?{adventure:'forest-quest'}:{}),phase:'prologue',encounter:0,enemyHp:encounters[0].hp,hp:HEROES.map(h=>h.maxHp),level:1,xp:0,gold:0,treasure:[],lesson,qIndex:0,order:[],actor:0,turn:1,correct:0,wrong:0};campaign(state);if(forestQuest){state.campaign.forestQuest=ForestAdventure.defaults();state.enemyHp=encounter().hp;}state.campaign.location='entry';RosterSystem.apply(state);state.hp=HEROES.map(h=>h.maxHp);state.order=shuffled();window.TeacherReports?.connect?.(state);if(champion!==null){state.champions={round:0,hero:champion};arenaRound();return}prologue();save();}
function resume(){lastDiscovery=null;window.TeacherReports?.connect?.(state);RosterSystem.apply(state);if(state.phase==='prologue')prologue();else if(state.phase==='arrival')arrival(false);else if(state.phase==='world')world();else if(state.phase==='battle')battle();else result();}
function title(){window.TeacherReports?.connect?.(null);delete document.body.dataset.champion;show('title');const old=KEY;KEY=campaignSlot;$('continue').disabled=!readSave();$('save-note').textContent=campaignSlot==='web-wizardry-frostpeak-campaign-v1'?'Painted Frostpeak preview. This campaign uses a separate save.':readSave()?'Your saved journey is ready.':'Choose your paths, prepare your party, and answer to attack.';KEY='web-wizardry-teacher-save-v1';$('continue-teacher').disabled=!readSave();KEY=old;ForestAdventure.refreshTitle();}
function log(text){state.campaign.journal.push(text);state.campaign.journal=state.campaign.journal.slice(-30);}
function accessible(n){if(ForestAdventure.active(state))return ForestAdventure.available(state.campaign,n)&&!EscapeRules.suppressed(state.campaign,n.id);if(!JourneyGuide.allowed(state.campaign,n))return false;if(EscapeRules.suppressed(state.campaign,n.id))return false;if(n.dungeon||n.id==='crypt-entrance')return DungeonRules.allowed(state.campaign,n);if(n.kind==='merchant')return true;if(state.campaign.completed.includes(n.id))return false;if(n.kind==='battle'&&!n.optional&&n.encounter%4===3)return RegionGates.open(n.chapter,state.campaign.completed)&&RequiredStory.bossReady(state.campaign,n.chapter);return true;}
function lootPack(){const box=$('loot-inventory');if(!box||!state)return;box.replaceChildren();const heading=document.createElement('h3');heading.textContent='Relics · '+LootRules.count(state.campaign)+' / '+LootRules.sites.length+' discoveries';box.append(heading);LootRules.powers.forEach((power,i)=>{const p=document.createElement('p'),unlocked=LootRules.unlocked(state.campaign,i);p.append(ItemArt.image({id:'relic-'+i,name:power.name,role:i,slot:'weapon'},72));const description=document.createElement('span');description.textContent=HEROES[i].name+' · '+power.name+' — '+(unlocked?'UNLOCKED · '+power.description+' · 3 focus, once per battle':power.hint);p.append(description);box.append(p);});}
function atRosterCamp(){const p=coordinates(state.campaign.location),c=MapRoutes.graphs[state.campaign.viewChapter]?.points.get('merchant')||camp();return state.phase==='world'&&!DungeonRules.active&&Math.hypot(p.x-c.x,p.y-c.y)<5;}
function equipmentUI(){if(ReviewGear.active){ReviewGear.book(state);return;}EquipmentLoot.render($('equipment-inventory'),state,atRosterCamp(),()=>{state.hp=state.hp.map((hp,i)=>Math.min(hp,maxHp(i)));save();world();mapOverlay(null,null,true);});Progression.render($('equipment-forge'),state,atRosterCamp(),()=>{state.hp=state.hp.map((hp,i)=>Math.min(hp,maxHp(i)));save();world();mapOverlay(null,null,true);});}
function questUI(){const levelBeforeQuest=state.level;QuestBoard.render($('camp-quest-board'),state,atRosterCamp(),message=>{if(message)log(message);save();world();mapOverlay(null,null,true);$('camp-quest-board').scrollIntoView?.({block:'start'});if(message){discoveryNotice('Quest board',message);if(!message.startsWith('Accepted:'))audio.rewardSequence?.(['quest-complete',...(state.level>levelBeforeQuest?['level-up']:[])]);}});QuestBoard.tracker($('pinned-quest'),state);}
function rosterUI(){questUI();equipmentUI();SkillPaths.render($('skill-paths'),state,atRosterCamp(),()=>{save();world();mapOverlay(null,null,true);$('skill-paths').scrollIntoView?.({block:'start'});});RosterSystem.render($('party-roster'),state,atRosterCamp(),()=>{save();world();mapOverlay(null,null,true);});}
function partyList(target){const box=$(target);box.replaceChildren();HEROES.forEach((h,i)=>{const div=document.createElement('div');div.className='party-card';const strong=document.createElement('strong');strong.textContent=h.name+' · '+h.role;const p=document.createElement('p');p.textContent=`${state.hp[i]} / ${maxHp(i)} HP · Weapon ${state.campaign.upgrades[i]?'upgraded':'standard'}`;div.append(strong,p);box.append(div);});}
function updateTravelOffer(p,visible){const link=JourneyGuide.target(state.campaign);if(link?.kind==='region-link')visible=visible.concat(link);
 travelOffer=visible.filter(n=>!n.autoLoot&&(['dungeon','dungeon-exit','region-link','forest-find'].includes(n.kind)||(ForestAdventure.active(state)&&n.kind==='merchant')||n.kind==='battle'&&!GamePlaytest.noFights())&&accessible(n)&&ForestWorld.stepClear(p,n,RegionGates.open(state.campaign.viewChapter,state.campaign.completed)?[]:[RegionGates.gate(state.campaign.viewChapter)])&&ExplorationLayout.distance(p,n)<=3.5).sort((a,b)=>ExplorationLayout.distance(p,a)-ExplorationLayout.distance(p,b))[0]||null;
 const button=$('crypt-interact');
 button.toggleAttribute('data-proximity',travelOffer?.kind==='forest-find');if(travelOffer){button.hidden=!!window.WorldDoors&&(['dungeon','dungeon-exit','region-link'].includes(travelOffer.kind)||WorldDoors.guardsPlace(travelOffer))||!!window.TrailStudy&&travelOffer.kind==='forest-find'&&MouseNavigation.path.length>0;button.textContent=(travelOffer.forestFind?(window.TrailStudy?.routeAction(travelOffer,state.campaign)||'Search '+travelOffer.name):travelOffer.kind==='merchant'?'Visit camp':travelOffer.kind==='region-link'?travelOffer.task:window.TrailStudy?.routeAction(travelOffer,state.campaign)||DungeonRules.trailAction(travelOffer,state.campaign))+' · E';}
 else if(RootboundExplore.offer){button.hidden=false;button.textContent='Search: '+RootboundExplore.offer.node.name+' · E';}else button.hidden=true;ForestAdventure.nearby(travelOffer);
}
function arriveRegion(to){const c=state.campaign;c.rewardVisitedRegions=Array.isArray(c.rewardVisitedRegions)?c.rewardVisitedRegions.filter(n=>Number.isInteger(n)&&n>=0&&n<JOURNEY_CHAPTERS.length):[c.viewChapter];const firstVisit=!c.rewardVisitedRegions.includes(to);if(firstVisit)c.rewardVisitedRegions.push(to);c.viewChapter=to;delete c.nextChapter;delete c.explorePosition;c.location='entry';DungeonRules.bind(c);ForestWorld.init();const entry=MapRoutes.graphs[to].points.get('entry');c.explorePosition={x:entry.x,y:entry.y,chapter:to};world();if(firstVisit)audio.rewardSequence?.(['area-unlocked']);}
function interactNearby(){
 if(state?.phase!=='world'||busy||mapVisitPending||JourneyGuide.traveling||JourneyGuide.ui?.dialog.open||$('map-dialog').open||$('mine-choice')?.open)return;
 const p=coordinates(state.campaign.location),n=travelOffer;
 if(n&&accessible(n)&&ForestWorld.stepClear(p,n,RegionGates.open(state.campaign.viewChapter,state.campaign.completed)?[]:[RegionGates.gate(state.campaign.viewChapter)])&&ExplorationLayout.distance(p,n)<=3.5){movementKeys.clear();MouseNavigation.clear();if(n.kind==='battle'||n.kind==='merchant'||n.forestFind){void discover(n);}else if(n.kind==='region-link'){void JourneyGuide.transition(n.purpose,()=>arriveRegion(n.to));}else{const label=n.kind==='dungeon'?JourneyGuide.purposes[n.id==='crypt-entrance'?'rootbound':n.id.replace(/-entrance$/,'')]:JourneyGuide.arc[state.campaign.viewChapter].purpose;void JourneyGuide.transition(label,()=>visitNode(n));}}
 else RootboundExplore.act();
}

function world(){if(state.campaign.emberWelcome&&window.TrailStudy){
 delete state.campaign.emberWelcome;TrailStudy.notify('Ember joined you! Your fox helps collect nearby treasure.')
 }ReviewGear.sync(state,maxHp);window.HeartExpansion?.world(state);mapViewportSize=null;lastWorldFrame=null;RosterSystem.apply(state);SkillPaths.ensure(state);DungeonRules.bind(state.campaign);ExploreRules.activeChapter=state.campaign.viewChapter;const current=coordinates(state.campaign.location),safe=RegionGates.safePosition(state.campaign.viewChapter,current,state.campaign.completed);if(safe!==current)state.campaign.explorePosition={x:safe.x,y:safe.y,chapter:state.campaign.viewChapter};busy=false;state.phase='world';show('world');$('world-stats').textContent=`Level ${state.level} · ${state.xp} XP · ${state.gold} gold`;$('open-skill-paths').textContent='Skills · '+SkillPaths.available(state,state.campaign.playerHero.role)+' points';const skillNotice=!ReviewGear.active&&SkillPaths.notification(state);if(skillNotice)discoveryNotice('Skill points earned',skillNotice);$('world-objective').textContent=FOREST_STORY.objectives[Math.min(stage(),encounters.length)]+(state.campaign.courierQuest==='accepted'?' Side quest: find Elowen’s courier in the Overgrown Ruins.':state.campaign.courierQuest==='recovered'?' Side quest: return the courier’s signet to Elowen at camp.':'');$('progress').textContent='CHAPTER '+(state.campaign.viewChapter+1)+' · '+chapter().name.toUpperCase();$('world-title').textContent='Chapter '+(state.campaign.viewChapter+1)+' · '+chapter().name+(ForestWorld.active(state.campaign.viewChapter)?' · Painted world':'');$('forest-map').style.backgroundImage=ForestWorld.active(state.campaign.viewChapter)?'none':'url("'+chapter().map+'")';$('forest-map').dataset.rendered=String(ForestWorld.active(state.campaign.viewChapter));$('world-style').hidden=true;$('chapter-picker').replaceChildren();JOURNEY_CHAPTERS.forEach((c,i)=>{const option=document.createElement('option');option.value=String(i);option.textContent='Chapter '+(i+1)+' · '+c.name;option.disabled=stage()<c.start;$('chapter-picker').append(option);});$('chapter-picker').value=String(state.campaign.viewChapter);placeParty();const map=$('map-nodes');map.replaceChildren();nodes.filter(n=>DungeonRules.visible(n)&&(n.global||n.chapter===state.campaign.viewChapter)).forEach(n=>{if(n.global)n=camp();const b=document.createElement('button'),done=state.campaign.completed.includes(n.id);b.className='map-node '+(done?'visited':accessible(n)?'open':'locked');b.style.left=n.x+'%';b.style.top=n.y+'%';b.textContent=(done?'✓ ':n.optional?'⚔ ':n.kind==='treasure'?'✦ ':n.kind==='loot'?'✧ ':'')+n.name;b.disabled=!accessible(n);b.dataset.node=n.id;b.dataset.loot=String(n.kind==='loot');b.onclick=()=>{if(b.hidden||busy||mapVisitPending||state.phase!=='world'||JourneyGuide.traveling)return;const route=MouseNavigation.route(state.campaign.viewChapter,coordinates(state.campaign.location),n,!RegionGates.open(state.campaign.viewChapter,state.campaign.completed));if(!route){$('explore-tip').textContent='No open route to '+n.name+'. Follow the current story objective.';return;}movementKeys.clear();window.TrailStudy?.direct(route,n);MouseNavigation.path=route;$('explore-tip').textContent='Approaching '+n.name+'.';};map.append(b);});partyList('world-party');rosterUI();lootPack();$('pack-summary').textContent=`${state.campaign.potions} healing potions · ${state.campaign.completed.includes('ruins')?'Hunter relic: +4 damage to all heroes':'Optional ruins hold a party relic'}`;$('camp-rest').disabled=state.campaign.campStage===stage()||state.hp.every((h,i)=>h===maxHp(i));$('map-potion').disabled=!state.campaign.potions||state.hp.every((h,i)=>h===maxHp(i));$('merchant-stock').hidden=true;$('moonwell-choices').hidden=true;talentsUI();$('travel').disabled=true;$('location-name').textContent='Explore the region';$('location-copy').textContent='Follow the path. Press E at a landmark to investigate or travel.';destination=null;const journal=$('quest-journal');journal.replaceChildren();[...state.campaign.journal,...state.treasure.map(t=>'Treasure: '+t)].forEach(t=>{const p=document.createElement('p');p.textContent=t;journal.append(p);});$('chapter-picker').disabled=false;$('world-style').disabled=false;DungeonRules.decorate(state.campaign);JourneyGuide.bind(state);$('world-objective').textContent=JourneyGuide.goalLine(state.campaign);ForestAdventure.world(state);save();startExploration();
 if(window.MillRoad)MillRoad.bind(OpenPaintedMaps.layout?.elderfall&&ForestAdventure.active(state)?state:null,save,walkingAmbush);
 window.GuildRoads?.resume(state);
}
let discoveryTimer=null,discoveryQueue=[],discoveryCurrent=null;
function positionDiscoveryNotice(){const notice=$('discovery-notice'),frame=lastWorldFrame;if(!notice||notice.hidden||!frame)return;const {width,size,camera,p}=frame;notice.style.left=Math.max(155,Math.min(width-155,p.x/100*size.width-camera.x))+'px';notice.style.top=Math.max(145,(window.WildwoodBoard?.projectY(p.x,p.y)??p.y)/100*size.height-camera.y-85)+'px';}
function clearDiscoveryNotices(){clearTimeout(discoveryTimer);discoveryTimer=null;discoveryQueue=[];discoveryCurrent=null;const notice=$('discovery-notice');if(notice)notice.hidden=true;}
function nextDiscoveryNotice(){if(!discoveryQueue.length){discoveryCurrent=null;const notice=$('discovery-notice');if(notice)notice.hidden=true;return;}const item=discoveryQueue.shift();discoveryCurrent=item;let notice=$('discovery-notice');if(!notice){notice=document.createElement('div');notice.id='discovery-notice';notice.setAttribute('role','status');notice.setAttribute('aria-live','polite');$('world').appendChild(notice);}notice.replaceChildren();notice.classList.toggle('loot-receipt',!!item.contents);
 if(item.contents){renderLootReceipt(notice,item);return;}
 const heading=document.createElement('strong');heading.textContent=item.title;const copy=document.createElement('span');copy.textContent=StoryPacing.arrival(item.message);const gear=EquipmentLoot.catalog.find(g=>item.message.includes(g.name)),site=LootRules.sites.find(s=>s.item===item.title);if(gear||site||/collected|salvage|recovered/i.test(item.title+' '+item.message)&&!/Press E|Search nearby/i.test(item.message)){const portrait=gear||{id:site?.id||item.title,name:site?.item||item.title,slot:Number.isInteger(site?.hero)?'weapon':undefined,role:site?.hero};notice.append(ItemArt.image(portrait,80));}notice.append(heading,copy);if(copy.textContent!==item.message){const details=document.createElement('details'),summary=document.createElement('summary'),full=document.createElement('p');summary.textContent='Details';full.textContent=item.message;details.append(summary,full);details.ontoggle=()=>{clearTimeout(discoveryTimer);if(!details.open)discoveryTimer=setTimeout(nextDiscoveryNotice,3500);};notice.append(details);}notice.hidden=false;positionDiscoveryNotice();const words=(item.title+' '+copy.textContent).split(/\s+/).length;discoveryTimer=setTimeout(nextDiscoveryNotice,Math.min(5000,Math.max(3000,words*160)));}
function renderLootReceipt(notice,item){
 const heading=document.createElement('strong');heading.textContent=item.title;
 const close=document.createElement('button');close.type='button';close.className='loot-close';
 close.textContent='×';close.setAttribute('aria-label','Dismiss loot');close.onclick=()=>{clearTimeout(discoveryTimer);nextDiscoveryNotice();};
 const list=document.createElement('ul');
 for(const entry of item.contents){
  const row=document.createElement('li'),name=document.createElement('span'),count=document.createElement('b');
  name.textContent=entry.name;count.textContent='×'+entry.quantity;
  row.append(ItemArt.image(entry,44),name,count);
  if(entry.detail){const detail=document.createElement('small');detail.textContent=entry.detail;row.append(detail);}
  if(entry.kept!==undefined&&entry.kept<entry.quantity){
   const limit=document.createElement('small');limit.textContent=entry.kept?'Added '+entry.kept+' · pack full':'Pack full';row.append(limit);
  }
  list.append(row);
 }
 const xp=document.createElement('small');xp.textContent='+'+item.xp+' XP';
 notice.append(heading,close,list);if(item.xp)notice.append(xp);notice.hidden=false;
 discoveryTimer=setTimeout(nextDiscoveryNotice,window.TrailStudy&&!reviewMode?.checked?4200:9000);
}
function showCollectedLoot(title,contents,xp){
 $('explore-tip').textContent='Opened '+title+'.';
 const item={title,contents,xp};
 if(discoveryCurrent?.contents)discoveryQueue.push(item);
 else{
  clearTimeout(discoveryTimer);
  if(discoveryCurrent)discoveryQueue.unshift(discoveryCurrent);
  discoveryQueue.unshift(item);nextDiscoveryNotice();
 }
 const c=state.campaign;
 $('world-stats').textContent='Level '+state.level+' · '+state.xp+' XP · '+state.gold+' gold';
 $('pack-summary').textContent=c.potions+' healing potions · '+c.runes+' forge runes';
 $('map-potion').disabled=!c.potions||state.hp.every((hp,i)=>hp===maxHp(i));
 lootPack();partyList('world-party');talentsUI();ForestAdventure.world(state);
}
function discoveryNotice(title,message){if(discoveryCurrent?.title===title&&discoveryCurrent?.message===message||discoveryQueue.some(n=>n.title===title&&n.message===message))return;discoveryQueue.push({title,message});if(!discoveryCurrent)nextDiscoveryNotice();}
function mapOverlay(title,message,partyOnly=false){if(title&&message&&!partyOnly){discoveryNotice(title,message);return;}$('map-location-panel').hidden=partyOnly;if(title)$('location-name').textContent=title;if(message){$('location-copy').textContent='';$('world-message').textContent=message;}$('map-travel-status').textContent='';if(!$('map-dialog').open)$('map-dialog').showModal();$('close-map-dialog').focus();}
$('close-map-dialog').onclick=()=>$('map-dialog').close();
for(const [button,target]of [['camp-go-party','world-party'],['camp-go-roster','party-roster'],['camp-go-equipment','equipment-inventory'],['camp-go-forge','equipment-forge'],['camp-go-quests','camp-quest-board']])$(button).onclick=()=>$(target).scrollIntoView?.({block:'start'});
$('open-quest-board').onclick=()=>{if(!busy&&state?.phase==='world'){questUI();mapOverlay(null,null,true);$('camp-quest-board').scrollIntoView?.({block:'start'});}};$('pinned-quest').onclick=()=>$('open-quest-board').click();
$('crypt-interact').onclick=()=>interactNearby();document.addEventListener('keydown',event=>{if(event.key?.toLowerCase()==='e'&&$('game').dataset.scene==='world'&&!event.target?.closest?.('input,select,textarea,dialog')){event.preventDefault();interactNearby();}});
$('world-changes').onclick=()=>{if(!busy&&state?.phase==='world')WorldConsequences.report(state,{world,save,notice:discoveryNotice,log});};
$('open-map-party').onclick=()=>{if(!busy){rosterUI();mapOverlay(null,null,true);}};
let mapVisitPending=false;async function visitNode(n){if(GamePlaytest.noFights()&&n.kind==='battle'){discoveryNotice('Map inspection','Fights are paused. Use Teacher Playtest to test a specific battle.');return;}if(mapVisitPending||busy||state?.phase!=='world'||!accessible(n))return;if(DungeonRules.handles(n)){DungeonRules.interact(state,n,{world,save,loot:showCollectedLoot,notice:discoveryNotice,log,reward:names=>audio.rewardSequence?.(names)});lastDiscovery=n.kind==='dungeon'?n.id:n.id==='crypt-exit'?'crypt-entrance':n.id;return;}mapVisitPending=true;try{await selectNode(n);if(n.kind==='shrine'){if(state.campaign.location!==n.id){busy=true;await moveParty(n);state.campaign.location=n.id;busy=false;placeParty();save();}mapOverlay();return;}if(n.kind!=='merchant')await travel();}finally{mapVisitPending=false;}}
function mapPoint(event){
 const r=$('forest-map').getBoundingClientRect();
 const x=(event.clientX-r.left)*100/r.width,y=(event.clientY-r.top)*100/r.height;
 return window.WildwoodBoard?.unproject(x,y)||{x,y}
}
$('forest-map').addEventListener('pointermove',event=>{
 if(!window.WorldDoors||event.pointerType==='touch'||state?.phase!=='world')return;
 const node=WorldDoors.hover(mapPoint(event),lastWorldFrame);
 const map=$('forest-map');
 map.style.cursor=node?'pointer':'';
 const label=node?.name||'';
 if(map.title!==label)map.title=label
});
$('forest-map').onclick=event=>{if(busy||state?.phase!=='world'||$('map-dialog').open||event.target?.closest?.('button'))return;const floorPoint=mapPoint(event),goal=window.WorldDoors?.pick(floorPoint,lastWorldFrame)||floorPoint;if(goal.id&&visitAtFeet(goal))return;const route=MouseNavigation.route(state.campaign.viewChapter,coordinates(state.campaign.location),goal,!RegionGates.open(state.campaign.viewChapter,state.campaign.completed));if(!route){$('explore-tip').textContent=MouseNavigation.lastResult?.reason||'Click an open path. The sealed boss passage must be cleared first.';return;}window.TrailStudy?.direct?.(route,goal);MouseNavigation.path=route;const end=route[route.length-1]||goal;$('mouse-destination').style.left=end.x+'%';$('mouse-destination').style.top=(window.WildwoodBoard?.projectY(end.x,end.y)??end.y)+'%';$('mouse-destination').hidden=false;$('explore-tip').textContent=MouseNavigation.lastResult?.snapped?'Walking to nearby safe ground. WASD or arrows take over at any time.':'Walking along the path · WASD or arrows take over at any time.';};
async function selectNode(n){if(busy)return;if(n.global)n=camp();destination=n;$('location-name').textContent=n.name;$('location-copy').textContent=n.description;$('world-message').textContent='';$('merchant-stock').hidden=n.kind!=='merchant';$('moonwell-choices').hidden=n.kind!=='shrine';$('travel').disabled=['merchant','shrine'].includes(n.kind);$('travel').textContent=n.kind==='battle'?'Face the enemy →':'Explore this path →';if(n.kind==='merchant'){if(state.campaign.location!==n.id){busy=true;await moveParty(n);state.campaign.location=n.id;busy=false;}placeParty();save();shop();mapOverlay();}}
function shop(){const box=$('merchant-stock');box.replaceChildren();const greeting=document.createElement('p');greeting.textContent='Elowen, the wayfarer: “My courier vanished near the old ruins. Bring back his signet and I will help your journey.”';if(ForestAdventure.active(state))greeting.textContent='Elowen: Rest, equip your rewards and prepare for the Guardian. The cleared trail will bring you straight back.';box.append(greeting);const quest=document.createElement('button');quest.textContent=state.campaign.courierQuest==='recovered'?'Return courier’s signet · 30 gold + potion':state.campaign.courierQuest==='accepted'?'Courier quest accepted · search the ruins':state.campaign.courierQuest==='complete'?'Courier rescued · reward collected':'Accept Elowen’s courier quest';quest.disabled=['accepted','complete'].includes(state.campaign.courierQuest);quest.onclick=()=>{if(busy)return;const finishingCourier=state.campaign.courierQuest==='recovered';if(state.campaign.courierQuest==='recovered'){state.campaign.courierQuest='complete';state.gold+=30;state.campaign.potions=Math.min(99,state.campaign.potions+1);state.treasure.push('Elowen’s gratitude');log('Returned the courier’s signet: earned 30 gold and a potion.');}else if(state.campaign.courierQuest===null){state.campaign.courierQuest=state.campaign.completed.includes('ruins')?'recovered':'accepted';log('Accepted Elowen’s missing courier quest.');}world();selectNode(nodes.find(n=>n.id==='merchant'));if(finishingCourier)audio.rewardSequence?.(['quest-complete']);};if(!ForestAdventure.active(state))box.append(quest);HEROES.forEach((h,i)=>{const b=document.createElement('button');b.textContent=`${h.name}: original weapon temper · +5 damage · 40 gold`;if(ReviewGear.active)b.hidden=true;b.disabled=!!state.campaign.upgrades[i]||state.gold<40;b.onclick=()=>{if(state.gold<40||state.campaign.upgrades[i])return;state.gold-=40;state.campaign.upgrades[i]=1;log(h.name+' upgraded their weapon.');audio.play('chime');world();selectNode(nodes.find(n=>n.id==='merchant'));};box.append(b);});const potion=document.createElement('button');potion.textContent='Healing potion · 15 gold';potion.disabled=state.gold<15||state.campaign.potions>=99;potion.onclick=()=>{if(state.gold<15||state.campaign.potions>=99)return;state.gold-=15;state.campaign.potions++;world();selectNode(nodes.find(n=>n.id==='merchant'));};box.append(potion);const ward=document.createElement('button');ward.textContent='Party travel armor · 60 gold · reduce incoming damage 10%';ward.disabled=!!state.campaign.ward||state.gold<60;ward.onclick=()=>{if(busy||state.campaign.ward||state.gold<60)return;state.gold-=60;state.campaign.ward=1;log('Equipped travel armor for the entire party.');world();selectNode(nodes.find(n=>n.id==='merchant'));};box.append(ward);}
async function travel(){if(state?.phase!=='world'||busy||!destination||['merchant','shrine'].includes(destination.kind)||!accessible(destination))return;const n=destination;busy=true;$('travel').disabled=true;const distance=await moveParty(n);state.campaign.roadTrips=(state.campaign.roadTrips||0)+1;if(!state.campaign.resumeRoad&&RoadRules.shouldAmbush(distance,state.campaign,Math.random())){state.campaign.pendingJourney={to:n.id,from:state.campaign.location,chapter:state.campaign.viewChapter};state.campaign.roadTrips=0;const ambush=nodes.find(x=>x.id==='road'+state.campaign.viewChapter);state.encounter=ambush.encounter;state.campaign.battleNode=ambush.id;state.enemyHp=encounter().hp;state.phase='arrival';state.actor=state.hp.findIndex(h=>h>0);if(state.actor<0){state.hp=HEROES.map((_,i)=>maxHp(i));state.actor=0;}state.campaign.focus=state.campaign.talents.insight;resetEncounter(state.campaign);busy=false;save();await arrival(true);return;}delete state.campaign.resumeRoad;delete state.campaign.pendingJourney;busy=false;state.campaign.location=n.id;if(n.kind==='battle'){state.encounter=n.encounter;state.campaign.battleNode=n.id;state.enemyHp=encounter().hp;state.phase='arrival';state.actor=state.hp.findIndex(h=>h>0);if(state.actor<0){state.hp=HEROES.map((_,i)=>maxHp(i));state.actor=0;}state.campaign.focus=state.campaign.talents.insight;resetEncounter(state.campaign);save();await arrival(true);return;}if(n.kind==='loot'){const levelBeforeLoot=state.level,reward=LootRules.collect(state,n.id);if(reward){log('Discovered '+reward.title+': '+reward.message);save();revealDiscoveries();partyList('world-party');lootPack();talentsUI();$('world-stats').textContent='Level '+state.level+' · '+state.xp+' XP · '+state.gold+' gold';$('pack-summary').textContent=state.campaign.potions+' potions · '+state.campaign.runes+' forge runes · '+LootRules.count(state.campaign)+' discoveries';$('map-potion').disabled=!state.campaign.potions||state.hp.every((hp,i)=>hp===maxHp(i));$('camp-rest').disabled=state.campaign.campStage===stage()||state.hp.every((hp,i)=>hp===maxHp(i));audio.rewardSequence?.([Number.isInteger(LootRules.sites.find(site=>site.id===n.id)?.hero)?'rare-item':/cache/.test(n.id)?'chest-open':'chime',...(state.level>levelBeforeLoot?['level-up']:[])]);discoveryNotice(reward.title,reward.message);}return;}const previousPotions=state.campaign.potions;if(n.kind==='treasure'){audio.cue('chest-open');state.campaign.potions=Math.min(99,state.campaign.potions+2);state.gold+=15;state.treasure.push('Wayfarer supply cache');log('Found two healing potions and 15 gold.');}else if(n.kind==='spring'){state.hp=state.hp.map((hp,i)=>Math.min(maxHp(i),hp+Math.ceil(maxHp(i)*.5)));state.treasure.push(n.name+' blessing');log('Restored the party at '+n.name+'.');audio.play('heal');}else if(n.kind==='shrine'){state.hp=HEROES.map((_,i)=>maxHp(i));state.treasure.push('Moonwell blessing');state.campaign.potions=Math.min(99,state.campaign.potions+1);log('The Moonwell restored every hero and gifted a potion.');audio.play('heal');}state.campaign.completed.push(n.id);if(directDiscovery){save();revealDiscoveries();partyList('world-party');$('world-stats').textContent='Level '+state.level+' · '+state.xp+' XP · '+state.gold+' gold';$('pack-summary').textContent=state.campaign.potions+' healing potions';$('map-potion').disabled=!state.campaign.potions||state.hp.every((hp,i)=>hp===maxHp(i));$('camp-rest').disabled=state.campaign.campStage===stage()||state.hp.every((hp,i)=>hp===maxHp(i));}else world();mapOverlay(n.name,n.kind==='treasure'?'Supply cache collected! +'+(state.campaign.potions-previousPotions)+' healing potions · +15 gold. Added to your pack.':'The spring restored up to half of each hero’s maximum HP. Party health updated.');}
function rest(){if(busy||DungeonRules.active)return;if(state.campaign.campStage===stage())return;state.hp=HEROES.map((_,i)=>maxHp(i));state.campaign.campStage=stage();log('Rested at camp before '+encounters[Math.min(stage(),encounters.length-1)].name+'.');audio.play('heal');world();mapOverlay('Rest complete','Party fully restored. Camp becomes available again after the next main victory.');}
function potion(){if(busy||!state.campaign.potions||state.hp.every((h,i)=>h===maxHp(i)))return;let target=healingTarget();if(state.hp[target]===maxHp(target)){$('feedback').textContent='That ally is already at full health. Choose another healing target.';return;}state.hp[target]=Math.min(maxHp(target),state.hp[target]+Math.ceil(maxHp(target)*(window.HeartLegends?.count(state.campaign)>=9 ? .75 : .6)));state.campaign.potions--;log('Used a healing potion on '+HEROES[target].name+'.');audio.play('heal');save();if(state.phase==='world'){world();mapOverlay('Healing potion used',HEROES[target].name+' recovered HP. Updated health is shown below.');}else{update();$('feedback').textContent=HEROES[target].name+' recovered HP. Choose an answer to continue.';}}
function enemySvg(){return '';}
function resetEncounter(c){
 c.battlePerfects=0;c.stagger=0;c.streak=0;c.shield=0;c.acted=[];
 delete c.heartFight;delete c.heroChain;delete c.enemyOpening;delete c.powerStrike;
 PartyRoles.reset(c)
}
function battle(artAttempted=false){
 if(window.BattleArt&&!artAttempted&&!BattleArt.ready()){
  const current=state;busy=true;
  // A cold resume or retry can be the first request for the combat sheets.
  // Retire the old controls immediately, while optional art loads or falls back.
  $('begin-encounter').disabled=true;
  if($('game').dataset.scene!=='arrival'){
   show('arrival');
   $('arrival-chapter').textContent='GET READY';
   $('arrival-title').textContent=encounter().enemy;
   $('arrival-speaker').hidden=true;
   $('arrival-danger').textContent='';
   $('arrival-narration').textContent='Getting your party ready…';
   $('arrival-scene').hidden=true
  }
  BattleArt.prepare().then(()=>{
   $('arrival-scene').hidden=false;
   if(current===state&&current.phase==='battle'){busy=false;battle(true)}
  });
  return
 }
 RosterSystem.apply(state);ForestAdventure.prepareBattle(state);if(window.EquipmentAppearance?.supported()&&!EquipmentAppearance.readyFor(state)){show('arrival');busy=true;$('begin-encounter').disabled=true;$('arrival-title').textContent='Preparing equipped gear';$('arrival-narration').textContent='Preparing the party’s selected weapons and armor…';void EquipmentAppearance.prepare(state).then(()=>{busy=false;if(state.phase==='battle')battle();}).catch(error=>{busy=false;$('begin-encounter').disabled=false;$('begin-encounter').textContent='Retry equipment artwork';window.GameDiagnostics?.report(error);});return;}DungeonRules.bind(state.campaign);state.campaign.viewChapter=nodes.find(n=>n.id===state.campaign.battleNode)?.chapter??Math.floor(state.encounter/4);battleEpoch++;busy=false;show('battle');$('battle-chapter').textContent='CHAPTER '+(Math.floor(state.encounter/4)+1);$('progress').textContent='CHAPTER '+(Math.floor(state.encounter/4)+1)+' · '+JOURNEY_CHAPTERS[Math.floor(state.encounter/4)].name.toUpperCase();JourneyArt.scene($('arena'),state.campaign.battleNode);$('arena').setAttribute('aria-label',encounter().name+' battle scene');if(KEY==='web-wizardry-visual-trial-v1'&&state.encounter===0)VisualTrial.start($('arena'));renderers.forEach(r=>r.destroy());$('heroes').innerHTML=HEROES.map((h,i)=>`<div class="hero hero-${i}" id="hero-${i}" style="--hero:${h.color}"></div>`).join('');renderers=HEROES.map((h,i)=>new CharacterRenderer($('hero-'+i),window.PaintedSwordPreview?.configFor(h,i,state)||h));HEROES.forEach((h,i)=>{const el=$('hero-'+i);el.setAttribute('role','button');el.setAttribute('tabindex','0');el.setAttribute('aria-label',h.name+' · open actions');if(state.champions&&state.actor!==i){el.inert=true;el.setAttribute('aria-hidden','true')}el.onclick=()=>openHeroMenu(i);el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openHeroMenu(i);}};});enemyRenderer?.destroy();const enemyConfig=EnemyRoster.resolve(state.encounter,state.campaign.battleNode);$('enemy-art').dataset.enemy=enemyConfig.key;enemyRenderer=new CharacterRenderer($('enemy-art'),enemyConfig);window.HeartBattle?.enter(state,renderers,enemyRenderer,encounter().hp,audio);const tale=FOREST_STORY.areas[state.campaign.battleNode];$('battle-narration').textContent=tale.arrival+' '+tale.danger;update();if(state.pendingEscape){void fleeBattle(true);return;}if(state.pendingEnemy){busy=true;$('question').textContent='The enemy is preparing its next strike.';window.MathModels?.show(null,$('question'));$('answers').replaceChildren();$('next-question').hidden=true;enemyTurn().then(done=>{if(!done)return;if(state.phase!=='battle')result();else{busy=false;update();ask();}});}else ask();}
function profile(view=state){return TacticalRules.profile(view.encounter,view.campaign.battleNode,view.enemyHp,encounter().hp);}
function baseIntent(view=state){
 const {hp,campaign:c,turn,enemyHp}=view,e=encounter();
 const alive=hp.map((h,i)=>h>0?i:-1).filter(i=>i>=0);
 const target=c.roleTaunt&&hp[1]>0?1:alive[(turn-1)%alive.length];
 const large=!BossRules.active(view)&&view.encounter%4===3;
 const charged=large&&turn%3===0,wounded=enemyHp<=e.hp/2;
 const power=e.damage*(charged?1.4:1)*(large&&wounded?1.15:1);
 const shield=(c.shield?.5:1)*(c.roleChill?.8:1)*(c.roleAegis?.7:1)*(c.ward?.9:1)*
   (c.completed.includes('vault')?.9:1)*(view.encounter===3&&c.moonwellChoice==='spirit'?.85:1);
 const name=c.stagger===3?'Staggered · attack interrupted':charged?'Thorn eruption':view.encounter===3&&wounded?'Enraged strike':'Strike';
 return {target,damage:c.stagger===3?0:Math.round(power*shield),name};
}
function intent(announced=null){
 // Keep the shown stance and target through this answer. Stagger, a new
 // taunt, weakness damage and protective skills still take effect immediately.
 const stance=announced?{...state,enemyHp:announced.enemyHp,hp:announced.hp}:state;
 const plan=BossRules.plan(stance,encounter(),baseIntent(stance));
 const config=EnemyRoster.resolve(state.encounter,state.campaign.battleNode);
 let named=plan;
 if(!plan.boss&&config.attackNames){
  const alternate=state.turn%2===0;
  named={...plan,name:config.attackNames[alternate?1:0],effect:config.attackEffects[alternate?1:0],attackVariant:alternate}
 }
 const weakness=profile(stance);
 const original=EnemyBehavior.plan(stance,encounter(),named,config,weakness,maxHp);
 const planned=window.HeartBattle?.enabled(state)&&window.HeartTactics?
   HeartTactics.plan(stance,encounter(),named,original,weakness,maxHp,config.key):original;
 if(window.VaultDefense?.keeper()&&state.turn%4===3&&!planned.boss){
  const thrust={...planned,name:'Thornblade thrust',vaultThrust:true};
  if(planned.behavior)thrust.behavior={...planned.behavior,actions:['parry'],tell:'Draws the blade back for a straight thrust'};
  return thrust;
 }
 return planned;}
function enemyPattern(plan){return plan.vaultThrust?{actions:['parry'],duration:1900,name:plan.name}:EnemyBehavior.pattern(plan);}
function update(preservePose=false){const e=encounter();window.HeartExpansion?.hud(state,e.hp);$('encounter-name').textContent=e.name;$('enemy-name').textContent=e.enemy;$('enemy-hp').textContent=`${Math.max(0,state.enemyHp)} / ${e.hp} HP`;$('enemy-bar').style.width=Math.max(0,state.enemyHp)/e.hp*100+'%';$('wallet').textContent=`Level ${state.level} · ${state.xp} XP · ${state.gold} gold`;$('trail').textContent='Chapter '+(Math.floor(state.encounter/4)+1)+' · Journey '+Math.min(stage()+1,encounters.length)+' of '+encounters.length+' · '+(nodes.find(n=>n.id===state.campaign.battleNode)?.optional?'Side encounter':JOURNEY_CHAPTERS[Math.floor(state.encounter/4)].name);$('party').innerHTML=HEROES.map((h,i)=>`<button type="button" class="party-card ${i===state.actor?'active':''}"><strong>${h.name}<small>${h.role}</small></strong><div class="bar"><i style="width:${state.hp[i]/maxHp(i)*100}%;background:${h.color}"></i></div><span>${state.hp[i]} / ${maxHp(i)} HP ${state.hp[i]===0?'· Fallen':''}</span></button>`).join('');[...$('party').children].forEach((card,i)=>card.onclick=()=>openHeroMenu(i));if(!preservePose){renderers.forEach((r,i)=>r.setState(state.hp[i]>0?'idle':'defeat'));if(enemyRenderer&&state.enemyHp>0&&!state.pendingEnemy)enemyRenderer.setState('idle');}tacticalUI();const next=intent();$('combat-intent').textContent=`Enemy turn: ${e.enemy} uses ${next.name} on ${HEROES[next.target]?.name||'the party'} · ${DefenseRules.damage(next.damage,true)} damage before blocking${window.HeartBattle?.enabled(state)?'':'; a wrong answer raises it to '+DefenseRules.damage(next.damage,false)}.`;const upcoming=enemyPattern(state.pendingEnemy||next)||(next.boss?BossRules.pattern(next):DefenseRules.pattern(state.encounter,state.turn,next.effect||encounter().effect||'claw',state.campaign.battleNode));$('combat-intent').textContent+=window.HeartBattle?.enabled(state)?(next.damage?' Hold Space to block, Shift to dodge or E to parry.':''):' · '+upcoming.name+': '+upcoming.actions.map(DefenseRules.label).join(' · ');$('enemy-warning').textContent=state.pendingEnemy?`Incoming: ${e.enemy} · ${state.pendingEnemy.name} on ${HEROES[state.pendingEnemy.target].name} · ${state.pendingEnemy.damage} damage before blocking`:$('combat-intent').textContent;if(['victory','complete'].includes(state.phase))$('enemy-warning').textContent='Opponent defeated · the road opens';$('focus-status').textContent=`Focus ${state.campaign.focus}/3${state.campaign.powerStrike?' · POWER STRIKE READY · next hit 2.5×':''} · Defense chain ${state.campaign.defenseChain||0}/3 · ${skills[state.actor]}${state.campaign.shield?' · Shield ready':''} · ${state.campaign.streak} correct in a row`;$('combat-action').children[1].disabled=state.campaign.focus<2;$('combat-action').querySelector?.('option[value=relic]')?.toggleAttribute?.('disabled',!LootRules.canUse(state.campaign,state.actor));$('combat-action').querySelector?.('option[value=special]')?.toggleAttribute?.('disabled',state.campaign.focus<2);$('combat-action').querySelector?.('option[value=team]')?.toggleAttribute?.('disabled',state.campaign.focus<2);if(state.campaign.focus<2&&['skill','special','team'].includes($('combat-action').value))$('combat-action').value='attack';$('battle-potion').disabled=busy||!state.campaign.potions||state.hp.every((h,i)=>h===maxHp(i));$('battle-potion').textContent=`Healing potion (${state.campaign.potions})`;heroPlan();$('combat-readiness').textContent+=' '+PartyRoles.status(state.campaign);BossRules.present(state,e,next);EnemyBehavior.present(state,state.pendingEnemy||next);EncounterObjectives.present(state);window.BattleHud?.sync();ForestAdventure.presentChallenge(state,state.pendingEnemy||next);window.HeartBattle?.sync(state,state.pendingEnemy||next,upcoming); }
function ask(){cancelReview();if($('question-panel')._explanation){$('question-panel')._explanation.hidden=true;$('question-panel')._explanation.open=false;}battleQuestion(true);const learning=learningSession();const deckIndex=state.lesson||state.champions?state.qIndex:Math.max(0,state.qIndex-(state.extraPractice||0));const cycle=Math.floor(deckIndex/bank().length);if(state.practiceCycle!==cycle){if(cycle>0){const previous=state.order.at(-1);state.order=shuffled();if(state.champions&&state.order.length>1&&state.order[0]===previous)state.order.push(state.order.shift())}state.practiceCycle=cycle;state.practice=null;}const sourceIndex=state.order[deckIndex%bank().length];
 const retry=window.TrailStudy&&!state.lesson&&!state.champions&&state.studyRetry?.[0];
 if(retry&&retry.due<=state.qIndex&&PracticeQuestions.valid(retry.question)){
  question=retry.question;state.practice={index:state.qIndex,source:sourceIndex,question,retry:true};save();
 }else if(state.practice?.index===state.qIndex&&state.practice.source===sourceIndex&&PracticeQuestions.valid(state.practice.question))question=state.practice.question;else{question=learning?ForestLearning.next(learning,state.lesson,state.qIndex,sourceIndex):PracticeQuestions.next(bank()[sourceIndex],cycle,state.recentPractice||[]);state.practice={index:state.qIndex,source:sourceIndex,question};state.recentPractice=[...(state.recentPractice||[]),question.text].slice(-30);save();}$('school').textContent=learning&&(cycle||state.lesson.independentStudy)?
 (state.lesson.independentStudy?'Study':learning.legacy?'Assignment complete':'Assigned '+learning.right+'/'+bank().length)+' · '+(question.variation==='generated'?'Fresh practice':'Review') :
 question.topic+' · '+(state.lesson?state.lesson.name:'KNOWLEDGE CHECK');$('turn').textContent='Turn '+state.turn+' · '+HEROES[state.actor].name ;$('question').textContent=question.text;window.MathModels?.show(question,$('question'));$('answers').replaceChildren();question.answers.forEach((a,i)=>{const b=document.createElement('button');b.textContent=String.fromCharCode(65+i)+'  '+(question.topic==='Math'?MathModels.notation(a):a);b.setAttribute('aria-keyshortcuts',String(i+1));b.dataset.key=i+1;b.onclick=()=>answer(i);$('answers').append(b);});$('feedback').textContent='';$('next-question').hidden=true;$('combat-action').disabled=false;closeHeroMenu();$('combat-action').value='attack';heroPlan();if(state.champions||(window.TrailStudy?!TrailStudy.quick():!state.lesson))openHeroMenu(state.actor);else battleQuestion(true);}
async function effect(type,from,to,onImpact=null,defenseMotion=null){const movementAnimations=[];try{const box=$('arena').getBoundingClientRect(),a=from.getBoundingClientRect(),b=to.getBoundingClientRect(),x=a.left+a.width/2-box.left,y=a.top+a.height/2-box.top,tx=b.left+b.width/2-box.left,ty=b.top+b.height/2-box.top,reduced=MotionPreference.reduced();
defenseMotion?.prepare();const attacker=renderers.find(r=>r.el===from)||(enemyRenderer?.el===from?enemyRenderer:null),playerAttack=renderers.some(r=>r.el===from),melee=['slash','hammer','claw'].includes(type),approach=tx>x?Math.max(0,tx-x-70):Math.min(0,tx-x+70);if(reduced)attacker?.setState('attack',true);if(melee&&!reduced){attacker?.setState('walk');const advance=from.animate([{transform:'translateX(0)'},{transform:`translateX(${approach}px)`}],{duration:220,fill:'forwards',easing:'ease-out'});movementAnimations.push(advance);await advance.finished;attacker?.setState('attack');if((attacker?.config.states.attack.frames.length||0)>1)await new Promise(resolve=>setTimeout(resolve,attacker.config.states.attack.releaseFrame!==undefined?attacker.config.states.attack.releaseFrame*1000/attacker.config.states.attack.fps:180));}else if(attacker&&!reduced){attacker.setState('attack');const clip=attacker.config.states.attack;if(clip.releaseFrame!==undefined)await new Promise(resolve=>setTimeout(resolve,clip.releaseFrame*1000/clip.fps));}
audio.launch(type,playerAttack?-.25:.25);const p=document.createElement('div');p.className='effect '+(type==='claw'?'slash':type);p.style.left=x+'px';p.style.top=y+'px';p.textContent=type==='hammer'?'✦':'';if(type==='enemy-spell'){const key=enemyRenderer?.config.key,color=key==='storm-drake'?'#7bd8ff':key==='forest-guardian'?'#9ce779':'#bc83f0';p.style.width='28px';p.style.height='28px';p.style.borderRadius='50%';p.style.background='radial-gradient(circle,#fff5e4 5%,'+color+' 45%,#302747 80%)';p.style.boxShadow='0 0 20px '+color;}
if(type==='arrow')p.innerHTML='<svg viewBox="0 0 100 20"><path d="M5 10H88M73 2L95 10L73 18M4 3L18 10L4 17" fill="none" stroke="#f1dec1" stroke-width="3"/></svg>';
if(type==='slash'||type==='claw')p.innerHTML='<svg viewBox="0 0 100 100"><path d="M10 85Q70 60 90 10Q77 80 10 85Z" fill="#fff0b4"/></svg>';
$('effects').append(p);if(melee){audio.impact(type,playerAttack?.25:-.25);await onImpact?.();}await p.animate([{transform:melee?`translate(${tx-x}px,${ty-y}px) scale(.3)`:'translate(0,0) scale(.6)',opacity:1},{transform:`translate(${tx-x}px,${ty-y}px) scale(1.4)`,opacity:1}],{duration:reduced?80:melee?200:480,easing:'ease-in'}).finished;p.remove();if(!melee){audio.impact(type,playerAttack?.25:-.25);await onImpact?.();}await VisualTrial.burst(to,playerAttack?type:'guard');const hit=document.createElement('div');hit.className='impact';hit.style.left=tx+'px';hit.style.top=ty+'px';$('effects').append(hit);await hit.animate([{transform:'translate(-50%,-50%) scale(.2)',opacity:1},{transform:'translate(-50%,-50%) scale(2)',opacity:0}],{duration:reduced?80:200}).finished;hit.remove();if(!reduced)await to.animate([{filter:'brightness(2)'},{filter:'brightness(1)'}],{duration:180}).finished;if(melee&&!reduced){attacker?.setState('walk');const retreat=from.animate([{transform:`translateX(${approach}px)`},{transform:'translateX(0)'}],{duration:230,fill:'forwards'});movementAnimations.push(retreat);await retreat.finished;attacker?.setState('idle');}}finally{for(const animation of movementAnimations)animation.cancel();const actor=renderers.find(r=>r.el===from)||(enemyRenderer?.el===from?enemyRenderer:null);if(actor&&['attack','walk'].includes(actor.state))actor.setState('idle');}}
async function fleeBattle(resuming=false){
 if(!state||state.phase!=='battle'||busy||reviewPending||state.pendingEnemy)return;
 const snapshot=state,epoch=battleEpoch,stillHere=()=>state===snapshot&&battleEpoch===epoch&&$('game').dataset.scene==='battle';
 const pending=state.pendingEscape||(state.pendingEscape={version:1,target:state.actor,damage:Math.min(250,Math.max(1,Math.ceil(encounter().damage*.25)))});save();
 closeHeroMenu();battleQuestion(false);busy=true;heroPlan();$('enemy-warning').textContent='ESCAPE · Dodge when the enemy cue flashes. A miss costs '+pending.damage+' HP.';enemyRenderer?.setState('windup',true);placeEnemyDefenseCue();
 const escape=await blockController.begin({mode:$('defense-mode').value,duration:2000,sequence:['dodge'],enemy:'Escape past '+encounter().enemy,target:HEROES[pending.target].name,onBeat:r=>showHeroDefenseFeedback(pending.target,r)});
 if(escape.cancelled||!stillHere())return;blockController.dismiss();$('attack-cue').hidden=true;
 if(EscapeRules.success(escape)){
  const position=EscapeRules.point(state),fullHp=encounter().hp,motions=[];renderers.forEach(r=>{r.setState('walk');if(!MotionPreference.reduced()&&r.el.animate)motions.push(r.el.animate([{transform:'translateX(0)',opacity:1},{transform:'translateX(-180px)',opacity:0}],{duration:500,fill:'forwards',easing:'ease-in'}));});
  await Promise.allSettled(motions.map(m=>m.finished));motions.forEach(m=>m.cancel?.());if(!stillHere())return;const name=encounter().enemy;EscapeRules.retire(state,position,fullHp);patrolCooldown=15;lastDiscovery=state.campaign.battleNode;log('Escaped '+name+'. Earned loot and XP kept; unfinished enemy reset.');save();world();discoveryNotice('Escaped safely','Loot and XP kept. The enemy resets. You have 15 seconds to move away or prepare.');return;
 }
 delete state.pendingEscape;await effect('claw',$('enemy-art'),$('hero-'+pending.target),()=>{if(!stillHere())return;const loss=Math.min(state.hp[pending.target],pending.damage);state.hp[pending.target]=Math.max(0,state.hp[pending.target]-pending.damage);audio.damage?.(loss,maxHp(pending.target));showHeroDefenseFeedback(pending.target,{grade:'miss',label:'Escape blocked'},loss);});if(!stillHere())return;
 state.turn++;state.campaign.streak=0;state.campaign.defenseChain=0;enemyRenderer?.setState('idle');if(state.hp.every(hp=>hp===0)){state.phase='defeat';save();result();return;}
 resolveObjectiveRound();if(state.phase!=='battle'){save();result();return;}const next=TacticalRules.nextActor(state.actor,state.hp,[...state.campaign.acted,state.actor]);state.actor=next.actor;state.campaign.acted=next.acted;busy=false;save();update();ask();$('hero-menu-note').textContent='Escape blocked · '+HEROES[pending.target].name+' lost '+pending.damage+' HP. Choose an action or try fleeing again.';
}

function resolveObjectiveRound(){if(state.phase!=='battle')return;const ending=EncounterObjectives.afterRound(state);if(ending==='victory')win();else if(ending==='defeat')state.phase='defeat';}
// Practice can also open directly while reading. Restore that same question on exit.
document.addEventListener('practice-enter',()=>{
 if(!busy&&!reviewPending&&state?.phase==='battle'&&!$('question-panel').hidden&&$('hero-command-menu').hidden)openHeroMenu(state.actor)
});
document.addEventListener('practice-return',()=>{
 if(state?.phase!=='battle'||reviewPending)return;
 closeHeroMenu(false);battleQuestion(true)
});
document.addEventListener('vault-practice',async event=>{
 if(!window.VaultDefense?.active()||busy||blockController.active||state?.phase!=='battle'||$('hero-command-menu').hidden)return;
 const current=state,epoch=battleEpoch;
 const valid=()=>current===state&&epoch===battleEpoch&&$('game').dataset.scene==='battle';
 const hero=menuHero??state.actor;
 busy=true;
 try{
  await VaultDefense.practice(blockController,enemyRenderer,renderers[hero],hero,audio,valid,event.detail,renderers);
 }finally{
  if(valid()){busy=false;blockController.dismiss();$('attack-cue').hidden=true;}
 }
});
async function enemyTurn(){
 const pending=state.pendingEnemy;if(!pending)return true;
 battleQuestion(false);const snapshot=state,epoch=battleEpoch,enemyActor=enemyRenderer,stillHere=()=>state===snapshot&&battleEpoch===epoch&&$('game').dataset.scene==='battle';busy=true;$('next-question').hidden=true;
 if(pending.charging){state.campaign.guardianCharge=true;resolveObjectiveRound();delete state.pendingEnemy;const next=TacticalRules.nextActor(state.answerActor,state.hp,[...state.campaign.acted,state.answerActor]);state.actor=next.actor;state.campaign.acted=next.acted;enemyActor.setState('windup',true);update(true);save();await CombatTiming.wait(window.HeartBattle?.enabled(state)?340:600);return stillHere();}
 if(!pending.damage){resolveObjectiveRound();if(pending.boss)state.campaign.guardianCharge=false;delete state.pendingEnemy;state.campaign.stagger=0;const next=TacticalRules.nextActor(state.answerActor,state.hp,[...state.campaign.acted,state.answerActor]);state.actor=next.actor;state.campaign.acted=next.acted;save();$('feedback').textContent+=' Attack interrupted.';enemyActor.setState('hurt',true);await CombatTiming.wait(window.HeartBattle?.enabled(state)?275:500);if(!stillHere())return false;enemyActor.setState('idle');return true;}
 const pattern=enemyPattern(pending)||(pending.boss?BossRules.pattern(pending):DefenseRules.pattern(state.encounter,state.turn,pending.effect,state.campaign.battleNode)),total=pattern.actions.length,steps=[...(pending.resolvedSteps||[])],startBeat=steps.length,telegraphs=new Map();let queue=Promise.resolve();pending.actualLoss??=0;

 const targetGone=()=>window.HeartBattle?.enabled(state)&&
   !(pending.boss?pending.targets:[pending.target]).some(i=>state.hp[i]>0);
 const strike=step=>{const index=steps.length;steps.push({...step});queue=queue.then(async()=>{if(!stillHere())return;const indices=(pending.boss?pending.targets:[pending.target]).filter(i=>state.hp[i]>0),defenders=indices.map(i=>renderers[i]);await CombatTiming.enemyStrike({renderer:enemyActor,defenders,step,type:pending.effect,alternate:lesson?.tell(step.action).alternate??pending.attackVariant??(index%2===1||state.turn%2===0||['sweep','eruption'].includes(pending.kind)),arena:$('arena'),layer:$('effects'),audio,valid:stillHere,prepared:telegraphs.get(index)||null,onImpact:()=>{if(!stillHere())return;const amount=CombatTiming.cumulative(pending.damage,steps.slice(0,index+1),total)-CombatTiming.cumulative(pending.damage,steps.slice(0,index),total);for(const i of indices){const teamDefense=PartyTeamwork.defend(state,i,Progression.incoming(state.campaign,i,amount));const equipmentDefense=EquipmentEffects.defend(state,i,teamDefense.damage,maxHp(i));equipmentDefense.labels.unshift(...teamDefense.labels);
  const summarize=tutor?.choices?.()&&window.DefenseFeedback&&equipmentDefense.labels.length;
  const displayStep=summarize?{...step,bonuses:equipmentDefense.labels}:step;
  if(!summarize)EquipmentEffects.feedback(i,equipmentDefense.labels);
  const loss=Math.min(state.hp[i],equipmentDefense.damage);pending.actualLoss+=loss;state.hp[i]-=loss;audio.damage?.(loss,maxHp(i));SkillPaths.afterDefense(state,i,step);if(i===indices[0])showHeroDefenseFeedback(i,displayStep,loss);else BossRules.feedback(i,displayStep,loss);
  // Keep a guard or parry visible through impact. Its recovery restores idle.
  if(!state.hp[i]||!renderers[i].el.dataset.duelPose)renderers[i].setState(state.hp[i]===0?'defeat':loss?'hurt':'idle',true);}EncounterObjectives.contact(state,pending,step,total);if(EncounterObjectives.check(state)==='defeat'){state.phase='defeat';blockController.cancel();}pending.resolvedSteps=steps.slice(0,index+1).map(s=>({grade:s.grade,multiplier:s.multiplier,action:s.action}));if(state.hp.every(hp=>hp===0)){state.phase='defeat';blockController.cancel();}update(true);save();}});if(stillHere()&&targetGone())return {noDefenders:true};if(stillHere()&&blockController.active)enemyActor.setState('windup',true);});return queue;};
 const tutor=window.VaultDefense?.active()?window.VaultDefense:null;
 const guardIndex=pending.boss?pending.targets.find(i=>state.hp[i]>0)??pending.target:pending.target;
 if(tutor?.choices?.())window.preloadReply?.(renderers[guardIndex]);
 const lesson=tutor?.lesson(guardIndex,state.turn,false,pending,state.campaign.replyCharge?.ready===1);
 enemyActor.setState('windup',true);let result;if(steps.length<total&&!(steps.length&&targetGone())){placeEnemyDefenseCue();result=await blockController.begin({mode:$('defense-mode').value,lesson,duration:pattern.duration,sequence:pattern.actions.slice(steps.length),enemy:encounter().enemy+' · '+pattern.name,target:(pending.targets||[pending.target]).map(i=>HEROES[i].name).join(' + '),contactTiming:true,onProgress:(progress,beat)=>{const index=startBeat+beat;if(!telegraphs.has(index)){const tell=lesson?.tell(pattern.actions[index]);const indices=(pending.boss?pending.targets:[pending.target]).filter(i=>state.hp[i]>0);telegraphs.set(index,CombatTelegraph.create({renderer:enemyActor,defenders:indices.map(i=>renderers[i]),type:pending.effect,tell,alternate:tell?.alternate??pending.attackVariant??(index%2===1||state.turn%2===0||['sweep','eruption'].includes(pending.kind)),arena:$('arena'),layer:$('effects'),audio,valid:stillHere,warning:pending}));}telegraphs.get(index).progress(progress);},onInput:(step,beat)=>telegraphs.get(startBeat+beat)?.defend(step),onBeat:strike});}else result=CombatTiming.aggregate(steps);
 await queue;if(!stillHere())return false;$('attack-cue').hidden=true;if(result.cancelled&&state.phase!=='defeat')return false;const block=CombatTiming.aggregate(steps);
 const reply=tutor?.plan?.(state,pending,steps,guardIndex,renderers);window.HeartBattle?.parry(state,pending,steps,pattern,lesson?.report);
 if(tutor&&state.hp[guardIndex]>0&&state.phase==='battle'&&state.enemyHp>1&&steps.some(s=>s.action==='parry'&&s.grade==='perfect')&&!pending.riposte){
  const respond=()=>{
   if(!stillHere()||pending.riposte)return;
   pending.riposte=Math.min(reply?.damage??6,state.enemyHp-1);
   state.enemyHp-=pending.riposte;update(true);save();
   return pending.riposte;
  }; if(!await window.HeartStage?.counter(guardIndex,reply,respond,stillHere))await tutor.counter(renderers[guardIndex],enemyActor,audio,stillHere,respond,reply);
  if(!stillHere())return false;
 }
 const drained=BossChapters.afterHit(state,pending,pending.actualLoss,encounter().hp);if(drained)$('feedback').textContent+=' Nightroot drains '+drained+' HP.';
 if(state.phase!=='defeat'){if(block.grade==='perfect'){state.campaign.battlePerfects++;state.campaign.focus=Math.min(3,state.campaign.focus+1);}DefenseRules.reward(state.campaign,block);}
 state.campaign.shield=0;if(state.phase!=='defeat'&&DungeonRules.perfectWard(state.campaign,block.grade)){$('feedback').textContent+=' Rootward shield ready.';}
 state.campaign.roleTaunt=false;state.campaign.roleChill=false;state.campaign.roleAegis=false;if(pending.boss)state.campaign.guardianCharge=false;delete state.pendingEnemy;resolveObjectiveRound();
 const next=TacticalRules.nextActor(state.answerActor,state.hp,[...state.campaign.acted,state.answerActor]);state.actor=next.actor;state.campaign.acted=next.acted;if(state.phase==='defeat')audio.play('defeat');enemyActor.setState('idle',true);blockController.dismiss();update(true);save();return true;
}


async function answer(index){if(!state)return;if(window.ForestDirection&&!ForestDirection.actionAllowed(state,$('combat-action').value))return;if(SkillPaths.isAction($('combat-action').value)&&!SkillPaths.canUse(state,state.actor,$('combat-action').value))return;if($('combat-action').value==='objective'&&!EncounterObjectives.action(state)?.available)return;if($('combat-action').value==='relic'&&!LootRules.canUse(state.campaign,state.actor))return;if(busy||state.phase!=='battle'||!$('hero-command-menu').hidden)return;
 // A hit can move a boss into the next phase. Change its move on the
 // next question, never between the advertised windup and this defense.
 const announced=window.HeartBattle?.enabled(state)?
   {enemyHp:state.enemyHp,hp:state.hp.slice()}:null;
 battleQuestion(false);closeHeroMenu(false);busy=true;$('combat-action').disabled=true;$('acting-hero').disabled=true;$('healing-target').disabled=true;$('battle-potion').disabled=true;const learning=learningSession();
 const outcome=learning&&ForestLearning.record(learning,state.lesson,state.qIndex,question,index===question.correct);
 const reportEvent=outcome?.report?window.TeacherReports?.record(state,question,index===question.correct):null;
 const corrected=()=>{if(reportEvent){TeacherReports.markCorrected(reportEvent);save()}};
 // A study streak spans encounters. Combat momentum still resets at battle start.
 let milestone=false;
 if(window.TrailStudy&&!state.champions){
  const c=state.campaign;
  c.studyChain=index===question.correct?((Number.isInteger(c.studyChain)?c.studyChain:0)%10)+1:0;
  if(c.studyChain===10){c.runes+=1;milestone=true;EquipmentEffects.feedback(state.actor,['+1 forge rune'])}
 }
 const recovered=state.practice?.retry&&!state.lesson&&state.studyRetry?.length;
 if(recovered){state.studyRetry.shift();state.extraPractice=(state.extraPractice||0)+1}
 if(window.TrailStudy&&!state.lesson&&!state.champions&&index!==question.correct){
  const queue=state.studyRetry??=[];
  if(queue.length<12&&!queue.some(x=>x.question.text===question.text))queue.push({question,due:state.qIndex+3})
 }
 const good=index===question.correct,actor=state.actor,action=$('combat-action').value,pathMove=SkillPaths.move(state,actor,action),useSkill=(['skill','special','relic','team'].includes(action)||pathMove?.rank>=2)&&state.campaign.focus>=(pathMove?pathMove.cost:action==='relic'?3:2);[...$('answers').children].forEach((b,i)=>{b.disabled=true;if(i===question.correct)b.classList.add('correct');if(i===index&&!good)b.classList.add('incorrect');});let supportTarget=null,healingGains=null,detail='';const cast=window.HeartBattle?.commit(state,actor,good,action);if(good){state.campaign.streak++;const base=HEROES[actor].power+(state.level-1)*5+state.campaign.upgrades[actor]*5+state.campaign.runeLevels[actor].power*3+state.campaign.talents.power*2+state.campaign.progression.gear[actor].weapon*3+((state.campaign.completed.includes('ruins')?4:0)+(state.campaign.completed.includes('mine')?3:0));let damage=base;if(cast?.custom){damage=Math.round(base*cast.scale);detail+=cast.name+'. ';}else if(useSkill){state.campaign.focus-=pathMove?pathMove.cost:action==='relic'?3:2;if(pathMove){damage=Math.round(base*pathMove.scale);}else if(action==='team'){damage=Math.round(base*PartyTeamwork.moves[actor].scale);}else if(action==='relic'){state.campaign.relicUsed[actor]=true;damage=Math.round(base*[2.2,1.25,2.3,.8][actor]);if(actor===1){state.campaign.roleTaunt=true;state.campaign.shield=1;state.campaign.roleAegis=true;}if(actor===2)state.campaign.roleMark=true;if(actor===3){healingGains=[];state.hp=state.hp.map((hp,i)=>{const next=Math.min(maxHp(i),hp+Math.ceil(maxHp(i)*.25));healingGains[i]=next-hp;return next;});audio.play('heal');}detail+=LootRules.powers[actor].name+' unleashed! ';}else if(action==='special'){damage=Math.round(base*[1.55,1.35,1.65,1.4][actor]);if(actor===1)state.campaign.stagger=Math.min(3,state.campaign.stagger+1);if(actor===3)state.campaign.roleChill=true;detail+=AttackStyles.name(actor,state)+'. ';}else {if(actor===0||actor===2)damage=Math.round(base*1.8);if(actor===1){damage=Math.round(base*.8);state.campaign.shield=1;}if(actor===3){const target=healingTarget();supportTarget=target;state.hp[target]=Math.min(maxHp(target),state.hp[target]+Math.ceil(maxHp(target)*.45));damage=Math.round(base*.5);audio.play('heal');detail=HEROES[target].name+' recovers HP. ';}}}else if(action==='objective'){detail+=await EncounterObjectives.perform(state,renderers[actor]);damage=0;}else if(action==='guard'){state.campaign.focus=Math.min(3,state.campaign.focus+1);state.campaign.shield=1;damage=Math.round(base*.45);detail='A shield will halve the next enemy hit. ';}else if(action==='channel'){state.campaign.focus=Math.min(3,state.campaign.focus+2);damage=0;detail='Channeling builds focus for a future hero skill. ';}else state.campaign.focus=Math.min(3,state.campaign.focus+1);if(damage>0){
 if(recovered){damage+=8;detail='Second try! +8 damage. '+detail}
 if(window.TrailStudy&&state.campaign.studyChain>0&&state.campaign.studyChain%5===0){
  damage+=12;
  detail=(milestone?'Ten in a row! +1 forge rune and +12 damage. ':'Five in a row! +12 damage. ')+detail;
 }
 damage=Progression.attack(state.campaign,actor,damage,useSkill||cast?.heavy===true);const roleHit=PartyRoles.empower(state.campaign,actor,damage);damage=roleHit.damage;detail+=roleHit.detail;if(action==='relic'&&actor===0)state.campaign.roleExpose=2;if(useSkill&&action==='skill')detail+=PartyRoles.skill(state.campaign,actor);if(state.campaign.powerStrike){damage=Math.round(damage*2.5);state.campaign.powerStrike=0;detail+='POWER STRIKE · 2.5× damage! ';audio.play('chime');}const hit=TacticalRules.damage(damage,TacticalRules.types[actor],profile(),state.campaign.streak);damage=hit.damage;if(hit.weakness){if(BossRules.active(state)&&BossRules.interrupt(state.campaign,true))detail+='Charged attack interrupted! ';state.campaign.stagger=Math.min(3,state.campaign.stagger+((useSkill||cast?.heavy)?2:1));detail+='Weakness exploited! ';}if(hit.resisted)detail+='The enemy resists this weapon. ';if(hit.momentum)detail+='Momentum strike! ';let hitTime=0,hitApplied=false;const applyHit=()=>{if(hitApplied)return;hitApplied=true;EnemyBehavior.onHit(state,hit.weakness);const teamworkHit=PartyTeamwork.attack(state,actor,damage,hit.weakness);damage=teamworkHit.damage;const equipmentHit=EquipmentEffects.attack(state,actor,damage,useSkill||cast?.heavy===true,maxHp(actor),encounter().hp,{action,weakness:hit.weakness});equipmentHit.labels.unshift(...teamworkHit.labels);if(action==='team'){const support=PartyTeamwork.activate(state,actor,maxHp);equipmentHit.labels.push(...support.labels);for(const healed of support.healing)if(healed.hero===actor)equipmentHit.labels.push('+'+healed.gain+' HP');else EquipmentEffects.feedback(healed.hero,['+'+healed.gain+' HP · RENEWAL']);}if(cast)damage=HeartBattle.hit(state,cast,equipmentHit.damage,equipmentHit.labels,hit.weakness,useSkill);else damage=window.HeartExpansion?.strike(state,actor,encounter().hp,equipmentHit.damage,equipmentHit.labels)??equipmentHit.damage;EncounterObjectives.onHit(state,{weakness:hit.weakness,actor,action});ForestAdventure.noteHit(state,{weakness:hit.weakness,actor,action,useSkill:useSkill||cast?.heavy===true});EquipmentEffects.feedback(actor,equipmentHit.labels);if(equipmentHit.labels.length)detail+=equipmentHit.labels.join(" · ")+". ";const previousEnemyHp=state.enemyHp;hitTime=Date.now();if(useSkill){const recovery=Progression.support(state,actor,maxHp(actor));if(recovery)detail+=HEROES[actor].name+' recovers '+recovery+' HP from Renewal. ';}state.enemyHp=Math.max(0,state.enemyHp-damage);enemyRenderer?.setState(state.enemyHp?'hurt':'defeat',true);update(true);void CombatPresentation.contact({type:actor===3&&action==='special'?'ice':HEROES[actor].effect,target:$('enemy-art'),arena:$('arena'),layer:$('effects'),damage:Math.min(previousEnemyHp,damage),label:hit.weakness?'WEAKNESS':hit.resisted?'RESISTED':hit.momentum?'MOMENTUM':'',heavy:useSkill||cast?.heavy===true});};const attackEpoch=battleEpoch;const staged=cast&&await window.HeartStage?.play(cast,applyHit,()=>battleEpoch===attackEpoch);if(!staged){if(useSkill)await (SkillPaths.isAction(action)?SkillPathFX:AttackStyles).play({state,action,actor,special:action==='special',team:action==='team',relic:action==='relic',renderer:renderers[actor],target:$('enemy-art'),arena:$('arena'),layer:$('effects'),audio,damage:null,healingGains,onImpact:applyHit,valid:()=>battleEpoch===attackEpoch,healTarget:supportTarget===null?null:$('hero-'+supportTarget)});else await CombatPresentation.basic({action,type:HEROES[actor].effect,renderer:renderers[actor],target:$('enemy-art'),arena:$('arena'),layer:$('effects'),audio,onImpact:applyHit,valid:()=>battleEpoch===attackEpoch});}if(battleEpoch!==attackEpoch)return;await CombatPresentation.finish();if(state.enemyHp>0){if(!MotionPreference.reduced()){const remaining=Math.max(0,enemyRenderer.duration('hurt')-(Date.now()-hitTime));if(remaining)await new Promise(resolve=>setTimeout(resolve,remaining));}enemyRenderer?.setState('idle');}}else audio.play('chime');if(!learning||outcome.report)state.correct++;window.HeartExpansion?.charge(state.campaign);detail+=HEROES[actor].name+(useSkill?' uses a skill and':'')+' deals '+damage+' damage. ';}else{state.campaign.streak=0;if(!learning||outcome.report)state.wrong++;if(state.champions){const missed=state.champions.missed??=[];if(!missed.some(q=>q.text===question.text))missed.push({text:question.text,answer:question.answers[question.correct],why:question.explanation})}detail+=cast?'Review the correct answer. Energy kept. ':'A wrong answer leaves the party exposed: the incoming attack is 60% stronger. ';}SkillPaths.noteTurn(state,actor);state.answerActor=actor;if(state.enemyHp===0||EncounterObjectives.won(state)){delete state.pendingEnemy;state.turn++;state.qIndex++;win();}else{const forecast=intent(announced),next=cast?HeartBattle.pending(state,forecast):forecast;state.pendingEnemy={version:1,...BossRules.pending(next,state),...EnemyBehavior.pending(next),...(next.attackVariant===undefined?{}:{attackVariant:next.attackVariant}),target:next.target,damage:DefenseRules.damage(next.damage,good||!!cast),correct:good,name:next.name,effect:next.effect||encounter().effect||(state.encounter<2?'claw':state.encounter===2?'hammer':'enemy-spell')};state.turn++;state.qIndex++;save();}update();if(state.phase==='victory'||state.phase==='complete')renderers.forEach((r,i)=>r.setState(state.hp[i]>0?'victory':'defeat'));review(detail,corrected);
 if(outcome?.completed)$('feedback').textContent='Assignment complete · '+learning.right+'/'+bank().length+' correct. More play is ungraded. '+$('feedback').textContent;
}
function win(){if(state.champions){state.phase='victory';enemyRenderer?.setState('defeat');StudioStrike.fall($('enemy-art'));save();return}if(state.enemyHp<=0)StudioStrike.fall($('enemy-art'));pendingBattleRewards=[];const levelBeforeWin=state.level;state.campaign.lastEquipmentDrop='';state.campaign.lastCraftDrop='';enemyRenderer?.setState(state.enemyHp>0?'idle':'defeat');const e=encounter(),n=nodes.find(n=>n.id===state.campaign.battleNode);if(!n.hidden){delete state.campaign.pendingJourney;delete state.campaign.resumeRoad;}delete state.campaign.nextChapter;if(!state.campaign.completed.includes(n.id)){window.HeartLegends?.restore(state,maxHp);state.xp+=e.xp;state.gold+=e.gold;state.treasure.push(e.treasure);EncounterObjectives.reward(state);const cityDrop=CityLoot.collect(state,n.id);if(cityDrop)log('Found '+cityDrop+'.');const equipmentDrop=EquipmentLoot.collect(state.campaign,n.id);state.campaign.lastEquipmentDrop=equipmentDrop;if(equipmentDrop)log('Found equipment: '+equipmentDrop+'.');const craftDrop=Progression.collect(state.campaign,n.id);state.campaign.lastCraftDrop=craftDrop;if(craftDrop)log('Crafting loot: '+craftDrop+'.');state.campaign.completed.push(n.id);
 if(n.id==='m0'&&window.TrailStudy){
  const life=state.campaign.hearthLife??={};
  if(!('friend' in life)){life.friend='fox';state.campaign.emberWelcome=true;(life.starts??={}).fox=window.HeartLegends?.count(state.campaign)||0;log('Ember joined your party!')}
 }
 const earnedRunes=1+(state.encounter%4===3?1:0)+(state.campaign.battlePerfects>0?1:0);state.campaign.runes+=earnedRunes;if(ForestAdventure.rewardChallenge(state))log('Tactical goal completed: +1 bonus rune.');log('Earned '+earnedRunes+' forge runes'+(state.campaign.battlePerfects>0?' with a perfect-defense bonus.':'.'));if(n.id==='ruins'&&state.campaign.courierQuest==='accepted'){state.campaign.courierQuest='recovered';state.treasure.push('Courier’s signet');log('Found the missing courier sheltering in the ruins. Return his signet to Elowen.');}log('Won '+e.name+' and earned '+e.gold+' gold.');}state.level=window.HeartLegends?.level(state)??Math.min(20,1+Math.floor(state.xp/120));if(state.level>levelBeforeWin)pendingBattleRewards.push('level-up');if(state.campaign.lastEquipmentDrop&&EquipmentLoot.catalog.some(item=>item.source===n.id&&['rare','epic','legendary'].includes(item.rarity)))pendingBattleRewards.push('rare-item');state.hp=state.hp.map((hp,i)=>Math.min(maxHp(i),hp));state.phase=ForestAdventure.active(state)?ForestAdventure.complete(state.campaign)?'complete':'victory':stage()===encounters.length&&RequiredStory.complete(state.campaign)?'complete':'victory';if(!ForestAdventure.active(state)&&n.id==='m'+state.encounter&&(state.encounter+1)%4===0&&stage()<encounters.length)state.campaign.nextChapter=Math.min(JOURNEY_CHAPTERS.length-1,(n.chapter||0)+1);audio.cue((!n.optional&&n.encounter%4===3||/-(boss|guardian|overseer)$/.test(n.id))?'boss-victory':'victory');if(window.BattleCelebration)BattleCelebration.start({renderers,hp:state.hp});else renderers.forEach((r,i)=>r.setState(state.hp[i]>0?'victory':'defeat'));window.ForestPayoffs?.victory(state,enemyRenderer);window.HeartStage?.celebrate();save();}
function result(){busy=false;if(state.champions){closeHeroMenu(false);window.Champions.finish(state);return}show('result');if(state.phase!=='defeat')audio.rewardSequence?.(pendingBattleRewards.splice(0));forgeUI();const dead=state.phase==='defeat',complete=state.phase==='complete',e=encounter();$('result-eyebrow').textContent=dead?'THE FOREST REMEMBERS':complete?'THE JOURNEY IS COMPLETE':'PATH CLEARED';$('result-title').textContent=dead?'A chance to rise':complete?'The beacons shine again':state.campaign.nextChapter?'Chapter '+Math.floor((state.encounter+1)/4)+' complete':'Victory!';$('result-copy').textContent=dead?'Retry with full health. Earlier rewards and upgrades remain.':complete?FOREST_STORY.areas[state.campaign.battleNode].victory:FOREST_STORY.areas[state.campaign.battleNode].victory;$('result-copy').textContent=StoryPacing.arrival($('result-copy').textContent);$('reward').textContent=state.campaign.pendingJourney&&!dead?'Road cleared · continue to '+(nodes.find(n=>n.id===state.campaign.pendingJourney.to)?.name||'your destination')+' · Road rewards are earned once per region':dead?`${state.correct} correct answers · ${state.wrong} mistakes`:`+${e.xp} XP · +${e.gold} gold · ${e.treasure}\nLevel ${state.level} · ${state.gold} total gold`;if(!dead&&state.campaign.lastEquipmentDrop)$('reward').textContent+=' · FOUND: '+state.campaign.lastEquipmentDrop;if(!dead&&state.campaign.lastCraftDrop)$('reward').textContent+=' · Crafting loot: '+state.campaign.lastCraftDrop;$('advance').textContent=dead?'Retry encounter':state.campaign.pendingJourney?'Continue to '+(nodes.find(n=>n.id===state.campaign.pendingJourney.to)?.name||'your destination')+' →':complete?(state.campaign.heartJourney?'Explore the restored world':'Play again'):state.campaign.nextChapter&&!RequiredStory.canVisit(state.campaign,state.campaign.nextChapter)?'Continue required story →':state.campaign.nextChapter?'Return to the trail →':DungeonRules.active?'Return to destination →':'Return to region map →';EncounterObjectives.result(state);if(!dead&&StoryPacing.brief()){const next=JourneyGuide.target(state.campaign);$('result-copy').textContent=next?next.purpose+' Next: '+next.task+'.':JourneyGuide.arc[state.campaign.viewChapter].link;}if(!dead)ItemArt.reward($('reward'),state.campaign);window.BattleCelebration?.result(state);ForestAdventure.result(state);if(ReviewGear.active)ReviewGear.reward(state);}

function coordinates(id){const p=state.campaign.explorePosition,chapter=state.campaign.viewChapter,g=MapRoutes.graphs[chapter];if(ExploreRules.valid(p,chapter,MapRoutes.graphs))return p;if(p&&p.chapter===chapter&&Number.isFinite(p.x)&&Number.isFinite(p.y)){const road=ExploreRules.nearest(g,p);if(road){const tile=ForestWorld.active(chapter)?ForestWorld.nearest(p):null;if(tile)road.x=tile.x,road.y=tile.y;const recovered=RegionGates.safePosition(chapter,{x:road.x,y:road.y},state.campaign.completed);state.campaign.explorePosition={x:recovered.x,y:recovered.y,chapter};return state.campaign.explorePosition;}}return g.points.get(id)||g.points.get('entry');}
function placeParty(){const at=coordinates(state.campaign.location),group=$('map-party');group._storyRenderers?.forEach(r=>r.destroy());group._storyRenderers=[];MapWalkers.reset(group,at,state.campaign.viewChapter);updateWorldCamera();}
async function moveParty(n){if(directDiscovery)return 0;delete state.campaign.explorePosition;const route=MapRoutes.route(state.campaign.viewChapter,state.campaign.location,n.id),distance=RoadRules.distance(route);show('road');JourneyArt.scene($('road-scene'),n.id);$('road-destination').textContent='Travelling to '+n.name;$('road-narration').textContent=state.campaign.viewChapter===0?'Boots on the forest trail. Leaves stir beyond the road.':state.campaign.viewChapter===1?'The party follows the mountain trail through wind and snow.':state.campaign.viewChapter===2?'Footsteps echo between the city’s ruined arches.':'Sea wind carries the sound of waves along the coastal trail.';const group=$('road-party');StoryPresentation.party(group,'road');const animation=group.animate([{transform:'translateX(-35%)',opacity:0},{transform:'translateX(0)',opacity:1,offset:.2},{transform:'translateX(70%)',opacity:1,offset:.85},{transform:'translateX(90%)',opacity:0}],{duration:MotionPreference.reduced()?80:Math.max(2200,Math.min(6000,distance*65)),easing:'linear',fill:'forwards'});try{await animation.finished;}finally{animation.cancel?.();show('world');placeParty();}return distance;}
function prologue(){RosterSystem.apply(state);$('player-story-heading').textContent='THE ADVENTURES OF '+state.campaign.playerHero.name.toUpperCase()+' · CHAPTER 1';busy=false;show('prologue');const creation=$('hero-creation');creation.replaceChildren();RosterSystem.identityUI(creation,state,()=>{save();prologue();});if(!document.documentElement.hasAttribute('data-full-quest')||window.ClassJourney?.onRoad||state.lesson)StoryPresentation.party($('prologue-party'),'opening').forEach(r=>r.setState('idle'));$('prologue-text').replaceChildren();(ForestAdventure.active(state)?['The Emerald Heart is fading. Clear Mossgate, Whispering Hollow and the bridge, then awaken the Guardian’s tree.','Choose supplies or a spirit blessing. A trapped ranger knows the Guardian’s weaknesses. Your forest quest is saved separately.']:StoryPacing.opening()).forEach(t=>{const p=document.createElement('p');p.textContent=RosterSystem.story(t);$('prologue-text').append(p);});ForestAdventure.prologue(state);}
async function arrival(animate){window.BattleArt?.prepare();ForestAdventure.beginEncounter(state);state.campaign.viewChapter=nodes.find(n=>n.id===state.campaign.battleNode)?.chapter??Math.floor(state.encounter/4);if(!window.TwinVault?.inBattle&&!window.ForestFastPlay?.fast(state))show('arrival');busy=true;$('begin-encounter').disabled=true;await window.EquipmentAppearance?.prepare(state);await RegionLoader.prepare(state.campaign.viewChapter,state.encounter,state.campaign.battleNode);if(await window.TwinVault?.prepare(state)){busy=false;$('begin-encounter').disabled=false;$('begin-encounter').click();return}const tale=FOREST_STORY.areas[state.campaign.battleNode];$('arrival-chapter').textContent='CHAPTER '+(Math.floor(state.encounter/4)+1)+' · A NEW DANGER';$('arrival-title').textContent=encounter().name;StoryPresentation.scene($('arrival-scene'),state.campaign.battleNode);const group=$('arrival-party');StoryPresentation.party(group,'arrival');$('arrival-speaker').hidden=StoryPacing.brief();$('arrival-speaker').textContent=RosterSystem.story(tale.speaker)+' · Arrival';$('arrival-narration').textContent=RosterSystem.story(StoryPacing.arrival(tale.arrival));$('arrival-danger').textContent=StoryPacing.brief()?StoryPacing.summary(tale.danger,20):tale.danger;if(animate&&!StoryPacing.brief())await StoryPresentation.walk(group,'enter');else group.style.transform='translateX(0)';group._storyRenderers?.forEach(r=>r.setState('idle'));busy=false;$('begin-encounter').disabled=false;ForestAdventure.arrival(state);if(window.TrailStudy&&StoryPacing.brief()&&!state.champions)$('begin-encounter').click();else $('begin-encounter').focus();}
async function departure(){if(state.champions)return;await window.BattleCelebration?.finish();if(window.TwinVault?.inBattle||StoryPacing.brief())return;show('journey');const tale=FOREST_STORY.areas[state.campaign.battleNode];$('journey-title').textContent=stage()===encounters.length?'The Beacon shines again':'The party journeys onward';$('journey-narration').textContent=tale.victory+(state.campaign.battleNode==='ruins'&&state.campaign.courierQuest==='recovered'?' A frightened courier emerges from behind a broken arch. He gives Thorin his signet and asks him to tell Elowen he is safe.':'');StoryPresentation.scene($('journey-scene'),state.campaign.battleNode,state.phase==='complete'||state.campaign.battleNode==='m11');StoryPresentation.party($('journey-party'),'departure');await StoryPresentation.walk($('journey-party'),'leave');}
$('begin-chapter').onclick=()=>{if(state.phase!=='prologue')return;if(!state.campaign.playerHero.chosen){const {name,role}=$('hero-creation')._identity;if(!RosterSystem.identify(state,Number(role.value),name.value))return;}log(HEROES[state.campaign.playerHero.role].name+' began the quest to relight the Beacon of Asterfall.');world();};
$('begin-encounter').onclick=()=>{if(busy||state.phase!=='arrival')return;state.phase='battle';log('Entered '+encounter().name+'.');save();battle();};


function battleQuestion(visible){$('question-panel').hidden=!visible;$('arena').dataset.question=visible?'visible':'hidden';window.BattleHud?.question(visible);window.HeartBattle?.visible(visible);}
function closeHeroMenu(revealQuestion=true){const el=$('hero-command-menu');if(el)el.hidden=true;menuHero=null;window.BattleHud?.menu(false);if(revealQuestion&&state?.phase==='battle'&&!busy&&!reviewPending)battleQuestion(true);else if(!revealQuestion)battleQuestion(false);}
function heroPlan(){if(!state||state.phase!=='battle')return;const names={attack:'Basic attack',skill:skills[state.actor].split(' · ')[0],special:AttackStyles.name(state.actor,state),relic:LootRules.powers[state.actor].name,team:PartyTeamwork.moves[state.actor].name,objective:EncounterObjectives.action(state)?.name||'Objective unavailable',guard:'Guarding strike',channel:'Channel focus'};$('battle-plan').textContent=busy?'Actions locked during combat':HEROES[state.actor].name+' · '+(SkillPaths.move(state,state.actor,$('combat-action').value)?.move||names[$('combat-action').value])+' · Focus '+state.campaign.focus+'/3';HEROES.forEach((h,i)=>{const el=$('hero-'+i);const acting=i===state.actor&&state.hp[i]>0;el.dataset.ready=String(acting&&!busy);el.dataset.turn=String(acting);el.dataset.turnLabel=acting?h.name+(busy?' · ACTING':' · YOUR TURN'):'';el.setAttribute('aria-label',h.name+' · '+state.hp[i]+'/'+maxHp(i)+' HP · open actions');});if(busy)closeHeroMenu(false);window.BattleHud?.sync();window.HeartBattle?.paint(state);}
function commandTabs(actions){
 const box=$('hero-command-menu');let nav=box._commandNav;
 if(!nav){nav=document.createElement('nav');nav.id='hero-command-tabs';nav.setAttribute('aria-label','Battle commands');box.insertBefore(nav,actions);box._commandNav=nav;}
 nav.replaceChildren();
 const select=group=>{box.dataset.commandGroup=group;for(const b of actions.children)b.hidden=b.dataset.action==='flee'?false:group==='skills'?(!b.dataset.action||b.dataset.action==='attack'):group==='items'?!!b.dataset.action:true;$('hero-action-guide').hidden=group!=='skills';for(const b of nav.children)b.setAttribute('aria-pressed',String(b.dataset.group===group));};
 for(const [group,label]of [['attack','Attack'],['skills','Skills'],['items','Items']]){const b=document.createElement('button');b.textContent=label;b.dataset.group=group;if(group==='attack'){b.disabled=[...actions.children].find(a=>a.dataset.action==='attack')?.disabled;b.onclick=()=>[...actions.children].find(a=>a.dataset.action==='attack')?.click();}else b.onclick=()=>select(box.dataset.commandGroup===group?'main':group);nav.append(b);}
 select('main');return nav;
}

function openHeroMenu(i){if(state?.champions&&state.champions.hero!==i)return;if(busy||state?.phase!=='battle')return;if(menuHero===i&&!$('hero-command-menu').hidden){closeHeroMenu();return;}menuHero=i;const box=$('hero-command-menu'),h=HEROES[i],canAct=state.hp[i]>0&&!state.campaign.acted.includes(i);$('hero-menu-title').textContent=h.name;const gear=state.campaign.progression.gear[i];$('hero-menu-status').textContent=state.hp[i]+'/'+maxHp(i)+' HP · Party focus '+state.campaign.focus+'/3 · Weapon +'+gear.weapon+' · '+(gear.path==='assault'?'Assault '+gear.assault:'Renewal '+gear.support)+' · '+PartyTeamwork.moves[i].role;$('hero-role-benefit').textContent=RoleMastery.status(state.campaign,i);$('hero-path-status').textContent=SkillPaths.status(state,i);$('hero-path-status').hidden=!$('hero-path-status').textContent;const teamStatus=PartyTeamwork.status(state.campaign);if(teamStatus)$('hero-menu-status').textContent+=' · '+teamStatus;$('hero-menu-note').textContent=canAct?'Choose a move, then answer.':state.hp[i]===0?'Fallen · use a potion.':'Already acted · items available.';const objectiveAction=EncounterObjectives.action(state);$('hero-menu-full-status').textContent=$('hero-menu-status').textContent;$('hero-menu-status').textContent=(i===state.actor?'Your turn':'Choose hero')+' · Focus '+state.campaign.focus+'/3';$('hero-action-guide').open=false;const descriptions=$('hero-menu-descriptions');descriptions.replaceChildren();const actions=$('hero-menu-actions');actions.replaceChildren();const options=[['relic',LootRules.powers[i].name,LootRules.unlocked(state.campaign,i)?(state.campaign.relicUsed?.[i]?'Used this battle':LootRules.powers[i].description+' · 3 focus · once per battle'):LootRules.powers[i].hint],['special',AttackStyles.name(i,state),AttackStyles.description(i,state)+' · costs 2 focus'],['attack','Basic attack','Full weapon damage · gain 1 focus'],['skill',skills[i].split(' · ')[0],i===0?'Heavy strike · next 2 hits +25% damage · 2 focus':i===1?'Draw next enemy attack · halve its damage · 2 focus':i===2?'Heavy shot · next teammate hit +35% damage · 2 focus':'Heal an ally 45% max HP + light strike · 2 focus'],['team',PartyTeamwork.moves[i].name,PartyTeamwork.moves[i].detail],['guard','Guarding strike','Light strike · gain 1 focus · halve next hit'],['channel','Channel focus','Gain 2 focus · no damage this turn']];options.unshift(...SkillPaths.choices(state,i));if(objectiveAction)options.unshift(['objective',objectiveAction.name,objectiveAction.detail]);for(const [id,title,detail]of options){const b=document.createElement('button');b.dataset.action=id;const icon=document.createElement('span');icon.className='action-icon';icon.textContent=id==='relic'?'✧':id==='special'?['↻','⬡','➶','❄'][i]:id==='skill'?['⚔','◈','◎','✧'][i]:id==='attack'?'⚔':id==='guard'?'⬡':'✦';icon.setAttribute('aria-hidden','true');const label=document.createElement('strong');label.textContent=title;const description=document.createElement('small');description.textContent=detail;const entry=document.createElement('p'),entryName=document.createElement('strong');entryName.textContent=title+' — ';entry.append(entryName,description);descriptions.append(entry);const cost=document.createElement('small');const pathMove=SkillPaths.move(state,i,id);cost.textContent=id==='relic'?'3 focus':['skill','special','team'].includes(id)?'2 focus':pathMove?pathMove.cost+' focus':id==='attack'||id==='guard'?'+1 focus':id==='channel'?'+2 focus':'Objective';b.title=detail;b.setAttribute('aria-label',title+' · '+cost.textContent);b.append(icon,label,cost);const pathUnavailable=()=>SkillPaths.isAction(id)&&!SkillPaths.canUse(state,i,id);b.disabled=pathUnavailable()||!canAct||!!(window.ForestDirection&&!ForestDirection.actionAllowed(state,id))||(id==='objective'&&!objectiveAction?.available)||(id==='relic'?!LootRules.canUse(state.campaign,i):['skill','special','team'].includes(id)&&state.campaign.focus<2);b.onclick=()=>{if(pathUnavailable()||window.ForestDirection&&!ForestDirection.actionAllowed(state,id)||busy||state.hp[i]===0||state.campaign.acted.includes(i)||(id==='objective'&&!EncounterObjectives.action(state)?.available)||(id==='relic'?!LootRules.canUse(state.campaign,i):['skill','special','team'].includes(id)&&state.campaign.focus<2))return;$('acting-hero').value=String(i);$('acting-hero').onchange();$('combat-action').value=id;if(id==='skill'&&i===3)$('healing-target').value='auto';heroPlan();closeHeroMenu();$('hero-'+i).focus();};actions.append(b);}const heal=document.createElement('button');heal.textContent='Potion · '+state.campaign.potions+' left';heal.disabled=!state.campaign.potions||state.hp[i]>=maxHp(i);heal.onclick=()=>{if(busy)return;$('healing-target').value=String(i);potion();closeHeroMenu();openHeroMenu(state.actor);};actions.append(heal);const flee=document.createElement('button');flee.dataset.action='flee';const fleeLabel=document.createElement('strong'),fleeDetail=document.createElement('small');fleeLabel.textContent='Flee';fleeDetail.textContent='One dodge cue. A miss costs '+Math.min(250,Math.max(1,Math.ceil(encounter().damage*.25)))+' HP. Keep earned loot; this enemy resets.';flee.title=fleeDetail.textContent;const fleeEntry=document.createElement('p'),fleeHeading=document.createElement('strong');fleeHeading.textContent='Flee — ';fleeEntry.append(fleeHeading,fleeDetail);descriptions.append(fleeEntry);const fleeCost=document.createElement('small');fleeCost.textContent='Dodge to escape';flee.append(fleeLabel,fleeCost);flee.disabled=reviewPending||!!state.pendingEnemy;flee.onclick=()=>fleeBattle();if(!state.champions)actions.append(flee);const commandNav=commandTabs(actions);
  if(!state.hp[i]&&window.HeartBattle?.enabled(state)){
   const item=commandNav.querySelector('[data-group=items]');
   const skills=commandNav.querySelector('[data-group=skills]');
   if(skills)skills.disabled=true;
   $('hero-menu-status').textContent=state.campaign.potions?'Fallen · Use a potion':'Fallen · No potions';
   item?.click();
  }
 const arena=$('arena').getBoundingClientRect(),hero=$('hero-'+i).getBoundingClientRect();const width=Math.min(340,Math.max(240,arena.width-32));box.style.width=width+'px';box.style.left='20px';box.style.top='auto';box.style.bottom='22px';box.hidden=false;battleQuestion(false);window.BattleHud?.menu(true,i);$('hero-menu-close').textContent='×';$('hero-menu-close').setAttribute('aria-label','Use basic attack');window.ForestDirection?.menu(state,i);const first=[...commandNav.children].find(b=>!b.disabled);(first||$('hero-menu-close')).focus();}
$('hero-menu-close').onclick=()=>{const hero=menuHero;$('combat-action').value='attack';closeHeroMenu();heroPlan();if(hero!==null)$('hero-'+hero).focus();};
$('hero-command-menu').onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();$('hero-menu-close').onclick();}};

function healingTarget(){if(state?.champions)return state.champions.hero;const requested=Number($('healing-target').value);if($('battle').hidden||$('healing-target').value==='auto'||$('healing-target').value===''||!Number.isInteger(requested)||requested<0||requested>3){let lowest=0;state.hp.forEach((h,i)=>{if(h/maxHp(i)<state.hp[lowest]/maxHp(lowest))lowest=i;});return lowest;}return requested;}
// Village actions use the active forest slot and the regular rune costs.

function villageReady(){
 const later=state?.campaign?.heartJourney && state.phase==='world' && !busy && !mapVisitPending &&
  !JourneyGuide.traveling && !$('map-dialog').open && !$('mine-choice')?.open && !JourneyGuide.ui?.dialog.open;
 return !!(later||forestCanAct()) && !DungeonRules.active && !MouseNavigation.path.length && !$('studio-trails')?.open;
}
// Optional outings use this quest's existing save slot. A mill visit can
// continue under the outing, with the same tile and current road objective.
function guildReady(){
 return !!(window.GuildRoads&&state?.phase==='world'&&!state.lesson&&!state.champions&&
  (state.campaign.forestQuest||state.campaign.heartJourney)&&!state.campaign.dungeon&&
  !busy&&!mapVisitPending&&!JourneyGuide.traveling&&!$('map-dialog').open&&!$('mine-choice')?.open);
}
window.HearthvaleActions = {
 guildReady,
 guildPause(){if(!guildReady())return false;movementKeys.clear();MouseNavigation.clear();return true},
 guildSave(){if(!guildReady())return false;save();return true},
 guildParty(id,leader=false){
  if(!guildReady()||!GuildRoads.active())return false;
  const m=RosterSystem.members.find(m=>m.id===id);
  if(!m||!RosterSystem.unlocked(state.campaign,m))return false;
  const ok=leader?PartyAppearance.choose(state,id,true):RosterSystem.swap(state,m.role,id,true);
  if(ok){
   for(const unit of MapWalkers.renderers)unit.el.setAttribute('aria-label',HEROES[unit.index].name);
   save();window.MillRoad?.refreshParty?.()
  }
  return ok
 },
 guildBack(swapped){
  if(!guildReady())return;
  if(swapped&&!$('studio-trails')?.open)world();
  else {save();window.TrailStudy?.refresh()}
 },
 ready:villageReady,atCamp:atRosterCamp,current:()=>state, persist(){if(!villageReady())return false;save();return true},
 bankRunes(value){
  if(!villageReady())return false;
  state.campaign.bankRunes=!!value;
  save();return true;
 },
 restoreAuto(slot){
  if(!villageReady()||!['armor','weapon','accessory'].includes(slot))return false;
  if(state.campaign.manualSlots)delete state.campaign.manualSlots[slot];
  save();world();return true;
 },
 equip(role,id){
  // The restored village forge is a second equipment station for the forest quest.
  if(!villageReady()||!state.campaign.completed.includes('m0')||
     !document.querySelector('#hearthvale[open] #hv-panel:not([hidden]) #armory'))return false;
  if(!EquipmentLoot.equip(state,role,id,true))return false;
  const c=state.campaign;
  if(!c.manualSlots||typeof c.manualSlots!=='object')c.manualSlots={};
  c.manualSlots[EquipmentLoot.get(id).slot]=true;
  state.hp=state.hp.map((hp,i)=>Math.min(hp,maxHp(i)));
  save();world();return true;
 },
 exhibit(index){
  if(!villageReady()||!Number.isInteger(index)||index<0||index>3||!state.campaign.completed.includes('m'+index))return false;
  const home=state.campaign.forestQuest||state.campaign.heartJourney?.quest;
  if(!home)return false;
  home.exhibit=index;
  save();return true;
 },
 upgrade(i,kind){
  if(!villageReady()||!state.campaign.completed.includes('m0')||!Number.isInteger(i)||!HEROES[i]||!['power','vitality'].includes(kind))return false;
  return spendRune(i,kind,true);
 }
};
function spendRune(i,kind,village=false){if((!village&&!['victory','complete'].includes(state.phase))||!TacticalRules.runeUpgrade(state.campaign,i,kind))return false;if(kind==='vitality'&&state.hp[i]>0)state.hp[i]=Math.min(maxHp(i),state.hp[i]+8);log(HEROES[i].name+' gained '+kind+' rune rank '+state.campaign.runeLevels[i][kind]+'.');save();forgeUI();return true;}
function forgeUI(){const box=$('rune-upgrades');box.replaceChildren();$('rune-forge').hidden=state.phase==='defeat';$('rune-balance').textContent=state.campaign.runes+' runes available · earned through victories, bosses and perfect defenses';HEROES.forEach((hero,i)=>{const row=document.createElement('div'),name=document.createElement('strong');name.textContent=hero.name;row.append(name);for(const kind of ['power','vitality']){const level=state.campaign.runeLevels[i][kind],button=document.createElement('button');button.textContent=kind+' '+level+'/3'+(level<3?' · '+(level+1)+' runes':' · max');button.disabled=level>=3||state.campaign.runes<level+1;button.onclick=()=>spendRune(i,kind);row.append(button);}box.append(row);});}
function tacticalUI(){const c=state.campaign,p=profile(),inBattle=state.phase==='battle';$('battle').dataset.roundOver=String(!inBattle);if(!inBattle)for(const el of $('heroes').querySelectorAll('.hero')){el.dataset.ready=el.dataset.turn='false';el.dataset.turnLabel='';}$('combat-readiness').textContent=c.powerStrike?'POWER STRIKE READY · next damaging correct answer deals 2.5× damage':'Perfect defenses: '+(c.defenseChain||0)+'/3 · flawless multi-step defense also earns a Power Strike';$('enemy-traits').textContent=p.name+' · '+p.hint+' · Break '+c.stagger+'/3: three weakness hits interrupt the next enemy attack.';$('acting-hero').replaceChildren();HEROES.forEach((h,i)=>{const option=document.createElement('option');option.value=String(i);option.textContent=h.name+' · '+TacticalRules.types[i]+(c.acted.includes(i)?' · acted this round':'');option.disabled=state.hp[i]===0||c.acted.includes(i);$('acting-hero').append(option);});$('acting-hero').value=String(state.actor);$('acting-hero').disabled=busy;const selected=$('healing-target').value;$('healing-target').replaceChildren();const automatic=document.createElement('option');automatic.value='auto';automatic.textContent='Automatic · weakest ally';$('healing-target').append(automatic);HEROES.forEach((h,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=h.name+' · '+state.hp[i]+'/'+maxHp(i)+' HP';$('healing-target').append(o);});$('healing-target').value=['auto','0','1','2','3'].includes(selected)?selected:'auto';$('healing-target').disabled=busy;}
function talentsUI(){const c=state.campaign,used=Object.values(c.talents).reduce((a,b)=>a+b,0),points=Math.max(0,Math.min(9,state.level-1)-used),box=$('party-talents');box.replaceChildren();const p=document.createElement('p');p.textContent='Party talents · '+points+' unspent point(s) · Earn one point per level-up.';box.append(p);[['power','Power: +2 party damage per rank'],['vitality','Vitality: +8 maximum HP per hero per rank'],['insight','Insight: +1 starting focus per rank']].forEach(([key,label])=>{const b=document.createElement('button');b.textContent=label+' · '+c.talents[key]+'/3';b.disabled=points===0||c.talents[key]>=3;b.onclick=()=>{if(busy||state.level-1-Object.values(c.talents).reduce((a,b)=>a+b,0)<1||c.talents[key]>=3)return;c.talents[key]++;if(key==='vitality')state.hp=state.hp.map(h=>h+8);log('Learned a rank of '+key+'.');world();};box.append(b);});}
async function moonwell(choice){if(busy||!destination||destination.id!=='shrine'||!accessible(destination))return;busy=true;if(state.campaign.location!==destination.id)await moveParty(destination);state.campaign.location='shrine';state.campaign.moonwellChoice=choice;if(choice==='blessing'){state.hp=HEROES.map((_,i)=>maxHp(i));state.campaign.potions=Math.min(99,state.campaign.potions+1);state.treasure.push('Moonwell blessing');log('Accepted the Moonwell blessing: full healing and a potion.');}else{state.hp=state.hp.map((hp,i)=>Math.min(maxHp(i),hp+Math.ceil(maxHp(i)*.25)));state.treasure.push('Freed forest spirit');log('Freed the Moonwell spirit. It will reduce Guardian damage by 15%.');}state.campaign.completed.push('shrine');audio.play('heal');busy=false;world();mapOverlay('Moonwell '+(choice==='blessing'?'blessing':'spirit freed'),choice==='blessing'?'The blessing fully heals the party and grants a potion.':'The freed spirit promises to weaken the Guardian’s attacks by 15%.');}
let consumedDefenseKey=null;document.addEventListener('keydown',event=>{if(blockController.handleKey(event))consumedDefenseKey=event.code||event.key;},true);document.addEventListener('keyup',event=>{if(consumedDefenseKey===(event.code||event.key)){event.preventDefault();event.stopImmediatePropagation();consumedDefenseKey=null;}},true);
$('moonwell-blessing').onclick=()=>moonwell('blessing');$('moonwell-free').onclick=()=>moonwell('spirit');
$('acting-hero').onchange=()=>{const i=Number($('acting-hero').value);if(busy||!Number.isInteger(i)||i<0||i>3||state.hp[i]===0||state.campaign.acted.includes(i))return;state.actor=i;save();update();$('turn').textContent='Turn '+state.turn+' · '+HEROES[i].name+' is ready';};
$('chapter-picker').onchange=()=>{if(busy||DungeonRules.active||JourneyGuide.traveling)return;const i=Number($('chapter-picker').value);if(Number.isInteger(i)&&i>=0&&i<JOURNEY_CHAPTERS.length&&i!==state.campaign.viewChapter&&stage()>=JOURNEY_CHAPTERS[i].start&&RequiredStory.canVisit(state.campaign,i)){void JourneyGuide.transition('Following the road to '+JOURNEY_CHAPTERS[i].name,()=>arriveRegion(i));}};$('travel').onclick=travel;$('camp-rest').onclick=rest;$('map-potion').onclick=potion;$('battle-potion').onclick=potion;
$('open-skill-paths').onclick=()=>{if(busy||state?.phase!=='world')return;SkillPaths.tab=state.campaign.playerHero.role;rosterUI();mapOverlay(null,null,true);$('skill-paths').scrollIntoView?.({block:'start'});};$('camp-go-skills').onclick=()=>{if(!state)return;SkillPaths.render($('skill-paths'),state,atRosterCamp(),()=>{save();world();mapOverlay(null,null,true);$('skill-paths').scrollIntoView?.({block:'start'});});$('skill-paths').scrollIntoView?.({block:'start'});};$('start').onclick=async()=>{KEY=campaignSlot;const previous=readSave();if(previous&&$('start').dataset.confirm!=='yes'){$('start').dataset.confirm='yes';$('start').textContent='Confirm new adventure';$('save-note').textContent='Click again to replace your saved adventure.';return;}$('start').disabled=true;try{window.GameDiagnostics?.clear();if(campaignSlot==='web-wizardry-frostpeak-campaign-v1')await FrostpeakCampaignMine.load();start();$('start').dataset.confirm='no';$('start').textContent='Start full campaign →';}catch(error){state=previous;window.GameDiagnostics?.report(error);$('save-note').textContent='The adventure could not start. Your earlier saved game has been kept. '+error.message;}finally{$('start').disabled=false;}};$('continue').onclick=async()=>{KEY=campaignSlot;if(campaignSlot==='web-wizardry-frostpeak-campaign-v1'){$('continue').disabled=true;try{await FrostpeakCampaignMine.load();}catch(error){$('save-note').textContent=error.message;return;}finally{$('continue').disabled=false;}}state=readSave();if(state)resume();};$('continue-teacher').onclick=()=>{KEY='web-wizardry-teacher-save-v1';state=readSave();if(state)resume();};$('next-question').onclick=finishReview;$('advance').onclick=async()=>{if(busy||!state||!['victory','complete','defeat'].includes(state.phase))return;if(state.phase==='victory'&&state.campaign.pendingJourney&&nodes.find(n=>n.id===state.campaign.battleNode)?.hidden){const trip=state.campaign.pendingJourney,n=nodes.find(n=>n.id===trip.to);state.campaign.viewChapter=trip.chapter;state.campaign.location=trip.from;state.campaign.resumeRoad=true;world();destination=n;await travel();return;}if(state.phase==='complete'){if(ForestAdventure.active(state)||state.campaign.heartJourney)world();else start(state.lesson||null);return;}if(state.phase==='defeat'){state.hp=HEROES.map((_,i)=>maxHp(i));state.enemyHp=encounter().hp;state.campaign.focus=state.campaign.talents.insight;resetEncounter(state.campaign);state.turn=1;state.actor=0;state.phase='battle';delete state.pendingEnemy;ForestAdventure.prepareBattle(state,true);save();battle();return;}if(state.campaign.nextChapter!==undefined&&!RequiredStory.canVisit(state.campaign,state.campaign.nextChapter)){delete state.campaign.nextChapter;world();return;}if(state.campaign.nextChapter!==undefined)delete state.campaign.nextChapter;world();};$('menu').onclick=title;$('home').onclick=e=>{e.preventDefault();if(!busy)title();};$('sound').onclick=async()=>{$('sound').disabled=true;const on=await audio.toggle();$('sound').disabled=false;$('sound').textContent=on?'Sound on':audio.error?'Sound unavailable':'Sound off';if(audio.error)$('audio-settings').open=true;$('sound').setAttribute('aria-pressed',String(on));$('audio-note').textContent=audio.error|| (on?'Music and effects are ready.':'Sound is muted.');};

function refreshMovement(){const scene=$('game').dataset.scene;if(scene==='battle'){renderers.forEach(r=>r.setState(r.state||'idle',true));if(enemyRenderer)enemyRenderer.setState(enemyRenderer.state||'idle',true);}for(const [parent,active] of [['prologue-party','prologue'],['arrival-party','arrival'],['journey-party','journey'],['map-party','world']])if(scene===active)$(parent)._storyRenderers?.forEach(r=>r.setState(r.state||'idle',true));}
$('movement-mode').value=MotionPreference.mode;$('movement-mode').onchange=()=>{MotionPreference.set($('movement-mode').value);refreshMovement();$('audio-note').textContent=MotionPreference.reduced()?'Still poses are selected. Choose Full animation to see movement.':'Character animation is enabled.';};
$('restore-playback').onclick=async()=>{$('restore-playback').disabled=true;MotionPreference.set('full');$('movement-mode').value='full';refreshMovement();audio.timing=true;if($('timing-sounds'))$('timing-sounds').checked=true;audio.setVolume('effects',.65);audio.setVolume('music',.35);audio.setMusic(true);$('effects-volume').value=65;$('music-volume').value=35;$('effects-level').textContent='65%';$('music-level').textContent='35%';$('music-enabled').checked=true;const on=audio.enabled?await audio.unlock():await audio.toggle();$('sound').textContent=on?'Sound on':'Sound unavailable';$('sound').setAttribute('aria-pressed',String(on));$('audio-note').textContent=audio.error||'Full animation is on. Music and effects are enabled.';$('restore-playback').disabled=false;};
$('test-audio').onclick=async()=>{if(!audio.enabled)await $('sound').onclick();else await audio.unlock();if(audio.enabled)audio.play('victory');$('audio-note').textContent=audio.error||'Playing the test cue. If it is silent, check the tab mute and device volume.';};
$('music-enabled').checked=audio.music;$('effects-volume').value=Math.round(audio.volume*100);$('music-volume').value=Math.round(audio.musicVolume*100);$('effects-level').textContent=$('effects-volume').value+'%';$('music-level').textContent=$('music-volume').value+'%';
$('music-enabled').onchange=()=>{audio.setMusic($('music-enabled').checked);};for(const [id,channel,label] of [['effects-volume','effects','effects-level'],['music-volume','music','music-level']])$(id).oninput=()=>{audio.setVolume(channel,Number($(id).value)/100);$(label).textContent=$(id).value+'%';};
document.addEventListener('visibilitychange',()=>{audio.visibility(document.hidden);blockController.visibility();});document.addEventListener('pointerdown',()=>{if(audio.enabled&&audio.ctx?.state==='suspended')audio.unlock();},{passive:true});
document.addEventListener('keydown',e=>{if(audio.enabled&&audio.ctx?.state==='suspended')audio.unlock();if($('battle').hidden)return;if(blockController.active)return;if(e.repeat||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('input,select,textarea,dialog,details[open],[contenteditable]'))return;
if(!busy&&['1','2','3','4'].includes(e.key)){
 const button=$('answers').children[Number(e.key)-1];
 if(button?.getClientRects().length&&!button.disabled){e.preventDefault();button.click();}
}else if(e.key==='Enter'&&!$('next-question').hidden&&!e.target.closest?.('button,a,summary'))$('next-question').click();});
window.GameAppearance={refresh(){if(!state||busy||reviewPending||state.pendingEnemy)return;RosterSystem.apply(state);resume();}};
window.GameModes={title,showTeacher(){show('teacher');},startTeacher(lesson){if(!window.validLesson(lesson))return;KEY='web-wizardry-teacher-save-v1';start(JSON.parse(JSON.stringify(lesson)));},startLinked(lesson,id){if(!window.validLesson(lesson)||!/^[a-f0-9]{64}$/.test(id))return;KEY='web-wizardry-assignment-'+id;start(JSON.parse(JSON.stringify(lesson)),lesson.route==='forest');},hasLinkedSave(id){if(!/^[a-f0-9]{64}$/.test(id))return false;const old=KEY;KEY='web-wizardry-assignment-'+id;const found=readSave();KEY=old;return !!found;},continueLinked(id){if(!/^[a-f0-9]{64}$/.test(id))return;KEY='web-wizardry-assignment-'+id;state=readSave();if(state)resume();}};title();
$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if($('game').requestFullscreen)await $('game').requestFullscreen();else $('save-status').textContent='Use your browser fullscreen shortcut (F11).';}catch{$('save-status').textContent='Fullscreen unavailable here. Open the game directly or use F11.';}};document.addEventListener('fullscreenchange',()=>{$('fullscreen').textContent=document.fullscreenElement?'Exit fullscreen':'Fullscreen';$('fullscreen').setAttribute('aria-pressed',String(!!document.fullscreenElement));if(state?.phase==='world')updateWorldCamera();if(blockController.active)placeEnemyDefenseCue();});


function enterAdventureFullscreen(){if(window.navigator?.userActivation?.isActive===false)return;if(!document.fullscreenElement&&$('game').requestFullscreen){try{const pending=$('game').requestFullscreen();pending?.catch(()=>{});}catch{}}}
for(const id of ['start','continue','continue-teacher','begin-chapter','begin-encounter']){const button=$(id),previous=button.onclick;if(previous)button.onclick=function(event){enterAdventureFullscreen();return previous.call(this,event);};}


function stopExploration(){firstStep=0;MouseNavigation.clear();MapWalkers.destroy();patrolRenderer?.destroy();patrolRenderer=null;if($('forest-patrol'))$('forest-patrol').hidden=true;explorationEpoch++;if(explorationFrame!==null&&window.cancelAnimationFrame)window.cancelAnimationFrame(explorationFrame);explorationFrame=null;explorationTime=0;movementKeys.clear();}
function startExploration(){window.RoamingWorld?.bind(state.campaign);revealDiscoveries();if(ForestWorld.active(state.campaign.viewChapter)&&stage()>=chapter().start+1&&RoadRules.available(state.campaign)){patrolRenderer=new CharacterRenderer($('forest-patrol'),{...EnemyRoster.resolve(state.campaign.viewChapter*4),id:'forest-patrol-actor'});patrolRenderer.setState('walk');}if(!window.requestAnimationFrame)return;const token=explorationEpoch;
 // The party, patrols and scenery keep moving on wall time. When the party
 // rests, don't redraw the entire world at the display's refresh rate.
 let resting=false;
 const tick=time=>{
  if(token!==explorationEpoch)return;
  const idle=!movementKeys.size&&!MouseNavigation.path.length;
  if(idle&&resting&&explorationTime&&time-explorationTime<48){
   explorationFrame=window.requestAnimationFrame(tick);return
  }
  // Don't convert a pause before a new input into a large first step.
  const seconds=explorationTime?Math.min(resting&&!idle?.02:.08,(time-explorationTime)/1000):0;
  explorationTime=time;resting=idle;
  const mouseGoal=MouseNavigation.path[0],mouseAt=coordinates(state.campaign.location),clickDirection=mouseGoal?{dx:mouseGoal.x-mouseAt.x,dy:mouseGoal.y-mouseAt.y}:{dx:0,dy:0};if($('mouse-destination').hidden===!!MouseNavigation.path.length)$('mouse-destination').hidden=!MouseNavigation.path.length;exploreStep(seconds,movementKeys.size?(movementKeys.has('right')?1:0)-(movementKeys.has('left')?1:0):clickDirection.dx,movementKeys.size?(movementKeys.has('down')?1:0)-(movementKeys.has('up')?1:0):clickDirection.dy);if(token===explorationEpoch&&state?.phase==='world'&&$('game').dataset.scene==='world')explorationFrame=window.requestAnimationFrame(tick);};explorationFrame=window.requestAnimationFrame(tick);}
function revealDiscoveries(){
 if(!state)return;
 updateBossGate();const p=coordinates(state.campaign.location);
 for(const b of $('map-nodes').children){
  const n=nodes.find(n=>n.id===b.dataset.node);if(!n)continue;
  const done=state.campaign.completed.includes(n.id);
  const known=done||ExploreRules.near(p,n.global?camp():n,4);
  const label=known?(done?'✓ ':n.kind==='loot'?'✧ ':'')+n.name:'?';
  const title=known?n.name:'';
  if(b.dataset.goal!=='false')b.dataset.goal='false';
  if(b.dataset.optional!==String(!!n.forestFind))b.dataset.optional=String(!!n.forestFind);
  if(b.title!==title)b.title=title;
  if(b.hidden===known)b.hidden=!known;
  if(b.textContent!==label)b.textContent=label
 }
}
async function discover(n){if(mapVisitPending||busy||state.phase!=='world')return;directDiscovery=true;if(['battle','merchant','shrine'].includes(n.kind))movementKeys.clear();try{await visitNode(n);}catch(error){window.GameDiagnostics?.report(error);}finally{directDiscovery=false;}}
async function walkingAmbush(roamingId=null){if(GamePlaytest.noFights())return;const id=roamingId||'road'+state.campaign.viewChapter;if(EscapeRules.suppressed(state.campaign,id))return;patrolCooldown=8;if(busy||mapVisitPending||state.phase!=='world'||(!roamingId&&!RoadRules.available(state.campaign))||state.campaign.completed.includes(id))return;const n=nodes.find(n=>n.id===id);if(!n)return;busy=true;movementKeys.clear();state.encounter=n.encounter;state.campaign.battleNode=n.id;state.enemyHp=encounter().hp;state.phase='arrival';state.campaign.focus=state.campaign.talents.insight;state.campaign.shield=0;state.campaign.acted=[];state.campaign.streak=0;resetEncounter(state.campaign);state.actor=state.hp.findIndex(h=>h>0);if(state.actor<0){state.hp=HEROES.map((_,i)=>maxHp(i));state.actor=0;}explorationDistance=0;PartyRoles.reset(state.campaign);save();await arrival(true);}
function discoverOnTrail(node){
 movementKeys.clear();MouseNavigation.clear();
 save();void discover(node)
}
function exploreStep(seconds,dx,dy){
 if(window.GuildRoads?.active()||window.Riverlight?.active()||$('hearthvale')?.open||$('trail-find')?.open||$('relic-book')?.open){movementKeys.clear();return}
 if(window.MillRoad&&state?.phase==='world'){
  if($('studio-trails')?.open)return;
  if(!$('mill-road').hidden)MillRoad.tick(coordinates(state.campaign.location));
  if($('studio-trails')?.open)return;
 }
 if(!state||state.phase!=='world'||$('game').dataset.scene!=='world'||busy||mapVisitPending||JourneyGuide.traveling||JourneyGuide.ui?.dialog.open||$('map-dialog').open||$('mine-choice')?.open)return;const visible=nodes.filter(n=>DungeonRules.visible(n)&&(n.global||n.chapter===state.campaign.viewChapter)).map(n=>n.global?camp():n),p=coordinates(state.campaign.location),barriers=RegionGates.open(state.campaign.viewChapter,state.campaign.completed)?[]:[RegionGates.gate(state.campaign.viewChapter)],stepTime=seconds*(window.PartyMotion?.pace?.(firstStep,(ForestAdventure.active(state) ? .252 : .369)/(!movementKeys.size&&MouseNavigation.path.length&&window.TrailStudy?1.45:1),!movementKeys.size&&window.TrailStudy?MouseNavigation.path:null,p)??1),q=!movementKeys.size&&MouseNavigation.path.length?MouseNavigation.advance(MapRoutes.graphs[state.campaign.viewChapter],p,window.TrailStudy?stepTime*1.45:stepTime,barriers):ExploreRules.move(MapRoutes.graphs[state.campaign.viewChapter],p,dx,dy,stepTime,barriers),moved=Math.hypot(q.x-p.x,q.y-p.y);firstStep=moved>.001?firstStep+seconds:0;if(moved>0.001&&ForestAdventure.active(state))state.campaign.forestQuest.walkingSeconds+=seconds;if(moved>0.001)audio.footstep?.(state.campaign.viewChapter,!!state.campaign.dungeon);state.campaign.explorePosition={...q,chapter:state.campaign.viewChapter};walkingTime+=seconds;window.TeacherPlaytestUI?.position(q);MapWalkers.update(q,q.x-p.x,q.y-p.y,moved>0,walkingTime);updateWorldCamera();updateTravelOffer(q,visible);if(moved>.001&&window.WorldDoors?.step(q,travelOffer,interactNearby))return;if(moved)explorationDistance+=moved;revealDiscoveries();
 // A click on a feature and the local E action are explicit choices.
 // Passing a cache or reloading beside it never collects it in an adventure.
 const aimed=window.TrailStudy?.directedTarget?.();
 if(aimed&&moved){
  const selected=visible.find(n=>n.id===aimed);
  if(selected&&selected.kind!=='battle'&&visitAtFeet(selected))return
 }
 const cache=!window.TrailStudy&&visible.find(n=>n.autoLoot&&Math.abs(q.x-n.x)<.72&&Math.hypot((q.x-n.x)*1.5,q.y-n.y)<.85&&accessible(n)&&ForestWorld.stepClear(q,n,barriers));
 if(cache){void discover(cache);return}
 // Optional guards wait for a click or the local E action. Patrols and
 // story enemies can still challenge the party on the road.
 const passing=n=>aimed!==n.id&&(window.WorldDoors?.guardsPlace(n)||
   aimed&&state.campaign.heartJourney&&n.kind==='battle'&&/^m\d+$/.test(n.id));
 const nearby=visible.filter(n=>(!window.TrailStudy||n.kind==='battle')&&!passing(n)&&!window.ForestPatrols?.roams(state.campaign,n)&&!['dungeon','dungeon-exit','forest-find'].includes(n.kind)&&!(ForestAdventure.active(state)&&n.kind==='merchant')&&(!GamePlaytest.noFights()||n.kind!=='battle')&&accessible(n)&&(window.ExplorationLayout?.active()?ExplorationLayout.approach(state.campaign,q,n):ExploreRules.near(q,n,n.radius||(ForestWorld.active(state.campaign.viewChapter)?n.kind==='battle'?1.9:2.5:4)))).sort((a,b)=>Math.hypot((q.x-a.x)*1.5,q.y-a.y)-Math.hypot((q.x-b.x)*1.5,q.y-b.y))[0];if(lastDiscovery&&!visible.some(n=>n.id===lastDiscovery&&ExploreRules.near(q,n,7)))lastDiscovery=null;if(nearby&&nearby.id!==lastDiscovery){lastDiscovery=nearby.id;$('explore-tip').textContent='Discovered: '+nearby.name;if(!GamePlaytest.noFights()||nearby.kind==='dungeon'){discoverOnTrail(nearby);return;}}const caught=window.RoamingWorld?.update(state.campaign,q,seconds);if(caught&&!(window.TrailStudy?.destination&&MouseNavigation.path.length&&caught!==TrailStudy.destination)){save();void walkingAmbush(caught);return;}if(patrolRenderer){patrolTime+=seconds;patrolCooldown=Math.max(0,patrolCooldown-seconds);const patrol=WorldCamera.patrol(patrolTime),el=$('forest-patrol');el.style.left=patrol.x+'%';el.style.top=patrol.y+'%';el.hidden=patrolCooldown>0||!ExploreRules.near(q,patrol,14);if(!el.hidden&&ExploreRules.near(q,patrol,3)){save();void walkingAmbush();return;}}if(explorationDistance>=30&&RoadRules.available(state.campaign)&&!ForestWorld.active(state.campaign.viewChapter)){explorationDistance=0;save();if(Math.random()<.35)void walkingAmbush();}walkingSaveTime+=seconds;if(moved&&walkingSaveTime>=1.5){walkingSaveTime=0;save();}}
const directionFor=key=>({ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right'}[key]);
document.addEventListener('keydown',event=>{if(state?.phase!=='world'||$('game').dataset.scene!=='world'||document.querySelector('dialog[open],#audio-settings[open]')||event.altKey||event.ctrlKey||event.metaKey||event.target?.closest?.('input,select,textarea,dialog'))return;const direction=directionFor(event.key)||directionFor(event.key.toLowerCase());if(direction){event.preventDefault();MouseNavigation.clear();movementKeys.add(direction);}});
document.addEventListener('keyup',event=>{const direction=directionFor(event.key)||directionFor(event.key.toLowerCase());if(direction)movementKeys.delete(direction);});
window.addEventListener?.('blur',()=>movementKeys.clear());document.addEventListener('visibilitychange',()=>{if(document.hidden)movementKeys.clear();});
for(const direction of ['up','left','down','right']){const button=$('walk-'+direction);button.onpointerdown=event=>{event.preventDefault();MouseNavigation.clear();button.setPointerCapture?.(event.pointerId);movementKeys.add(direction);};button.onpointerup=button.onpointercancel=button.onlostpointercapture=()=>movementKeys.delete(direction);}
function visitAtFeet(n){
 if(n?.id==='guardian-chest')return !!ForestAdventure.claimHeart?.();
 if(n?.riverlight)return !!window.Riverlight?.approach(n,coordinates(state.campaign.location));
 if(n?.guild){
  if(busy||mapVisitPending||state?.phase!=='world'||JourneyGuide.traveling||!window.GuildRoads)return false;
  const p=coordinates(state.campaign.location);
  if(ExplorationLayout.distance(p,n)>1.55)return false;
  return GuildRoads.approach(n,p);
 }
 if(!n||busy||mapVisitPending||JourneyGuide.traveling||!accessible(n))return false;
 const c=state.campaign,p=coordinates(c.location);
 if(ExplorationLayout.distance(p,n)>1.45||!ForestWorld.stepClear(p,n,RegionGates.open(c.viewChapter,c.completed)?[]:[RegionGates.gate(c.viewChapter)]))return false;
 if(travelOffer?.id===n.id){interactNearby();return true}
 if(window.TrailStudy?!n.exitLabel&&!['dungeon','dungeon-exit','region-link','battle','merchant'].includes(n.kind):
    ['search-scenery','world-service','side-event','mine-event','puzzle','spring','shrine','crypt-search','loot','dungeon-cache'].includes(n.kind)||n.autoLoot){
  discoverOnTrail(n);return true
 }
 return false
}
window.GameExploration={step:exploreStep,stop:stopExploration,canVisit:accessible,visitAtFeet};JourneyGuide.onsettled=()=>movementKeys.clear();


let mapViewportSize=null,lastWorldFrame=null;
function updateWorldCamera(){if(!state||state.phase!=='world')return;const viewport=mapViewportSize||(mapViewportSize=document.getElementById('map-viewport').getBoundingClientRect()),width=viewport.width||window.innerWidth||1000,height=viewport.height||window.innerHeight||700,size=WorldCamera.size(state.campaign.viewChapter,width,height),p=coordinates(state.campaign.location),camera=WorldCamera.follow(p,size,{width,height}),map=$('forest-map');const pixel=Math.min(2,window.devicePixelRatio||1);camera.x=Math.round(camera.x*pixel)/pixel;camera.y=Math.round(camera.y*pixel)/pixel;lastWorldFrame={width,height,size,camera,p};PartyTrail.spacing=5800/size.height;if(map.style.width!==size.width+'px')map.style.width=size.width+'px';if(map.style.height!==size.height+'px')map.style.height=size.height+'px';map.style.transform='translate('+(-camera.x)+'px,'+(-camera.y)+'px)';if(!ForestWorld.active(state.campaign.viewChapter)){
 ForestRenderer.paintedOverview=null;
 $('world-overview').style.backgroundImage='url("'+chapter().map+'")'
}
const box=$('overview-view');box.style.left=camera.x/size.width*100+'%';box.style.top=camera.y/size.height*100+'%';box.style.width=width/size.width*100+'%';box.style.height=height/size.height*100+'%';positionDiscoveryNotice();RootboundExplore.reveal(p,state.campaign);// Share the camera snapshot so terrain and actors use exactly the same frame.
JourneyGuide.update(state,p,{width,height,size,camera});ForestRenderer.cameraFrame={width,height,size,camera};try{ForestRenderer.render(p,state.campaign,walkingTime);}finally{ForestRenderer.cameraFrame=null;}}
window.addEventListener?.('resize',()=>{mapViewportSize=null;if(state?.phase==='world')updateWorldCamera();if(blockController.active)placeEnemyDefenseCue();});


function updateBossGate(){
 const chapter=state.campaign.viewChapter,gate=RegionGates.gate(chapter),el=$('boss-route-gate');
 const open=RegionGates.open(chapter,state.campaign.completed),remaining=RegionGates.remaining(chapter,state.campaign.completed);
 if(el.hidden!==open)el.hidden=open;
 el.style.left=gate.x+'%';el.style.top=gate.y+'%';
 const hint=window.SideAdventures?.active?.gateHint,label=$('boss-gate-label');
 const description=hint&&!open?'Sealed supply terrace':'Sealed passage · '+remaining.length+' battles remain';
 if(label.textContent!==description)label.textContent=description;
 if(!open&&ExploreRules.near(coordinates(state.campaign.location),gate,10)){
  const tip=hint||('Clear the remaining battles to open this passage: '+remaining.map(n=>n.name).join(', '));
  if($('explore-tip').textContent!==tip)$('explore-tip').textContent=tip
 }
}


try{$('visual-trial-start').hidden=new URL(location.href).searchParams.get('visualtest')!=='1';}catch{}
$('visual-trial-start').onclick=async()=>{if(busy)return;enterAdventureFullscreen();KEY='web-wizardry-visual-trial-v1';start();state.phase='arrival';state.encounter=0;state.campaign.battleNode='visual-trial';state.campaign.viewChapter=0;state.hp=HEROES.map((_,i)=>maxHp(i));state.campaign.potions=10;state.campaign.focus=2;state.enemyHp=encounter().hp;save();busy=true;try{if(window.RegionLoader)await RegionLoader.prepare(0,0);state.phase='battle';battle();}finally{busy=false;}};
$('trial-quality').onchange=()=>VisualTrial.quality($('trial-quality').value);
$('trial-report').onclick=()=>{const blob=new Blob([VisualTrial.report()],{type:'text/plain'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='asterfall-chromebook-test.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};


window.GameProgress={activeSlot(){return KEY;},validate(data){return decodeSave(JSON.stringify(data));},resetAccount(){state=null;KEY=campaignSlot;title();},exportData(){return ProgressCare.snapshot(KEY,readSave)},restoreData(file){if(!file||file.format!=='asterfall-progress'||file.version!==1||!/^web-wizardry-(v1|studio-v1|studio-quest-preview-v1|frostpeak-campaign-v1|forest-v1|elderfall-v1|built-map-v1|wildwood-v1|wildwood-valley-v1|teacher-save-v1|visual-trial-v1|assignment-[a-f0-9]{64})$/.test(file.slot||''))throw Error('Choose an Asterfall progress backup file.');ProgressCare.checkRoute(file,KEY,state);
if(file.slot==='web-wizardry-studio-v1'&&!window.StudioForest)throw Error('Open the Studio map before restoring this backup.');const paintedSlot='web-wizardry-frostpeak-campaign-v1';if((file.slot===paintedSlot&&campaignSlot!==paintedSlot)||(file.slot===defaultCampaignSlot&&campaignSlot===paintedSlot))throw Error('Open the matching campaign before restoring this progress file.');if(file.slot===paintedSlot&&!FrostpeakCampaignMine.ready)throw Error('Start or continue the painted campaign before restoring this save.');const gorgeSlot='web-wizardry-elderfall-v1';
if((file.slot===gorgeSlot&&ForestAdventure.slot!==gorgeSlot)||(ForestAdventure.slot===gorgeSlot&&file.data?.adventure==='forest-quest'&&file.slot!==gorgeSlot&&!(file.slot===KEY&&KEY.startsWith('web-wizardry-assignment-')&&state?.adventure==='forest-quest'&&state.lesson?.route==='forest')))throw Error('Open the matching forest map before restoring this backup.');
const valleySlot='web-wizardry-wildwood-valley-v1';if((file.slot===valleySlot)!==(ForestAdventure.slot===valleySlot))throw Error('Open the matching map before restoring this progress file.');const restored=decodeSave(JSON.stringify(file.data),file.slot);if(!restored)throw Error('This progress file could not be read. Your current progress is unchanged.');if(busy&&!reviewPending)throw Error('Finish the current action before restoring progress.');const previous=localStorage.getItem(file.slot);if(previous!==null)localStorage.setItem(file.slot+(decodeSave(previous,file.slot)?'-backup':'-before-update'),previous);
 localStorage.setItem(file.slot,JSON.stringify(restored));ProgressCare.discard(file.slot);
 const reload=document.documentElement.hasAttribute('data-full-quest')&&
  (document.querySelector('#guild-roads[open],#studio-trails[open],#riverlight[open]')||
   ProgressCare.route(restored)!==(window.HeartCampaign?'campaign':window.RavenValley?'valley':'gorge'));
 if(reload){
  if(file.slot===KEY)replacedQuest=state;
  try{location.reload()}catch(e){replacedQuest=null;throw e}
  return restored
 }
 KEY=file.slot;state=restored;resume();return restored;}};
$('download-progress').onclick=()=>{try{const data=GameProgress.exportData(),blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='asterfall-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$('progress-file-message').textContent='Progress downloaded. Keep this file in your Google Drive or another lasting location.';}catch(error){$('progress-file-message').textContent=error.message;}};
$('restore-progress').onclick=()=>$('progress-file').click();$('progress-file').onchange=async event=>{try{const file=event.target.files?.[0];if(!file)return;if(file.size>3000000)throw Error('That file is too large for a progress backup.');const progress=JSON.parse(await file.text());if(campaignSlot==='web-wizardry-frostpeak-campaign-v1'&&campaignSlot===progress?.slot)await FrostpeakCampaignMine.load();GameProgress.restoreData(progress);$('progress-file-message').textContent='Progress restored.';}catch(error){$('progress-file-message').textContent=error.message;}finally{$('progress-file').value='';}};

// Teacher-only sandbox operations retain the existing real walking and combat pipeline.
const PLAYTEST_KEY='web-wizardry-playtest-v1';let playtestAuthorized=false;
window.GamePlaytest={
 authorize(code){if(code!=='2373')return false;playtestAuthorized=true;return true;},
 authorized(){return playtestAuthorized;},active(){return playtestAuthorized&&KEY===PLAYTEST_KEY&&!!state?.campaign?.playtest;},
 noFights(){return this.active()&&state.campaign.playtest.noFights===true;},
 showFloor(){return this.active()&&state.campaign.playtest.showFloor===true;},
 setShowFloor(enabled){if(!this.active()||busy||reviewPending||state.phase!=='world')return false;state.campaign.playtest.showFloor=enabled===true;ForestRenderer._openLayout=null;save();world();return true;},
 setNoFights(enabled){if(!this.active()||busy||reviewPending||state.phase!=='world')return false;state.campaign.playtest.noFights=enabled===true;save();world();return true;},
 settings(){if(!this.active())return null;const settings=JSON.parse(JSON.stringify(state.campaign.playtest));settings.area=state.campaign.dungeon?'dungeon:'+state.campaign.dungeon.id:'world:'+state.campaign.viewChapter;return settings;},
 pause(){if(!this.active())return true;if(busy||reviewPending)return false;if(state.phase==='world'&&$('game').dataset.scene==='world')stopExploration();return true;},
 resumeAfterMenu(){if(this.active()&&state.phase==='world'&&$('game').dataset.scene==='world')startExploration();},
 areas(){return [...JOURNEY_CHAPTERS.map((c,chapter)=>({id:'world:'+chapter,name:'World '+(chapter+1)+' · '+c.name,chapter})),{id:'dungeon:rootbound',name:'Destination · Rootbound Sanctuary',chapter:0,dungeon:'rootbound'},{id:'dungeon:frostmine',name:'Destination · Lost Expedition Works',chapter:1,dungeon:'frostmine'},...SideAdventures.specs.map(s=>({id:'dungeon:'+s.id,name:'Destination · '+s.name,chapter:s.chapter,dungeon:s.id}))];},
 battles(){return nodes.filter(n=>n.kind==='battle'&&n.id!=='visual-trial'&&!/^road\d+$/.test(n.id)).map(n=>({id:n.id,name:JOURNEY_CHAPTERS[n.chapter].name+' · '+n.name,chapter:n.chapter,dungeon:n.dungeon||null}));},
 async launch(options={}){if(!playtestAuthorized)return false;
 const area=this.areas().find(a=>a.id===(options.area||'world:0')),node=options.battle?nodes.find(n=>n.kind==='battle'&&n.id===options.battle):null;if(!area||options.battle&&!node)throw Error('Choose an available playtest destination.');
 const chapter=node?.chapter??area.chapter,dungeon=node?.dungeon||(!node?area.dungeon:null),level=options.level===undefined||options.level==='auto'?Math.min(20,1+chapter*4):Number(options.level),gear=options.gear||'basic';if(!Number.isInteger(level)||level<1||level>20||!['basic','chapter','maximum'].includes(gear))throw Error('Choose a level from 1–20 and a valid equipment preset.');
 const lesson=options.lesson&&window.validLesson?.(options.lesson)?JSON.parse(JSON.stringify(options.lesson)):null;
 show('title');KEY=PLAYTEST_KEY;start(lesson);const c=state.campaign;c.completed=nodes.filter(n=>/^m\d+$/.test(n.id)&&n.encounter<chapter*4).map(n=>n.id);c.playerHero.chosen=true;c.playerHero.name='Playtester';c.location='entry';c.viewChapter=chapter;c.playtest={version:1,area:node?(dungeon?'dungeon:'+dungeon:'world:'+chapter):area.id,level,gear,openGates:options.openGates!==false,noFights:!node&&options.noFights===true,showFloor:options.showFloor===true};
 state.level=level;state.xp=(level-1)*120;state.gold=9999;c.potions=99;c.runes=999;const rank=gear==='maximum'?3:gear==='chapter'?Math.min(3,chapter):0;
 c.runeLevels.forEach(g=>{g.power=rank;g.vitality=rank;});for(const g of c.progression.gear){g.weapon=gear==='maximum'?12:gear==='chapter'?Math.min(12,chapter*3):0;g.armor=gear==='maximum'?8:gear==='chapter'?Math.min(8,chapter*2):0;g.assault=gear==='basic'?0:Math.min(5,chapter+1);g.support=gear==='basic'?0:Math.min(5,chapter+1);}for(const key of Object.keys(c.progression.materials))c.progression.materials[key]=999;
 c.equipmentLoot.owned=gear==='basic'?[]:EquipmentLoot.catalog.filter(item=>{const source=nodes.find(n=>n.id===item.source),expedition=/roaming-expedition-(\d)/.exec(item.source);return gear==='maximum'||source&&source.chapter<=chapter||expedition&&+expedition[1]<=chapter;}).map(i=>i.id);
 c.equipmentLoot.claimed=[...new Set(c.completed.filter(id=>EquipmentLoot.catalog.some(item=>item.source===id)))];
 const used=new Set();c.equipmentLoot.loadouts=HEROES.map((h,role)=>Object.fromEntries(['weapon','armor','accessory'].map(slot=>{const candidates=c.equipmentLoot.owned.map(id=>EquipmentLoot.get(id)).filter(i=>i.slot===slot&&(i.role===null||i.role===role)&&!used.has(i.id)).sort((a,b)=>(b.damage+b.hp*.2+b.skill*100)-(a.damage+a.hp*.2+a.skill*100)),item=candidates[0];if(item)used.add(item.id);return [slot,item?.id||null];})));
 if(dungeon&&c.playtest.openGates){for(const id of dungeon==='rootbound'?['crypt-runes','crypt-hidden-latch','crypt-winch']:dungeon==='frostmine'?['frostmine-lock']:[dungeon+'-puzzle'])if(nodes.some(n=>n.id===id)&&!c.completed.includes(id))c.completed.push(id);}
 if(dungeon){const entrance=nodes.find(n=>n.id===(dungeon==='rootbound'?'crypt-entrance':dungeon==='frostmine'?'frostmine-entrance':dungeon+'-entrance'));c.dungeon={id:dungeon,returnPosition:{x:entrance?.x||50,y:entrance?.y||85,chapter},returnLocation:entrance?.id||'entry'};}
 DungeonRules.bind(c);ForestWorld.init();const entry=MapRoutes.graphs[chapter].points.get('entry');c.explorePosition={x:entry.x,y:entry.y,chapter};RosterSystem.apply(state);state.hp=HEROES.map((_,i)=>maxHp(i));RosterSystem.sync(state);c.campStage=-1;
 if(node){c.battleNode=node.id;state.encounter=node.encounter;state.enemyHp=encounter().hp;state.phase='arrival';state.actor=0;c.focus=c.talents.insight;c.acted=[];PartyRoles.reset(c);save();await arrival(false);}else{state.encounter=chapter*4;c.battleNode='m'+state.encounter;state.enemyHp=encounter().hp;world();}return true;
 },
 continue(){if(!playtestAuthorized)return false;const previousKey=KEY;KEY=PLAYTEST_KEY;const restored=readSave();if(!restored?.campaign?.playtest){KEY=previousKey;return false;}show('title');state=restored;resume();return true;},
 hasSave(){if(!playtestAuthorized)return false;const previousKey=KEY;KEY=PLAYTEST_KEY;const found=readSave();KEY=previousKey;return !!found?.campaign?.playtest;},
 heal(){if(!this.active()||busy||reviewPending||!['world','battle'].includes(state.phase))return false;state.hp=HEROES.map((_,i)=>maxHp(i));state.campaign.potions=99;state.campaign.focus=3;RosterSystem.sync(state);save();if(state.phase==='world')world();else update();return true;},
 resetArea(){const settings=this.settings();return settings?this.launch({...settings,lesson:state.lesson}):false;},
 retryBattle(){const settings=this.settings();return settings&&['arrival','battle','victory','defeat'].includes(state.phase)?this.launch({...settings,battle:state.campaign.battleNode,lesson:state.lesson}):false;},
 report(){return this.active()?{mode:'teacher-playtest',build:'map-inspection-v1',phase:state.phase,area:this.settings().area,chapter:state.campaign.viewChapter,location:state.campaign.location,position:state.campaign.explorePosition,battle:state.campaign.battleNode,level:state.level,hp:[...state.hp],enemyHp:state.enemyHp,settings:this.settings()}:null;},
 exit(){if(!this.active())return false;show('title');KEY=campaignSlot;state=null;title();return true;}
};
const playtestAmbush=RoadRules.shouldAmbush;RoadRules.shouldAmbush=function(...args){return GamePlaytest.noFights()?false:playtestAmbush.apply(this,args);};
const playtestRoads=RoadRules.available;RoadRules.available=function(...args){return GamePlaytest.noFights()?false:playtestRoads.apply(this,args);};
const playtestGateOpen=RegionGates.open;RegionGates.open=function(chapter,completed){return GamePlaytest.active()&&state.campaign.playtest.openGates||playtestGateOpen.call(this,chapter,completed);};


// Narrow callbacks keep short-quest travel and saving in the existing game controller.
ForestAdventure.attach({
 maxHp,atCamp:atRosterCamp,
 walkTo(id){if(!forestCanAct())return false;const c=state.campaign,n=id==='merchant'?camp():nodes.find(n=>n.id===id);if(!n||!ForestAdventure.visible(c,n)||!(id==='merchant'||ForestAdventure.available(c,n)||c.completed.includes(id)))return false;const path=MouseNavigation.route(0,coordinates(c.location),n,!RegionGates.open(0,c.completed));if(!path)return false;ForestAdventure.optionalFocus=n.forestFind?{campaign:c,id}:null;JourneyGuide.routeCache=null;movementKeys.clear();MouseNavigation.path=path;ForestAdventure.world(state);$('explore-tip').textContent='Walking to '+n.name;return true;},
 equipReward(role,id){if(!ForestAdventure.active(state)||state.phase!=='victory'||busy)return false;const c=state.campaign,item=EquipmentLoot.get(id);if(!item||item.source!==c.battleNode||!c.completed.includes(item.source)||c.equipmentLoot.loadouts.some(l=>l[item.slot]===id))return false;if(!EquipmentLoot.equip({...state,phase:'world'},role,id,true))return false;state.hp=state.hp.map((hp,i)=>Math.min(hp,maxHp(i)));save();result();return true;},
 upgrade(hero,kind){if(ForestAdventure.active(state)&&spendRune(hero,kind))result();},
 heal(){if(!forestCanAct())return;potion();},
 restCamp(){if(!ForestAdventure.active(state)||state.phase!=='world'||busy||mapVisitPending||!atRosterCamp()||$('mine-choice')?.open||JourneyGuide.ui?.dialog.open||state.campaign.campStage===stage()||state.hp.every((hp,i)=>hp>=maxHp(i)))return;rest();rosterUI();mapOverlay(null,null,true);},
 campBeforeBoss(){if(!ForestAdventure.active(state)||state.phase!=='arrival'||busy||state.campaign.battleNode!=='m3'||!state.campaign.completed.includes('m2'))return;const c=state.campaign,point=ForestWorld.nearest(window.WildwoodValley?MapRoutes.graphs[0].points.get('m3'):{x:28,y:25},4);if(!point)return;c.forestQuest.returnPoint={x:point.x,y:point.y,chapter:0};const at=MapRoutes.graphs[0].points.get('merchant');c.location='merchant';c.explorePosition={x:at.x,y:at.y,chapter:0};world();rosterUI();mapOverlay(null,null,true);},
 hasSave(){const old=KEY;try{KEY=ForestAdventure.slot;return !!readSave();}finally{KEY=old;}},
 summary(){const old=KEY;try{KEY=ForestAdventure.slot;const s=readSave();return s?{cleared:ForestAdventure.steps.filter(id=>s.campaign.completed.includes(id)).length,complete:ForestAdventure.complete(s.campaign),lesson:s.lesson?.name||null}:null;}finally{KEY=old;}},
 start(lesson){KEY=ForestAdventure.slot;start(lesson?JSON.parse(JSON.stringify(lesson)):null,true);},
 continue(){KEY=ForestAdventure.slot;state=readSave();if(state)resume();},title,
 follow(id=null){if(!forestCanAct())return;ForestAdventure.optionalFocus=null;const n=id?nodes.find(n=>n.id===id):JourneyGuide.target(state.campaign);if(!n||id&&(!n.forestFind||!ForestAdventure.available(state.campaign,n)))return;const path=MouseNavigation.route(0,coordinates(state.campaign.location),n,!RegionGates.open(0,state.campaign.completed));if(path){if(id)ForestAdventure.optionalFocus={campaign:state.campaign,id};JourneyGuide.routeCache=null;movementKeys.clear();MouseNavigation.path=path;ForestAdventure.world(state);$('explore-tip').textContent='Following the '+(id?'blue':'gold')+' trail to '+n.name+'.';ForestAdventure.nearby(null);}else discoveryNotice('Trail blocked','Finish the current encounter before continuing.');},
 camp(){if(!forestCanAct()||!state.campaign.completed.includes('m1'))return;const c=state.campaign;if(!c.forestQuest.returnPoint)c.forestQuest.returnPoint={...coordinates(c.location),chapter:0};const p=MapRoutes.graphs[0].points.get('merchant');c.location='merchant';c.explorePosition={x:p.x,y:p.y,chapter:0};world();rosterUI();mapOverlay(null,null,true);},
 returnToTrail(){if(!forestCanAct())return;const q=state.campaign.forestQuest,p=q.returnPoint;if(!p)return;q.returnPoint=null;state.campaign.explorePosition={...p};state.campaign.location='entry';world();},
 canopy(){if(!forestCanAct()||!state.campaign.completed.includes('m2')||state.campaign.completed.includes('m3'))return;const q=state.campaign.forestQuest,p=ForestWorld.nearest(OpenPaintedMaps.layout?.shortcut||{x:28,y:25},4);if(!p)return;q.shortcut=true;q.returnPoint=null;state.campaign.location='entry';state.campaign.explorePosition={x:p.x,y:p.y,chapter:0};log('Moonwell stair shortcut: the party takes the reopened route.');world();discoveryNotice('Moonwell stairs reached','The way to the Guardian is clear. Your party can prepare here before facing the Guardian.');},
 recap(){if(!forestCanAct()||!ForestAdventure.complete(state.campaign))return;state.phase='complete';save();result();}
});
function forestCanAct(){return ForestAdventure.active(state)&&state.phase==='world'&&!busy&&!mapVisitPending&&!JourneyGuide.traveling&&!$('map-dialog').open&&!$('mine-choice')?.open&&!JourneyGuide.ui?.dialog.open;}

})();






