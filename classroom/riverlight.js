// Optional field discoveries for the personal, full-length adventure.
// The map and the controls share one list of currently reachable landmarks.
(() => {
 'use strict';
 const api=window.HearthvaleActions,story=window.RiverlightStory;
 if(!api||!story||!window.GuildMaps||!window.TrailStudy)return;
 const {crafts,tales,read,lit,knows,leader,name,goal}=story;
 const $=id=>document.getElementById(id);
 const game=$('game'),root='assets/riverlight/';
 const el=(tag,text='',cls='')=>{
  const n=document.createElement(tag);
  if(cls)n.className=cls;
  if(text)n.textContent=text;
  return n
 };
 const btn=(label,fn,id,cls='')=>{
  const b=el('button',label,cls);b.type='button';b.onclick=fn;
  if(id)b.dataset.light=id;
  return b
 };
 const playing=s=>s?.phase==='world'&&!s.lesson&&!s.champions&&!s.campaign.dungeon&&
  !!(s.campaign.forestQuest||s.campaign.heartJourney);
 const active=()=>$('riverlight')?.open;
 const still=()=>MotionPreference.reduced()||$('movement-mode')?.value==='still';
 const images=new Map();
 function sheet(key){
  if(images.has(key))return images.get(key);
  const img=new Image();
  images.set(key,img);
  img.onload=()=>window.dispatchEvent(new Event('party-art-ready'));
  img.src=root+key+'.webp';return img
 }
 function sprite(g,key,i,x,y,w){
  const img=sheet(key);
  if(!img.naturalWidth)return;
  const sz=img.naturalWidth/2;
  g.drawImage(img,(i%2)*sz,(i>>1)*sz,sz,sz,x-w/2,y-w,w,w)
 }
 function cut(key,i,title=''){
  const n=el('span','','rl-cut rl-'+key);
  n.style.backgroundImage='url('+root+key+'.webp)';
  n.style.backgroundPosition=(i%2*100)+'% '+((i>>1)*100)+'%';
  if(title){n.setAttribute('role','img');n.setAttribute('aria-label',title)}
  else n.setAttribute('aria-hidden','true');
  return n
 }
 function paintAt(g,t,key,x,y,size){
  g.save();
  TrailArt.shadow(g,x,y-2,size*.36);
  if(key==='lanterns'){
   const light=g.createRadialGradient(x,y-size*.5,0,x,y-size*.5,size*.77);
   light.addColorStop(0,'#ffcf63c9');light.addColorStop(1,'#ffb53d00');
   g.fillStyle=light;g.fillRect(x-size,y-size*1.35,size*2,size*1.7)
  }
  sprite(g,key,t.index,x,y,size);g.restore()
 }

 // Field notes stay in this adventure. Keep the two side-story flags and
 // all score, companion, map-completion and award logic independent.
 const dialog=el('dialog');dialog.id='riverlight';dialog.setAttribute('aria-labelledby','rl-title');
 game.append(dialog);
 let session;
 const current=()=>!!session&&api.current()===session.s&&playing(session.s)&&api.guildReady();
 function update(delta){
  if(!current())return false;
  const c=session.s.campaign,a=c.riverlight;
  c.riverlight={...(a&&typeof a==='object'&&!Array.isArray(a)?a:{}),...delta};
  session.refresh?.();return api.guildSave()
 }
 function begin(refresh,onClose){
  const s=api.current();
  if(dialog.open||!playing(s)||!api.guildPause())return false;
  session={s,refresh,onClose,focus:document.activeElement};
  return true
 }
 function close(){
  if(!dialog.open)return;
  const previous=session,valid=current();session=null;
  dialog.close();dialog.replaceChildren();
  if(!valid)return;
  previous.onClose?.();
  if(previous.focus?.isConnected&&previous.focus.checkVisibility?.())previous.focus.focus({preventScroll:true});
  else if($('trail-walk')?.checkVisibility?.())$('trail-walk').focus({preventScroll:true})
 }
 function dismiss(){
  const hint=dialog.querySelector('.rl-clue[open]');
  if(hint){hint.open=false;hint.querySelector('summary').focus({preventScroll:true});return}
  close()
 }
 dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
 // A second native modal can be open above a guild board or the village.
 // A single Escape belongs to the top dialog only. Do not move behind it.
 window.addEventListener('keydown',e=>{
  if(!dialog.open)return;
  if(e.key==='Escape'){
   e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)dismiss()
  }
 },true);
 dialog.addEventListener('keydown',e=>e.stopPropagation());
 function page(kind,title,description,art,tagline,exit='Back to the trail'){
  dialog.dataset.page=kind;
  const frame=el('div','','rl-frame'),panel=el('div','','rl-copy');
  const picture=el('div','','rl-picture');
  if(art)picture.append(art);
  if(tagline)picture.append(el('blockquote',tagline));
  const heading=el('h2',title);heading.id='rl-title';heading.tabIndex=-1;
  panel.append(el('small','The Riverlight Parade','rl-kicker'),heading);
  if(description)panel.append(el('p',description));
  const content=el('div','','rl-body'),foot=el('div','','rl-foot');
  foot.append(btn(exit,close,'back'));
  panel.append(content,foot);
  frame.append(picture,panel);dialog.replaceChildren(frame);
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;heading.focus({preventScroll:true});
  return {content,picture,foot,panel}
 }
 function clue(parent,text){
  const more=el('details','','rl-clue');more.append(el('summary','Ask for a clue'),el('p',text));parent.append(more)
 }
 function detail(host,title,text){
  const note=el('div','','rl-note');note.append(el('strong',title),el('p',text));host.append(note)
 }
 function heroButton(c,v,fn){
  const id=c.activeRoster[v.role],b=btn('',()=>fn(id,v),id,'rl-hero');
  const text=el('span');text.append(el('strong',v.act),el('span',name(c,id)+' · '+crafts[id][0]));
  b.append(PartyAppearance.portrait(id,60,session.s),text);return b
 }
 function reveal(t,part,refresh,onClose){
  const s=api.current(),c=s.campaign,old=read(c,t);
  if(part&&(!old.scout||old.found)||!begin(refresh,onClose))return;
  session.t=t;
  if(!old.seen)update({[t.id]:{}});
  const exit=t.road?'Back to the trail':t.id==='bird'?'Back to the yard':'Back to the cave';
  const title=t.name+' lantern';
  const scene=(kind,label,desc,art='storm',caption='')=>page(kind,label,desc,cut(art,t.index),caption,exit);
  function save(fields){
   if(!current()||session.t!==t||read(c,t).maker)return false;
   return update({[t.id]:{...c.riverlight[t.id],...fields}})
  }
  function examine(){
   const r=read(c,t);
   if(r.maker){finished();return}
   if(r.found){workshop();return}
   if(r.scout){search(r);return}
   const {content}=scene('inspect',title,t.scene,'storm',t.quote);
   detail(content,'Help the family mend their lantern','A storm scattered four festival lanterns. This one is missing '+t.object+'.');
   const options=el('div','','rl-options');
   for(const v of t.scouts)options.append(heroButton(c,v,id=>{
    if(!options.isConnected||c.activeRoster[v.role]!==id||read(c,t).scout)return;
    if(save({scout:id}))search(read(c,t))
   }));
   content.append(options)
  }
  function search(r){
   const trail=t.scouts[r.branch];
   const {content}=scene('trail',t.aim,trail.effect,'parts','“'+crafts[r.scout][1]+'”');
   detail(content,name(c,r.scout)+' · '+crafts[r.scout][0],'Search '+t.region+' for '+t.object+'. Bring it back to the lantern when you find it.');
   clue(content,trail.clue)
  }
  function pickup(){
   const {content}=scene('salvage',t.part,t.secret,'parts');
   content.append(btn('Take the '+t.part.toLowerCase(),()=>{
    if(content.isConnected&&!read(c,t).found&&save({found:true})){
     const {content:next}=scene('lifted',t.part+' recovered','The missing piece is safe. The family’s lantern still needs a pair of steady hands.','parts',t.quote);
     detail(next,'Optional goal','Return to the '+t.name+' lantern and finish the repair.')
    }
   },'take','rl-primary'))
  }
  function workshop(){
   const {content}=scene('workshop','Mend the '+t.name,'The '+t.part.toLowerCase()+' is back. '+t.secret,'storm',t.quote);
   const r=read(c,t);
   const label=el('div','','rl-piece');
   label.append(cut('parts',t.index),el('span','Recovered by '+name(c,r.scout)));
   content.append(label);
   const options=el('div','','rl-options');
   for(const v of t.makers)options.append(heroButton(c,v,(id,method)=>{
    if(!options.isConnected||!current()||c.activeRoster[v.role]!==id||!read(c,t).found||read(c,t).maker)return;
    const {content,picture,foot}=scene('repair',method.act,'','storm');
    const helper=el('div','','rl-helper');
    helper.append(PartyAppearance.portrait(id,55,s),el('strong',name(c,id)+' · '+crafts[id][0]));
    picture.append(helper);
    foot.prepend(btn('Change approach',workshop,'change'));
    RiverlightRepairs.start(t,method,id,content,{el,btn,clue},()=>{
     if(content.isConnected&&c.activeRoster[v.role]===id&&save({maker:id})){
      window.StudioAmbience?.cue?.('bronze-bell',0,.52);
      finished(true)
     }
    })
   }));
   content.append(options)
  }
  function finished(fresh=false){
   const r=read(c,t),lead=leader(c),count=lit(c).length;
   const {content}=scene('lit',t.name+' alight',fresh?t.after:lead?t.finale:t.home,'lanterns',t.people+' · '+t.region);
   const line=el('div','','rl-piece');
   line.append(cut('makers',t.index),el('span',name(c,r.scout)+' found the piece. '+name(c,r.maker)+' made the repair.'));
   content.append(line);
   detail(content,count+' of 4 lanterns restored',lead?'The '+lead.name+' leads the parade in Hearthvale.':
    count===4?'All four families are ready. Choose who leads the parade in Hearthvale.':
    gifts[t.index]+' A smaller lantern is on display in Hearthvale.')
  }
  if(part)pickup();else examine()
 }

 // The journal remembers only what the player has investigated. Even an
 // open clue cannot pick a map target, change heroes or move the party.
 function journalReady(s){return playing(s)&&knows(s.campaign)}
 function journal(inTown=false){
  const s=api.current();
  if(!begin())return;
  const c=s.campaign,known=tales.filter(t=>read(c,t).seen);
  const exit=inTown?'Village square':'Back to the trail';
  const first=known.find(t=>!read(c,t).maker)||known[0];
  const {content}=page('journal','Riverlight',known.length?
   'Mend the four lanterns for the families of Hearthvale. Each light brings another family to the parade.':
   '“The storm scattered our lanterns. You’ll know our work by the carved wood and the little red tassels.”',
   first?cut(read(c,first).maker?'lanterns':'storm',first.index):cut('makers',0),known.length?lit(c).length+' of 4 alight':'Mara · Lantern maker',exit);
  if(!known.length)detail(content,'Optional story','Watch for the remains of the parade on your travels. The families come from the woods, the mill, the high pass and the sea.');
  for(const t of known){
   const r=read(c,t);
   const item=el('details','','rl-entry');
   const summary=el('summary');
   summary.append(cut(r.maker?'lanterns':'storm',t.index),el('span',t.name+' · '+t.region));
   item.append(summary,el('strong',goal(t,r)));
   if(r.maker)item.append(el('p',t.speaker+' · '+(leader(c)?t.finale:t.home)),el('p',gifts[t.index]));
   else if(r.scout&&!r.found)clue(item,t.scouts[r.branch].clue);
   else item.append(el('p',r.found?t.secret:t.quote));
   content.append(item)
  }
  if(known.length&&known.length<4)clue(content,'The four families come from the woods, the mill, the high pass and the sea.');
  if(lit(c).length===4)content.append(el('p','In Hearthvale, the families will let you choose who leads.'))
 }
 // The two outdoor cameras use different terrain. Never offer the
 // gorge lantern in Wildwood, a dungeon or the later Forest Path area.
 const roads=new WeakMap();
 // A repair also changes a different board. The four strings are gifts
 // between families, never targets. Reuse the bridge's own posts.
 const gifts=[
  'Kit sends scarlet silk upriver for the mill bridge.',
  'Pip sends his blue pinwheels to the arch at Mossgate.',
  'Iris sends little bells to the harbor keepers.',
  'Minn sends star lanterns to the miners in the pass.'
 ];
 function garland(g,c,i,x,y,w,h){
  if(!c?.riverlight?.[tales[i].id]?.maker||!read(c,tales[i]).maker)return false;
  const img=sheet('garlands');
  if(!img.naturalWidth)return false;
  const row=img.naturalHeight/4;
  g.drawImage(img,0,row*i,img.naturalWidth,row,x,y,w,h);
  return true
 }
 const point=(t,where,part,title)=>{
  const [x,y,dx,dy,width]=where;
  return {id:'light-'+t.id+(part?'-piece':''),riverlight:t,part,name:title,x,y,dx,dy,width}
 };
 function landmarks(c){
  if(!c||c.dungeon||window.RavenValley||!playing(api.current()))return;
  const layout=OpenPaintedMaps.layout;
  const t=layout?.elderfall&&c.forestQuest&&!c.heartJourney?tales[0]:
   layout?.id==='region-1'&&c.heartJourney&&c.viewChapter===1?tales[2]:null;
  if(!t)return;
  const prior=roads.get(c),stamp=c.riverlight?.[t.id];
  if(prior?.t===t&&prior.stamp===stamp)return prior;
  const r=read(c,t),nodes=[point(t,t.road,false,r.maker?'Talk to '+t.speaker:t.sign)];
  if(r.scout&&!r.found)nodes.push(point(t,t.scouts[r.branch].road,true,t.part));
  const all={t,stamp,nodes,r};roads.set(c,all);return all
 }
 function paint(g,screen,view,c,objects,p,mark,notes){
  const spots=landmarks(c);if(!spots)return;
  const k=view.size.width/2367;
  for(const n of spots.nodes){
   const a=screen(n.x,n.y),x=a.x+n.dx*k,y=a.y+n.dy*k,w=n.width*k;
   if(x<-2*w||x>view.width+2*w||y<0||y>view.height+w)continue;
   const done=!n.part&&spots.r.maker;
   const draw=(key,u,v,size)=>{
    sheet(key);
    objects.push({y:v,draw(){paintAt(g,spots.t,key,u,v,size)}});
    mark(n,{x:u-size*.51,y:v-size,w:size*1.02,h:size+3},a)
   };
   draw(n.part?'parts':done?'lanterns':'storm',x,y,w);
   if(done){
    const [dx,dy,width]=spots.t.family;
    draw('makers',x+dx*k,y+dy*k,width*k)
   }
   if(!done&&p&&GuildMaps.distance(p,n)<4.4&&!MouseNavigation.path.length)
    notes.push({node:n,a,text:n.name,tone:'search',x,y:y-w-10})
  }
 }
 function nearby(c,p){
  const board=landmarks(c);if(!board)return;
  return board.nodes.find(n=>GuildMaps.distance(n,p)<(board.r.maker?3.2:4.4)&&ForestWorld.stepClear(p,n))
 }
 function approach(n,p){
  const s=api.current();
  if(!playing(s)||!n||!p||active()||!landmarks(s.campaign)?.nodes.includes(n)||
     GuildMaps.distance(p,n)>1.55||!ForestWorld.stepClear(p,n))return false;
  reveal(n.riverlight,n.part);
  return active()
 }
 function arrive(c,id,p){
  return approach(landmarks(c)?.nodes.find(n=>n.id===id),p)
 }

 // A guild board redraws only on movement or a change. Share that paint
 // pass and its existing grid, click targets, E key and save-at-feet logic.
 function bind(walk){
  const c=walk.state.campaign,t=walk.map===GuildMaps.maps.yard?tales[1]:tales[3];
  const main=walk.map.stops[t.id],pieces=t.scouts.map((_,i)=>walk.map.stops[t.id+i]);
  const pin=walk.pins.get(t.id);
  let r,part;
  function sync(){
   r=read(c,t);
   part=r.scout&&!r.found?pieces[r.branch]:null;
   for(const piece of pieces)walk.pins.get(piece.id).hidden=piece!==part;
   const label=r.maker?'Talk to '+t.speaker:t.sign;
   pin.setAttribute('aria-label',label);pin.firstChild.textContent=label;
   sheet(r.maker?'lanterns':'storm');
   if(part)sheet('parts');
   if(r.maker)sheet('makers');
   walk.request()
  }
  sync();
  return {
   paint(g,k){
    g.save();g.scale(k,k);
    if(t.id==='bird'){
     garland(g,c,0,491,512,309,54);garland(g,c,0,798,512,319,54)
    }else for(let i=0;i<3;i++)garland(g,c,2,393+i*257,620,260,47);
    paintAt(g,t,r.maker?'lanterns':'storm',main.x,main.y+main.h/2,main.w);
    if(part)paintAt(g,t,'parts',part.x,part.y+part.h/2,part.w);
    if(r.maker){
     const bird=t.id==='bird';
     paintAt(g,t,'makers',bird?377:232,bird?451:584,91)
    }
    g.restore()
   },
   visit(site,overview){
    if(site!==main&&!pieces.includes(site))return false;
    if(site!==main&&site!==part||!walk.near(site.p,6.3)||walk.closed)return true;
    overview();
    reveal(t,site===part,()=>{sync();overview()},()=>{if(!walk.closed){sync();overview()}});
    return true
   },
   note(host){
    if(!r.seen||r.maker)return;
    const info=el('div','','rl-local');
    info.append(el('strong','Riverlight · Optional'),el('p',goal(t,r)));
    if(r.scout&&!r.found)clue(info,t.scouts[r.branch].clue);
    host.append(info)
   }
  }
 }
 window.Riverlight={paint,garland,nearby,approach,arrive,bind,active,journalReady,journal,
  town:{el,btn,cut,begin,page,close,update,detail,still,root}}
})();
