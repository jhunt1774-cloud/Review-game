// Each stop is an action in the landscape. No question, grade, gold or XP
// changes hands here. The mine uses the normal reward for its existing event.
(() => {
 'use strict';
 const roles=['Axe','Hammer','Bow','Staff'];
 const mail=[
  ['axe','Cut the snag','Clear the fallen branch holding the strap.',
   'One clean cut frees the leather strap. A sealed letter slips out of the bag.'],
  ['hammer','Mend the postbox','Fix the broken latch so the courier can leave the mail.',
   'The latch clicks shut. Behind the loose board is the other half of a torn address.'],
  ['bow','Track the scraps','Follow the scraps of paper along the bank.',
   'A trail of paper ends in a reed bed. The missing page is still dry inside its waxed cover.'],
  ['staff','Dry the page','Hold the damp letter near the lantern.',
   'The paper warms and the ink darkens. A little wheel appears beneath the name.']
 ];
 const mark='tideglass-discovery-cave';
 const knows=(c,id)=>c.completed.includes(id);
 const hero=(c,id)=>c.activeRoster.includes(id);
 const recovered=c=>knows(c,'frostmine-brace')||knows(c,'frostmine-overseer')||c.mineRescue==='safe';
 function letter(c){
  return (c.guild?.read?c.guild.shelter:recovered(c))?
   'Nessa, the miners are home. Can you send two straight oak braces for the next survey? I’d like to build a shelter by the pass. — Tom':
   'Nessa, a roof support has split here at the mountain survey. Can you send two straight oak braces before we go back below? — Tom'
 }
 // Describe what needs doing, never which stop the game would select.
 // A clue is a separate, optional observation. No map action accepts a goal.
 function objective(c,map){
  const g=c.guild||{};
  const goal=(task,title,text,clue,icon,kind='Goal')=>({task,title,text,clue,icon,kind});
  const extra=(...a)=>goal(...a,'Optional');
  const done=(task,text,icon)=>goal(task,'A safe passage',text,null,icon,'Complete');
  if(map==='yard'){
   if(!g.letter)return goal('Recover the mill’s missing mail','A torn address',
    'The courier saved a soaked bag at the crossing. One letter still needs a name.',
    'Where would a courier leave mail out of the rain?',0);
   if(!g.read)return goal('Deliver the letter to Nessa','A letter from the pass',
    'The seal survived the river. The name beneath it reads “Nessa, millwright of Alderwick.”',
    'A millwright keeps the machinery turning. Look for a place with tools and a working wheel.',1);
   if(!g.oak)return goal('Choose two sturdy oak boards','Tom’s request',letter(c),
    'A knot can split under a heavy load. The best grain runs evenly from end to end.',1);
   if(!g.cut)return goal('Cut both braces to size','A pair of long boards',
    'You have sound oak. Tom’s drawing shows how much wood to trim from each end.',
    'A woodworker needs a flat surface and a dry place to measure.',3);
   if(!g.loaded)return goal('Load the braces for shipment','Too heavy to carry',
    'Nessa has tied the braces together. Even four people can barely lift the bundle.',
    'The sling has an iron loop. Look for something that can lift a heavy load.',3);
   if(!g.shipped)return goal('Call the barge crew','Waiting for a signal',
    'Tom’s timber is ready. The crew cannot see you through the reeds.',
    'The roar of the falls drowns out voices. A sharp metallic sound will carry farther.',3);
   if(!g.wheel)return extra('Find Nessa’s parting gift','A thank-you from the mill',
    '“I made a tiny copy of the thing that keeps our saws moving. I left it with the original.”',
    'What turns all day without going anywhere?', 'nessa');
   if(g.pearl&&!g.light)return extra('Light the mill’s landing','A beacon for the mail boat',
    'The pearl glows as the little wheel turns. All it needs is a mounting over running water.',
    'Look for a place for boats to tie up. An old brass fitting hangs over the current.',5);
   return done(g.light?'The river light is shining':'The oak is on its way',
    g.light?'Wren has sent a reply to the Guildhall.':'The little wheel has a hollow center. It could hold something that shines.',g.light?8:5)
  }
  if(!g.met)return goal('Find out who needs help','A voice in the cavern',
   '“Can anyone hear me? The mail boat is still out there!” The voice echoes off the water.',
   'The harbor keepers wear bright yellow so sailors can spot them in a storm.',g.chart?7:undefined);
  if(!g.rope||!g.chart){
   const task=!g.rope&&!g.chart?'Find a spare line and Wren’s chart':g.rope?'Recover Wren’s chart':'Find a spare line';
   return goal(task,'A silent bell',
    g.rope?'The new line is sound. Wren’s chart holds the call that means safe passage.':
    g.chart?'You know the pilot’s signal. The clapper still needs a rope with a hook.':
    'Tavi needs a rope to ring the bell and a pilot’s chart to learn the signal. You can look for either one first.',
    g.rope?'A pilot keeps paper in a watertight tube aboard her ship.':
    'Sailors coil loose rope to keep it from tangling. A storm can wash it up on sand.',g.rope?6:g.chart?7:'tavi')
  }
  if(!g.bell)return goal('Signal safe passage to Wren','The pilot’s call',
   'You have a sound line and a chart marked with three signs. The old harbor bell has a key to their meaning.',
   'Each mark on the chart stands for one pull. The length of the mark matters.',7);
  if(!g.pearl)return extra('Find the pearl Wren marked','The tide is falling',
   'There’s a small shell drawn on the edge of Wren’s chart. Something beneath the surface catches the light.',
   hero(c,'tavi')?'Tavi says the water goes still between the rocks when the waves draw back.':'Pearls grow in shells left in shallow water at low tide.',7);
  return done('The mail boat is home',g.light?'The signal shines all the way upriver.':
   g.wheel?'The pearl fits Nessa’s little wheel. The mill needs a light for its landing.':'The pearl needs a setting. The millwright at Alderwick might have an idea.',8)
 }
 function visit(site,ui){
  const {c,g,show,act,save,meet,deliver,signal,leave}=ui;
  const {chart}=ui;
  if(site==='road'){
   show('Back to the trail','Your discoveries are safe. You can follow this path again.',7);
   act('return',ui.back,leave);return
  }
  if(site==='post'){
   if(!g.letter)return deliver();
   show('The mill post','The wax is stamped with a wheel. The courier has a dry place for the rest of the mail.',2);return
  }
  if(site==='workshop'){
   if(!g.letter){show('Nessa','“The courier was looking for me. Did a letter come from the mountain camp?”','nessa');return}
   if(!g.read){
    show('Nessa, millwright','“That’s my brother’s seal! He went up to the pass with the survey crew.”','nessa');
    act('read','Give Nessa the letter',()=>{
     g.shelter=recovered(c);g.read=true;save();show('A note from Tom',letter(c),1)
    });return
   }
   if(!g.nessa){show('A note from Tom',letter(c),1);return}
   meet('nessa');return
  }
  if(site==='beams'){
   if(!g.read){show('The timber rack','The boards are sorted by grain. Each pile carries a millwright’s mark.',3);return}
   if(g.oak){show('Nessa’s mark','A wheel is stamped on the two boards you chose.',3);return}
   show('Choose the timber','One pair of boards has a dark knot in each piece. On the other pair the lines run evenly from end to end. Which will hold Tom’s roof?',3);
   act('oak','Oak with even lines',()=>{
    g.oak=true;save();show('Straight and true','Nessa marks both boards with her stamp. “Too long for the sling. We’ll need to trim these down.”',3)
   });
   act('knot','Oak with dark knots',()=>{
    show('A hidden split','Beneath the knot a crack runs deep into the wood. Nessa sets that board aside for kindling.',3);
    act('again','Check the other boards',()=>visit(site,ui))
   });return
  }
  if(site==='bench'){
   show('The measuring bench',g.cut?'Two lengths of oak lie neatly bound for travel.':g.oak?
    'Nessa lays Tom’s drawing against the boards. “Hold it still. I’ll cut along the chalk lines.”':'Someone drew a crack around a knot in this oak offcut. The straight lines on the other piece are still intact.',4);
   if(g.oak&&!g.cut)act('cut','Hold the boards steady',()=>{
    g.cut=true;window.StudioAmbience?.cue?.('road-mill',.09,.4);save();show('A matching pair','The offcuts drop into the sawdust. Nessa slips a canvas sling around both braces.',3)
   });return
  }
  if(site==='crane'){
   show('The timber crane',g.loaded?'The sling is empty. The boards are waiting on the river pier.':g.cut?
    'Nessa secures the sling. A long cable runs from the winch down to the pier.':'The hook hangs high above the yard. A bundle of oak would fit in the sling.',4);
   if(g.cut&&!g.loaded)act('load','Turn the winch',()=>{
    g.loaded=true;window.StudioAmbience?.cue?.('road-wheel',.16,.34);save();show('Down to the water','The sling sways over the river and sets the oak down on the pier. The crew are still out of earshot.',3)
   });return
  }
  if(site==='wharf'){
   if(g.shipped){meet('nessa');return}
   show('The wharf bell',g.loaded?'Two braces lie ready on the dock. A barge waits just beyond the reeds.':'Ring once when the cargo is on the pier.',g.loaded?3:5);
   if(g.loaded)act('ship','Ring for the barge',()=>{
    g.shipped=g.nessa=true;window.StudioAmbience?.cue?.('road-ferry',.18,.72);save();meet('nessa',true)
   });return
  }
  if(site==='wheel'){
   if(!g.nessa||g.wheel){show('The waterwheel',g.wheel?'Every turn reminds you of the little wheel Nessa made.':'The wheel drives the saw inside the workshop.',5);return}
   show('A wheel in miniature','Nessa lifts a tiny model from a test channel. “For helping Tom. It needs only a bright stone to make a signal lamp.”',5);
   act('wheel','Keep the little wheel',()=>{g.wheel=true;save();show('The little wheel',g.pearl?'The pearl fits. Together they could guide a boat home in the dark.':'A note on the base reads “For a light that never goes out.”',5)});return
  }
  if(site==='pier'){
   if(g.light){show('The river light','Boats can find the pier after dark. A letter from the pilot is waiting in the Guildhall.',8);return}
   if(g.wheel&&g.pearl){
    const fitting=hero(c,'tavi')&&hero(c,'nessa')?
     'Tavi holds the pearl while Nessa fits it to the axle.':
     'The pearl fits the brass socket on Nessa’s wheel.';
    show('A light for the landing',fitting+' The current will make it blink like the signal at the cave.',8);
    act('light','Set the wheel in the river',()=>{g.light=true;window.StudioAmbience?.cue?.('road-signal',.05,.6);save();visit(site,ui)});return
   }
   show('The river pier',g.loaded&&!g.shipped?'Two braces are ready. Ring the bell to call the crew.':'A brass bracket reaches out over the water. Just the right size for a small wheel.',5);return
  }
  if(site==='light'){
   if(g.tavi){meet('tavi');return}
   show('Tavi, lighthouse keeper','“A wave took the bell rope. My sister pilots the mail boat. She won’t risk the reef without our signal.”','tavi');
   if(!g.met)act('meet','Help Tavi signal the boat',()=>{
    g.met=true;save();show('The keeper’s request',g.rope&&g.chart?
     '“You saved the chart and a line! Wren will know the safe passage call.”':
     g.rope?'“That hook will hold. We still need Wren’s chart to learn the safe passage call.”':
     g.chart?'“That’s Wren’s chart! Now we need a length of rope with a hook.”':
     '“We need a spare line to ring the bell and Wren’s chart to learn the safe passage call.”','tavi')
   });
   else show('Tavi, lighthouse keeper',objective(c,'tidebell').text,'tavi');
   return
  }
  if(site==='wreck'){
   if(g.chart){chart();return}
   show('A waxed tube','A red cord runs beneath a broken plank. There’s a roll of paper inside the tube.',7);
   act('chart','Unroll the chart',()=>{g.chart=true;save();chart()});return
  }
  if(site==='rope'){
   show('The spare line',g.rope?'Only a ring in the sand shows where the coil lay.':'The rope is dry under the outer coil. Its brass hook is still sound.',6);
   if(!g.rope)act('rope','Gather the line',()=>{g.rope=true;save();show('A good length of rope','The hook fits a bell ring. A scrap of chart paper clings to it.',6)});return
  }
  if(site==='bell'){
   if(g.bell){meet('tavi');return}
   if(!g.met||!g.rope||!g.chart){
    show('The silent bell',!g.met?'The keeper’s name is cast in bronze. “Tavi, watch of the outer reef.” Someone is calling for help.':
     !g.rope?'Threads of red rope cling to the clapper. There is nothing left to pull.':
      'The brass hook fits. A warning on the frame reads “Only sound the pilot’s call.”',6);
    return
   }
   signal();return
  }
  if(site==='pool'){
   if(!g.tavi||g.pearl){show('The tide pool',g.pearl?'Small crabs settle into the ripples.':'A wave rolls over the shells. Wait for the pilot boat to pass and the water to settle.',8);return}
   const scout=hero(c,'tavi');
   const take=()=>{g.pearl=true;save();show('The sea pearl',g.wheel?'The pearl fits Nessa’s wheel. Together they could light the mill landing.':'It flashes when you turn it. Tavi grins. “Know anyone good with moving parts?”',8)};
   show('A flash in the pool',scout?'Tavi sights along his bow. “Just beside that white shell. I’ll hold back the weeds.”':
    'You can see dozens of shells. The chart shows the pool at low water.',scout?'tavi':7);
   if(scout)act('pearl','Follow Tavi’s sightline',take);
   else act('tide','Check the chart',()=>{show('The crescent mark','A crescent on the chart matches a white shell under the weeds.',7);act('pearl','Lift the shell',take)});return
  }
  if(site==='steps'){show('The crystal ledge','A sailor has scratched two marks in the salt. A dot for a quick sound, a bar for a lingering one.',7);return}
  if(site==='boat')show('The pilot boat',g.bell?'A letter is tucked under the oar. “Made it through. Thank you for the signal.”':'The little tender is empty. Its pilot is still at sea.',g.bell?1:7)
 }
 window.GuildStories={roles,mail,mark,knows,hero,recovered,letter,objective,visit};
})();
