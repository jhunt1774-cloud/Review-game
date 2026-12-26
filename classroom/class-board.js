(()=>{
 'use strict';
 const by=id=>document.getElementById(id),key='asterfall-raid-v1',alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
 let game;
 try{const g=JSON.parse(localStorage.getItem(key));if(g&&g.tokens&&Number.isInteger(g.goal)&&g.goal>0&&typeof g.room==='string')game=g}catch{}
 function render(){
  if(!game)return;
  const total=Object.values(game.tokens).reduce((a,b)=>a+b,0),won=total>=game.goal;
  by('room').textContent=game.room;by('setup').hidden=true;by('active').hidden=false;
  by('score').textContent=total+' / '+game.goal+' sparks';
  by('meter').max=game.goal;by('meter').value=total;
  by('name').textContent=won?'The forest is free!':total>=game.goal/2?'The crown cracks!':'The Briar Crown';
  by('boss').style.filter=won?'drop-shadow(0 0 20px #70ffd0)':'';
  if(won)by('status').textContent='Victory! The whole class restored the grove. Keep collecting sparks together.';
  try{localStorage.setItem(key,JSON.stringify(game))}catch{by('storage').textContent='Storage unavailable. Keep this tab open.'}
 }
 by('setup').onsubmit=e=>{
  e.preventDefault();
  const room=Array.from(crypto.getRandomValues(new Uint8Array(4)),x=>alphabet[x%32]).join('');
  game={room,goal:Number(by('size').value),tokens:{}};
  by('status').textContent='Ready for contributions.';render();by('token').focus();
 };
 by('again').onclick=()=>{
  if(!confirm('Replace the current room and its progress on this device?'))return;
  game=null;by('setup').hidden=false;by('active').hidden=true;by('token').value='';
  try{localStorage.removeItem(key)}catch{}
 };
 by('receive').onsubmit=e=>{
  e.preventDefault();const value=by('token').value.toUpperCase().replace(/[\s-]/g,'');
  const status=by('status');
  if(!/^[A-HJ-NP-Z2-9]{10}[1-3]$/.test(value)||value.slice(0,4)!==game.room){
   status.textContent='Check the room and contribution code.';return;
  }
  const id=value.slice(4,10),n=Number(value[10]),delta=n-(game.tokens[id]||0);
  if(delta<=0){status.textContent='Those sparks are already counted.';return}
  game.tokens[id]=n;status.textContent='Added '+delta+(delta===1?' spark!':' sparks!');render();
  by('token').value='';by('token').focus();
 };
 render();
})();
