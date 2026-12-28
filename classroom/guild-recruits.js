// Extra members of the existing roster. Their trip, HP and equipment all belong
// to the current quest. Register before save decoding, without requesting art.
(() => {
 'use strict';
 if (!document.documentElement.hasAttribute('data-full-quest')) return;
 const root='assets/guild/';
 const crew=[
  {id:'nessa',role:1,name:'Nessa',gate:'m2',pledge:'nessa',hp:10,power:-1,
   clue:'Help the millwright at Alderwick Mill',description:'Millwright · +10 base HP, −1 attack'},
  {id:'tavi',role:2,name:'Tavi',gate:'tideglass-discovery-cave',pledge:'tavi',hp:-6,power:2,
   clue:'Restore the bell in the sea cave',description:'Lookout · +2 attack, −6 base HP'}
 ];
 const grid=(tile,foot)=>Array.from({length:16},(_,i)=>({
  x:i%4*tile,y:(i>>2)*tile,w:tile,h:tile,scale:360/tile,dx:0,dy:(.965-foot)*360
 }));
 for(const m of crew){
  const image=root+m.id+'-battle.webp',travelImage=root+m.id+'-walk.webp';
  const walk={frames:[8,9,10,11],fps:8,loop:true,image:travelImage,sheetWidth:640,sheetHeight:640,
   columns:4,rows:4,frameRects:grid(160,.95625)};
  const states={
   idle:{frames:[0,0,0,0,1,1,1,0,0,0,2,2,0,0,3,3],fps:5,loop:true},walk,
   attack:{frames:[4,5,6,7],fps:8,loop:false,releaseFrame:2},
   hurt:{frames:[8,9],fps:7,loop:false},defend:{frames:[10],fps:6,loop:false},
   duck:{frames:[11],fps:6,loop:false},victory:{frames:[12,13],fps:4,loop:false},
   defeat:{frames:[14,15],fps:5,loop:false}
  };
  PARTY_V3[m.id]={id:'guild-'+m.id,guildHero:m.id,image,portrait:root+m.id+'.webp',crop:null,
   frameWidth:360,frameHeight:360,columns:4,rows:4,sheetWidth:1024,sheetHeight:1024,
   frameRects:grid(256,.97266),states,travelFeet:Array(16).fill(.95625),travelImage,travelRows:4,travelRowOffset:0};
 }
 RosterSystem.members.push(...crew);

 // Projected hand and boot contacts for the painted cells. Use the same
 // presentation clock, ward placement and missile release as the other heroes.
 // Each key is [hand x, hand y, tool angle, second hand x, second hand y, body x].
 const hands={
  nessa:[
   [25,-52,22,-10,-42,-5],[26,-53,21,-10,-42,-4],[26,-52,20,-10,-43,-5],[23,-50,18,-11,-40,-5],
   [-15,-57,-50,-8,-51,1],[-9,-84,-70,3,-79,0],[21,-41,96,13,-38,-8],[23,-18,97,13,-17,-5],
   [-14,-52,-49,28,-54,-6],[5,-36,164,-4,-38,-2],[-4,-61,-32,3,-56,0],[20,-20,78,9,-15,-5],
   [-23,-74,-40,23,-56,0],[24,-55,-86,-18,-41,-1],[8,-42,180,4,-41,-5],[-3,-15,85,5,-14,0]
  ],
  tavi:[
   [31,-58,0,-4,-45,1],[31,-56,0,-11,-36,0],[29,-58,2,11,-68,0],[28,-55,2,15,-82,-1],
   [22,-48,9,16,-57,-2],[34,-65,-4,8,-62,-4],[34,-65,0,-5,-67,-8],[37,-65,0,-14,-61,-5],
   [31,-56,-8,12,-58,-6],[34,-51,-4,0,-6,-3],[27,-44,15,15,-83,-3],[29,-46,1,9,-5,-3],
   [17,-83,-73,-27,-69,0],[30,-54,-1,0,-46,1],[29,-41,-4,-5,-49,-4],[12,-12,80,6,-12,4]
  ]
 };
 const stills={
  idle:[0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0],watch:[0,3,3,3,0],listen:[0,2,2,0],
  cheer:[1,12,12,13],cover:[0,10,10,0],defend:[0,10,10,10],brace:[10,10,9,10,0],
  parry:[0,10,10,10,10,9,0],hurt:[0,8,8,8,9,9,0],dodge:[1,9,11,11,9,0],
  victory:[0,12,12,12,13,13],down:[8,9,11,14,15,15],stop:[17,19,0],turn:[17,20,0],
  launch:[0,16,17,18],brake:[18,19,0,0],advance:[0,16,17,18,19,0],retreat:[0,19,18,17,16,0],
  run2:[16,16,17,17,17,17,17,16,18,18,19,19,19,19,19,18],walk2:[16,17,18,19]
 };
 function model(m){
  const clips={};
  const poses={...stills},bow=m.role===2;
  for(const key of ['attack','special','ultimate']){
   const n=key==='ultimate'?31:24,hit=key==='ultimate'?19:bow?15:13;
   poses[key]=Array.from({length:n},(_,i)=>{
    if(i<3)return 0;
    if(i<hit-7)return 4;
    if(i<hit-(bow?4:1))return 5;
    if(i<hit+(bow?0:3))return 6;
    return i<n-2?7:0
   });
  }
  for(const [key,indices] of Object.entries(poses))clips[key]=indices.map((frame,i)=>{
   const [gx,gy,angle,rx,ry,x]=hands[m.id][frame]||[20,-45,34,-14,-43,0];
   const run=key==='run2',offset=run?Math.min(3,i%8)*8:0;
   const left=run&&i<8?20-offset:-16,right=run&&i>=8?20-offset:16;
   const y=frame===15?-21:frame===11||frame===14?-38:-60;
   // Additional fields follow the shared HeartStage socket format.
   return [frame,0,256,256,-52,-101,gx,gy,angle,100,rx,ry,x,y+22,x,y+12,x,y,right,0,left,0,x-15,y];
  });
  return {role:m.role,scale:bow?.963:.91,clips};
 }
 const cache=new Map();
 function prepare(actor,group,changed){
  let cached=cache.get(actor.id);
  if(!cached){
   const art=PARTY_V3[actor.id],body=model(crew.find(m=>m.id===actor.id));
   const image=url=>{
    const img=new Image();
    return new Promise(done=>{img.onload=()=>done(img);img.onerror=()=>done(null);img.src=url});
   };
   cached={body,ready:Promise.all([image(art.image),image(art.travelImage)])};
   cache.set(actor.id,cached);
  }
  actor.model=cached.body;
  return cached.ready.then(([battle,walk])=>{
   if(!battle)return false;
   actor.book[group]={battle,walk};
   changed();return true
  });
 }
 function draw(g,a,v){
  const {battle,walk}=v.page,frame=v.p[0];
  const side=frame>=16&&walk,im=side?walk:battle;
  const i=side?frame-8:frame>=16?0:frame,tile=side?160:256;
  // Center the supporting foot through the swing. A short-handled mallet
  // and an outstretched bow put the body left of the sprite center.
  const x=a.id==='nessa'?[5,5,5,5,0,0,12,6,3,0,0,7,0,0,4,0]:[0,1,1,1,0,5,12,10,3,1,2,1,0,0,4,0];
  const height=side?106:108;
  const lift=v.key==='run2'&&[1,3].includes(i%4)?3:0;
  g.drawImage(im,(i%4)*tile,(i>>2)*tile,tile,tile,-height/2+(side?0:x[i]),
   -height*(side?.95625:.97266)-lift,height,height);
  const pose=a.id+':'+v.key+':'+i;
  if(a.el.dataset.guildPose!==pose)a.el.dataset.guildPose=pose;
 }
 // These two heroes carry their own painted tools. Show the actual equipment
 // icons alongside the figure when the player previews a loadout at the forge.
 function outfit(id,gear){
  if(!PARTY_V3[id]?.guildHero)return null;
  const group=document.createElement('div'),rack=document.createElement('div');
  group.className='gr-outfit';
  group.dataset.equippedMember=id;
  group.append(PartyAppearance.portrait(id,146),rack);
  for(const slot of ['weapon','armor','accessory']){
   const item=gear[slot]&&EquipmentLoot.get(gear[slot]),cell=document.createElement('span');
   cell.dataset.slot=slot;
   if(item){
    const img=ItemArt.image(item,46);img.alt=item.name;
    cell.title=item.name;cell.append(img)
   }else{
    cell.title='Starting '+slot;cell.textContent='—'
   }
   rack.append(cell)
  }
  return group
 }
 window.GuildRecruits={crew,prepare,draw,outfit,foreman:root+'tom-walk.webp'};
})();
