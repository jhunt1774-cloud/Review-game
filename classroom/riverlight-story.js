// The Riverlight Parade belongs to the full adventure. No new campaign
// node, currency, score, save slot or requirement for a particular recruit.
(() => {
 'use strict';
 if(!document.documentElement.hasAttribute('data-full-quest'))return;
 const crafts={
  thorin:['Woodcraft','A sharp edge follows the grain.'],
  branna:['Runecarving','Hidden cuts in the timber tell me how the pieces fit.'],
  rowan:['Log splitting','One clean split will leave the good wood whole.'],
  brom:['Ironwork','You can hear a loose pin through the handle of a hammer.'],
  orin:['Stone bracing','Give me a place to brace it and I can hold it steady.'],
  dain:['Cold forging','A little work on the anvil can save a bent fitting.'],
  nessa:['Mill gearing','A wheel gives a little push a long reach.'],
  lira:['Tracking','Even a thread leaves a trail.'],
  kestrel:['Long sight','I can pick out a single track in a whole field of prints.'],
  aeris:['Wind reading','The grass tells me which way things blew.'],
  iden:['Bowstrings','A taut line carries a tremor all the way back to my hand.'],
  tavi:['Tide reading','Watch what the water leaves behind.'],
  seren:['Glimmerlight','A little light brings out the faintest marks.'],
  nyra:['Dawn warmth','Gentle warmth can coax a frozen hinge to move again.'],
  maelin:['Tide weaving','Water remembers everything that moves through it.'],
  eldric:['Echo magic','Hold still and you can hear the past.']
 };
 // Road coordinates separate a safe place to stand from the object on the
 // verge. Offsets and sizes are in the 2367 px landscape, independent of zoom.
 // In the two side areas the artist's measurements live with GuildMaps.
 const tales=[
  {
   id:'fox',name:'Fox',index:0,region:'Elderfall Gorge',object:'a scarlet spool',part:'Scarlet silk',
   people:'Mara & Kit',speaker:'Kit',sign:'A torn fox lantern',
   scene:'Thorns have punched through the paper. A strand of red silk twitches in the leaves. A child has scratched a promise into the wood.',
   quote:'“Gran, this year I’ll carry the fox all the way home.”',
   aim:'Find the lost spool of scarlet silk',
   secret:'The last wrap of silk hides three little clasps. Each one bears a different carving.',
   after:'Kit slips a hand through the brass ring. “Gran used to carry this end. Now she can walk beside me.”',
   home:'“Gran says she can see my stitches. She says that’s her favorite part.”',
   finale:'“I used to watch the lights go by. Tonight they waited for me.”',
   road:[23.5,38.25,58,26,87],family:[-123,-90,77],
   scouts:[
    {role:0,act:'Cut the briars',road:[32.5,28.25,-20,-35,56],
     effect:'The cut vine springs back through the undergrowth. A heavy spool comes loose and tumbles out of sight.',
     clue:'The thorns climb toward cooler air. The loose silk may have caught on old stone.'},
    {role:2,act:'Trace the silk',road:[17.5,50.25,-62,65,54],
     effect:'A second strand runs under the hedge. A gentle tug pulls the spool out of cover. It rolls away down the slope.',
     clue:'The thread smells of woodsmoke. Someone had been mending the fox on a camping trip.'}
   ],
   makers:[{role:1,act:'Fasten the clasps'},{role:3,act:'Light the carvings'}]
  },
  {
   id:'bird',name:'Kingfisher',index:1,region:'Millwright’s Yard',object:'a blue vane',part:'Feather vane',
   people:'Oren & Pip',speaker:'Pip',sign:'A crooked kingfisher',
   scene:'A toy waterwheel spins against a broken wing. There’s an empty socket shaped like a feather. Two sets of initials share a single heart.',
   quote:'“Pip picked the blue. I made the wings. We’ll see it fly together.”',
   aim:'Recover the kingfisher’s blue vane',
   secret:'A tiny axle fits the wing joint. One wing dips every time the other rises. The brothers built a balance into the bird.',
   after:'Oren lets go. Both wings spread wide. Behind him Pip races a pinwheel against the current.',
   home:'“My brother made the first wing. I made the other. Mine only wobbles a little.”',
   finale:'“When my brother lifts me up, I can see the bird above all the hats!”',
   scouts:[
    {role:1,act:'Turn the little wheel',
     effect:'The jammed paddles turn. A hidden spring flings a blue feather into a pile of sawdust.',
     clue:'Fresh sawdust sticks to anything that comes off a blade.'},
    {role:3,act:'Read the current',
     effect:'The eddy unwinds. A brass feather breaks the surface and washes against the timbers.',
     clue:'A feather this heavy could drift only as far as the first stretch of still water.'}
   ],
   makers:[{role:0,act:'Shape the counterweight'},{role:2,act:'Tension the wing cords'}]
  },
  {
   id:'hare',name:'Snow Hare',index:2,region:'Frostpeak Pass',object:'a curved runner',part:'Sled runner',
   people:'Birch & Iris',speaker:'Iris',sign:'A hare in the snow',
   scene:'One runner has snapped off a tiny sled. The snow under it rings like a drum. A purple bow ties a scrap of music to the handle.',
   quote:'“When the hare slides through town, Dad will know I made it over the pass.”',
   aim:'Recover the hare’s missing sled runner',
   secret:'The carved runner matches the sled. A row of holes along its edge will hold a brace, if the pieces fit exactly.',
   after:'Birch hears the jingle first. His daughter comes around the bend with her drum, keeping time with the little sled.',
   home:'“Dad kept my footprints clear all winter. Now we can walk back together.”',
   finale:'“Listen. The whole square is tapping the beat Dad taught me.”',
   road:[45.5,43.25,-48,-19,81],family:[86,-20,78],
   scouts:[
    {role:2,act:'Read the sled tracks',road:[36.5,40.75,-50,-30,61],
     effect:'A groove cuts across the boot prints. A buried cord goes tight. The far end lifts something curved out of the snow.',
     clue:'The sled bounced along the older trail. Search where the stone road narrows.'},
    {role:3,act:'Soften the ice',road:[54.5,47.75,-13,-70,60],
     effect:'Ice melts beneath the sled. A trickle of silver water carries the loose runner downhill.',
     clue:'The water bends around a broken wall before it sinks into the grass.'}
   ],
   makers:[{role:0,act:'Carve a wooden brace'},{role:1,act:'Fit a metal brace'}]
  },
  {
   id:'whale',name:'Whale',index:3,region:'Tidebell Cavern',object:'a glass star',part:'Glass star',
   people:'Ysra & Minn',speaker:'Minn',sign:'A whale in the net',
   scene:'A fishing net holds a paper whale. One gold star is missing from its back. The rope bears two knots, one tied over the other.',
   quote:'“Grandma tied the big knot. I tied the little one so she’d come back.”',
   aim:'Find the whale’s missing glass star',
   secret:'Light passes through the glass onto a little sea chart. A trail of stars once led the sailors safely through the reef.',
   after:'Ysra takes the little knot in her hand. “I’ve crossed a hundred seas. That last one was the longest.”',
   home:'“I left my knot on the boat. Grandma put hers around my wrist.”',
   finale:'“Grandma knows the name of every star. She let me name this one.”',
   scouts:[
    {role:0,act:'Split the driftwood',
     effect:'A timber splits. The loosened net slips under the bridge, trailing a little gold light.',
     clue:'A net dragged by a receding tide will snag on a rocky shore.'},
    {role:1,act:'Sound the rock',
     effect:'One tap echoes high above the water. A note of glass answers from a hidden seam and a star shakes loose.',
     clue:'The note rings longest in a place where the rock shines blue.'}
   ],
   makers:[{role:2,act:'Plot a course'},{role:3,act:'Guide the starlight'}]
  }
 ];
 const byId=Object.fromEntries(tales.map(t=>[t.id,t]));
 const roleOf=id=>RosterSystem.members.find(m=>m.id===id)?.role;
 const choice=(list,id)=>list.find(v=>v.role===roleOf(id));
 // A restored backup may predate Riverlight. Unknown or partial entries
 // never produce a lantern, a shortcut or an unusable search.
 function read(c,t){
  const entry=c?.riverlight?.[t.id];
  if(!entry||typeof entry!=='object'||Array.isArray(entry))return {};
  const scout=choice(t.scouts,entry.scout);
  if(!scout)return {seen:true};
  const found=entry.found===true;
  const maker=found&&choice(t.makers,entry.maker);
  return {seen:true,scout:entry.scout,branch:t.scouts.indexOf(scout),found,maker:maker?entry.maker:null}
 }
 const lit=c=>tales.filter(t=>read(c,t).maker);
 const knows=c=>tales.some(t=>read(c,t).seen);
 const leader=c=>lit(c).length===tales.length&&tales.find(t=>t.id===c?.riverlight?.lead);
 const name=(c,id)=>c.playerHero?.role===roleOf(id)?c.playerHero.name:RosterSystem.members.find(m=>m.id===id)?.name;
 const goal=(t,r)=>r.maker?'The '+t.name+' is ready for the parade':r.found?'Mend the '+t.name+' lantern':r.scout?t.aim:'Learn what happened to the '+t.name;
 window.RiverlightStory={crafts,tales,byId,read,lit,knows,leader,name,goal}
})();
