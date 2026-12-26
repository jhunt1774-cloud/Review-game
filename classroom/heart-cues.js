// The same remaining milliseconds drive the hand, the on-body signal and the defense guide.
(() => {
 'use strict';
 const profiles={
  // First and second pose, preparation at the windup marker, hold in ms, release at the parry marker.
  imp:       ['Claws draw back','Low claw feint',.40, 95,.34],
  fang:      ['Low crouch','Paw lifts',.51,130,.37],
  frost:     ['Muzzle drops','Icy rake',.37, 96,.42],
  warden:    ['Fist rises','Shoulder turns',.74,190,.26],
  guardian:  ['Both arms rise','Branches cross',.68,175,.29],
  drake:     ['Wings draw in','Wing sweep',.47,135,.43],
  knight:    ['Sword rises','Shield lifts',.56,122,.35],
  spirit:    ['Hands spread','Hands gather',.46,118,.46],
  ridge:     ['Axe rises','Axe turns',.36, 86,.37],
  salt:      ['Cutlass rises','Buckler turns',.53,108,.34],
  huntress:  ['Blade goes high','Glass shield first',.32,104,.39],
  crypt:     ['Blade rises','Thorns turn',.59,160,.28],
  stone:     ['Fist draws back','Elbows spread',.73,189,.25],
  ember:     ['Hammer rises','Hammer turns',.68,178,.31],
  coral:     ['Fist overhead','Pincer opens',.64,205,.28],
  crystal:   ['Crystal rises','Arm swings wide',.54,147,.32],
  cinder:    ['Saber lifts','Saber dips',.52,173,.29],
  obsidian:  ['Knife rises','Low draw',.49,127,.37],
  ashguard:  ['Fist goes high','Fist pulls low',.64,195,.26],
  sunlord:   ['Hammer overhead','Hammer at hip',.66,207,.27],
  keeper:    ['Roots coil','Boughs spread',.62,193,.24],
  night:     ['Thorn hook lifts','Vines draw back',.63,152,.37],
  tide:      ['Lantern rises','Lantern swings',.47,126,.42],
  leviathan: ['Crest rises','Sails spread',.59,194,.32],
  vault:     ['Brass claw lifts','Pincers fold',.56,156,.36],
  reef:      ['Trident rises','Spear dips',.61,142,.37],
  amber:     ['Hook lifts','Hooks draw back',.62,171,.31],
  glass:     ['Blades rise','Hooks open low',.48,101,.41],
  lantern:   ['Pincer rises','Elbows spread',.57,169,.34],
  brass:     ['Glove to brow','Fist drops low',.59,171,.29],
  prism:     ['Wand rises','Wings spread',.53,165,.36],
  oracle:    ['Sun wheel lifts','Sun wheel dips',.56,173,.32],
  smuggler:  ['Cutlass high','Cutlass low',.49,142,.37],
  prowler:   ['Thorn blade up','Blade points down',.51,138,.34],
  raider:    ['Pick raised','Pick at knees',.57,166,.31],
  shell:     ['Head draws in','Shell turns',.66,191,.29],
  kiln:      ['Tongs open high','Tongs swing low',.58,153,.35],
  hexer:     ['Wand rises','Wand dips low',.49,147,.365],
  burrow:    ['Paws spread','Claws dig low',.55,159,.32],
  orchid:    ['Forelegs lift','Antlers turn',.59,183,.256],
  fiddler:   ['Claw waves','Claw dips low',.72,206,.295],
  scribe:    ['Quill rises','Quill dips low',.54,182,.316],
  ashroot:   ['Staff lifts','Staff draws back',.58,163,.324]
 };
 const clamp=v=>Math.min(1,Math.max(0,v));
 function resolve(name,alt,melee){
   const a=profiles[name]||['Power builds','Wide swing',.55,120,.35];
   return {name,label:a[+!!alt],peak:a[2],hold:a[3],coil:alt?'coil':'load',
           strike:alt?'sweep':'slam',split:melee?a[4]:.51}
 }
 function sample(d){
   const w=d.windows,s=d.cue,until=Math.round(d.duration*(1-d.p)*1e6)/1e6;
   const ready=until>w.block,early=until>w.dodge,late=until<=w.parry;
   const cue=d.p>=1?'impact':ready?'prepare':early?'windup':late?'parry':'dodge';
   const settle=Math.min((w.block-w.dodge)*.6,s.hold);
   const run=d.route?.run||0;
   const press=clamp((d.duration-until-run)/(d.duration-w.block-run));
   const load=ready?s.peak*press:(s.peak+(1-s.peak)*clamp((w.block-until)/(w.block-w.dodge-settle)));
   const launch=clamp(1-until/w.dodge),punch=clamp(1-until/w.parry);
   const swing=late?s.split+(1-s.split)*punch:s.split*clamp((w.dodge-until)/(w.dodge-w.parry));
   // All plates have eleven release frames. Reserve the contact pose for the graded hit.
   const f=early?load:d.p===1?1:Math.min(9.995/11,swing*10/11);
   return {until,cue,early,load,launch,punch,clip:early?s.coil:s.strike,f}
 }
 window.HeartCues={resolve,sample};
})();
