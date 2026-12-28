// The four weapon rigs can be shared. Each companion's technique follows the
// equipped roster ID, even for a renamed lead. Only a confirmed hit applies it.
(()=>{
 'use strict';
 const base=['thorin','brom','lira','seren'];
 const arts={
  thorin:[0,'Spinning Cleave','Mountain Breaker','Open armor','Expose armor for the next hit (+25%).','Expose armor for two hits (+25%).'],
  branna:[0,'Rune Edge','Anvil Star','Forge a ward','Cut the next hit by 30%.','Halve the next hit and expose armor for one hit.'],
  rowan:[0,'Wild Swing','Red Timber','Rage','Add 7 damage, or 14 at half HP or less.','Add 12 damage, or 24 at half HP or less.'],
  brom:[1,'Ground Slam','Earthquake','Draw fire','Draw a single foe and halve its hit.','Draw a single foe and guard for 65% less damage.'],
  orin:[1,'Stone Circle','High Keep','Shelter','Shield and mend the weakest ally by 9%.','Shield and mend the weakest ally by 16%.'],
  dain:[1,'Forge Blow','Iron Flare','Crack armor','Shield and expose armor for one hit.','Shield and expose armor for two hits.'],
  nessa:[1,'Millwheel','Waterwheel','Return energy','Shield. Earn 1 energy back on a weakness.','Shield and earn 1 energy back.'],
  lira:[2,'Triple Shot','Rain of Arrows','Mark target','Mark for the next non-bow hit (+35%).','Mark for +35% and deal 9 extra damage.'],
  kestrel:[2,'First Light','Sky Dive','Ambush','Add 12 damage above half enemy HP.','Add 20 damage above half enemy HP.'],
  aeris:[2,'Briar Pin','Vine Snare','Slow foe','Slow the next enemy hit (−20%).','Slow the next hit and mark the foe.'],
  iden:[2,'Last Arrow','Long Shot','Finish','Add 13 damage at half enemy HP or less.','Add 22 damage at half enemy HP or less.'],
  tavi:[2,'Beacon Shot','Bell Volley','Spot weakness','Earn 1 energy back on a weakness.','Earn 2 energy back on a weakness.'],
  seren:[3,'Elemental Blast','Arcane Storm','Mend ally','Chill and mend the weakest ally by 15%.','Chill and mend the weakest ally by 25%.'],
  nyra:[3,'Sunbeam','Daybreak','Heal party','Chill and heal all standing heroes by 6%.','Chill and heal all standing heroes by 11%.'],
  maelin:[3,'Tide Shell','Deep Current','Tide ward','Chill and ward against 44% of the next hit.','Chill and shield against 60% of the next hit.'],
  eldric:[3,'Star Spark','Astral Seal','Spell echo','Chill and add 3 damage per standing hero.','Chill and add 5 damage per standing hero.']
 };
 function technique(s,actor){
  const selected=s.campaign.activeRoster?.[actor];
  const id=arts[selected]?.[0]===actor?selected:base[actor];
  const [,special,ultimate,short,first,second]=arts[id];
  return {id,names:['',special,ultimate],short,hints:['',first,second]}
 }
 function resolve(s,cast,damage,labels,weak,maximum){
  if(!cast.good||!cast.custom||!cast.tier||!damage)return damage;
  const c=s.campaign,actor=cast.actor,final=cast.tier===2;
  const id=technique(s,actor).id;
  const allies=ForestAdventure.health(s).heroes.filter(h=>h.hp>0);
  const hurt=allies.slice().sort((a,b)=>a.hp/a.max-b.hp/b.max||a.index-b.index)[0];
  function mend(hero,portion){
   if(!hero||hero.hp>=hero.max)return;
   const amount=Math.min(hero.max-hero.hp,Math.ceil(portion*hero.max));
   s.hp[hero.index]+=amount;
   labels.push(hero.name+' +'+amount+' HP')
  }
  function expose(count){
   c.roleExpose=Math.max(c.roleExpose||0,count);
   labels.push('Armor open ×'+c.roleExpose)
  }
  function mark(){c.roleMark=true;labels.push('Marked +35%')}
  function bonus(amount){damage+=amount;labels.push(arts[id][3]+' +'+amount)}
  function regain(amount){
   const earned=Math.min(3-c.focus,amount);
   if(earned>0){c.focus+=earned;labels.push('+'+earned+' energy')}
  }
  // All hammers shield. All spells chill. Apply these after the old mark or
  // armor bonus has been spent so a setup move never consumes its own effect.
  if(actor===1)c.shield=1;
  if(actor===3)c.roleChill=true;
  switch(id){
   case 'thorin':expose(cast.tier);break;
   case 'branna':
    if(final){c.shield=1;expose(1)}else c.roleAegis=true;
    labels.push(final?'Shield':'Ward');break;
   case 'rowan':bonus((final?12:7)*(2*s.hp[actor]<=allies.find(h=>h.index===actor)?.max?2:1));break;
   case 'brom':c.roleTaunt=true;if(final)c.roleAegis=true;labels.push('Challenge');break;
   case 'orin':mend(hurt,final?.16:.09);break;
   case 'dain':expose(cast.tier);break;
   case 'nessa':if(weak||final)regain(1);break;
   case 'lira':mark();if(final)bonus(9);break;
   case 'kestrel':if(2*s.enemyHp>maximum)bonus(final?20:12);break;
   case 'aeris':c.roleChill=true;labels.push('Slowed');if(final)mark();break;
   case 'iden':if(2*s.enemyHp<=maximum)bonus(final?22:13);break;
   case 'tavi':if(weak)regain(cast.tier);break;
   case 'seren':mend(hurt,final?.25:.15);break;
   case 'nyra':for(const h of allies)mend(h,final?.11:.06);break;
   case 'maelin':if(final)c.shield=1;else c.roleAegis=true;labels.push('Tide ward');break;
   case 'eldric':bonus((final?5:3)*allies.length);break
  }
  return damage
 }
 window.HeartArts={technique,resolve}
})();
