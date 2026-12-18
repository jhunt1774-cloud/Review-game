// Short original practice tasks tied to existing teacher skill rows.
window.MorePractice=(()=>{
 const items={};
 function put(code,skill,text,answers,why){
 const rows=items[code]??=[];
 rows.push({text,answers:answers.split('|'),correct:0,explanation:why,skill})
 }
 put('RL.4.1','Infer feelings','Jo pinned her drawing behind the others. At lunch she crept back, moved it to the front, then hurried away before anyone saw. Which action suggests she wants people to notice her work?','Moving it to the front|Hurrying away|Eating lunch|Hiding it first','The change makes her drawing easier for people to see.');
 put('RL.4.1','Evidence of planning','When the first raindrop hit the stage, the actors groaned. Pia unrolled a cover she had tucked beneath the benches that morning. What shows Pia had prepared for rain?','She stored the cover that morning|The actors groaned|It started to rain|There were benches nearby','The cover was already in place before the weather changed.');
 put('RL.5.1','Quoting evidence','Nico passed the empty shop twice. He had enough coins now. Still, his hand shook as he pushed the door open to ask for his first job. Which quote best suggests nervousness?','“his hand shook”|“enough coins”|“the empty shop”|“his first job”','Shaking is direct physical evidence of his feelings.');
 put('RL.5.1','Infer motivation','Tess could see the finish ribbon. Behind her, a runner fell. Tess turned back, offered a hand and crossed the line last. What inference is best supported?','Helping mattered more to Tess than winning|Tess did not see the ribbon|Tess was unable to run|The race was canceled','Turning back costs her a chance to win and lets her help.');
 put('RI.6.1','Distinguish evidence','A town installed shaded benches. On ten sunny days, visitors used shaded seats twice as often as unshaded seats. No visitors were interviewed. What can the town conclude?','Shaded seats saw more use during observations|Every visitor preferred shade|Shade caused more visits to town|Winter visitors preferred sun','The observations compare seat use on those ten days only.');
 put('RI.6.1','Identify limits','A library tracked paper loans, which fell by 60. E-book checkouts rose by 90. The report excluded audiobooks. Which claim follows?','Combined paper and e-book loans rose by 30|All reading fell|Audiobook loans rose|Exactly 30 new readers joined','Subtract the 60 fewer paper loans from the 90 additional e-book loans.');
 put('RI.7.1','Combine evidence','After buses began stopping at the pool, Saturday attendance rose. Most new swimmers showed bus passes and named the new stop in a survey. Which two details most directly connect the change to bus service?','Passes and survey responses|Saturday and pool size|New stop and sunny weather|Attendance and swim times','The passes show use and the survey identifies the stop as a factor.');
 put('RI.7.1','Qualify a claim','The garden club reports record harvests. Logs show more beds planted but fewer kilograms per bed. Which statement accounts for both details?','More planting space can raise total yield even as yield per bed falls|Every bed produced more|The garden became smaller|The logs prove better soil','The total and the rate per bed measure different things.');
 put('RI.8.1','Strongest evidence','A paper argues that lunch waste fell after portions changed. It cites a chef’s opinion, a popular menu, and daily waste weights per diner for four weeks before and after the change. Which evidence best tests the claim?','Waste weights per diner across both periods|Menu popularity|The chef’s prediction|The number of menu choices','The measurements directly compare waste while accounting for diner counts.');
 put('RI.8.1','Counterevidence','A museum says its later hours reached new visitors. Evening tickets sold out, yet a survey found that most evening guests had simply switched from afternoons. What most weakens the claim?','Most evening guests already attended earlier|Evening tickets sold out|The museum sold tickets|The museum added hours','Moving existing visits to another time does not establish a new audience.');
 put('4.LS.1','Habitat change','A storm removes most trees on a small island. Which animal immediately loses nesting space?','A bird that nests in branches|A fish that lays eggs in gravel|A worm living underground|A crab sheltering under rocks','The bird depends directly on branches for its nest.');
 put('4.LS.1','Response to change','A wetland freezes. Which observation shows an animal responding by moving to a more suitable habitat?','Ducks fly to an unfrozen lake|A tree loses leaves|The pond surface hardens|A rock cracks','The ducks move to open water where they can feed.');
 put('5.PS.1','Compare speed','A cart travels 20 m in 5 s. Which motion has the same average speed?','12 m in 3 s|20 m in 4 s|16 m in 8 s|8 m in 4 s','Both motions average four meters each second.');
 put('5.PS.1','Predict distance','A toy train moves 3 meters each second. How far does it go in 7 seconds at that speed?','21 m|10 m|4 m|7 m','Multiply 3 meters per second by 7 seconds.');
 put('6.PS.1','Particle model','A sample of pure aluminum foil is cut in half. What changes in each half?','It contains fewer aluminum atoms|Its atoms become smaller|Its atoms become copper|Its atoms disappear','Dividing the sample divides its atoms between the pieces.');
 put('6.PS.1','Elements','A model shows particles with two hydrogen atoms joined to one oxygen atom. How many different elements are shown?','Two|Three|One|Six','Count distinct atom types, hydrogen and oxygen.');
 put('7.LS.1','Energy source','In a pond food web, algae feed snails and snails feed fish. What is the initial source of energy captured by the algae?','Sunlight|Snail shells|Fish movement|Pond sediment','Algae use light to produce stored chemical energy.');
 put('7.LS.1','Energy transfer','Which arrow correctly shows energy transfer when an owl eats a mouse?','Mouse → owl|Owl → mouse|Owl → sunlight|Mouse → grass','An energy arrow points from the food to its consumer.');
 put('8.ESS.1','Indirect evidence','S waves do not travel through liquids. What does their failure to pass through the outer core support?','A liquid outer core|An empty planet|A frozen outer core|A core of air only','The observation is consistent with a liquid layer.');
 put('8.ESS.1','Model evidence','Earthquake waves change speed at particular depths in many locations. What model does this support?','Layers with different material properties|A uniform interior|Only a surface layer|No internal boundaries','Repeated speed changes provide evidence for internal boundaries.');
 put('SS.4.1','Order events','A town opened a school in 1840, a mill in 1820 and a library in 1870. What is the chronological order?','Mill, school, library|School, mill, library|Library, school, mill|Mill, library, school','Sort the dates from earliest to latest.');
 put('SS.4.1','Time intervals','A timeline places a canal opening in 1832 and a bridge opening in 1857. How far apart were they?','25 years|15 years|35 years|29 years','Subtract 1832 from 1857.');
 for(const code of ['SS.5.1','SS.6.1']){
 put(code,'Historical sequence','An inscription dates to 320 BCE and a jar to 280 BCE. Which statement is accurate?','The inscription is 40 years older|The jar is 40 years older|They are 600 years apart|The jar dates to CE','Larger BCE numbers refer to earlier years.');
 put(code,'Read timelines','A wall was built in 120 BCE and repaired in 80 BCE. A gate was added in 20 CE. Which came second?','Wall repair|Wall construction|Gate addition|All occurred together','Order the BCE years in descending order before CE dates.');
 }
 put('SS.7.1','Historical context','A merchant avoided a short road in favor of a long river trip. What would best explain this choice in its own era?','A period record of road tolls and river costs|Current highway speeds|Modern ticket prices|A recent satellite photo alone','Contemporary costs help explain options available then.');
 put('SS.7.1','Perspective','A historian studies a ruler’s decision to store grain. Which evidence best explains the pressures at that time?','Harvest records and letters describing shortages|Today’s cereal prices|A modern recipe|A map of present bus routes','Records from the period establish the circumstances of the decision.');
 put('SS.8.1','Evaluate claims','A diary calls a canal unpopular. What evidence would best test whether that opinion was widespread?','Petitions and letters from a range of residents|A second copy of the diary|A drawing of a boat|A map of one lock','Independent accounts can reveal agreement and disagreement.');
 put('SS.8.1','Source limitations','A railway advertisement promises every town will prosper. Which detail matters most when weighing this claim?','The company selling railway shares paid for it|The page has a border|The title is printed in capitals|The page is numbered','The sponsor stood to gain financially from the claim.');
 for(let n=3;n<=12;n++){
  const a=n+1,b=n+2,c=n%4+2;
  function num(code,title,prompt,right,why){
   const options=code==='4.NF.7'?[right,right+.01,right+.05,right-.01]:code==='4.NF.6'?[right,right+.01,right+.1,right-.01]:[right,right+c,right+1,right-1];
   put(code,title,prompt,options.map(x=>Number(x.toFixed(3))).join('|'),why)
  }
  num('4.OA.1','Comparison','A box holds '+n+' beads and a jar holds '+4*n+'. How many times as many beads are in the jar?',4,'Divide the larger count by the smaller one.');
  num('4.OA.2','Scale up','A seedling is '+n+' cm tall. A shrub is '+c+' times as tall. How tall is the shrub in cm?',n*c,'Multiply the height by the scale factor.');
  num('4.OA.3','Leftovers','A club orders '+n+' packs of 12 medals and awards '+a+' medals. How many remain?',12*n-a,'Multiply the packs by 12 and subtract the awards.');
  num('4.OA.4','Factor pairs','Which of these numbers divides '+(n*5)+' with no remainder and equals the number of groups of five?',n,'Divide the total by five.');
  num('4.OA.5','Patterns','Complete the pattern by adding the same amount each time. '+[n,n+c,n+2*c].join(', ')+', __',n+3*c,'Continue adding '+c+'.');
  num('4.NBT.1','Place value','How many tens equal '+n+' hundreds?',10*n,'Each hundred contains ten tens.');
  num('4.NBT.2','Expanded form','What is '+n*10000+' + 700 + 9?',n*10000+709,'Keep zeroes in the empty places.');
  num('4.NBT.3','Round','Round '+(n*100+65)+' to the nearest hundred.',a*100,'The tens digit is 6, so round up.');
  num('4.NBT.4','Regroup','A warehouse receives '+n*1000+' books and sends out 286. How many remain?',n*1000-286,'Subtract 286, regrouping across the zeroes.');
  num('4.NBT.5','Multiply','Compute '+(n+10)+' × 23.',(n+10)*23,'Multiply by 20 and by 3, then add.');
  num('4.NBT.6','Equal groups','Divide '+(n*8+80)+' cards into eight equal stacks. How many in each?',n+10,'Divide the total by eight.');
  num('4.NF.1','Equivalent fractions','Complete '+n+'/12 = ?/24.',2*n,'Double the numerator and denominator.');
  num('4.NF.2','Compare','Which numerator makes ?/12 exactly one twelfth greater than '+n+'/12?',a,'With the same denominator, increase the numerator by one.');
  num('4.NF.3','Add fractions','Write '+n+'/12 + 2/12 in twelfths. What numerator do you get?',b,'Add the numerators and keep the twelfths.');
  num('4.NF.4','Scale fractions','You have '+n+' pieces each 3/8 m long. How many eighths of a meter in all?',3*n,'Each piece contributes three eighths.');
  num('4.NF.5','Hundredths','How many hundredths are in '+n+' tenths?',10*n,'A tenth is ten hundredths.');
  num('4.NF.6','Decimal form','Write '+(n*3)+'/100 as a decimal.',3*n/100,'Use two decimal places for hundredths.');
  num('4.NF.7','Compare decimals','Which of the choices is the smallest decimal greater than '+(n/10)+'?',(n*10+1)/100,'Compare the decimal values from left to right.');
  num('4.MD.1','Length','How many inches are in '+n+' feet?',12*n,'Multiply feet by 12.');
  num('4.MD.2','Elapsed time','A hike lasts '+n+' hours and 25 minutes. How many minutes in all?',60*n+25,'Convert hours to minutes and then add 25.');
  num('4.MD.3','Fence','A rectangular pen measures '+n+' m by '+a+' m. How many meters of fence enclose all four sides?',2*(n+a),'Double the sum of length and width.');
  num('4.MD.4','Plot','A dot plot shows '+n+' dots at 1/2 and two at 1/4. How many measurements are plotted?',b,'Each dot is one measurement.');
  num('4.MD.5','Turns','A circle is split into '+n*10+' equal sections. How many sections make half a turn?',n*5,'Half a turn covers half the sections.');
  num('4.MD.6','Measure angles','A ray starts at 0° and ends after '+n+' intervals on a scale labeled in steps of 10°. How many degrees is the turn?',10*n,'Count ten degrees for each interval from zero.');
  num('4.MD.7','Angle parts','A right angle is split into '+n*5+'° and another angle. How many degrees is the other angle?',90-n*5,'Subtract the known part from 90.');
  num('5.OA.1','Grouping','Evaluate 4 × ('+n+' + 3).',4*(n+3),'Add inside parentheses first.');
  num('5.OA.2','Numerical expressions','What value results when the sum of '+n+' and 8 is tripled?',3*(n+8),'Evaluate 3 × ('+n+' + 8).');
  num('5.OA.3','Related patterns','Two sequences start at 0. One grows by 2 and the other by 6. When the first reaches '+2*n+', what is the second?',6*n,'The second grows three times as fast.');
  num('5.NBT.1','Decimal places','How many thousandths equal '+n+' hundredths?',10*n,'Ten thousandths equal one hundredth.');
  num('5.NBT.2','Powers of ten','Evaluate '+n+' × 10^3.',1000*n,'The third power of ten equals 1,000.');
  num('5.NBT.3','Thousandths','How many thousandths are in '+(n*7/1000)+'?',n*7,'Read the value in units of 0.001.');
  num('5.NBT.4','Rounding','Round '+n+'.875 to the nearest whole number.',a,'The value lies closer to the next whole number.');
  num('5.NBT.5','Products','Compute '+(n*100+12)+' × 34.',(n*100+12)*34,'Multiply by 30 and by 4, then combine.');
  num('5.NBT.6','Quotients','Find '+((n+20)*32)+' ÷ 32.',n+20,'Check by multiplying your quotient by 32.');
  num('5.NBT.7','Decimal prices','Find the total in dollars for '+n+' items costing $2.50 each.',n*2.5,'Multiply by 250 cents, then express the result in dollars.');
  num('5.NF.1','Common denominators','Write '+n+'/6 + 1/3 in sixths. Find the numerator.',n+2,'One third is two sixths.');
  num('5.NF.2','Word problems','A hiker covers '+n+'/4 mile and then 1/2 mile. How many quarter miles in all?',n+2,'Half a mile adds two quarter miles.');
  num('5.NF.3','Division','Share '+n+' loaves equally between two families. How many loaves per family?',n/2,'A fraction bar represents division.');
  num('5.NF.4','Part of a set','What is 3/4 of '+4*n+'?',3*n,'Divide into fourths and take three.');
  num('5.NF.5','Scaling','A photo is '+2*n+' cm wide. It is scaled by 1/2. What is the new width in cm?',n,'Scaling by a half halves the width.');
  num('5.NF.6','Area model','A strip is '+n+' m long and 1/4 m wide. What is its area in square meters?',n/4,'Multiply length by one quarter.');
  num('5.NF.7','Unit fractions','How many 1/3-liter servings are in '+n+' liters?',3*n,'Each liter gives three servings.');
  num('5.MD.1','Conversion','How many yards are in '+n*3+' feet?',n,'Three feet make one yard.');
  num('5.MD.2','Plot total','A line plot has '+n+' dots at 1/2 kg and two at 1 kg. What is the total mass in kg?',n/2+2,'Add the half kilograms and two whole kilograms.');
  num('5.MD.3','Volume','How many cubic units are occupied by '+n*9+' nonoverlapping unit cubes?',n*9,'Each unit cube occupies one cubic unit.');
  num('5.MD.4','Layers','A box has '+n+' layers with 15 unit cubes in each. What is its volume in cubic units?',15*n,'Multiply the layer size by the number of layers.');
  num('5.MD.5','Composite volume','Two nonoverlapping boxes measure '+n+' by 2 by 3 and 1 by 2 by 3. What is their combined volume?',6*a,'Add the two prism volumes.');
  num('5.G.1','Axes','Which number is the horizontal coordinate of ('+n+', '+b+')?',n,'The first number measures horizontal position.');
  num('5.G.2','Map','Start at ('+n+', 3) on a park map and walk 4 units east. What is your new x-coordinate?',n+4,'Moving east increases x by four.');
 }
 put('4.G.1','Lines','Which figure has one endpoint and continues forever in one direction?','Ray|Line|Segment|Point','A ray begins at its endpoint.');
 put('4.G.2','Classify','Which triangle contains an angle greater than 90 degrees?','Obtuse|Acute|Right|Equilateral','An obtuse angle exceeds a right angle.');
 put('5.G.3','Attributes','Which property of rectangles must a square also have?','Four right angles|Two acute angles|Only one pair of parallel sides|Three sides','A square is a rectangle with equal sides.');
 put('5.G.4','Categories','Which statement classifies all squares correctly?','Every square is a rhombus|Every rhombus is a square|No square is a rectangle|Every rectangle is a square','A square has the four equal sides required of a rhombus.');
 return (code,base)=>!base?[]:(items[code]||[]).map(({skill,...q},i)=>({topic:base.topic,subject:base.subject,standard:code,source:base.source,...q,standardMeta:{...base.standardMeta,mathModel:undefined,concept:undefined,format:'extra-'+code+'-'+(base.topic==='Math'?0:i),subskill:skill,depth:base.topic==='Math'?1:i+1}}))
})();
