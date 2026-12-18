// Original short classroom practice. A vocabulary row starts with its target term.
window.ClassPractice=(()=>{
 const words=new Map(),labels=new Map();
 function register(data,series='core'){
  let code,record,n;
  for(const line of data.trim().split('\n')){
   const row=line.split('|');
   if(line.startsWith('#')){
    code=row[0].slice(1);n=0;
    const grade=Number(code.match(/\d+/)[0]);
    const source=code.startsWith('SS.')?'oh-social2018':/^(RL|RI|L|W|SL)\./.test(code)?'oh-ela2017':'oh-science2018';
    record=OhioStandardsData.standards.find(r=>r.code===code&&r.source===source&&r.grade===grade);
    if(!record)throw Error('Missing code '+code);
    if(row[1]){labels.set(record.id,row[1]);record.practiceLabel=row[1]}
    else if(!labels.has(record.id))throw Error('Missing starter for '+code);
    continue
   }
   const term=row.length===7?row.shift():null;
   const text=row.shift(),explanation=row.pop(),answers=row;
   if(answers.length!==4||new Set(answers).size!==4)throw Error(text);
   const {source,grade,subject}=record;
   const correct=(grade+n+code.length)%4;
   answers.splice(correct,0,answers.shift());
   const q={text,answers,correct,explanation,topic:subject};
   if(term){if(!words.has(code))words.set(code,[]);words.get(code).push({...q,term,series});continue}
   OhioContent.starters.push({...q,code,grade,subject,source,depth:[0,1,1,2][n%4],mathFormat:series+'-'+code+'-'+n++})
  }
 }
 register(`#6.ESS.1|Mineral properties
Hardness|Which property describes resistance to scratching?|Hardness|Luster|Streak|Mass|Scratch tests compare hardness. Luster describes reflected light.
A scratches B but B cannot scratch A. Which is harder?|A|B|Both equally|Neither has hardness|The harder sample leaves a scratch on the softer one.
Which test reveals a mineral’s streak?|Rub it on unglazed porcelain|Weigh it|Hold it to a light|Measure its width|A streak is the color of the mineral powder left on the plate.
Two minerals look gold. Which evidence helps tell them apart?|Different streak colors|Matching surface colors|Matching sizes|Equal sample counts|Powder color can differ even when surfaces look alike.
Two samples have the same volume. One has twice the mass. Compare their densities.|The heavier is twice as dense|Both are equally dense|The heavier is half as dense|Neither has density|Density is mass divided by volume. Only mass doubled.
#6.ESS.2|Identify rock types
Texture|Which property describes grain size and arrangement in rock?|Texture|Weight|Age|Location|Texture describes how the grains or crystals fit together.
Which clue most strongly suggests sandstone?|Cemented sand grains|Glassy surface with no grains|Bands of aligned mica|Large gas bubbles in lava|Sandstone forms when grains of sand become joined.
An unknown rock has interlocking crystals and no layers. What would most support an igneous origin?|It formed in a cooled lava flow|It was collected on a hill|It is heavy|It is gray|Lava solidifies into igneous rock. Color alone is weak evidence.
Which observation suggests a rock formed from buried sediments?|Layers containing shell fragments|A melted glassy surface|Fresh molten material|A single loose crystal|Shell fragments can settle with sediment and become trapped in layers.
Why compare more than color to classify rocks?|Different rock types may share a color|Rocks have no color|All crystals are gray|Only size matters|Texture, grain arrangement and formation evidence help distinguish similar colors.
#6.ESS.3|How rocks form
Magma|What is molten rock beneath Earth’s surface called?|Magma|Sediment|Humus|Soil|Molten rock below the surface is magma. At the surface it is called lava.
Which process produces igneous rock?|Cooling of molten rock|Pressing leaves together|Breaking gravel apart|Moving sand downstream|Crystals or glass form as melted rock cools.
Which process can turn limestone into marble without melting it?|Heat and pressure|River transport|Surface erosion|Freezing rain|Heat and pressure reorganize minerals in solid rock.
What can turn loose sand into sandstone?|Compaction and cementation|Melting and cooling|Wind transport alone|Cutting it into blocks|Compaction packs the grains and minerals can bind them together.
Granite breaks into grains that later cement together. What kind of rock forms next?|Sedimentary|Igneous|Molten|Metamorphic|The new rock forms from sediment even though its source was granite.
#6.ESS.4|Soil formation
Humus|Which soil material comes from decomposed organisms?|Humus|Quartz|Gravel|Sand|Humus is organic material left as organisms decay.
Which process adds mineral particles to soil?|Rock weathering|Bird migration|Cloud formation|Seed dispersal|Weathering breaks parent rock into smaller pieces.
Why might soil beneath a forest contain more organic matter than nearby bare ground?|Fallen leaves decay there|Trees turn rock into metal|Shade prevents all decay|Roots remove every mineral|Leaf litter supplies material for decomposers.
What fills open spaces between soil grains after heavy rain?|Water replacing some air|New crystals only|Molten rock|Sunlight|Soil pores can contain air or water. Rain fills many of them.
Which sample best models ordinary topsoil?|Mineral grains with decayed leaves, water and air|Solid granite|Only dry sand|Only fresh leaves|Topsoil typically mixes mineral matter with organic matter and pore spaces.
#6.ESS.5|Earth materials in use
Permeability|What describes how easily water passes through a material?|Permeability|Luster|Streak|Color|Water travels through connected openings.
Which property is most important for stone steps that get heavy use?|Resistance to wear|Bright color|Low melting point|Strong smell|Steps must resist abrasion from repeated foot traffic.
A drainage trench needs water to move quickly. Which fill works best?|Loose gravel|Packed clay|Solid glass|Sealed concrete|Gravel leaves connected spaces where water can flow.
Why choose moist clay to shape a pot?|It holds a molded shape|It remains a gas|It is always transparent|It dissolves instantly|Clay can be molded while damp and hardened by firing.
A garden soil drains so rapidly that roots dry out. What could help retain moisture?|Mix in compost|Remove all organic matter|Replace soil with coarse gravel|Cover roots in solid stone|Organic matter can hold water while maintaining pore spaces.
#6.PS.1|Atoms and matter
Atom|What is the smallest unit retaining the identity of an element?|Atom|Cell|Tissue|Rock|An element is identified by the kind of atoms it contains.
A sealed bag of air is compressed. What changes most in the particle model?|Spacing between particles|Number of atoms|Identity of every atom|Mass of each atom|The same particles fit into a smaller space.
#6.PS.2|Particles and changes of state
Condensation|Water vapor becomes liquid droplets. What is this change?|Condensation|Evaporation|Freezing|Melting|A gas becomes liquid as its particles lose energy and come closer.
What do particles in solid ice do?|Vibrate about fixed positions|Stop all motion|Move freely like a gas|Turn into air|Even in a solid the particles move around stable positions.
Why can liquid water take the shape of a cup?|Its particles move past each other|Water particles vanish|The cup creates new atoms|Particles stay locked in a grid|Liquid particles remain close together but can rearrange.
A puddle shrinks on a warm day. Where did much of the water go?|Into the air as vapor|Into sunlight|Into new metal atoms|It stopped existing|Some particles escaped the liquid surface through evaporation.
Ice melts inside a sealed jar. Why does the total mass stay the same?|No particles entered or left|Liquid has no mass|New atoms replaced the old ones|The glass absorbed every atom|Changing state changes arrangement without changing the amount of matter.
#6.PS.3|Kinetic and potential energy
Kinetic energy|What is energy of motion called?|Kinetic energy|Gravitational potential energy|Mass|Position|A moving object has kinetic energy.
Which identical book has more gravitational potential energy relative to the floor?|One on the highest shelf|One on the floor|Both have none|They have equal amounts|For equal masses greater height means more gravitational potential energy.
A toy spring is compressed and held still. What energy is stored?|Elastic potential energy|Motion of the whole toy|Sound alone|Light alone|Changing the spring’s shape stores energy it can release.
Which change increases a moving cart’s kinetic energy if mass stays fixed?|Increasing speed|Slowing down|Stopping|Changing only its color|At the same mass, faster motion means more kinetic energy.
A ball falls before hitting the ground. What change best describes its energy?|Gravitational potential decreases as kinetic increases|Both decrease to zero immediately|All motion stops|Kinetic becomes gravitational potential as it speeds up|Height decreases as speed increases.
#6.PS.4|Speed and direction
Speed|Which quantity tells how much distance is traveled per unit of time?|Speed|Mass|Volume|Direction|Speed compares distance with elapsed time.
Two bicycles travel at 5 m/s in opposite directions. What matches?|Speed|Direction|Destination|Starting point necessarily|The speed values match even though directions differ.
A snail travels 12 cm in 4 minutes. What is its average speed?|3 cm/min|48 cm/min|8 cm/min|16 cm/min|Divide 12 centimeters by four minutes.
Which description gives both speed and direction?|8 m/s east|8 m east|8 seconds|8 m/s|Meters per second gives speed. East gives direction.
A runner turns a corner without slowing down. What definitely changes?|Direction of motion|Mass|Speed|Length of the track|A turn changes the direction even at a constant speed.
#6.LS.1|Cells as units of life
Cell|What is the smallest living unit of an organism?|Cell|Atom|Organ|Tissue|A cell can carry out the basic processes of life.
Which statement applies to both oak trees and bacteria?|Both consist of cells|Both have roots|Both have many organs|Both make flowers|A bacterium can be one cell while a tree contains many.
A single microscopic cell feeds and reproduces independently. How should it be classified?|A unicellular organism|A tissue|An organ system|A mineral|One cell carries out all the life functions of this organism.
A microscope shows many neighboring compartments with cell walls in an onion peel. What does that support?|Plant tissue consists of cells|Onions have no cells|Each onion is one atom|Plants are rocks|The repeated compartments show separate plant cells within tissue.
Why is an atom alone insufficient to be a living unit?|It cannot perform all cellular life processes|It is never in living things|It contains several organs|It grows by cell division|Atoms make up cells, but an individual atom cannot sustain life.
#6.LS.2|Where cells come from
Cell division|Which process produces new cells from an existing cell?|Cell division|Evaporation|Erosion|Reflection|A parent cell divides to produce daughter cells.
How can a small cut gain replacement skin cells?|Nearby cells divide|Air turns into cells|Water becomes tissue by itself|Cells arrive from sunlight|New skin cells come from existing cells.
A culture starts with 3 cells. Each divides once into two. How many cells result?|6|3|5|9|Each of the three parent cells yields two cells.
Which observation best supports cell theory?|One cell separates into two living cells|A rock breaks in half|Water forms droplets|A crystal grows|Seeing new cells develop from one cell provides direct evidence.
A root grows longer. Which evidence shows that cell division contributed?|There are more cells than before|Each cell is darker|The soil is wetter|The root weighs more alone|A larger cell count distinguishes division from enlargement alone.
#6.LS.3|Cell functions
Cell membrane|Which structure controls much of what enters and leaves a cell?|Cell membrane|Nucleus|Chloroplast|Chromosome|The membrane regulates movement across the cell boundary.
Which structure captures light energy in a green leaf cell?|Chloroplast|Nucleus|Cell wall|Cell membrane|Chloroplasts contain pigments that absorb light for photosynthesis.
What is a major function of mitochondria?|Release usable energy from food molecules|Make sunlight|Build an entire organism alone|Store soil|Cells release energy from food during cellular respiration.
Why must cells remove metabolic wastes?|Accumulation can disrupt cell processes|All waste becomes oxygen|Waste has no effect|Cells contain no water|A stable internal environment depends on controlling waste levels.
What would most directly fail if a cell membrane lost its selectivity?|Regulating entry and exit of substances|Measuring the organism’s height|Producing sunlight|Changing species|Without selective transport, needed materials can escape and harmful ones enter.
#6.LS.4|Structure and function
Tissue|What is a group of similar cells working together called?|Tissue|Atom|Organ system|Mineral|Related cells cooperate in a tissue to perform a function.
Why do many nerve cells have long extensions?|To carry signals over distances|To collect soil|To absorb sunlight|To grind food|Long extensions connect distant parts of the body.
Root hair cells have long projections. What advantage does that give?|More surface for absorption|Less contact with soil|Ability to fly|Protection from all water|Additional surface helps roots take in water and minerals.
Which sequence goes from simpler to more complex organization?|Cell, tissue, organ, organ system|Tissue, cell, organ system, organ|Organ, cell, tissue, organ system|Organ system, tissue, organ, cell|Cells form tissues. Tissues form organs that cooperate in systems.
Why does the small intestine have many tiny folds and projections?|To increase absorption area|To stop nutrients entering blood|To make bones rigid|To prevent contact with food|More surface provides more space for nutrients to cross.
`);
 return {register,labels,words(code,base){
  if(!base)return [];
  return (words.get(code)||[]).map(({term,series,...q})=>{
  return {...q,subject:base.subject,standard:code,source:base.source,standardMeta:{...base.standardMeta,depth:0,vocabulary:true,subskill:term,format:series==='core'?'word-'+term:series+'-word-'+term}}
  })
 }}
})();
