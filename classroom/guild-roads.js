// Optional journeys in the full game. No new storage keys or parallel roster.
(() => {
 'use strict';
 const $=id=>document.getElementById(id),api=window.HearthvaleActions;
 if(!api||!window.GuildRecruits||!window.TrailStudy||!window.GuildMaps)return;
 const {roles,mail,mark,knows,hero,recovered,letter,objective,visit}=GuildStories;
 const {maps}=GuildMaps;
 const town='assets/guild/guildhall.webp';
 const canPlay=s=>!!(s&&!s.lesson&&!s.champions&&(s.campaign?.forestQuest||s.campaign?.heartJourney));
 const available=s=>canPlay(s)&&knows(s.campaign,'m2')&&!s.campaign.dungeon;
 // Earlier saves may already have completed part of a visit before the
 // atlas began tracking first arrivals.
 const discovered=(g,id)=>g?.trip?.area===id||!!(id==='yard'?
  g?.yardSeen||g?.nessa||g?.delivered||g?.shipped:g?.tidebellSeen||g?.met||g?.chart||g?.rope||g?.tavi);
 const member=id=>RosterSystem.members.find(m=>m.id===id);
 const make=(tag,text='',cls='')=>{
  const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n
 };
 const btn=(label,fn,action='',cls='')=>{
  const b=make('button',label,cls);b.type='button';b.onclick=fn;
  if(action)b.dataset.action=action;
  return b
 };
 const portrait=(id,size)=>PartyAppearance.portrait(id,size,api.current());
 const token=index=>{
  if(typeof index==='string')return portrait(index,112);
  const n=make('span','','gr-object');n.style.backgroundPosition=(index%3*50)+'% '+(Math.floor(index/3)*50)+'%';
  n.setAttribute('aria-hidden','true');return n
 };
 let items;
 function icon(g,n,x,y,size){
  if(!items){
   items=new Image();items.onload=()=>{walk?.request();window.dispatchEvent(new Event('party-art-ready'))};
   items.src='assets/guild/keepsakes.webp'
  }
  if(items.naturalWidth)g.drawImage(items,n%3*144,Math.floor(n/3)*144,144,144,x-size/2,y-size,size,size)
 }
 const dialog=make('dialog');
 dialog.id='guild-roads';dialog.setAttribute('aria-labelledby','gr-title');$('game').append(dialog);
 let state,c,g,walk,area,origin,swapped=false,lastFocus;
 let panel,actions,message,home,controls,lock,purpose;
 const active=()=>dialog.open;
 const stream=()=>api.current()===state&&canPlay(state)&&api.guildReady();
 const commit=()=>stream()&&api.guildSave();
 function start(page,source){
  if(!api.guildReady()||!available(api.current()))return false;
  if(!active()){
   if(!api.guildPause())return false;
   state=api.current();c=state.campaign;
   if(!c.guild||typeof c.guild!=='object'||Array.isArray(c.guild))c.guild={};
   g=c.guild;
   swapped=false;lastFocus=document.activeElement;
   $('study-tools')?.remove();
  }
  if(!stream())return false;
  walk?.close();walk=null;lock=null;origin=source;area=page;
  dialog.dataset.view=page;dialog.replaceChildren();dialog.scrollTop=0;
  return true
 }
 function present(){
  if(!active())dialog.showModal();
  const n=$('gr-title');n.tabIndex=-1;n.focus({preventScroll:true})
 }
 function leave(){
  if(!active())return;
  walk?.close();walk=null;lock=null;
  if(g)delete g.trip;
  const changed=swapped;area=null;dialog.close();dialog.replaceChildren();
  if(stream())api.guildBack(changed);
  if(lastFocus?.isConnected&&lastFocus.getClientRects().length)lastFocus.focus({preventScroll:true});
  else if($('trail-walk')?.checkVisibility())$('trail-walk').focus({preventScroll:true})
 }
 function back(){
  if(!active())return;
  if(walk&&(walk.path.length||walk.keys.size)){walk.stop();overview();return}
  if((area==='mail'||walk)&&origin==='hall'){
   delete g.trip;commit();hall();return
  }
  if(area==='mail'&&origin==='yard'){
   open('yard',g.trip?.origin||'map',g.trip);return
  }
  leave()
 }
 function dismiss(){
  const clue=dialog.querySelector('[data-action="hint"][aria-expanded="true"]');
  if(clue){clue.click();clue.focus({preventScroll:true});return}
  back()
 }
 dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
 window.addEventListener('keydown',e=>{
  if(!active()||window.Riverlight?.active())return;
  if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)dismiss();return}
  if(walk)walk.key(e,true);
 },true);
 window.addEventListener('keyup',e=>{if(active()&&walk&&!window.Riverlight?.active())walk.key(e,false)},true);
 window.addEventListener('blur',()=>{if(walk?.keys.size){walk.stop();overview()}});
 window.addEventListener('pagehide',()=>{if(active()&&walk)persist(walk.snapshot())});
 function heading(label,title){
  const header=make('div','','gr-heading'),h=make('h2',title);h.id='gr-title';
  header.append(make('small',label),h);return header
 }
 function paneTitle(text,label='Hearthvale'){
  const top=make('div','','gr-top');
  top.append(heading(label,text),btn(area==='mail'&&origin==='hall'?'Guildhall':area==='mail'&&origin==='yard'?'Back to the yard':'Back to trail',back,'back','gr-back'));
  return top
 }
 function pickLetter(source){
  if(!start('mail',source))return;
  const sheet=make('section','','gr-paper');
  sheet.append(paneTitle('The lost letter',source==='crossing'?'Ancient Crossing':source==='yard'?'The mill post':'Hearthvale  ·  Guildhall'));
  const intro=make('div','','gr-intro'),copy=make('div');
  const text=source==='crossing'?'A red seal glints below the bridge. The courier holds a torn strap.':
   source==='yard'?'A damp mailbag lies beside the mill post. The courier is piecing together a torn address.':
    'The courier saved a soaked mailbag from the crossing. The name on one envelope is barely visible.';
  copy.append(make('h3','“Can one of you help?”'),make('p',text+' Choose one companion to help with the delivery.'));
  intro.append(token(0),copy);sheet.append(intro);
  const grid=make('div','','gr-choices');
  mail.forEach(([id,title,desc,result],role)=>{
   if(id==='hammer'&&source!=='yard'){
    title='Mend the mailbag';
    desc='Set the loose brass clasp back on the courier’s bag.';
    result='The clasp clicks shut. A corner of the torn address slips out of the lining.'
   }
   if(source!=='crossing'&&id==='axe'){
    title='Free the strap';desc='Cut a splintered twig out of the tangled strap.'
   }
   if(source==='hall'&&id==='bow'){
    title='Match the scraps';desc='Fit the torn pieces of the letter back together.';
    result='The edges meet. The last two letters of the name are clear.'
   }
   const b=btn('',()=>{
    if(!stream()||g.letter)return;
    g.letter=id;g.helper=HEROES[role].name;window.StudioAmbience?.cue?.('road-letter',0,.38);commit();
    const clue=make('div','','gr-intro'),copy=make('div');
    copy.append(make('h3','To Nessa at Alderwick Mill'),make('p',result+' The seal bears the mark of a waterwheel.'),
     make('p','“Will you get this to Nessa? She’s the millwright. I’ll see to the rest of the mail.”'));
    clue.append(token(1),copy);sheet.replaceChildren(paneTitle('The millwright’s letter',source==='crossing'?'Ancient Crossing':source==='yard'?'The mill post':'Hearthvale'),clue);
    const row=make('div','','gr-next');
    const go=btn(source==='yard'?'Back to the yard':source==='hall'?'Back to the Guildhall':'Carry the letter',back,'deliver','gr-primary');
    row.append(go);sheet.append(row);
    go.focus({preventScroll:true})
   },'help-'+id,'gr-helper');
   const body=make('span');body.append(make('small',HEROES[role].name+'  ·  '+roles[role]),make('strong',title),make('span',desc));
   b.append(portrait(c.activeRoster[role],82),body);grid.append(b)
  });
  sheet.append(grid);dialog.append(sheet);present()
 }
 const postTitle=(index,c)=>index===0?
  c.guild?.nessa?'The mountain survey':c.guild?.letter?'A letter for Nessa':'The lost letter':
  c.guild?.tavi?'The pilot’s reply':'The silent bell';
 function inTown(body,s,close){
  if(!canPlay(s))return;
  if(!available(s)){body.append(make('p','The courier will return when the bridge at Ancient Crossing is clear.'));return}
  const b=btn(s.campaign.guild?.letter?'Letters & traveling party':'Help the courier · The lost letter',()=>{
   if(!api.guildReady())return;
   close();hall()
  },'guild','hv-gold');b.id='hv-company';body.append(b)
 }
 function hall(tab='letters',slot=null,notice=''){
  if(!start('hall','trail'))return;
  const cabin=make('div','','gr-cabin'),partyRow=make('div','','gr-company');
  cabin.append(paneTitle('Guildhall'));
  for(const i of MapWalkers.order())partyRow.append(portrait(c.activeRoster[i],119));
  cabin.append(partyRow);
  const deck=make('section','','gr-deck'),bar=make('nav','','gr-tabs');
  bar.setAttribute('aria-label','Guildhall');
  for(const [id,label] of [['letters','Letters'],['party','Traveling party']]){
   const b=btn(label,()=>hall(id),id);b.setAttribute('aria-pressed',String(tab===id));bar.append(b)
  }
  const status=make('div',notice||'','gr-status');status.setAttribute('role','status');bar.append(status);
  deck.append(bar);dialog.append(cabin,deck);
  if(tab==='party')members(deck,slot,status);
  else letters(deck);
  present()
 }
 function letters(deck){
  const cards=make('div','','gr-posts');
  for(const [i,id] of ['yard','tidebell'].entries()){
   const earned=i?g.tavi:g.nessa,locked=i&&!knows(c,mark),guest=i?'tavi':'nessa';
   const box=make('article'),body=make('div');
   const label=i?(locked?'Sunken Coast':g.tavi?'Tavi  ·  Lookout':'Tidebell Cavern'):(g.nessa?'Nessa  ·  Millwright':'Alderwick Mill');
   const desc=i?locked?'A keeper on the Sunken Coast needs help. The Reefwarden is blocking the way.':
    g.tavi?'“The bell rang clear all the way beyond the reef. I made it home with the mail. — Wren”':objective(c,id).task:
    g.nessa?(g.mine?'“Nessa, your brace held! We’re safe below the pass. — Tom”':letter(c)):
    g.letter?objective(c,id).task:'The courier brought home a soaked mailbag. A red seal bears the mark of a waterwheel.';
   body.append(make('small',label),make('h3',postTitle(i,c)),make('p',desc));
   const image=earned?portrait(guest,96):token(i?7:g.letter?1:0);
   box.append(image,body);
   if(discovered(g,id)&&!locked){
    body.append(btn(i?'Revisit Tidebell':'Revisit the yard',()=>open(id,'hall'),'visit-'+id,earned?'':'gr-primary'))
   }else{
    body.append(btn('Back to the trail',leave,'explore-'+id))
   }
   cards.append(box)
  }
  deck.append(cards);
  if(g.wheel||g.pearl){
   const note=make('div','','gr-treasures');
   if(g.wheel)note.append(token(5));if(g.pearl)note.append(token(8));
   note.append(make('span',g.light?'“I saw your light in the reeds. From now on even the late mail will reach the mill. — Wren”':
    g.pearl&&g.wheel?'The wheel and pearl could light the landing at the mill.':g.wheel?'The little wheel needs a bright stone from the coast.':'Nessa could make a signal light with the pearl.'));
   deck.append(note)
  }
 }
 function members(deck,slot,status){
  const lead=c.playerHero.role;
  if(slot==null)slot=g.nessa&&lead!==1?1:g.tavi&&lead!==2?2:lead===0?1:0;
  const row=make('div','','gr-slots'),choices=make('div','','gr-members');
  if(!status.textContent)status.textContent='Each hero keeps their health. Gear stays with the role.';
  for(let i=0;i<4;i++){
   const b=btn('',()=>hall('party',i),'role-'+i);
   b.append(make('small',roles[i]+(lead===i?' · Leader':'')),make('strong',HEROES[i].name+' · '+state.hp[i]+' HP'));
   b.setAttribute('aria-pressed',String(slot===i));row.append(b)
  }
  deck.append(row);
  if(slot===lead)deck.append(make('p','Your name and role stay the same. You can choose a different appearance and traits without healing.','gr-identity'));
  for(const m of RosterSystem.members.filter(m=>m.role===slot)){
   const ready=RosterSystem.unlocked(c,m),playing=hero(c,m.id),hp=c.companionHealth?.[m.id];
   const hint=ready?m.description:m.clue||('Unlock after '+(m.gate==='m3'?'the Forest Guardian':'the Storm Drake'));
   const text=playing?'Traveling':!ready?'Locked':slot===lead?'Use this look':'Choose '+m.name;
   const b=btn('',()=>{
    if(!ready||playing||!stream())return;
    if(api.guildParty(m.id,slot===lead)){
     swapped=true;hall('party',slot,slot===lead?'Your hero now uses '+m.name+'’s appearance.':m.name+' is traveling with you.');
     dialog.querySelector('[data-action="role-'+slot+'"]')?.focus({preventScroll:true})
    }
   },'swap-'+m.id);
   b.dataset.selected=String(playing);b.disabled=playing||!ready;
   b.append(portrait(m.id,70),make('strong',m.name+(ready&&hp!==undefined?' · '+hp+' HP':'')),make('span',hint),make('b',text));
   choices.append(b)
  }
  deck.append(choices)
 }
 function persist(pos){
  if(!g?.trip||!walk)return;
  Object.assign(g.trip,pos);commit()
 }
 function alertText(text){
  if(message)message.textContent=text
 }
 function show(title,text,item){
  lock=null;
  const note=objective(c,area);
  purpose.firstChild.textContent=note.kind;
  purpose.lastChild.textContent=note.task;
  const copy=make('div','','gr-copy');if(item!==undefined)copy.append(token(item));
  copy.append(make('h3',title),make('p',text));
  panel.replaceChildren(copy);actions.replaceChildren();message.textContent='';
  home.hidden=false;home.className='gr-text';home.dataset.action='notes';
  home.textContent='Trail notes';home.onclick=overview;
  panel.parentElement.scrollTop=0
 }
 function act(id,label,fn,style){
  const original=panel.firstChild;
  const b=btn(label,()=>{
   if(!stream()||panel.firstChild!==original||!walk)return;
   fn()
  },id,style??(actions.childElementCount||['knot','oak'].includes(id)?'':'gr-primary'));
  actions.append(b);
  return b
 }
 function overview(){
  if(!walk)return;
  const note=objective(c,area);
  show(note.title,note.text,note.icon);
  home.hidden=true;
  if(note.clue){
   const clue=make('p',note.clue,'gr-clue');clue.id='gr-help';clue.hidden=true;
   const help=act('hint','Ask for a clue',()=>{
    clue.hidden=!clue.hidden;
    help.setAttribute('aria-expanded',String(!clue.hidden));help.textContent=clue.hidden?'Ask for a clue':'Hide clue'
   },'gr-hint');
   help.setAttribute('aria-expanded','false');help.setAttribute('aria-controls',clue.id);
   panel.firstChild.append(clue)
  }
  walk.river?.note(panel.firstChild);
  if(area==='yard'?g.shipped:g.bell)act('invite','Traveling party',()=>meet(area==='yard'?'nessa':'tavi'),'')
 }
 function move(site){
  lock=null;
  const target=site?.name||'Open path';
  const copy=make('div','','gr-copy');
  copy.append(make('small','On the move'),make('h3',target),make('p',site?'The party is following the path.':'Choose a landmark or press E when you get close.'));
  panel.replaceChildren(copy);actions.replaceChildren();message.textContent='';
  home.hidden=false;home.className='';home.dataset.action='stop';home.textContent='Stop walking';
  home.onclick=()=>{walk.stop();overview()}
 }
 function meet(id,fresh=false){
  const m=member(id),on=hero(c,id),leader=c.playerHero.role===m.role,other=HEROES[m.role].name;
  const line=id==='nessa'?(fresh?g.shelter?'The barge slips away. “Tom will have his new shelter before the snow. Need a millwright?”':'The barge slips away. “I’ll see those braces fitted myself.”':
   recovered(c)?'“Tom’s crew is safe. There will always be more to build.”':'“Take me to the survey camp. I can brace the cracked beam with our oak.”'):
   (fresh?'The mail boat answers from beyond the reef. “That’s my sister! Need a lookout on the road?”':
   '“Wren marks her pearl beds with tiny shells. Want a lookout?”');
  const extra=on?' Traveling with you.':leader?' Your leader keeps the '+roles[m.role].toLowerCase()+'. '+m.name+' will wait at the Guildhall.':
   ' '+m.name+' can take '+other+'’s place or wait at the Guildhall.';
  show(m.name+'  ·  '+(m.role===1?'Millwright':'Lookout'),line+extra,id);
  if(!on&&!leader){
   act('invite','Invite '+m.name+' in place of '+other,()=>{
    if(!api.guildParty(id))return alertText('Finish the current action, then try again.');
    swapped=true;walk.party();
    show(m.name+' joined you',other+' is resting at the Guildhall. '+(id==='nessa'?
     recovered(c)?'Nessa left you a thank-you gift at the mill.':'Nessa can use the oak to brace the mine roof.':'Tavi has a sharp eye for pearls.'),id);

   });
   act('later','Meet at the Guildhall',()=>{
    show('A seat by the fire',m.name+' will wait in Hearthvale. Find the Guildhall in the village or under More.',id)
   })
  }else if(!on){
   act('later','Keep my leader',()=>{
    show('Your party is unchanged','At the Guildhall you can choose '+m.name+'’s appearance and traits for your leader.',id);

   })
  }else{
   act('continue','Continue exploring',overview)
  }
 }
 // The chart carries the pattern. The bell carries the key. Record only
 // what the player has played, then check the entire call in one go.
 const call=['short','short','long'];
 function marks(){
  const row=make('div','','gr-chart');
  row.setAttribute('role','img');
  row.setAttribute('aria-label',call.map(p=>p==='short'?'Dot':'Bar').join(', '));
  for(const p of call)row.append(make('i','',p==='short'?'dot':'bar'));
  return row
 }
 function chart(){
  show('Wren’s chart','A hand has drawn three marks under “Safe passage.” A tiny shell decorates the margin.',7);
  panel.firstChild.append(marks())
 }
 function signal(){
  show('Sound the signal','The bell’s inscription reads “A dot rings short. A bar rings long.” Try a call of three pulls.');
  const record=make('div','','gr-signal'),attempt=[];
  record.setAttribute('aria-live','polite');record.setAttribute('aria-label','Your call');
  const key=make('details','','gr-key');key.append(make('summary','Look at Wren’s chart'),marks());
  panel.firstChild.append(key,record);
  function track(){
   record.replaceChildren(...call.map((_,i)=>make('span',attempt[i]||'…',attempt[i]?'played':'')))
  }
  track();lock='signal';
  for(const pull of ['short','long']){
   act(pull,pull==='short'?'Short pull':'Long pull',()=>{
    if(lock!=='signal')return;
    if(attempt.length===call.length)attempt.length=0;
    attempt.push(pull);track();
    window.StudioAmbience?.cue?.('bronze-bell',0,pull==='long'?.9:.42);
    if(!stillMode()){
     walk.pins.get('bell').animate?.([{filter:'brightness(1)'},{filter:'brightness(1.7)'},{filter:'brightness(1)'}],{duration:pull==='long'?730:300})
    }
    if(attempt.length<call.length){alertText('');return}
    if(attempt.some((p,i)=>p!==call[i])){
     alertText('No answer from the boat. Try a new call.');return
    }
    g.bell=g.tavi=true;commit();meet('tavi',true);walk.request()
   },'')
  }
 }
 const stillMode=()=>MotionPreference.reduced()||$('movement-mode')?.value==='still';
 function arrive(site,close){
  if(!walk)return;
  if(!site){
   overview();
   if(close)alertText('E  ·  '+close.name);
   return
  }
  if(walk.river?.visit(site,overview))return;
  visit(site.id,{c,g,map:area,show,act,meet,save:commit,signal,chart,deliver:()=>pickLetter('yard'),
   back:backLabel(),leave:back});
  walk?.request()
 }
 function backLabel(){
  if(origin==='hall')return 'Back to the Guildhall';
  if(origin==='mill')return 'Back to Alderwick Mill';
  if(origin==='coast')return 'Back to the coast';
  return 'Back to the trail'
 }
 function open(id,from='map',pos){
  const map=maps[id],s=api.current();
  if(!map||!available(s)||id==='tidebell'&&!knows(s.campaign,mark))return;
  if(!start(id,from))return;
  const frame=make('div','','gr-board'),bg=make('img'),actors=make('canvas');
  bg.alt=id==='yard'?'A waterwheel and timber workshop across the river from the crane and wharf.':'A wreck and a stone ledge connected by a bridge beneath the signal bell.';
  actors.width=1536;actors.height=1024;actors.setAttribute('aria-hidden','true');
  frame.append(bg,actors);
  const rail=make('section','','gr-rail');
  const title=heading(map.region,map.title);
  purpose=make('div','','gr-purpose');purpose.setAttribute('role','status');purpose.append(make('small'),make('strong'));title.append(purpose);
  const nav=make('div','','gr-foot');
  nav.append(make('p','Tap the scene or walk with arrow keys. Press E near a landmark.'),
   btn(backLabel(),back,'back','gr-back'));
  panel=make('div','','gr-event');panel.setAttribute('aria-live','polite');
  controls=make('div','','gr-controls');actions=make('div','','gr-acts');
  message=make('p','','gr-message');message.setAttribute('role','status');
  home=btn('',overview,'notes','gr-text');controls.append(actions,home,message);
  const scroll=make('div','','gr-pages');scroll.append(panel,controls);
  rail.append(title,scroll,nav);
  dialog.append(frame,rail);
  walk=new GuildWalk(s,map,frame,pos,{persist,message:alertText,moving:move,arrive});
  g[id+'Seen']=true;
  g.trip={area:id,origin:from,...walk.snapshot()};commit();
  overview();present();walk.show()
 }
 function resume(s){
  if(!available(s)||s.phase!=='world'||!s.campaign.guild?.trip||active())return;
  const t=s.campaign.guild.trip;
  if(!t||!['yard','tidebell'].includes(t.area)||t.area==='tidebell'&&!knows(s.campaign,mark))return;
  requestAnimationFrame(()=>{
   if(api.current()!==s||s.campaign.guild.trip!==t||active()||!api.guildReady())return;
   const from=t.origin==='mill'&&!$('studio-trails')?.open?'map':t.origin;
   open(t.area,from,t)
  })
 }
 const bag={id:'lost-post',guild:'mail',name:'Inspect the mailbag',x:66.17,y:50.25};
 let cave,previousGuard;
 function place(c){
  if(!c||c.dungeon||!knows(c,'m2')||!canPlay(api.current()))return;
  if(!c.heartJourney&&!window.RavenValley&&OpenPaintedMaps.layout?.elderfall&&!c.guild?.letter)return bag;
  if(c.heartJourney&&c.viewChapter===3&&knows(c,mark)){
   if(!previousGuard)previousGuard=FOREST_NODES.find(n=>n.id===mark);
   if(!previousGuard)return;
   if(!cave||cave.x!==previousGuard.x||cave.y!==previousGuard.y)
    cave={id:'tidebell',guild:'tidebell',name:'Explore the sea cave',x:previousGuard.x,y:previousGuard.y};
   return cave
  }
 }
 function approach(branch,p){
  if(!branch?.guild||!api.guildReady()||active()||place(api.current().campaign)!==branch||
   GuildMaps.distance(p,branch)>1.55||!ForestWorld.stepClear(p,branch))return false;
  if(branch===bag)pickLetter('crossing');else open('tidebell','coast');
  return active()
 }
 function pins(c){
  const m=api.current();if(!canPlay(m))return [];
  const g=c.guild||{},bridge=knows(c,'m2'),clear=knows(c,mark);
  const yardKnown=discovered(g,'yard'),caveKnown=discovered(g,'tidebell');
  const yard={...maps.yard,id:'yard',open:bridge,done:g.shipped,
   label:!bridge?'Clear Ancient Crossing':yardKnown?'Revisit the yard':'Explore Alderwick Mill',
   hint:bridge?objective(c,'yard').task:'The mill is waiting for news. Clear Ancient Crossing.',
   go:bridge&&yardKnown?()=>open('yard'):null};
  const tide={...maps.tidebell,id:'tidebell',open:clear,done:g.bell,
   label:clear&&caveKnown?'Revisit Tidebell':'Explore the Sunken Coast',
   hint:clear?objective(c,'tidebell').task:'The Reefwarden guards the keeper on the Sunken Coast.',
   go:clear&&caveKnown?()=>open('tidebell','map'):null};
  return [yard,tide]
 }
 function victory(s){
  if(!canPlay(s)||s.phase!=='victory')return;
  if(s.campaign.battleNode===mark){
   $('result-copy').textContent='A shout comes from inside the sea cave. “Can you hear me? The mail boat is out there and the tide bell has lost its rope!”'
  }
 }
 function brace(s,n,ui){
  const c=s.campaign;
  if(!canPlay(s)||!c.guild?.nessa||!hero(c,'nessa')||knows(c,n.id))return;
  return {line:'Nessa taps the split timber. “That’s the beam Tom drew. Our oak arrived ahead of us. I can brace it without spending ore.”',
   choice:{label:'Fit the oak braces with Nessa',act:()=>{
    if(knows(c,n.id)||!hero(c,'nessa')||!c.guild.nessa)return false;
    c.mineBrace='reinforced';c.guild.mine=true;
    DungeonRules.reward(s,n.id,30,0,0,0,'Nessa secured the roof');ui.save();
    ui.notice('A sound roof','The two oak braces hold. A miner calls from the passage beyond.');return true
   }}}
 }
 window.GuildRoads={active,available,place,icon,approach,victory,brace,pins,resume,hall,inTown,
  fromMill:()=>open('yard','mill')};
 resume(api.current())
})();
