// Outside the classroom quest the original lesson and challenge planners keep control.
// Every authored move has a windup and a contact. Each additional beat reuses the same
// player timing windows and splits the same damage budget. Lowercase is the first stance,
// uppercase the second. c = edge or claws, h = heavy contact, s = spell.
(() => {
 'use strict';
 const kits={
  m0:{role:'skirmisher',read:'dodge',trait:'It darts at the hero acting this turn.',
   moves:[['Briar nick','c','actor',.85],['Hooked thorn','C','actor',1],['Bramble dive','c','front',1.2,true]]},
  m1:{role:'hunter',read:'block',trait:'It stalks the most injured hero until cornered.',
   moves:[['Paw strike','C','weak',.90],['Briar pounce','c','weak',1],['Fang rush','c','weak',1.25,true]]},
  m2:{role:'bulwark',read:'parry',trait:'The sentinel swings at the strongest hero, then turns on the attacker.',
   moves:[['Root hammer','h','strong',1.05],['Bark sweep','H','actor',1.1],['Stonefall','h','front',1.35,true]]},
  m4:{role:'skirmisher',read:'dodge',trait:'The bandit singles out the acting hero before turning to the rear.',
   moves:[['Ridge feint','C','actor',.88],['Crosscut','cC','back',1],['Axe rebound','Hc','strong',1.2,true]]},
  m5:{role:'hunter',read:'block',trait:'The wolf follows a wounded target, then pivots toward the last hero in line.',
   moves:[['Frost bite','c','weak',.9],['Twin fangs','Cc','weak',1],['Winter leap','cC','back',1.25,true]]},
  m6:{role:'bulwark',read:'parry',trait:'It checks the front rank before hurling stone at the back.',
   moves:[['Granite fist','h','front',1.05],['Boulder cast','S','back',1.08],['Fault line','Hh','strong',1.35,true]]},
  m8:{role:'bulwark',read:'block',trait:'It answers the acting hero with a shield rush and a return cut.',
   moves:[['Thorn point','c','actor',.92],['Shield rush','Hc','actor',1.02],['Briar riposte','cCh','strong',1.26,true]]},
  m9:{role:'caster',read:'parry',trait:'The specter haunts the back rank, then turns on the acting hero.',
   moves:[['Shade bolt','s','back',.95],['Twin shades','Ss','back',1.02],['Hollow echo','sSs','actor',1.25,true]]},
  m10:{role:'bulwark',read:'dodge',trait:'Its forge cools between a hammer strike and a burst of sparks.',
   moves:[['Anvil blow','h','strong',1.05],['Spark shower','Ss','actor',1.08],['Forge burst','hSh','front',1.33,true]]},
  m12:{role:'skirmisher',read:'parry',trait:'A cutlass feint leads into a blow from the buckler.',
   moves:[['Salt cut','c','actor',.85],['Buckler bash','Hc','front',1],['Boarding rush','cCh','strong',1.25,true]]},
  m13:{role:'caster',read:'block',trait:'The lantern seeks the rear rank. Its tide then turns on the front.',
   moves:[['Wick light','s','back',.92],['Low tide','Ss','front',1],['Undertow','sSc','actor',1.3,true]]},
  m14:{role:'bulwark',read:'dodge',trait:'It closes its claws on the strongest hero before striking the front.',
   moves:[['Reef crush','h','strong',1.05],['Pincer trap','Ch','strong',1.08],['Breaker','sHh','front',1.32,true]]},
  m16:{role:'bulwark',read:'parry',trait:'The ram challenges whoever hit it. The low draw sends sparks at a wounded hero.',
   moves:[['Horn saber','c','actor',.94],['Ember snare','Sc','weak',1.06],['Cinder rush','Csh','strong',1.3,true]]},
  m17:{role:'hunter',read:'dodge',trait:'She breaks pursuit to take aim at the rear, then strikes the acting hero.',
   moves:[['Glass edge','c','weak',.9],['Shard volley','Ss','back',1.03],['Mirror rush','Csc','actor',1.3,true]]},
  m18:{role:'bulwark',read:'block',trait:'Watch the amber vents. When the furnace flares, two punches follow.',
   moves:[['Basalt fist','h','actor',1.03],['Kiln pulse','sS','back',1.05],['Hammer forge','sHh','strong',1.32,true]]}
 };
 // Optional routes share the move set of the creature actually on screen.
 // They may borrow an encounter number from another family, especially patrols.
 const regional={
  'briar-imp':kits.m0,thornfang:kits.m1,runebark:kits.m2,
  'ridge-bandit':kits.m4,'frost-wolf':kits.m5,'stone-warden':kits.m6,
  'thorn-knight':kits.m8,'shadow-specter':kits.m9,'ember-sentinel':kits.m10,
  saltfang:kits.m12,tideglass:kits.m13,'coral-sentinel':kits.m14,
  'crypt-thorn':{role:'bulwark',read:'parry',trait:'Its blade marks the attacker. Thorns follow the most injured hero.',
   moves:[['Crypt saber','c','actor',.94],['Thorn snare','Sc','weak',1.06],['Grave bloom','Csh','strong',1.3,true]]},
  'crystal-warden':{role:'bulwark',read:'block',trait:'Its crystal flares lead to a double blow against the strongest hero.',
   moves:[['Quartz fist','h','actor',1.03],['Prism pulse','sS','back',1.05],['Splinterfall','sHh','strong',1.32,true]]},
  'vault-knight':{role:'bulwark',read:'parry',trait:'The brass claw winds up for a heavy strike. Watch the gears turn.',
   moves:[['Vault clamp','h','front',1],['Brass scissors','Cc','actor',1.02],['Lock breaker','hCH','strong',1.24,true]]},
  'reef-warden':{role:'bulwark',read:'dodge',trait:'The reef warden aims the spear at the front and fires coral spikes at the rear.',
   moves:[['Trident jab','C','front',.94],['Coral barbs','sS','back',1],['Riptide thrust','ScH','actor',1.23,true]]},
  'root-keeper':{role:'bulwark',read:'block',trait:'Watch the branches rise. The keeper knocks back anyone leading the charge.',
   moves:[['Cedar club','h','actor',1],['Root snare','Sh','front',1.08],['Timber fall','Hsh','strong',1.25,true]]}
 };
 // New room actors keep the original save key. Their moves and advice
 // describe their own animation, with the existing chapter damage budgets.
 const specialists={
  ashroot:{role:'bulwark',read:'block',trait:'The Wanderer raises his staff or draws it low. Watch the ember at the tip.',
    moves:[['Wayfarer’s tap','h','front',.98],['Autumn turn','Hh','actor',1.05],['Falling leaves','hHh','strong',1.24,true]]},
  scribe:{role:'caster',read:'parry',trait:'A high quill draws a falling arc. A low quill sends ink upward.',
    moves:[['Ink stroke','s','back',.93],['Double flourish','Ss','actor',1],['Sealed oath','sCS','strong',1.21,true]]},
  fiddler:{role:'bulwark',read:'dodge',trait:'The orange claw waves high before a snap. A low draw signals a rising pinch.',
    moves:[['King’s snap','c','front',.94],['Tidepool pinch','Hc','back',1],['Twin tides','cHh','actor',1.23,true]]},
  orchid:{role:'bulwark',read:'block',trait:'The stag lifts both front hooves before a charge. A sideways turn of the antlers warns of a sweep.',
    moves:[['Antler rush','h','actor',1],['Turn and charge','Ch','front',1.08],['Orchid crown','Hch','strong',1.25,true]]},
  burrow:{role:'bulwark',read:'block',trait:'Wide claws signal a rake. When the paws touch the snow, a rising scoop follows.',
    moves:[['Frost rake','c','actor',1.03],['Scoop and rake','Hc','back',1.05],['Glacier heave','cH','strong',1.32,true]]},
  hexer:{role:'caster',read:'parry',trait:'The Hexer draws the wand high or low. Watch for the seed to break free.',
    moves:[['Spore puff','s','actor',.94],['Skimming seed','S','weak',1.06],['Moonburst','s','strong',1.3,true]]},
  ashguard:kits.m18,
  brass:{role:'bulwark',read:'block',trait:'Watch the clock hands meet at twelve. The low fist rises into an uppercut.',
    moves:[['Clock punch','h','actor',1.03],['Spring return','Hh','front',1.05],['Chime barrage','sHh','strong',1.32,true]]},
  prism:{role:'caster',read:'block',trait:'Wide wings reveal the eyespots before a crystal burst.',
    moves:[['Shard light','s','back',.92],['Twin glints','Ss','actor',1],['Prism rush','Scs','front',1.3,true]]},
  oracle:{role:'caster',read:'block',trait:'The sun wheel rises for a flare. A low draw aims at the front.',
    moves:[['Solar flare','s','back',.92],['Horizon arc','Ss','front',1],['Glass eclipse','sSH','actor',1.3,true]]},
  smuggler:{role:'skirmisher',read:'parry',trait:'The cutlass dips before a rising slash. A flash of lantern light can follow.',
    moves:[['Harbor cut','c','actor',.85],['Lantern feint','Cs','front',1],['Cargo rush','cSC','strong',1.25,true]]},
  prowler:{role:'hunter',read:'parry',trait:'The Prowler aims its blade at the attacker. Its quick step ends in a thrust.',
    moves:[['Briar lunge','c','actor',.94],['Sap feint','SC','weak',1.06],['Thorn flurry','CcH','strong',1.3,true]]},
  raider:{role:'skirmisher',read:'dodge',trait:'Watch the pick rise over the helmet or drop to knee height before a sweep.',
    moves:[['Ice pick','h','actor',.88],['Tunnel sweep','Hh','back',1],['Quartz breaker','hH','strong',1.2,true]]},
  shell:{role:'bulwark',read:'dodge',trait:'The Shellback pulls its head in before a ram. A sideways turn signals a second shove.',
    moves:[['Shell ram','h','strong',1.02],['Basalt shove','Hh','front',1.07],['Twin prongs','hH','strong',1.23,true]]},
  kiln:{role:'bulwark',read:'block',trait:'The smith opens the tongs before the jaws snap shut. Keep guarding through the follow-up.',
    moves:[['Forge tongs','h','actor',1],['Coal rake','Hh','front',1.08],['Kiln burst','Hsh','strong',1.25,true]]}
 };
 // Single-target guardians keep the dungeon reward and action rules.
 // Within each HP band, odd turns use the first move and even turns the second.
 const guardians={
  'crypt-guardian':{tone:'#88e79b',edge:'#ffce82',shape:'root',role:'bulwark',read:'block',
   trait:'The keeper roots itself, traps the front hero, then draws power from the sanctuary.',
   moves:[
    ['Old oak',['Cedar swing','h','front',1],['Seed volley','S','actor',.95]],
    ['Rootbound',['Root shackle','Ch','strong',1.05],['Sap rain','sS','actor',1.01]],
    ['Last stand',['Timber fall','Hh','front',1.2,true],['Sanctuary bloom','Sc','weak',1.12,true]]
   ]},
  'amber-hollow-boss':{tone:'#ffad26',edge:'#fff59a',shape:'honey',role:'hunter',read:'block',
   trait:'The pincer mirrors the last attacker. Honey bolts follow the most injured hero.',
   moves:[
    ['Fresh resin',['Amber pincer snap','c','actor',.94],['Molten honey bolt','S','weak',.95]],
    ['Full hive',['Double pinch','Cc','actor',1],['Honey volley','sS','weak',1]],
    ['Hard amber',['Amber press','cH','actor',1.18,true],['Hive flare','Ss','weak',1.12,true]]
   ]},
  'clockwork-garden-boss':{tone:'#66e8f5',edge:'#ffe084',shape:'clock',role:'skirmisher',read:'dodge',
   trait:'The sickles close in from two sides. The glass lens fires at the rear.',
   moves:[
    ['First gear',['Brass sickle sweep','C','front',.94],['Conservatory prism beam','s','back',.96]],
    ['Split seconds',['Twin sickles','cC','actor',1],['Prism echo','Ss','back',1.05]],
    ['Overwound',['Escapement','CcH','strong',1.21,true],['Midnight chime','sSc','back',1.16,true]]
   ]},
  'lantern-grotto-boss':{tone:'#48e4d2',edge:'#ffc465',shape:'lamp',role:'caster',read:'parry',
   trait:'Watch the lantern sway. A tide blast aims for the rear until the light turns gold.',
   moves:[
    ['Low tide',['Lantern claw slam','h','front',.94],['Grotto tide blast','S','back',.97]],
    ['Rising tide',['Breaker claw','Ch','strong',1],['Beacon flare','sS','back',1.03]],
    ['High tide',['Reef hammer','HcH','actor',1.23,true],['Floodlight','Ssh','front',1.18,true]]
   ]}
 };
 function guardian(s){return guardians[s?.campaign?.battleNode]}
 const hits={c:'claw',h:'hammer',s:'enemy-spell'};
 const play={c:'dodge',h:'block',s:'parry'};
 const words={c:'cut',h:'smash',s:'bolt'};
 const techniques={block:'Block',dodge:'Dodge',parry:'Parry'};
 const code=ch=>ch.toLowerCase();
 const actions=str=>Array.from(str,ch=>play[code(ch)]);
 const readable=str=>Array.from(str,ch=>words[code(ch)]).join(' → ');
 function target(s,rule,health,fallback){
  const alive=s.hp.map((hp,i)=>hp>0?i:-1).filter(i=>i>=0);
  if(s.campaign.roleTaunt&&alive.includes(1))return 1;
  if(rule==='actor'&&alive.includes(s.actor))return s.actor;
  const ratio=i=>s.hp[i]/Math.max(1,health(i));
  if(rule==='weak'||rule==='strong')return alive.sort((a,b)=>(rule==='strong'?-1:1)*(ratio(a)-ratio(b))||a-b)[0];
  if(rule==='front')return alive[0];
  if(rule==='back')return alive.at(-1);
  return alive.includes(fallback)?fallback:alive[0]
 }
 // Only the last defense of a completed enemy turn can break its rhythm.
 // A reload midway through a sequence never awards the benefit twice.
 function remember(s,p,steps){
  const f=s.campaign.heartFight,last=steps.at(-1),move=p.behavior?.answer;
  if(!move||!f||!p.behavior?.strokes||!last||steps.length!==p.behavior.actions.length)return;
  if(last.grade!=='miss'&&last.action===move)f.outplayed={turn:s.turn,move};
  else delete f.outplayed
 }
 // A clean defense, a hurt party member or a wounded foe can change the next
 // plan. Use only the announced HP and completed defenses. Never read the
 // current answer, rolled damage, or energy spent during this windup.
 function reaction(s,k,index,read,maxHp,total){
  if(s.turn<=1||index===2)return;
  const injured=s.hp.some((hp,i)=>hp>0&&hp*2<=maxHp(i));
  const late=(s.campaign.viewChapter||0)>0;
  if(k.role==='skirmisher'&&read)
   return ['Flank step',late?'Ch':'C','back',.84,'You read the feint. It slips around to the last hero.'];
  if(k.role==='hunter'&&injured&&index===1)
   return ['Scent trail',late?'cC':'C','weak',.92,'It follows a hero at half health or less. Draw its attention with a challenge.'];
  if(k.role==='bulwark'&&read)
   return ['Shield recoil',late?'hH':'H','actor',.88,'Your defense knocked it off balance. It turns on the attacker.'];
  if(k.role==='caster'&&s.enemyHp*2<=total&&index===1)
   return ['Fading echo',late?'Ss':'S','strong',.9,'Its spell is fading. It redirects the echo at the healthiest hero.'];
  if(k.role==='caster'&&read)
   return ['Mirror light','s','actor',.86,'The spell rebounds toward the acting hero.'];
  if(k.role==='hunter'&&read)
   return ['Lost trail','c','front',.82,'It lost the scent and lunges at the front.'];
  if(k.role==='bulwark'&&s.enemyHp*2<=total&&index===1)
   return ['Last bastion',late?'Hh':'H','front',.95,'It braces behind its guard and pushes back the front hero.'];
  if(k.role==='skirmisher'&&injured&&index===1)
   return ['Decoy slash',late?'Cc':'c','strong',.88,'It feints at a wounded hero, then cuts at the healthiest.']
 }
 function plan(s,e,base,original,weakness,maxHp,creature){
  const c=s.campaign,g=guardian(s),main=kits[c.battleNode];
  const outfit=window.HeartMotion?.wardrobe?.[c.battleNode]?.[0];
  const k=main||g||specialists[outfit]||regional[creature];
  if(!k||!g&&!original.behavior||original.boss||!s.hp.some(v=>v>0))return original;
  const index=g?BossRules.phase(s.enemyHp,e.hp):Math.max(0,s.turn-1)%3;
  const move=g?k.moves[index][s.turn%2?1:2]:k.moves[index];
  let [name,strokes,rule,scale,heavy=false]=move;
  const reeling=c.battleNode==='m2'&&s.enemyHp*2<=e.hp;
  // At the bridge the damaged sentinel has to lift its cracked shield.
  // The recovery beat stays a single slower blow, including on Explorer.
  if(reeling&&index!==2){
   name=index?'Shield drag':'Reeling sweep';rule=index?'actor':'back';
   strokes=index?'h':'H';scale*=.85;heavy=true
  }
  const twist=['Briar flare','Cornered feint'].includes(original.name);
  // Preserve the two forest quest reversals, including their exact damage and taunt rules.
  if(twist){name=original.name;strokes='C';heavy=original.behavior.heavy}
  const memory=c.heartFight?.outplayed;
  const read=memory?.turn===s.turn&&memory.move===k.read;
  const change=!g&&!twist&&!reeling&&reaction(s,k,index,read,maxHp,e.hp);
  if(change)[name,strokes,rule,scale]=change;
  // Patrols keep their chapter limits. Guardians keep their authored attacks.
  if(!main&&!g)strokes=strokes.slice(0,Math.max(1,1+(c.viewChapter??(s.encounter>>2))));
  if(read&&strokes.length>1)strokes=strokes.slice(0,-1);
  const disrupted=twist?original.behavior.disrupted:!!(heavy&&c.enemyOpening?.node===c.battleNode&&c.enemyOpening.turn===s.turn);
  const raw=twist?original.damage:base.damage*scale*(disrupted?.65:1);
  const damage=raw>0?Math.max(1,Math.min(600,Math.round(raw*(read?.8:1)))):0;
  const i=twist?original.target:target(s,rule,maxHp,base.target);
  const response=techniques[k.read]+' the last hit. The next attack deals 20% less damage.'+
   (['m0','m1','m2'].includes(c.battleNode)?'':' Combos also lose a hit.');
  const note=heavy&&!twist?' Hit its '+(weakness?.weak||'current')+' weakness for 35% less damage.':'';
  const trait=change?change[4]:reeling?'With its shield cracked, the sentinel swings at the rear, the attacker, then the front.':k.trait;
  const hint=(twist?original.behavior.hint:trait)+' '+response+note;
  const tell=twist?original.behavior.tell:name+' · '+readable(strokes);
  const behavior={version:1,...original.behavior,key:k.role,index,actions:actions(strokes),tell,heavy,disrupted,hint,strokes,
      read,answer:k.read,duration:Math.min(2400,Math.max(1350,1950-110*(s.encounter>>2))+(heavy?180:0))};
  return {...original,behavior,name,target:i,damage,attackVariant:strokes[0]!==code(strokes[0]),effect:hits[code(strokes[0])]}
 }
 function stroke(p){
  const series=p?.behavior?.strokes||p?.signature?.strokes;
  const at=p?.resolvedSteps?.length||0;
  if(typeof series!=='string'||!/^[chsCHS]{1,3}$/.test(series)||!series[at])return;
  const token=series[at],key=code(token);
  return {alternate:token!==key,effect:hits[key],at}
 }
 const $=id=>document.getElementById(id);
 let notice,current;
 function modeChanged(){if(current)present(...current)}
 function clear(){
  current=null;
  if(notice)notice.hidden=true
 }
 function show({title,detail,alert,status,hint,action}){
  const meter=$('life-meter');
  if(!meter)return;
  if(!notice){
   $('defense-mode')?.addEventListener('change',modeChanged);
   notice=document.createElement('div');notice.id='ha-intent';
   notice.setAttribute('role','status');
   notice.setAttribute('aria-atomic','true');
   const button=document.createElement('button');button.type='button';
   button.addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='Enter'||e.code==='NumpadEnter')e.stopPropagation()});
   notice.append(document.createElement('b'),document.createElement('span'),document.createElement('small'),button)
  }
  if(meter.nextElementSibling!==notice)meter.after(notice);
  const button=notice.lastElementChild;
  button.hidden=!action;button.onclick=action?()=>{
   const a=$('arena');
   if(a.dataset.question==='visible'&&$('hero-command-menu').hidden&&!$('combat-arts').hidden)action()
  }:null;
  if(window.HeartDrills?.manual?.())status='Manual practice · Auto block returns in battle';
  const fields=[title,detail,status||'',action?status:''];
  for(const [i,value] of fields.entries()){
   if(notice.children[i].textContent!==value)notice.children[i].textContent=value
  }
  notice.dataset.kind=alert||'normal';
  notice.dataset.bonus=String(!!status?.startsWith('Bonus · '));
  notice.title=hint||'';
  notice.hidden=false
 }
 function present(s,p){
  if(!p||s.phase!=='battle'||s.enemyHp<=0||!window.HeartBattle?.enabled(s)){clear();return}
  current=[s,p];
  const trial=window.HeartDrills?.trial?.();
  if(trial){
   const detail='1 hit → '+HEROES[trial.i].name;
   show({title:trial.title,detail,status:trial.tip,hint:trial.title+'. '+detail+'. '+trial.tip+'.'});
   return
  }
  const practice=window.HeartDrills?.preview?.();
  if(practice){
   const {plan,index}=practice,n=plan.actions.length,focus=plan.targets;
   const who=focus.length===1?HEROES[focus[0]].name:focus.length===plan.alive.length?'Party':focus.length+' heroes';
   const title=plan.pending.name;
   const playing=index!=null,done=playing&&index>=n;
   const count=playing?'Hit '+(index+1)+'/'+n:n+(n===1?' hit':' hits');
   const detail=!n?'No attack':done?'Practice complete':count+' → '+who;
   const step=practice.course?.[index];
   const status=done?'No HP lost':practice.teaching?
    step?'Step by step · '+techniques[step]+' on this hit':'Step by step · No HP at risk':
    !playing?plan.receipt?'Replay · Last attack · No HP at risk':'Practice · No HP at risk':
    index===n-1&&plan.answer?'Bonus · '+techniques[plan.answer]+' this hit':
    'Practice · Hold Space to block';
   const tip=window.HeartDrills.manual()?'Manual practice. Auto block returns in battle.':status;
   show({title,detail,status,hint:title+'. '+detail+'. '+tip});
   return
  }
  if(p.boss&&window.HeartBosses?.present?.(s,p,show))return;
  const b=p.behavior;
  const guard=guardian(s);
  if(guard){
   const status=$('boss-status'),i=b?.strokes?b.index:0;
   if(status){
    const phase=guard.moves[i][0];
    status.textContent='Phase '+(i+1)+'/3 · '+phase;
    status.dataset.danger=b?.heavy?'yes':'no';
    status.title=guard.trait;status.hidden=false
   }
  }
  if(!b?.strokes){clear();return}
  const done=p.resolvedSteps?.length||0;
  const n=Math.max(0,b.actions.length-done),who=HEROES[p.target].name,hero=techniques[b.answer];
  const harm=s.pendingEnemy?p.damage:DefenseRules.damage(p.damage,true);
  const auto=$('defense-mode')?.value==='assisted';
  const turnHint={'Briar flare':'Flare · Hold Space to block','Cornered feint':'Hunts the healthiest hero','Shield drag':'Cracked shield · Slower strike','Reeling sweep':'Rear guard · Slower strike'}[p.name];
  const note=b.disrupted?'Weakness hit · 35% less damage':b.read?'Last '+hero.toLowerCase()+' weakened this attack':
   auto?'Auto block is on · 75% less damage':turnHint||
   'Bonus · '+hero+(n+done===1?'':' hit '+(n+done))+' to weaken the next attack';
  const hint=b.hint+' '+harm+' damage before defense. '+readable(b.strokes)+'.';
  const details=$('enemy-attack-details');
  if(details)details.textContent=hint;
  const panel=$('enemy-read');
  if(panel&&!panel.hidden){
   const strong=panel.querySelector('strong');
   if(strong)strong.textContent=p.name+' → '+who+' · '+harm+' HP before defense';
   panel.title=hint
  }
  const ended=harm&&s.hp[p.target]<=0;
  if(!n&&harm&&!ended){
   const status=p.actualLoss?p.actualLoss+' HP lost':'No damage taken';
   if(details)details.textContent=status;
   show({title:p.name,detail:'Attack complete',hint:status,status,alert:'soft'});return
  }
  if(ended){
   const status=s.campaign.potions?'Select a fallen hero to use a potion':'No more hits this turn';
   if(details)details.textContent=status;
   show({title:p.name,detail:'Attack ended',hint:status,status,alert:'soft'});return
  }
  const paused=!harm;
  show({title:paused?'Staggered':p.name,detail:paused?'Attack interrupted':n+(done?' left':n===1?' hit':' hits')+' → '+who,
    hint,alert:paused||b.read||b.disrupted?'soft':b.heavy?'heavy':'normal',
    status:paused?'Team attack ready':note})
 }
 window.HeartTactics={plan,remember,present,refresh:modeChanged,clear,stroke,actions,readable,guardian};
})();
