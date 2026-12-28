// The normal square keeps its services and trophy. After all four repairs
// players can open festival night, choose the procession's leader and revisit.
(() => {
 'use strict';
 if(!window.Riverlight)return;
 const {tales,read,lit,leader}=RiverlightStory;
 const {el,btn,cut,begin,page,close,update,detail,still,root}=Riverlight.town;
 const night='url('+root+'evening.webp)';
 const scenes=[[30,70],[38,78],[62,78],[70,70]];
 function paint(map,s){
  const c=s.campaign,done=lit(c),lead=leader(c);
  if(s.lesson||s.champions)return;
  let toggle=map.querySelector('#hv-river');
  if(!toggle){
   toggle=btn('',null);toggle.id='hv-river';
   map.querySelector('#hv-sanctuary,#hv-gear').before(toggle)
  }
  toggle.textContent=lead?'Parade night':done.length===4?'Lead the parade':'Riverlight';
  toggle.setAttribute('aria-haspopup','dialog');
  toggle.classList.toggle('hv-gold',done.length===4);
  toggle.onclick=()=>done.length<4?Riverlight.journal(true):open(map,s);
  map.classList.toggle('rl-evening',!!lead);
  map.querySelector('.rl-town')?.remove();
  if(!done.length)return;
  const layer=el('div','','rl-town');
  for(const t of done){
   const [x,y]=scenes[t.index];
   const light=cut('lanterns',t.index,t.name+' lantern');
   light.style.left=x+'%';light.style.top=y+'%';
   if(t===lead)light.classList.add('rl-lead');
   layer.append(light)
  }
  map.append(layer)
 }
 const news=[
  'The smith has made a smaller carrying ring for Kit. The fox will be the first lantern he carries himself.',
  'Pip has set his pinwheel in the inn window. It turns every time the door opens.',
  'A drumbeat echoes down from the pass. The courier has saved a seat for Iris and her father.',
  'A gold star shines in the spring. The youngest sailor in the village has given it a name.'
 ];
 function post(body,c,i){
  const t=tales[i];
  if(!t||!read(c,t).maker)return;
  const n=el('div','','rl-post');
  n.append(cut('lanterns',i),el('p',news[i]));body.append(n)
 }
 function open(map,s){
  const c=s.campaign;
  if(lit(c).length!==4||!map.closest('dialog').open||!begin(()=>paint(map,s)))return;
  function choose(){
   const {content}=page('choose','Who leads the parade?','All four families have arrived. Choose the lantern that will lead them into the square.',
    cut('makers',leader(c)?.index??0),'“Save a place for us.”','Village square');
   const menu=el('div','','rl-menu');
   for(const t of tales){
    const b=btn('',()=>{
     if(!menu.isConnected||lit(c).length!==4||!update({lead:t.id}))return;
     celebrate(t)
    },'lead-'+t.id);
    b.append(cut('lanterns',t.index),el('span',t.name));menu.append(b)
   }
   content.append(menu);
   if(leader(c))content.append(btn('Keep the current leader',()=>celebrate(leader(c)),'keep','rl-text'))
  }
  function celebrate(lead){
   const {panel,picture,content,foot}=page('parade','Riverlight night','','','','Village square');
   picture.style.backgroundImage=night;
   picture.classList.toggle('rl-still',still());
   const bar=el('div','','rl-banner');
   bar.append(panel.querySelector('h2'),el('span','Led by the '+lead.name));
   const row=el('div','','rl-procession');
   const cast=[lead,...tales.filter(t=>t!==lead)];
   const speech=el('div','','rl-speech');speech.setAttribute('role','status');
   const buttons=[];
   const hear=t=>{
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(cast[i]===t)));
    speech.replaceChildren(el('strong',t.speaker),el('span',t.finale))
   };
   cast.forEach((t,i)=>{
    const b=btn('',()=>hear(t),'listen-'+t.id);
    b.setAttribute('aria-label','Hear '+t.speaker+' · '+t.name);
    b.style.setProperty('--delay',i*.28+'s');
    b.append(cut('makers',t.index),cut('lanterns',t.index));
    buttons.push(b);row.append(b)
   });
   foot.prepend(btn('Change leader',choose,'choose'));
   picture.append(bar,row);
   content.append(speech);hear(lead)
  }
  if(leader(c))celebrate(leader(c));else choose()
 }
 window.RiverlightTown={paint,post}
})();
