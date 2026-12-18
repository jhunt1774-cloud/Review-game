// Original practice material. Each family has 100 indexed forms.
// No remote service, student data, or network requests.
(()=>{
function build(index){
 if(!Number.isInteger(index)||index<0||index>=100)throw Error('Choose a form from 1 to 100.');
 let a,b,c,n,familyNumber=0;
 function parameters(){
  // Each problem type visits every parameter pair once, in its own order.
  const k=familyNumber++,step=[13,17,23,29,31,37,41,43,47,53][k%10];
  const pair=(step*index+37*k+Math.floor(k/10)*13)%100;
  a=2+Math.floor(pair/10);b=3+pair%10;c=a+b;n=a*b
 }
 parameters();
 const banks=[];let grade,rows,skill;
 function group(g,label){grade=g;skill=label;rows=[];banks.push({id:'builtin:workshop:'+g+':'+banks.length,builtin:true,grades:[g],topics:['Math'],lesson:{version:1,name:'Grade '+g+' · '+label,difficulty:'intermediate',pace:'standard',questions:rows}})}
 function ask(text,right,explanation,check,...wrong){
  const family=banks.at(-1).id+':'+rows.length;
  if(!Number.isFinite(right)||!check(right))throw Error(family+' invalid solution');
  const choices=new Set([right]);
  for(const x of [...wrong,right+1,right-1,right+2,right+10]){
   if(Number.isFinite(x)&&(x>=0||right<0||grade>=6)&&!check(x))choices.add(x);
   if(choices.size===4)break
  }
  if(choices.size!==4)throw Error(family+' missing choices');
  const answers=[...choices].map(String);
  let seed=(index+1)*7919+banks.length*2971+rows.length*131;
  for(let i=3;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=Math.floor(seed/4294967296*(i+1));[answers[i],answers[j]]=[answers[j],answers[i]]}
  rows.push({id:rows.length,text,answers,correct:answers.indexOf(String(right)),explanation,topic:'Math',mathGrade:grade,subject:skill,origin:'Forest Path practice',standardMeta:{grade,practiceFamily:family,form:index+1}});
  parameters()
 }
 group(4,'Place value and operations');
 ask(`A library has ${1000*a+10*b} books and receives ${100+b} more. How many now?`,1000*a+11*b+100,`Add the delivery to ${1000*a+10*b}. Line up ones, tens and hundreds.`,x=>x-(100+b)===1000*a+10*b,1000*a+9*b-100,1000*a+11*b);
 ask(`A trail is ${100*n+c} meters long. After walking ${10*b+a} meters, how many meters remain?`,100*n-9*b,`Subtract the distance walked from ${100*n+c}.`,x=>x+10*b+a===100*n+c,100*n+c+10*b+a,100*n);
 ask(`Round ${100*a+5*b+1} to the nearest hundred.`,100*(a+(b>=10?1:0)),`The last two digits represent ${5*b+1}. Round up at 50.`,x=>x%100===0&&Math.abs(x-(100*a+5*b+1))<50,100*a,100*a+100,100*a+10*b);
 ask(`A bundle has ${10*a+b} sticks. How many sticks are in ten bundles?`,100*a+10*b,'Multiplying by ten shifts each digit one place to the left.',x=>x/10===10*a+b,10*a+b+10,1000*a+100*b);
 ask(`Which number is missing? ${n+b} = ${b} × □`,a+1,`Divide ${n+b} into equal groups of ${b}.`,x=>x*b===n+b,a,n);
 group(4,'Groups and comparisons');
 ask(`A cedar is ${a} times as tall as a ${b}-foot sapling. How tall is the cedar in feet?`,n,'Times as tall means multiply the two measurements.',x=>x/b===a,c,n+b);
 ask(`A team packs ${n+a} cards into ${a} equal decks. How many cards per deck?`,b+1,'Divide the cards by the number of decks.',x=>x*a===n+a,b,n);
 ask(`There are ${n+1} hikers. Each canoe fits ${b}. What is the fewest canoes needed?`,a+1,`${a} canoes seat ${n} hikers. The extra hiker needs another canoe.`,x=>x*b>=n+1&&(x-1)*b<n+1,a,b);
 ask(`A baker has ${a*(b+1)+b} rolls. After packing full bags of ${b+1}, how many rolls are left over?`,b,`After ${a} bags, ${a*(b+1)} rolls are packed. Subtract to find the remainder.`,x=>x>=0&&x<b+1&&(a*(b+1)+b-x)%(b+1)===0,a,0,b+1);
 ask(`A shelf holds ${b} books. A case has ${a} shelves and ${c} extra books on top. How many books in all?`,n+c,'Multiply books per shelf by shelves, then add the extras.',x=>x-c===a*b,n,c);
 group(4,'Fractions and patterns');
 ask(`Complete the equivalent fraction: ${a}/${c} = □/${2*c}.`,2*a,'The denominator doubled. Double the numerator too.',x=>x*c===a*2*c,a+2,2*c);
 ask(`A quilt has ${c} equal squares. ${a} are red and the rest are gold. What is the numerator of the gold fraction with denominator ${c}?`,b,'Subtract the red squares from the total. Keep the given denominator.',x=>x+a===c,a,c);
 ask(`How many tenths are in ${a} wholes and ${b} more tenths?`,10*a+b,'Each whole contributes ten tenths. Add the remaining tenths.',x=>x-b===a*10,c,10*a);
 ask(`A pattern starts at ${a} and adds ${b} each time. What is the fourth term?`,a+3*b,'The first term is already given. Take three equal steps.',x=>(x-a)/3===b,a+4*b,a+2*b);
 ask(`A trail sign shows ${a}/${c} mile to camp. The next stop is ${b+1}/${c} mile beyond camp. What is the numerator of the total distance over ${c} before simplifying?`,c+1,'The parts have the same denominator. Add their numerators.',x=>x-a===b+1,c,2*c);
 group(4,'Measurement');
 ask(`A rectangular pen is ${c} m long and ${a} m wide. How many meters of fence enclose it?`,2*(c+a),'Add both lengths and both widths.',x=>x/2-a===c,c*a,c+a);
 ask(`A tiled floor has ${b} rows of ${a+1} square tiles. How many square tiles cover it?`,b*(a+1),'Multiply the row count by the tiles per row.',x=>x/b-1===a,c+1,n);
 ask(`An angle of ${10*a+b}° is split into two parts. One measures ${b}°. How many degrees is the other angle?`,10*a,'Subtract the known angle from the total.',x=>x+b===10*a+b,10*a+2*b,10*a+b);
 ask(`A path is ${a} kilometers and ${10*b} meters long. What is its length in meters?`,1000*a+10*b,'Convert each kilometer into 1,000 meters, then add the extra meters.',x=>(x-10*b)/1000===a,100*a+10*b,1000*a+b);
 ask(`A rehearsal lasts ${a} hours and ${b} minutes. How many minutes is that?`,60*a+b,'Convert hours to minutes using 60 minutes per hour.',x=>(x-b)/60===a,100*a+b,60*a);
 group(5,'Decimal operations');
 const dec=k=>(k/100).toFixed(2);
 ask(`A rope measures ${dec(100*a+b)} meters. How many centimeters is that?`,100*a+b,'Each meter has 100 centimeters. Shift the decimal two places.',x=>x===Math.round(Number(dec(100*a+b))*100),10*a+b,100*a);
 ask(`A pencil costs $${dec(10*b)}. How many cents do ${a} pencils cost?`,10*n,`Each pencil costs ${10*b} cents. Multiply by ${a}.`,x=>x/a===10*b,10*b+a,n);
 ask(`A cashier receives $${a} for a purchase of $${dec(5*b)}. How many cents are returned?`,100*a-5*b,'Convert both amounts to cents before subtracting.',x=>x+5*b===100*a,100*a+5*b,100*a-b);
 ask(`Write ${dec(10*a+b)} as a fraction with denominator 100. What is its numerator?`,10*a+b,'The second decimal place counts hundredths.',x=>dec(x)===dec(10*a+b),c,100*a+b);
 ask(`A total of $${dec(n*5)} is divided equally among ${a} people. How many cents does each get?`,5*b,'Divide the total in cents by the number of people.',x=>x*a===5*n,5*n,b);
 group(5,'Fraction reasoning');
 ask(`What is ${a}/${c} of ${3*c} marbles?`,3*a,`Divide into ${c} equal groups of three. Take ${a} groups.`,x=>x*c===a*3*c,c,a);
 ask(`How many pieces of length 1/${b} meter can be cut from ${a} meters?`,n,'Each meter gives as many pieces as the denominator.',x=>x/b===a,c,b);
 ask(`A delivery uses 1/${a} of a load of ${n} boxes. How many boxes are still on the truck?`,n-b,'Divide the total by the denominator to find the boxes used. Subtract that amount.',x=>(n-x)*a===n,b,n-a);
 ask(`Find 1/${a} + 1/${b}. If you use ${n} as the common denominator, what is the numerator before reducing?`,c,`Rewrite as ${b}/${n} and ${a}/${n}. Add only the numerators.`,x=>x===n/a+n/b,n,2);
 ask(`A garden uses ${a}/${c} of a plot. Half of that garden is herbs. Write the herb share of the plot with denominator ${2*c}. What is the numerator?`,a,'Multiply the garden fraction by one half. The denominator doubles.',x=>2*x*c===a*(2*c),2*a,b);
 group(5,'Volume and coordinates');
 ask(`A box measures ${a} cm by ${b} cm by 3 cm. What is its volume in cubic centimeters?`,3*n,'Multiply length, width and height.',x=>x/3===n,2*(n+3*c),n);
 ask(`A tank has a base area of ${a} square meters and volume ${n} cubic meters. How tall is it in meters?`,b,'Volume equals base area times height. Divide volume by base area.',x=>x*a===n,n*a,n-a);
 ask(`Two solid blocks with volumes ${n} and ${a} cubic inches are joined without overlap. What is their combined volume?`,n+a,'Volumes add when the solids do not overlap.',x=>x-a===n,n-a,n*a);
 ask(`Start at (${a}, ${b}) and move ${c} units right. What is the new x-coordinate?`,a+c,'A rightward move increases only the first coordinate.',x=>x-a===c,b+c,a);
 ask(`A marker is at (${a}, ${c}). How far must it travel straight down to reach the x-axis?`,c,'The vertical distance to the x-axis is the second coordinate.',x=>c-x===0,a,b);
 group(5,'Expressions and conversions');
 ask(`Evaluate 5 × (${a} + ${b}).`,5*c,'Find the sum in parentheses before multiplying.',x=>x/5-a===b,5*a+b,a+5*b);
 ask(`How much larger is 4 × (${a} + ${b}) than 4 × ${a} + ${b}?`,3*b,'The first expression contains four copies of the second addend. The other contains only one.',x=>4*a+b+x===4*c,4*b,b);
 ask(`Evaluate ${a} + ${b} × 6 − 2.`,a+6*b-2,'Multiply first. Then add and subtract from left to right.',x=>x+2-a===6*b,6*c-2,a+4*b);
 ask(`A jug holds ${a} liters. Each cup holds ${b*10} mL. How many mL remain after filling 3 cups?`,1000*a-30*b,'Convert liters to milliliters. Subtract three cupfuls.',x=>x+30*b===1000*a,1000*a-10*b,1000*a-3*b);
 ask(`Two patterns start at 0. One adds ${c} each step and one adds ${a}. How far apart are they after 5 steps?`,5*b,'Each step increases the gap by the difference of the increments.',x=>x+5*a===5*c,b,5*c);
 group(6,'Ratios and rates');
 ask(`A recipe mixes ${a} cups of rice with ${b} cups of beans. How many cups of beans go with ${3*a} cups of rice at the same ratio?`,3*b,'Scale both parts by the same factor of three.',x=>x*a===3*a*b,3*a,b+3);
 ask(`A bike travels ${n} km in ${a} hours at a steady pace. What is its speed in km per hour?`,b,'Divide the total distance by the time.',x=>a*x===n,n*a,n-a);
 ask(`A pack of ${a} pens costs ${n} dollars. A different pack of ${a+1} pens costs ${(a+1)*(b+a)} dollars. How many dollars more per pen is the second pack?`,a,'Divide each cost by its own pack size. Subtract the two unit prices.',x=>x+n/a===(a+1)*(b+a)/(a+1),(a+1)*(b+a)-n,b);
 ask(`At a camp, ${a} of every ${c} students choose archery. In a group of ${5*c} with that ratio, how many choose something else?`,5*b,'Subtract the archers from each group, then multiply by five groups.',x=>x+5*a===5*c,5*a,b);
 ask(`How much is ${5*a}% of ${20*b}?`,n,'Multiply by the percent and divide by 100.',x=>x*100===5*a*20*b,5*n,10*n);
 group(6,'Number sense');
 ask(`What is the greatest common factor of ${a*b} and ${a*(b+1)}?`,a,'Their difference divides both numbers. No common factor can be larger than that difference.',x=>n%x===0&&(n+a)%x===0&&x===n+a-n,b,n);
 ask(`A submarine is ${a} m below sea level. A drone is ${b} m above sea level. What is their vertical separation in meters?`,c,'They are on opposite sides of zero. Add their distances to zero.',x=>x-b===a,Math.abs(a-b),n);
 ask(`A point at (−${a}, ${b}) is reflected across the y-axis. What is the new x-coordinate?`,a,'Reflecting across the y-axis changes the sign of x only.',x=>x-a===0,-a,-b,b);
 ask(`How many groups of ${a}/2 fit into ${n}?`,2*b,'Divide by the fraction by multiplying by its reciprocal.',x=>x*a===2*n,b,2*n);
 ask(`What is the distance between −${c} and −${a} on a number line?`,b,'The distance is the absolute difference of the two coordinates.',x=>-c+x===-a,c+a,-b);
 group(6,'Expressions and equations');
 ask(`Evaluate ${a}² + ${b}.`,a*a+b,'Square the base before adding.',x=>x-b===a*a,2*a+b,c*c);
 ask(`If x = ${b}, what is ${a}x − 1?`,n-1,'Substitute the value of x, multiply and subtract one.',x=>x+1===a*b,c-1,n);
 ask(`After distributing ${a}(x + ${b}), what is the constant term?`,n,'The outside factor multiplies both terms. The term without x is the constant.',x=>x/a===b,a,b);
 ask(`A bag holds x tokens. Adding ${a} gives ${c}. What is x?`,b,'Undo the addition by subtracting the amount added.',x=>x+a===c,c+a,c);
 ask(`A badge requires at least ${c} points. You have ${b}. What is the smallest number of extra points needed?`,a,'At least includes the target. Subtract the current score.',x=>x+b>=c&&x+b-1<c,c,c+b);
 group(6,'Geometry and data');
 ask(`A triangle has base ${2*a} cm and perpendicular height ${b} cm. Find its area in square centimeters.`,n,'A triangle covers half the corresponding rectangle.',x=>2*x===2*a*b,2*n,c);
 ask(`A rectangular prism has side lengths ${a}, ${b} and 1 unit. Find the total surface area in square units.`,2*(n+c),'Add both copies of each face area.',x=>x/2===a*b+a+b,n,n+c);
 ask(`Three throws measure ${a}, ${b} and ${2*c} meters. What is their mean in meters?`,c,'Sum the three distances and divide by three.',x=>3*x===a+b+2*c,3*c,2*c);
 ask(`Find the median of ${c}, ${a}, ${c+2}, ${c+1}, ${a+1}.`,c,'Put the five values in order. Select the third value.',x=>x===[c,a,c+2,c+1,a+1].sort((u,v)=>u-v)[2],a+1,c+1);
 ask(`The mean of four scores is ${c}. Three scores are ${a}, ${b} and ${c}. What is the fourth?`,2*c,'Multiply the mean by four, then subtract the three known scores.',x=>x+a+b+c===4*c,c,3*c);
 group(7,'Proportional relationships');
 ask(`On a map, ${a} cm represents ${n} km. A route is ${a+2} cm long. How many kilometers does it represent?`,(a+2)*b,'Find kilometers per centimeter. Scale that rate by the route length.',x=>x*a===n*(a+2),n+2,n*a);
 ask(`A pump fills ${a} liters in 1/${b} minute. How many liters per minute does it deliver?`,n,'One minute contains as many intervals as the denominator.',x=>x/b===a,c,b);
 ask(`An account starts with $${100*a} and earns ${b}% simple interest per year. How many dollars of interest accrue in 2 years?`,2*n,'Multiply the principal by the annual rate as a decimal and by two years.',x=>100*x===100*a*b*2,n,100*a+2*n);
 ask(`A jacket priced at $${20*b} has a ${5*a}% discount. What is the price in dollars after the discount?`,20*b-n,'Subtract the discount from the original price.',x=>100*(20*b-x)===20*b*5*a,n,20*b+n);
 ask(`A price rises from $${100*a} to $${100*a+n}. What is the percent increase?`,b,'Divide the change by the original amount and multiply by 100.',x=>x*100*a===100*n,n,100+b);
 group(7,'Signed quantities');
 ask(`The temperature starts at −${a}°C and rises ${b} degrees. What is the final temperature in °C?`,b-a,'Start at the negative value and move right for a rise.',x=>x+a===b,c,-c);
 ask(`An elevator descends ${b} floors on each of ${a} trips. What is the total signed change in floors?`,-n,'Each descent is negative. Multiply by the number of trips.',x=>x/a===-b,n,-c);
 ask(`Compute −${a} − (−${c}).`,b,'Subtracting a negative adds its opposite.',x=>x-c===-a,-a-c,-b);
 ask(`A loss of $${n} is shared equally by ${b} partners. What signed dollar amount is recorded for each?`,-a,'Divide the negative balance by the number of partners.',x=>x*b===-n,a,-n);
 ask(`Find the value of (−${a})(−${b}) − ${a}.`,n-a,'The product of two negative numbers is positive. Subtract the final term.',x=>x+a===(-a)*(-b),-n-a,n+a);
 group(7,'Algebra and constraints');
 ask(`Solve ${a}x + ${b} = ${n+b}.`,b,'Subtract the constant on both sides. Divide by the coefficient.',x=>a*x+b===n+b,n,b+2);
 ask(`If ${a}(x − 2) = ${n}, find x.`,b+2,'Divide first, then add two.',x=>a*(x-2)===n,b-2,b);
 ask(`You have $${n+b} for a $${b} entry fee and rides costing $${a} each. What is the largest number of rides you can buy?`,b,'Pay the fee first. Divide the rest by the price of each ride.',x=>b+x*a<=n+b&&b+(x+1)*a>n+b,n,a);
 ask(`Simplify ${a}x + ${b} − ${a-1}x + ${c}. What is the constant term?`,b+c,'Only terms without x contribute to the constant.',x=>x-c===b,1,c);
 ask(`A rectangle has perimeter ${2*(a+c)} m and width ${a} m. Find the length in meters.`,c,'Half the perimeter equals the sum of length and width.',x=>2*(x+a)===2*(a+c),2*(a+c)-a,2*c);
 group(7,'Geometry and chance');
 ask(`A circular pond has radius ${a} meters. A runner circles it ${b} times. How many meters does the runner travel, rounded to the nearest meter using π = 3.14?`,Math.round(6.28*n),'Multiply the diameter by 3.14 and by the lap count. Round only at the end.',x=>x===Math.round(628*n/100),Math.round(3.14*n),Math.round(3.14*a*n));
 ask(`Two angles of a triangle measure ${5*a}° and ${4*b}°. How many degrees are in the third angle?`,180-5*a-4*b,'A triangle has 180 degrees altogether. Subtract both known angles.',x=>x+5*a+4*b===180,5*a+4*b,90-5*a-4*b);
 ask(`A bag holds ${a} black and ${b} white beads. With replacement, how many black draws are expected in ${10*c} random draws?`,10*a,'Multiply the probability of black by the number of draws. Real results may vary.',x=>x*c===a*10*c,10*b,c);
 ask(`A menu offers ${a} mains, ${b} sides and two drinks. How many combinations include one of each?`,2*n,'Every main pairs with every side and each pair has two drink choices.',x=>x/2===a*b,c+2,n);
 ask(`A survey of ${10*b} students finds ${a} who walk to school. If representative, how many walkers would you predict among ${100*b} students?`,10*a,'Scale the sample count by the ratio of school size to sample size.',x=>x*10*b===a*100*b,a,100*a);
 group(8,'Exponents and roots');
 ask(`Simplify 2^${a} × 2^${b} to a single power of 2. What is the exponent?`,c,'For powers with the same base, add the exponents when multiplying.',x=>2**x===2**a*2**b,n,a-b);
 ask(`Write 5^${c} ÷ 5^${a} as one power of 5. What is its exponent?`,b,'Subtract the exponent of the divisor from the exponent of the dividend.',x=>x+a===c,c+a,a-c);
 ask(`The area of a square is ${(10*a+b)**2} square meters. What is its side length in meters?`,10*a+b,'The positive square root of the area gives the side length.',x=>x>0&&x*x===(10*a+b)**2,2*(10*a+b),-(10*a+b));
 ask(`A cube holds ${(a+b)**3} cubic cm. A second cube has edges ${a} cm longer. What is the second edge length in cm?`,c+a,'Take the cube root of the first volume and add the length increase.',x=>(x-a)**3===c**3,c,c**2+a);
 ask(`Find the exponent in (10^${a})^${b} when written as a power of 10.`,n,'A power raised to a power multiplies the exponents.',x=>x/b===a,c,a-b);
 group(8,'Linear models');
 ask(`A line passes through (0, ${a}) and (3, ${a+3*b}). What is its slope?`,b,'Divide the vertical change by the horizontal change.',x=>a+3*x===a+3*b,3*b,a);
 ask(`The line y = ${a}x + k passes through (2, ${2*a+b}). What is k?`,b,'Insert the point and subtract twice the slope from the y-value.',x=>2*a+x===2*a+b,2*a+b,2*a-b);
 ask(`Plan A costs $${a} per trip plus $${b}. Plan B costs $${a+1} per trip with no fee. At how many trips do they cost the same?`,b,'Plan B costs one dollar more each trip. Find when that catches up to the fee.',x=>a*x+b===(a+1)*x,c,n);
 ask(`Which x solves ${a+2}x − ${b} = ${a}x + ${b}?`,b,'Subtract the smaller x term and add the constant to both sides. Divide by two.',x=>(a+2)*x-b===a*x+b,2*b,-b);
 ask(`A line has slope −${a}. When x increases by ${b}, what is the signed change in y?`,-n,'Multiply slope by the horizontal change.',x=>x/b===-a,n,-c);
 group(8,'Functions and systems');
 ask(`A function sends x to 3x + ${a}. Which input gives the output ${3*b+a}?`,b,'Reverse the operations. Subtract the constant and divide by three.',x=>3*x+a===3*b+a,3*b,b+a);
 ask(`A table contains (${a}, ${b}) and (${a}, k). If both points belong to a function, what must k equal?`,b,'Each input has exactly one output. These two inputs match.',x=>x===b,a,c);
 ask(`Solve x + y = ${2*a+b} and x − y = ${b}. What is x?`,c,'Add the equations to eliminate y. Divide by two.',x=>2*x-b===2*a+b,a,2*c);
 ask(`A linear rule has outputs ${a}, ${c}, ${a+2*b} for inputs 1, 2, 3. What is its output at input 6?`,a+5*b,'The first output already corresponds to input one. Add five equal changes.',x=>x-5*(c-a)===a,a+6*b,a+4*b);
 ask(`Function A has slope ${a}. Function B rises ${2*c} units for every 2 units to the right. How much greater is the slope of B?`,b,'Divide the rise of B by its run, then subtract the slope of A.',x=>2*(x+a)===2*c,2*c-a,c);
 group(8,'Geometry and statistics');
 ask(`A right triangle has legs ${a} and ${b}. What is the square of its hypotenuse length?`,a*a+b*b,'Add the squares of the legs. The question asks for the square, so stop there.',x=>x-a*a===b*b,c*c,n);
 ask(`A cylinder has radius ${a} cm and height ${b} cm. Its volume is kπ cubic cm. What is k?`,a*a*b,'Square the radius and multiply by the height.',x=>x/b===a*a,2*n,n);
 ask(`A figure is dilated about the origin by a factor of ${a}. The original point is (${b}, 1). What is the new x-coordinate?`,n,'Multiply each coordinate by the scale factor.',x=>x/a===b,c,b);
 ask(`A point (${a}, ${b}) rotates 90 degrees counterclockwise about the origin. What is its new x-coordinate?`,-b,'A quarter turn counterclockwise maps (x, y) to (−y, x).',x=>-x===b,b,-a);
 ask(`A fitted line predicts ${n} visitors. The actual count is ${n+a}. What is the signed prediction error, actual minus predicted?`,a,'Subtract the prediction from the observation. Positive means the model predicted too few.',x=>x+n===n+a,-a,2*n+a);
 return banks
}
globalThis.PracticeForms={build};
})();
