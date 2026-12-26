/* A short, separately saved quest built from the existing forest campaign. */
(() => {
 'use strict';
 const $ = id => document.getElementById(id);
 const steps = ['m0', 'm1', 'm2', 'm3'];

 function showTrail(c){
  const names=['Gate','Hollow','Bridge','Heart'];
  const current=steps.find(id=>!c.completed.includes(id));
  const target=$('progress');
  const count=document.createElement('span');
  count.className='trail-count';
  count.textContent='Forest quest · '+steps.filter(id=>c.completed.includes(id)).length+' / 4';
  const stops=steps.map((id,i)=>{
   const item=document.createElement('span');
   const done=c.completed.includes(id);
   item.className='trail-stop'+(done?' done':'');
   if(id===current)item.setAttribute('aria-current','step');
   item.append(document.createElement('i'),(done?'✓ ':'')+names[i]);
   return item;
  });
  target.replaceChildren(count,...stops);
 }
 const distance = (a, b) => Math.hypot((a.x - b.x) * 1.5, a.y - b.y);
 const node = id => FOREST_NODES.find(n => n.id === id);
 const sites = [
  {id:'forest-supplies',name:'Ranger’s supply cache',x:22,y:68,kind:'forest-find',description:'Choose supplies: two extra healing potions. Taking supplies closes the spirit blessing.'},
  {id:'forest-spirit',name:'Moonwell spirit',x:33,y:63,kind:'forest-find',description:'Choose protection: a shield against the Guardian’s first strike. This closes the supply cache.'},
  {id:'forest-ranger',name:'Ranger caught in roots',x:40,y:61,kind:'forest-find',description:'Free the ranger to learn the Guardian’s changing weaknesses and begin its fight with two focus.'}
 ];
 for (const site of sites) FOREST_NODES.push({...site,chapter:0,stage:0,hidden:true,optional:true,forestFind:true});
 let current = null, api = null, mode = false;
 const Q = window.ForestAdventure = {
  steps, sites, slot:'web-wizardry-forest-v1',
  active(value = current) { return !!(value?.campaign ? value.adventure === 'forest-quest' : value?.forestQuest?.version === 1); },
  defaults() { return {version:1,boon:null,ranger:false,bossPrepared:false,shortcut:false,returnPoint:null,walkingSeconds:0,challenge:null}; },
  valid(s) {
   if (s.adventure === undefined) return !s.campaign?.forestQuest;
   const q = s.campaign?.forestQuest;
   const challenge=q?.challenge;
   const dungeon=s.campaign.dungeon?.id;
   const full=document.documentElement.hasAttribute('data-full-quest');
   const allowedDungeon=!s.campaign.dungeon || (full&&(dungeon==='rootbound'||dungeon==='amber-hollow'&&q?.road?.region==='valley')) || (dungeon==='rootbound'&&['web-wizardry-wildwood-v1','web-wizardry-wildwood-valley-v1'].includes(this.slot)) || (dungeon==='amber-hollow'&&this.slot==='web-wizardry-wildwood-valley-v1');
   return s.adventure === 'forest-quest' && q?.version === 1 && (challenge==null || typeof challenge==='object'&&!Array.isArray(challenge)&&challenge.version===1&&steps.includes(challenge.node)&&typeof challenge.complete==='boolean'&&typeof challenge.paid==='boolean'&&(!challenge.paid||challenge.complete)&&[undefined,0,1].includes(challenge.gain)) && s.campaign.viewChapter === 0 && allowedDungeon &&
    [null,'supplies','spirit'].includes(q.boon) && ['ranger','bossPrepared','shortcut'].every(k => typeof q[k] === 'boolean') &&
    Number.isFinite(q.walkingSeconds) && q.walkingSeconds >= 0 && (!q.returnPoint ||
     Number.isFinite(q.returnPoint.x) && Number.isFinite(q.returnPoint.y) && q.returnPoint.chapter === 0 &&
     q.returnPoint.x >= 1 && q.returnPoint.x <= 99 && q.returnPoint.y >= 1 && q.returnPoint.y <= 99);
  },
  complete(c) { return steps.every(id => c.completed.includes(id)); },
  next(c) { return steps.find(id => !c.completed.includes(id)); },
  optionalTarget(c) {
   const focus=this.optionalFocus;
   return focus?.campaign===c&&this.available(c,node(focus.id))?node(focus.id):null;
  },
  health(s) {
   const heroes=s.hp.map((hp,i)=>({name:HEROES[i].name,hp,max:api.maxHp(i),index:i}));
   const total=heroes.reduce((sum,h)=>sum+Math.min(h.max,h.hp),0),max=heroes.reduce((sum,h)=>sum+h.max,0);
   const lowest=heroes.reduce((a,b)=>b.hp/b.max<a.hp/a.max?b:a);
   return {heroes,lowest,percent:Math.round(total/max*100),hurt:heroes.some(h=>h.hp<h.max),down:heroes.filter(h=>h.hp===0).length};
  },
  partyStatus(s) {
   const h=this.health(s),c=s.campaign;
   $('forest-health-text').textContent=(h.down?h.down+' '+(h.down===1?'hero down':'heroes down')+' · ':h.hurt?'Party health '+h.percent+'% · ':'Party healthy · ')+c.potions+' '+(c.potions===1?'potion':'potions');
   $('forest-health').dataset.hurt=String(h.hurt);$('forest-health').dataset.down=String(h.down>0);
   const potion=$('forest-heal');potion.disabled=!h.hurt||c.potions<1;
   potion.textContent=h.hurt?'Heal '+h.lowest.name+' · 1 potion':'Party fully healed';
   potion.title=!h.hurt?'Everyone is at full health.':c.potions<1?'No healing potions left. Rest at camp.':'Restore up to 60% of '+h.lowest.name+'’s maximum HP.';
   const atCamp=api.atCamp(),restUsed=c.campStage===steps.filter(id=>c.completed.includes(id)).length;
   $('forest-camp-welcome').hidden=!atCamp;
   $('forest-camp-copy').textContent=!h.hurt?'Your party is fully healed. Equip your rewards before returning to the trail.':restUsed?'Your next free camp rest unlocks after the next victory. Potions are still available.':'Equip your rewards, then rest to restore all four heroes without a potion. One rest is available after each cleared encounter.';
   $('forest-camp-rest').disabled=!h.hurt||restUsed;
   $('forest-camp-rest').textContent=!h.hurt?'Party fully healed':restUsed?'Rest used · win an encounter to refresh':'Rest here · heal the whole party';
   $('forest-boss-readiness').hidden=this.next(c)!=='m3';
   $('forest-boss-readiness').textContent='Guardian ahead · '+(h.hurt?'Visit camp to heal, or keep going with '+h.percent+'% party health.':'Your party is healthy. Equip your rewards, then take the bridge shortcut.');
  },
  visible(c, n) { return n.id === 'merchant' || steps.includes(n.id) || c.completed.includes('m0') && sites.some(s => s.id === n.id); },
  gorgeClear(c){return steps.slice(0,3).every(id=>c.completed.includes(id))},
  available(c, n) {
   if(this.active(c)&&document.documentElement.hasAttribute('data-full-quest')&&steps.includes(n.id)){
    return !c.completed.includes(n.id)&&(n.id!=='m3'||this.gorgeClear(c)&&!!c.forestQuest.road?.completed);
   }
   if (!this.active(c)) return false;
   if (n.id === 'merchant') return true;
   if (steps.includes(n.id)) return this.next(c) === n.id;
   if (c.completed.includes(n.id) || (this.complete(c)&&!(n.id==='forest-ranger'&&document.documentElement.hasAttribute('data-raven-road')&&!window.RavenValley)) || !c.completed.includes('m0')) return false;
   return n.id === 'forest-ranger' ? !c.forestQuest.ranger : !c.forestQuest.boon;
  },
  encounter(s, e) {
   if (!this.active(s)) return e;
   // Keep the boss's three phases; trim repeated questions in the opening fights.
   return {...e,hp:Math.round(e.hp * (s.encounter === 3 ? .85 : .78)),damage:Math.round(e.damage * .9)};
  },
  challengeInfo(s) {
   return {
    m0:{title:'Break the briar hide',hint:'Use '+HEROES[3].name+'’s magic to exploit the briar weakness.'},
    m1:{title:'Exploit a weakness with a skill',hint:'Build 2 focus, then try '+HEROES[2].name+'’s piercing skill against the wolf.'},
    m2:{title:'Raise a shield with a guarding strike',hint:'Choose Guarding strike in Skills, then answer correctly.'},
    m3:{title:'Interrupt the Guardian’s rootfire',hint:'While it charges, hit its current weakness to interrupt the eruption.'}
   }[s.campaign.battleNode];
  },
  beginEncounter(s) {
   if(!this.active(s))return;
   s.campaign.forestQuest.challenge={version:1,node:s.campaign.battleNode,complete:false,paid:false};
   if(s.campaign.battleNode==='m3')s.campaign.forestQuest.bossPrepared=false;
  },
  markChallenge(c,id) {
   const goal=c.forestQuest?.challenge;
   if(this.active(c)&&goal?.node===id&&!goal.paid)goal.complete=true;
  },
  noteHit(s,{weakness,useSkill,action}) {
   if(!this.active(s))return;
   const id=s.campaign.battleNode;
   if(id==='m0'&&weakness||id==='m1'&&weakness&&useSkill||id==='m2'&&action==='guard')this.markChallenge(s.campaign,id);
  },
  rewardChallenge(s) {
   if(!this.active(s))return 0;
   const c=s.campaign,goal=c.forestQuest.challenge;
   if(!goal?.complete||goal.paid||goal.node!==c.battleNode||!c.completed.includes(goal.node))return 0;
   goal.paid=true;goal.gain=c.runes<999?1:0;c.runes=Math.min(999,c.runes+goal.gain);return goal.gain;
  },
  presentChallenge(s) {
   if(this.active(s)){
    const number=steps.indexOf(s.campaign.battleNode)+1;
    $('battle-chapter').textContent='FOREST PATH · ENCOUNTER '+number+' OF 4';
    showTrail(s.campaign);
    $('trail').textContent='Forest quest · '+number+' of 4 · '+(node(s.campaign.battleNode)?.name||'Forest Guardian');
   }
   const panel=$('forest-battle-goal'),active=this.active(s)&&s.phase==='battle',info=active&&this.challengeInfo(s);
   panel.hidden=!info;if(!info)return;
   const goal=s.campaign.forestQuest.challenge;
   panel.dataset.complete=String(!!goal?.complete);
   $('forest-goal-title').textContent=info.title;$('forest-goal-hint').textContent=info.hint;
   const text=goal?.complete?'✓ Goal ready · win to earn +1 rune':'Optional · +1 bonus rune on victory';
   if($('forest-goal-status').textContent!==text)$('forest-goal-status').textContent=text;
  },
  upgradeSuggestions(s) {
   const box=$('forest-reward-upgrades');box.replaceChildren();box.hidden=s.phase==='defeat'||s.phase==='complete';if(box.hidden)return;
   const c=s.campaign,heading=document.createElement('strong'),copy=document.createElement('p'),buttons=document.createElement('div');
   heading.textContent='Put your runes to work · '+c.runes+' available';
   const next=this.next(c),role=next==='m1'?2:next==='m2'?1:0,health=this.health(s),defender=health.hurt?health.lowest.index:c.playerHero.role;
   copy.textContent=next==='m1'?'Next: the wolf is weak to piercing attacks.':next==='m2'?'Next: hammer blows crack the bridge sentinel’s armor.':next==='m3'?'Next: axe strikes open the Guardian’s first shell.':'Keep improving your heroes for a return to the forest.';
   for(const [actor,kind] of [[role,'power'],[defender,'vitality']]){
    const rank=c.runeLevels[actor][kind],cost=rank+1,b=document.createElement('button');b.type='button';b.dataset.hero=String(actor);b.dataset.kind=kind;
    b.textContent=HEROES[actor].name+' · '+(kind==='power'?'+3 damage':'+8 maximum HP')+' · '+(rank>=3?'max rank':cost+' '+(cost===1?'rune':'runes'));
    b.title='Current '+kind+' rank: '+rank+'/3. '+(kind==='power'?'Power adds attack damage.':'Vitality increases maximum HP; it does not revive a fallen hero.');
    b.disabled=rank>=3||c.runes<cost;b.onclick=()=>api.upgrade(actor,kind);buttons.append(b);
   }
   box.append(heading,copy,buttons);
   const goal=c.forestQuest.challenge;
   if(goal?.node===c.battleNode&&goal.complete&&goal.paid){const bonus=document.createElement('p');bonus.className='forest-goal-reward';bonus.textContent=goal.gain?'✓ Tactical goal completed · +1 bonus rune':'✓ Tactical goal completed · rune pouch is full';box.append(bonus);}
  },
  prepareBattle(s, retry = false) {
   if (!this.active(s)) return;
   const q = s.campaign.forestQuest;
   if(retry||!q.challenge||q.challenge.node!==s.campaign.battleNode)this.beginEncounter(s);
   if(s.campaign.battleNode!=='m3')return;
   if (q.bossPrepared && !retry) return;
   q.bossPrepared = true;
   if (q.boon === 'spirit') s.campaign.shield = 1;
   if (q.ranger) s.campaign.focus = Math.max(2, s.campaign.focus);
  },
  interact(s, n, ui) {
   const c=s.campaign, q=c.forestQuest;
   if (!this.available(c,n)) return;
   let messageAfter = '';
   const finish = message => {
    if (!c.completed.includes(n.id)) c.completed.push(n.id);
    messageAfter=message;ui.log(message);ui.save();ui.reward?.(['quest-complete']);
    return true;
   };
   const choices = n.id === 'forest-ranger' ? [
    {label:'Cut the roots · learn the Guardian’s weaknesses',act:()=>{if(!this.available(c,n))return false;q.ranger=true;return finish('Ranger rescued! Guardian: axe, then hammer, then fire. Start its battle with 2 focus.');}},
    {label:s.hp.every((hp,i)=>hp>=api.maxHp(i))?'Party already healthy · rescue for free above':'Share 1 potion · rescue the ranger and heal the party',act:()=>{
     if(!this.available(c,n)||c.potions<1||s.hp.every((hp,i)=>hp>=api.maxHp(i)))return false;
     c.potions--;s.hp=s.hp.map((hp,i)=>Math.min(api.maxHp(i),hp+Math.ceil(api.maxHp(i)*.4)));q.ranger=true;
     return finish('Ranger rescued! Party healed 40%. Guardian: axe → hammer → fire. Start with 2 focus.');
    },disabled:c.potions<1||s.hp.every((hp,i)=>hp>=api.maxHp(i))}
   ] : [{label:n.id==='forest-supplies'?'Take supplies · +2 healing potions':'Free the spirit · shield the first Guardian strike',act:()=>{
    if(!this.available(c,n))return false;
    q.boon=n.id==='forest-supplies'?'supplies':'spirit';
    if(q.boon==='supplies')c.potions=Math.min(99,c.potions+2);
    return finish(q.boon==='supplies'?'Supplies chosen: +2 potions. The spirit keeps its blessing.':'Spirit freed: the first Guardian strike is shielded. The ranger keeps the supplies.');
   }}];
   MineExpansion.modal(n.name,n.description,choices,s,{...ui,world(){ui.world();if(messageAfter)ui.notice(n.name,messageAfter);}});
  },
  walkTo(id) { return api.walkTo(id); },
  equipReward(role,id) { return api?.equipReward(role,id)||false; },
  attach(game) {
   api=game;
   const card=document.createElement('section');card.id='forest-quest-card';card.className='forest-quest-card';
   card.innerHTML='<span class="eyebrow">FOREST PATH · A COMPLETE SHORT QUEST</span><h2>Wake the Emerald Heart</h2><p>Four heroes. Three dangers. One Guardian. Choose your preparations and bring the forest back to life.</p><div class="forest-quest-actions"><button id="forest-quest-start" class="primary">Play forest quest →</button><button id="forest-quest-continue">Continue forest quest</button></div><p id="forest-quest-note" class="small" role="status">Designed for a short classroom session. Saved separately from the full campaign.</p>';
   $('title').insertBefore(card,$('title').querySelector('.title-actions'));
   $('start').textContent='Start full campaign →';
   $('forest-quest-start').onclick=()=>this.start();
   $('forest-quest-continue').onclick=()=>{delete $('forest-quest-start').dataset.confirm;this.pendingLesson=null;$('forest-quest-start').textContent='Play forest quest →';api.continue();};
   const panel=document.createElement('section');panel.id='forest-trail-board';panel.hidden=true;
   panel.setAttribute('aria-label','Forest quest route and preparations');
   panel.innerHTML='<strong id="forest-trail-heading">The Emerald Heart</strong><div id="forest-route-steps"></div><p id="forest-preparations"></p><div class="forest-trail-actions"><button id="forest-follow">Follow gold trail</button><button id="forest-camp">Return to camp</button><button id="forest-return" hidden>Return to trail</button><button id="forest-canopy" hidden>Use bridge shortcut</button><button id="forest-recap" hidden>Quest recap</button></div><p class="forest-legend">◆ Gold: next goal · ✦ Blue: optional help · ✓ Green: completed</p>';
   $('world').append(panel);
   const health=document.createElement('div');health.id='forest-health';health.innerHTML='<span id="forest-health-text"></span><button id="forest-heal" type="button">Use a potion</button>';
   panel.insertBefore(health,$('forest-preparations'));$('forest-heal').onclick=()=>api.heal();
   const boss=document.createElement('p');boss.id='forest-boss-readiness';boss.hidden=true;panel.insertBefore(boss,panel.querySelector('.forest-legend'));
   const camp=document.createElement('section');camp.id='forest-camp-welcome';camp.hidden=true;camp.innerHTML='<h3>Catch your breath at camp</h3><p id="forest-camp-copy"></p><button id="forest-camp-rest" type="button">Rest here · heal the whole party</button>';
   $('map-party-panel').insertBefore(camp,$('camp-quest-board'));$('forest-camp-rest').onclick=()=>api.restCamp();
   const goal=document.createElement('details');goal.id='forest-battle-goal';goal.hidden=true;goal.open=window.innerWidth>=900&&window.innerHeight>=600;
   goal.innerHTML='<summary>Optional battle goal · +1 rune</summary><strong id="forest-goal-title"></strong><p id="forest-goal-hint"></p><span id="forest-goal-status" role="status" aria-live="polite"></span>';$('arena').append(goal);
   let compactGoal=window.innerWidth<900||window.innerHeight<600;
   window.addEventListener('resize',()=>{const compact=window.innerWidth<900||window.innerHeight<600;if(compact&&!compactGoal)goal.open=false;compactGoal=compact;});
   const upgrades=document.createElement('section');upgrades.id='forest-reward-upgrades';upgrades.hidden=true;$('rune-forge').before(upgrades);
   const readiness=document.createElement('section');readiness.id='forest-arrival-readiness';readiness.hidden=true;readiness.setAttribute('aria-label','Party readiness for the Guardian');$('arrival-danger').before(readiness);
   const retreat=document.createElement('button');retreat.id='forest-arrival-camp';retreat.type='button';retreat.hidden=true;retreat.textContent='Visit camp before the Guardian';retreat.onclick=()=>api.campBeforeBoss();$('begin-encounter').after(retreat);
   const preparations=document.createElement('details');preparations.id='forest-optional-paths';
   preparations.innerHTML='<summary id="forest-optional-heading">Optional preparations</summary><p>Choose supplies OR a spirit blessing. Rescuing the ranger is a separate choice.</p><div id="forest-optional-buttons"></div>';
   panel.insertBefore(preparations,$('forest-preparations').nextSibling);
   const status=document.createElement('p');status.id='forest-route-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');panel.insertBefore(status,panel.querySelector('.forest-legend'));
   $('forest-follow').onclick=()=>api.follow();
   $('forest-camp').onclick=()=>api.camp();
   $('forest-return').onclick=()=>api.returnToTrail();
   $('forest-canopy').onclick=()=>api.canopy();
   $('forest-recap').onclick=()=>api.recap();
   this.refreshTitle();
   window.addEventListener('load',()=>{
    const button=document.createElement('button');button.id='teacher-forest-quest';button.textContent='Play forest quest with this set';
    button.onclick=()=>{const p=window.TeacherMode?.current();if(window.validLesson?.(p))this.start(p);else $('teacher-message').textContent='Add at least one valid question first.';};
    $('launch-lesson')?.after(button);
   });
  },
  async start(lesson) {
   if(this.starting)return;this.starting=true;
   const button=$('forest-quest-start');
   button.disabled=true;
   try {
    if(!lesson&&!this.pendingLesson){const token=new URLSearchParams(location.hash.slice(1)).get('quest');if(token)lesson=await AssignmentLinks.decode(token);}
    const previous=api.hasSave();
    if(previous && !button.dataset.confirm){
     button.dataset.confirm='yes';button.textContent='Confirm new forest quest';
     $('forest-quest-note').textContent='A forest quest is already saved. Continue it, or click Confirm new forest quest to replace only that quest.';
     // Teacher starts use the same visible confirmation, with their reviewed set retained.
     this.pendingLesson=lesson||null;
     if($('game').dataset.scene==='teacher')api.title();
     return;
    }
    button.disabled=true;
    const chosen=lesson||this.pendingLesson||null;
    api.start(chosen);delete button.dataset.confirm;this.pendingLesson=null;
    button.textContent='Play forest quest →';
   } catch(error){$('forest-quest-note').textContent=error.message;window.GameDiagnostics?.report(error);}
   finally {button.disabled=false;this.starting=false;}
  },
  refreshTitle() {
   if(!api)return;const summary=api.summary();$('forest-quest-continue').disabled=!summary;
   if($('forest-quest-start').dataset.confirm)return;
   $('forest-quest-note').textContent=summary?(summary.complete?'Your forest is restored. Continue to explore or revisit your recap.':'Saved forest quest · '+summary.cleared+'/4 encounters cleared.')+(summary.lesson?' Practice: '+summary.lesson+'.':''):'Designed for a short classroom session. Saved separately from the full campaign.';
  },
  nearby(offer) {
   if(!this.active(current))return;
   const focused=this.optionalTarget(current),status=$('forest-route-status');
   const text=offer?.forestFind?'Here: '+offer.name+' · Press E or choose Search.':focused?'Following the blue trail to '+focused.name+'.':'';
   if(status.textContent!==text)status.textContent=text;
  },
  prologue(s) {
   const active=this.active(s);
   $('prologue').querySelector('h1').textContent=active?'Wake the Emerald Heart':'The Last Light of Asterfall';
   $('begin-chapter').textContent=active?'Enter the forest →':'Begin the Emerald Road →';
  },
  arrival(s) {
   const boss=this.active(s)&&s.encounter===3;
   $('forest-arrival-readiness').hidden=!boss;$('forest-arrival-camp').hidden=!boss;
   if(!this.active(s))return;
   const goal=this.challengeInfo(s);if(goal&&s.encounter!==3)$('arrival-danger').textContent+=' Optional bonus: '+goal.hint;
   if(s.encounter===2){$('arrival-title').textContent='The bridge sentinel';$('arrival-narration').textContent='The sentinel guards the river crossing. Break its armor to reopen the bridge and the old bridge shortcut.';}
   if(s.encounter===3){
    const q=s.campaign.forestQuest;
    const health=this.health(s),box=$('forest-arrival-readiness');box.replaceChildren();
    const title=document.createElement('strong');title.textContent='Your party · '+health.percent+'% health · '+s.campaign.potions+' healing potions';box.append(title);
    const list=document.createElement('div');list.className='forest-health-roster';
    for(const hero of health.heroes){const row=document.createElement('span');row.textContent=hero.name+' · '+hero.hp+' / '+hero.max+' HP';row.dataset.hurt=String(hero.hp<hero.max);list.append(row);}box.append(list);
    const note=document.createElement('p');note.textContent=health.hurt?'You can visit camp before starting. Your bridge victory and shortcut stay unlocked.':'Everyone is healthy. You can face the Guardian or visit camp to change equipment.';box.append(note);
    $('arrival-narration').textContent='The ancient tree is bound in thorn roots. Awaken the Emerald Heart and let the forest breathe again.';
    $('arrival-danger').textContent=(q.ranger?'Ranger’s scouting: axe → hammer → fire as the Guardian changes phases. Start with 2 focus. ':'Watch for changing weaknesses and interrupt its charged attack. ')+(q.boon==='spirit'?'The freed spirit shields the first strike.':q.boon==='supplies'?'Your extra healing potions are ready in Items.':'You face the Guardian with your party’s own strength.');
   }
  },
  world(s) {
   const active=this.active(s),board=$('forest-trail-board');board.hidden=!active;
   board.dataset.complete=String(active&&this.complete(s.campaign));
   $('world').dataset.forestQuest=String(active);$('world').dataset.forestRestored=String(active&&this.complete(s.campaign));
   if(!active)$('forest-camp-welcome').hidden=true;
   if(!active)return;
   const c=s.campaign,q=c.forestQuest,next=this.next(c);
   const optional=this.optionalTarget(c),unlocked=c.completed.includes('m0')&&!this.complete(c),details=$('forest-optional-paths');
   details.hidden=!unlocked;
   if(unlocked&&this.preparationsCampaign!==c){details.open=!q.boon&&!q.ranger&&window.innerWidth>=1000;this.preparationsCampaign=c;}
   $('forest-optional-heading').textContent='Optional preparations · '+(Number(!!q.boon)+Number(q.ranger))+'/2 ready';
   const options=$('forest-optional-buttons');options.replaceChildren();
   for(const site of sites){
    const b=document.createElement('button'),done=c.completed.includes(site.id),available=this.available(c,site);
    b.type='button';b.dataset.site=site.id;b.dataset.done=String(done);b.disabled=!available;b.title=site.description;
    b.textContent=done?'✓ '+(site.id==='forest-ranger'?'Ranger rescued':site.id==='forest-supplies'?'Supplies packed':'Spirit freed'):!available?'— '+(site.id==='forest-spirit'?'Spirit blessing declined':'Supply cache declined'):site.id==='forest-supplies'?'Supplies · +2 potions':site.id==='forest-spirit'?'Spirit · shield first boss strike':'Rescue ranger · 2 boss focus + clues';
    b.onclick=()=>{api.follow(site.id);details.open=false;$('forest-follow').focus();};options.append(b);
    // Focus moves to the resume button after selection; consume Enter before its
    // default activation can be redirected to that newly focused button.
    b.onkeydown=event=>{if(event.key==='Enter'){event.preventDefault();if(!event.repeat)b.click();}};
   }
   $('forest-follow').textContent=optional?'Resume main trail':'Follow gold trail';
   $('world-title').textContent=this.complete(c)?'Forest Path · Restored':'Forest Path · The Emerald Heart';
   showTrail(c);
   $('chapter-picker').disabled=true;
   const list=$('forest-route-steps');list.replaceChildren();
   for(const [i,id]of steps.entries()){
    const b=document.createElement('button'),done=c.completed.includes(id);b.type='button';
    b.textContent=(done?'✓ ':i+1+'. ')+(id==='m2'?'Bridge sentinel':id==='m3'?'Forest Guardian':node(id).name.replace('The ',''));
    b.disabled=done||!this.available(c,node(id));b.dataset.current=String(id===next);b.setAttribute('aria-current',id===next?'step':'false');b.onclick=()=>api.walkTo(id);list.append(b);
   }
   $('forest-trail-heading').textContent=this.complete(c)?'The forest is alive again':'Your next adventure';
   $('forest-preparations').textContent=(q.boon==='supplies'?'Supplies packed · +2 potions':q.boon==='spirit'?'Spirit blessing · first boss strike shielded':'Choose supplies or a spirit blessing')+' · '+(q.ranger?'Ranger rescued · boss starts with 2 focus':'Optional: rescue the ranger');
   $('forest-camp').disabled=!c.completed.includes('m1');$('forest-camp').title=c.completed.includes('m1')?'A cleared trail takes you straight to camp.':'Clear Whispering Hollow to unlock the camp shortcut.';
   $('forest-return').hidden=!q.returnPoint;$('forest-canopy').hidden=!c.completed.includes('m2')||c.completed.includes('m3');
   $('forest-recap').hidden=!this.complete(c);$('forest-follow').hidden=this.complete(c);
   $('pack-summary').textContent=c.potions+' healing potions · '+c.runes+' forge runes · '+(q.ranger?'Guardian phases: axe → hammer → fire':'The ranger knows how to break the Guardian’s defenses.');
   $('explore-tip').textContent=this.complete(c)?'The river runs clear. Visit camp or open your quest recap.':'Follow gold · Blue markers: optional help · E or Search to interact.';
   this.partyStatus(s);
  },
  result(s) {
   const active=this.active(s),forge=$('rune-forge');$('result').dataset.forestQuest=String(active);
   $('forest-reward-upgrades').hidden=!active;
   if(!active){forge.after($('advance'),$('menu'));if(this.forgeDetails){const content=[...this.forgeDetails.childNodes].filter(n=>n.tagName!=='SUMMARY');forge.replaceChildren(...content);this.forgeDetails=null;}return;}
   if(!this.forgeDetails){const details=document.createElement('details'),summary=document.createElement('summary');summary.textContent='Spend your earned runes · optional upgrades';details.append(summary,...forge.childNodes);forge.append(details);this.forgeDetails=details;}
   this.forgeDetails.open=false;
   const c=s.campaign,q=c.forestQuest;
   showTrail(c);
   this.upgradeSuggestions(s);
   forge.before($('advance'),$('menu'));
   $('rune-balance').textContent=c.runes+' runes available · earned through victories, defenses and optional battle goals';
   if(s.phase==='complete'){
    $('result-eyebrow').textContent='THE EMERALD HEART AWAKENS';$('result-title').textContent='You brought the forest back';
    $('result-copy').textContent='Light returns to the ancient tree. The trails are clear, and the ranger’s trail is safe again. Your four heroes made it happen.';
    const recap=document.createElement('section');recap.className='forest-finish';recap.innerHTML='<h3>Your forest story</h3>';
    const choices=[q.boon==='supplies'?'You packed healing supplies.':q.boon==='spirit'?'You freed the Moonwell spirit.':'You faced the forest without a blessing.',q.ranger?'You rescued the ranger and learned the Guardian’s weaknesses.':'You defeated the Guardian without the ranger’s scouting.',q.shortcut?'You restored and used the bridge shortcut.':'The bridge shortcut is now open.',s.correct+' correct '+(s.correct===1?'answer':'answers')+' · '+s.wrong+' '+(s.wrong===1?'mistake':'mistakes')+' · '+c.completed.filter(id=>steps.includes(id)).length+'/4 encounters cleared'];
    if(q.challenge?.node==='m3'&&q.challenge.paid&&q.challenge.gain)choices.push('You interrupted the Guardian’s rootfire and earned a bonus rune.');
    for(const text of choices){const p=document.createElement('p');p.textContent=text;recap.append(p);}
    $('reward').append(recap);$('advance').textContent='Explore the restored forest →';
   } else if(s.phase==='victory'){
    const next=node(this.next(c));
    if(document.documentElement.hasAttribute('data-full-quest')){
     const remaining=steps.slice(0,3).filter(id=>!c.completed.includes(id)).length;
     $('result-copy').textContent=remaining?remaining+' more to open Mill Road.':'Mill Road is open!';
     $('advance').textContent=remaining?'Back to the gorge':'To Mill Road';return
    }
    $('result-copy').textContent=s.encounter===2?'The sentinel yields. The bridge and eastern trail reopen. Return to camp to prepare, or take the shortcut to the ancient tree.':s.encounter===0?'Mossgate is safe. Ahead: choose healing supplies or the spirit’s protection, then seek Whispering Hollow.':'Whispering Hollow is quiet. Your camp shortcut is open. A trapped ranger waits along the route to the bridge.';
    $('advance').textContent=next?'Continue to '+(next.id==='m2'?'the bridge':next.name)+' →':'Return to forest →';
   }
  }
 };

 // These changes are scoped to the short quest; the full campaign keeps its rules.
 const bind=DungeonRules.bind;
 DungeonRules.bind=function(c){
  if(Q.optionalFocus?.campaign!==c)Q.optionalFocus=null;
  current=c;const active=Q.active(c);if(active!==mode){mode=active;OpenPaintedMaps.revision++;ForestWorld.cells=null;if(ForestRenderer.terrain){ForestRenderer.terrain.remove();ForestRenderer.overlay?.remove();ForestRenderer.terrain=null;}OpenPaintedMaps.layout=null;}
  return bind.call(this,c);
 };
 const visible=DungeonRules.visible,allowed=DungeonRules.allowed,handles=DungeonRules.handles,interact=DungeonRules.interact;
 DungeonRules.visible=function(n){return Q.active(this.campaign)?Q.visible(this.campaign,n):n.forestFind?false:visible.call(this,n);};
 DungeonRules.allowed=function(c,n){return Q.active(c)?Q.available(c,n):n.forestFind?false:allowed.call(this,c,n);};
 DungeonRules.handles=function(n){return !!n.forestFind||handles.call(this,n);};
 DungeonRules.interact=function(s,n,ui){return n.forestFind?Q.interact(s,n,ui):interact.call(this,s,n,ui);};
 const bossReady=RequiredStory.bossReady;
 RequiredStory.bossReady=function(c,chapter){return Q.active(c)?chapter===0&&steps.slice(0,3).every(id=>c.completed.includes(id)):bossReady.call(this,c,chapter);};
 const target=JourneyGuide.target,goalLine=JourneyGuide.goalLine,guideAllowed=JourneyGuide.allowed;
 JourneyGuide.target=function(c){return Q.active(c)?Q.optionalTarget(c)||node(Q.next(c))||null:target.call(this,c);};
 JourneyGuide.goalLine=function(c){return Q.active(c)?Q.complete(c)?'Forest restored · celebrate at camp':Q.optionalTarget(c)?'Optional · '+Q.optionalTarget(c).name:'Next · '+(node(Q.next(c))?.name||'Forest Guardian'):goalLine.call(this,c);};
 JourneyGuide.allowed=function(c,n){return Q.active(c)?Q.available(c,n):guideAllowed.call(this,c,n);};
 const regions=JourneyGuide.regionComplete;JourneyGuide.regionComplete=function(c,i){return Q.active(c)?i===0&&Q.complete(c):regions.call(this,c,i);};
 const build=OpenPaintedMaps.build;
 OpenPaintedMaps.build=function(){
  build.call(this);
  if(!Q.active(current)||!this.layout||this.layout._forestQuest)return;
  // Put the crossing encounter at the actual bridge approach, avoiding the eastern dead-end loop.
  const p={x:59,y:45};
  Object.assign(node('m2'),p);Object.assign(this.layout.graph.points.get('m2'),p);
  this.layout._forestQuest=true;
 };
 const move=ExploreRules.move,advance=MouseNavigation.advance;
 function brisk(fn,args){const old=ExploreRules.speed;if(Q.active(current))ExploreRules.speed=14;try{return fn(...args);}finally{ExploreRules.speed=old;}}
 ExploreRules.move=function(...args){return brisk(move.bind(this),args);};
 MouseNavigation.advance=function(...args){return brisk(advance.bind(this),args);};
 const size=WorldCamera.size;WorldCamera.size=function(chapter,w,h){if(!Q.active(current))return size.call(this,chapter,w,h);const width=Math.max(w,1900);return {width,height:width/1.5};};
 const roamingEnabled=RoamingWorld.enabled;RoamingWorld.enabled=function(c){return roamingEnabled.call(this,c);};
 const roaming=RoamingWorld.update;RoamingWorld.update=function(c,...args){return roaming.call(this,c,...args);};
 const roads=RoadRules.available;RoadRules.available=function(c,...args){return Q.active(c)?false:roads.call(this,c,...args);};
 const interrupt=BossRules.interrupt;BossRules.interrupt=function(c,weakness){const hit=interrupt.call(this,c,weakness);if(hit)Q.markChallenge(c,'m3');return hit;};
 const questBoard=QuestBoard.render;
 QuestBoard.render=function(parent,s,...args){
  if(!Q.active(s))return questBoard.call(this,parent,s,...args);
  parent.replaceChildren();const h=document.createElement('h3'),copy=document.createElement('p'),list=document.createElement('ol');
  h.id='quest-board-heading';h.textContent='Your forest goals';copy.textContent='Clear the four dangers. Supplies, a spirit blessing and the ranger’s scouting are optional preparations.';
  for(const id of steps){const row=document.createElement('li');row.textContent=(s.campaign.completed.includes(id)?'✓ ':'○ ')+node(id).name;list.append(row);}parent.append(h,copy,list);
 };

 // Keep optional destination markers distinct on the walking map.
 const guideUpdate=JourneyGuide.update;
 JourneyGuide.update=function(s,p,frame){
  guideUpdate.call(this,s,p,frame);
  const next=this.target(s.campaign);
  if(this.ui?.goal)this.ui.goal.dataset.optional=String(!!next?.forestFind);
  if(this.ui?.arrow)this.ui.arrow.dataset.optional=String(!!next?.forestFind);
 };
 const marker=ExplorationPolish.marker;
 ExplorationPolish.marker=function(c,n,at,done){
  const campaign=DungeonRules.campaign,target=campaign&&JourneyGuide.target(campaign),main=target?.id===n.id&&!n.forestFind&&!(window.TrailStudy&&steps.slice(0,3).includes(n.id));
  const questBattle=Q.active(campaign)&&steps.includes(n.id);
  if(!n.forestFind&&!main&&!questBattle)return marker.call(this,c,n,at,done);
  const unavailable=(n.forestFind||questBattle)&&Q.active(campaign)&&!Q.available(campaign,n)&&!done;
  const label=done?'✓ '+n.name:unavailable?questBattle?'— '+n.name:campaign?.completed.includes('m0')?'— Choice closed':'Clear Mossgate first':(main?'◆ ':'✦ ')+n.name;
  c.save();c.font='bold 12px system-ui';c.textAlign='center';const w=c.measureText(label).width+20;
  c.fillStyle='#092a27ed';c.strokeStyle=done?'#97d5a1':unavailable?'#8b9690':main?'#ffe09a':'#8ee9ed';c.lineWidth=2;
  c.fillRect(at.x-w/2,at.y+8,w,25);c.strokeRect(at.x-w/2,at.y+8,w,25);c.fillStyle=c.strokeStyle;c.fillText(label,at.x,at.y+25);
  if(!done&&!unavailable){c.beginPath();c.ellipse(at.x,at.y,18,7,0,0,Math.PI*2);c.stroke();}c.restore();
 };
 const landmark=ForestArt.landmark;
 ForestArt.landmark=function(c,n,at,done,time){
  if(!n.forestFind){
   const result=landmark.call(this,c,n,at,done,time);
   if(Q.active(current)&&n.id==='m2'&&!done){
    c.save();c.strokeStyle='#624332';c.lineWidth=5;
    for(let i=0;i<3;i++){c.beginPath();c.moveTo(at.x-28,at.y-8-i*9);c.bezierCurveTo(at.x+5,at.y-38,at.x+35,at.y+14,at.x+62,at.y-18-i*6);c.stroke();}c.restore();
   }
   if(Q.active(current)&&n.id==='m3'&&done){
    c.save();const light=c.createRadialGradient(at.x,at.y-30,3,at.x,at.y-30,90);light.addColorStop(0,'#d9ffc5b0');light.addColorStop(1,'#b6ffb000');c.fillStyle=light;c.fillRect(at.x-90,at.y-120,180,180);c.restore();
   }
   return result;
  }
  const file=n.id==='forest-supplies'?'assets/map-painted-chest-'+(done?'open':'closed')+'.webp':n.id==='forest-spirit'?'assets/map-painted-runestone.webp':'assets/ranger-discoveries.webp';
  const image=ForestRenderer.image(file);c.save();c.globalAlpha=done?.55:1;
  if(image.complete&&image.naturalWidth){if(n.id==='forest-ranger'){const w=image.naturalWidth/4,h=image.naturalHeight/2;c.drawImage(image,w,0,w,h,at.x-30,at.y-54,60,54);}else ForestArt.fit(c,image,at.x,at.y,48,54);}
  c.restore();ExplorationPolish.marker(c,n,at,done);
 };
})();
