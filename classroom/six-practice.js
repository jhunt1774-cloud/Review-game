// Five independent tasks per code, forty parameter sets per task. Never shuffle IDs.
window.SixPractice=(()=>{
const scenarios=[
'minutes spent reading','books borrowed','steps walked','hours of sleep','pages written','minutes spent commuting','cups of water consumed','laps completed','baskets scored','words typed','songs streamed','messages sent','minutes spent practicing music','photos taken','miles cycled','puzzles solved','minutes spent outdoors','meals prepared','push-ups completed','minutes spent drawing','stairs climbed','minutes spent swimming','goals scored','minutes spent gardening','pages read','minutes spent cooking','jumps completed','minutes spent stretching','dollars saved','minutes spent hiking','steps danced','minutes spent skating','miles run','calls made','minutes spent volunteering','dollars spent on snacks','minutes spent playing chess','minutes spent fishing','minutes spent coding','minutes spent painting'];
const cache=new Map();
function bank(code,base){
 if(!code.startsWith('6.')||!base||!MiddleSchoolMath.plans[code])return [];
 if(cache.has(code))return cache.get(code);
 const out=[];
 for(let i=0;i<40;i++){
 const a=i+3,b=i%7+2,c=i%5+2,d=a+b,p=a*b,s=a+b+c,t=a*2+1,x=a+1,y=a+2,z=a+3;
 let j=0;
 const add=(skill,text,right,why,bad=[],model)=>{
 const k=j++,depth=[0,1,1,2,2][k],format='six-'+code+'-'+k;
 const options=new Set([String(right),...bad.map(String)]);
 if(typeof right==='number'){
 for(const v of [[right+b,right-1,right+a],[right-2,right+1,right-1],[right+2,right+b,right*2],[right-1,right-2,right-b]][(i+k)%4].concat([right+b,right-1,right+a,right+1,right-2,right+3]))if(options.size<4&&v>=0)options.add(String(v))
 }
 if(options.size<4)throw Error(text);
 const answers=[...options].slice(1,4),correct=(i*3+k+code.charCodeAt(code.length-1))%4;
 answers.splice(correct,0,String(right));
 const {mathModel,concept,...meta}=base.standardMeta;
 out.push({topic:'Math',subject:base.subject,standard:code,source:base.source,text,answers,correct,explanation:why,standardMeta:{...meta,format,depth,subskill:skill,itemId:format+'-'+i,...(model?{mathModel:model}:{})}})
 };
 const table=(headers,rows)=>({kind:'table',headers,rows:rows.map(r=>r.map(String))});
 switch(code.slice(2)){
 case 'RP.1':
 add('Order','A tray has '+a+' pears and '+x+' plums. What is the ratio of plums to pears?',x+':'+a,'Name plums first and pears second.',[a+':'+x,x+':'+t,a+':'+t]);
 add('Part to whole','Of '+t+' seats, '+a+' are taken. What is the ratio of empty seats to all seats?',x+':'+t,'Subtract occupied seats from the total before forming the ratio.',[a+':'+t,x+':'+a,t+':'+x]);
 add('Scaling','A blend has '+a+' g mint per 2 g tea. How much mint in grams goes with '+2*b+' g tea?',p,'Both amounts scale by '+b+'.',[a+b,2*p,a]);
 add('Missing part','A team has '+a+' runners for every '+x+' walkers. Exactly '+2*t+' people participate. How many walk?',2*x,'One group contains '+t+' people. Two groups have twice as many walkers.',[2*a,t,x]);
 add('Compare ratios','A paint needs '+a+' blue drops for every '+x+' white. Which batch matches?',2*a+' blue, '+2*x+' white','Multiplying both counts by two preserves the color.',[2*x+' blue, '+2*a+' white',x+' blue, '+y+' white',a+' blue, '+2*x+' white']);break;
 case 'RP.2':
 add('Per hour','A ferry covers '+p+' km in '+b+' hours. How many kilometers per hour?',a,'Divide distance by hours.',[p,p+b,b*p]);
 add('Time per item','A printer makes '+a+' posters in '+p+' minutes. How many minutes does one poster take?',b,'Minutes divided by posters gives minutes per poster.',[p,p+a,p*a]);
 add('Unit cost','A box of '+b+' pens costs '+p+' cents. Find the price of one pen in cents.',a,'Divide the total price by the number of pens.',[p,p-b,p+b]);
 add('Compare prices','A bag of '+b+' apples costs '+b*d+' cents. How many cents per apple do you save by choosing the cheaper bag?',b,'The prices per apple are '+d+' and '+a+' cents. Subtract.',[d,a+d,p+d],table(['Apples','Cents'],[[b,b*d],[b+1,(b+1)*a]]));
 add('Reverse rate','A pump fills '+a+' liters each minute. How many minutes to fill '+p+' liters?',b,'Divide the target volume by liters per minute.',[p,p*a,p+a]);break;
 case 'RP.3':
 add('Percent','What is '+a+'% of 300?',3*a,'One percent of 300 is 3.',[a,300-a,a*30]);
 add('Conversion','A trail is '+a+' km and '+b+' m long. What is its length in meters?',1000*a+b,'Each kilometer contributes 1,000 meters.',[100*a+b,1000*d,d]);
 add('Ratio table','Given '+p+' tiles for '+b+' panels at a constant rate, how many tiles fill the last row?',a*(b+1),'Divide by the number of panels and multiply by '+(b+1)+'.',[p+1,p+b,p],table(['Panels','Tiles'],[[b,p],[b+1,'?']]));
 add('Original amount',a+' tickets represent 25% of the seats. How many seats are there?',4*a,'Four quarters make the whole.',[a,2*a,a*25]);
 add('Percent change','A store discounts a $'+5*a+' bag by 20%. How many dollars do you pay?',4*a,'Subtract one fifth of the price.',[a,5*a,6*a]);break;
 case 'NS.1':
 add('Fraction groups','How many halves fit in '+a+' wholes?',2*a,'Two halves make each whole.',[a,2*a+1,a*4]);
 add('Measurement','Cut '+a+'/5 m of ribbon into 1/10 m pieces. How many pieces?',2*a,'Rewrite fifths as tenths.',[a,10*a,5*a]);
 add('Division','Compute '+a+'/3 ÷ 2/9.',3*a/2,'Multiply by 9/2 and simplify.',[6*a,3*a,2*a]);
 add('Missing factor','Two thirds of a batch uses '+a+' cups. How many cups for a full batch?',1.5*a,'One third uses half the given amount. Multiply that by three.',[a,2*a,3*a]);
 add('Leftovers','A jug holds '+t+'/4 L. How many full 1/2 L bottles can it fill?',a,'Each bottle takes two fourths. One fourth remains.',[x,t,2*t]);break;
 case 'NS.2':
 add('Long division','Compute '+(100+a)*(10+b)+' ÷ '+(10+b)+'.',100+a,'Check by multiplying the quotient by '+(10+b)+'.');
 add('Remainder','Find the remainder when '+((200+a)*31+b)+' is divided by 31.',b,'31 × '+(200+a)+' leaves '+b+'.',[31-b,31,200+a]);
 add('Capacity','Each bus seats 48. How many buses are needed for '+(48*a+b)+' riders?',x,'The last '+b+' riders need one more bus.',[a,a+2,48*a]);
 add('Missing divisor','A warehouse packs '+a*125+' parts into equal cartons of 125. How many cartons?',a,'Divide by 125. Check with '+a+' × 125.');
 add('Check division','A clerk reports '+(100+a)+' full packs of 24 from '+((100+a)*24-b)+' cards. How many cards remain after making all possible full packs?',24-b,'The final claimed pack is short by '+b+'. Subtract that from 24.',[b,0,24]);break;
 case 'NS.3':
 add('Add','Find '+a+'.08 + 0.'+b+'.',Number((a+.08+b/10).toFixed(2)),'Align decimal points. Add tenths to tenths.');
 add('Subtract','How much change in dollars from $'+(x+10)+' after spending $'+b+'.35?',Number((x+10-b-.35).toFixed(2)),'Subtract the cents as well as whole dollars.',[x+b,x+b+.35,x+b+.65]);
 add('Multiply','A cable costs $1.25 per meter. Find the cost of '+a+' meters in dollars.',1.25*a,'Multiply '+a+' by 125 cents and convert back to dollars.');
 add('Divide','How many 0.25 kg bags can be filled from '+a+'.5 kg?',4*a+2,'There are four quarters per kilogram.',[4*a,2*a+1,a]);
 add('Budget','A group earns $'+a+'.75 and $'+b+'.50 then spends $1.25. How many dollars remain?',d,'The fractional dollars cover the expense exactly.');break;
 case 'NS.4':
 add('GCF','Find the greatest common factor of '+a+' and '+2*a+'.',a,'The smaller number divides both numbers.',[2*a,1,3*a]);
 add('LCM','Find the least common multiple of '+a+' and '+x+'.',a*x,'Consecutive integers share no factor above 1.',[t,a,x]);
 add('Distribution','Factor '+a+' + '+2*a+' using its greatest common factor.',a+'(1 + 2)','Both terms contain '+a+'.',[a+'(1 + 3)',a+'(2 + 2)',a+'(1 + 1)']);
 add('Equal groups','Share '+2*a+' red and '+2*x+' blue beads among the most identical bags with none left. How many beads in each bag?',t,'The greatest common factor is 2. Divide the total by two.',[2,2*t,a]);
 add('Cycles','Two signals flash together now and then every '+b+' and '+(b+1)+' seconds. How many seconds cover '+a+' full cycles of simultaneous flashes?',a*b*(b+1),'Consecutive periods have LCM '+b*(b+1)+'. Multiply by '+a+'.');break;
 case 'NS.5':
 add('Below zero','Represent '+a+' degrees below zero as a signed number.',-a,'Below zero is negative.',[a,0,-x]);
 add('Debits','A ledger records deposits as positive. What entry represents a $'+a+' withdrawal?',-a,'A withdrawal is the opposite of a deposit.',[a,0,-2*a]);
 add('Reference level','A diver starts at −'+d+' m and swims up '+b+' m. What is the new signed position relative to the surface?',-a,'The diver is still '+a+' meters below zero.',[a,0,-d]);
 add('Opposite changes','A lift descends '+a+' floors. What signed change reverses the trip if up is positive?',a,'The reverse movement is upward.',[-a,0,2*a]);
 add('Direction','A map treats west as positive. Which position is '+a+' km east of the origin?',-a,'East is opposite the positive direction.',[a,0,-2*a]);break;
 case 'NS.6':
 add('Opposite','What is the opposite of −(−'+a+')?',-a,'The inner double negative gives a positive value. Take its opposite.',[a,0,-2*a]);
 add('Reflection','Reflect ('+a+', −'+b+') across the y-axis. What is the new x-coordinate?',-a,'Only the horizontal sign changes.',[a,0,-2*a]);
 add('Quadrant','Which quadrant contains ('+(i%2?a:-a)+', '+(i%4<2?b:-b)+')?',['II','I','III','IV'][i%4],'The x sign determines left or right and the y sign determines above or below.',['I','II','III','IV']);
 add('Scale','A line has four equal intervals between '+a+' and '+(a+4*b)+'. What value is one tick left of '+a+'?',a-b,'Each tick changes the value by '+b+'.',[a+b,a+4*b,a-2*b]);
 add('Both axes','Reflect (−'+a+', −'+x+') across both axes. What is the final point?','('+a+', '+x+')','Both signs change.', ['(-'+a+', '+x+')','('+a+', -'+x+')','('+x+', '+a+')']);break;
 case 'NS.7':
 add('Magnitude','What is |−'+a+'|?',a,'Distance from zero is nonnegative.',[-a,0,2*a]);
 add('Order','At midnight the readings were −'+x+', −'+a+', 0 and '+x+' °C. Which was lowest in °C?',-x,'The leftmost point on a number line is least.',[-a,0,x]);
 add('Compare','Of '+x+', −'+a+', −'+y+' and '+z+', which is closest to zero?',-a,'Compare absolute values.',[x,-y,z]);
 add('Debt','An account has −$'+a+' and another has −$'+d+'. How much greater is the second debt in dollars?',b,'Compare the sizes of the debts by subtracting their absolute values.');
 add('Constraint','Which integer n satisfies n < 0 and |n| < '+a+'?',1-a,'The number must lie strictly between −'+a+' and zero.',[-a,0,a-1]);break;
 case 'NS.8':
 add('Vertical distance','Find the distance from (2, −'+a+') to (2, '+b+').',d,'The vertical segment crosses zero. Add both distances to zero.');
 add('Horizontal distance','Find the distance from (−'+d+', 3) to (−'+b+', 3).',a,'Subtract the smaller absolute value from the larger one.');
 add('Unknown endpoint','Start at (−'+a+', 4) and go '+b+' units west. What is the new x-coordinate?',-d,'West decreases x.',[d,b-a,a-b-100]);
 add('Route','Walk from (−'+a+', 0) to (0, 0), then to (0, −'+x+'). How many units in all?',t,'Add both axis-aligned lengths.');
 add('Midpoint','A marker is halfway from (−'+a+', 1) to ('+(a+2*b)+', 1). What is its x-coordinate?',b,'Averaging the two x-coordinates gives the midpoint.');break;
 case 'EE.1':
 add('Square','Evaluate '+a+'^2.',a*a,'Multiply the base by itself.',[2*a,a,a*a+1]);
 add('Grouping','Evaluate ('+a+' − 1)^2.',(a-1)**2,'Subtract first, then square.');
 add('Order','Evaluate '+a+' + '+b+'^2.',a+b*b,'Evaluate the power before adding.');
 add('Unknown base','Which positive whole number cubed equals '+a**3+'?',a,'The product of three copies of '+a+' is '+a**3+'.');
 add('Mixed operations','Evaluate '+a+' × 2^3 − '+b+'.',8*a-b,'Cube 2 first, then multiply and subtract.');break;
 case 'EE.2':
 add('Coefficient','What is the coefficient of x in '+a+'x + '+x+'?',a,'The coefficient multiplies the variable.');
 add('Evaluation','Evaluate '+a+'x + 2 for x = '+b+'.',p+2,'Replace x, multiply, then add two.');
 add('Terms','In '+a+' + '+x+'(n − 1), what is the constant factor multiplying the group?',x,'The number directly before parentheses multiplies the whole group.');
 add('Translation','Which expression means '+a+' less than twice a number n?','2n − '+a,'Subtract from twice n.',[a+' − 2n','2(n − '+a+')','2n + '+a]);
 add('Formula','Use P = 2l + 2w when l = '+a+' and w = '+b+'. Find P.',2*d,'Double each dimension and add.');break;
 case 'EE.3':
 add('Distribute','Expand '+a+'(x + 2).',a+'x + '+2*a,'Multiply both terms by the factor.',[a+'x + 2','2x + '+a,a+'x + '+a]);
 add('Combine','Simplify '+a+'x + '+x+'x.',t+'x','Add the coefficients.',[a*x+'x',t+'x^2',x+'x']);
 add('Factor','Factor '+a+'n − '+3*a+' using '+a+'.',a+'(n − 3)','Divide each term by '+a+'.',[a+'(n + 3)',a+'(n − '+3*a+')','2(n − '+a+')']);
 add('Regroup','Simplify 2x + '+a+' + 3x + 1. What is the constant term?',x,'The constant terms add independently.');
 add('Two groups','Expand '+a+'(x + 1) + 2(x − 1). What coefficient multiplies x?',y,'Both products contribute x terms.');break;
 case 'EE.4':
 add('Repeated addition','Which equals '+a+'n + n for every n?',x+'n','Add one more copy of n.',[a+'n + 1',a+'n^2',y+'n']);
 add('Equivalent product','Which expression equals 2('+a+' + n)?',2*a+' + 2n','Double both terms.',[a+' + 2n',2*a+' + n',a+'n']);
 add('Test equality','For n = 2, how much greater is '+a+'(n + 1) than '+a+'n + 1?',a-1,'The variable terms cancel, leaving '+a+' minus one.');
 add('Missing constant','For all x, '+a+'(x − 2) = '+a+'x − k. Find k.',2*a,'The subtracted product is twice the factor.');
 add('Counterexample','Which n disproves the claim that '+a+'n and n^2 always agree?','n = '+(a-1),'Try '+(a-1)+'. The expressions give '+a*(a-1)+' and '+(a-1)**2+'. One mismatch disproves the claim.',['n = 0','n = '+a,'No value']);break;
 case 'EE.5':
 add('Substitution','Which x makes x + '+b+' = '+d+' true?',a,'Adding '+b+' to the answer gives '+d+'.');
 add('Check product','Which n satisfies '+b+'n = '+p+'?',a,'Multiply the candidate by '+b+'.');
 add('Inequality','Which candidate makes n + 2 < '+y+' true?',a-1,'The candidate must be less than '+a+'.',[a,x,y]);
 add('Test interval','Which integer satisfies both n > '+a+' and n < '+y+'?',x,'There is just one whole number between the bounds.');
 add('Check error','A student tries n = '+x+' in '+b+'n = '+p+'. How much too large is the left side?',b,'One extra group adds '+b+'.');break;
 case 'EE.6':
 add('Total','You own '+a+' cards and receive n more. Which expression counts all cards?',a+' + n','Combine the two amounts.',[a+'n',a+' − n','n − '+a]);
 add('Share','Share n apples among '+a+' friends equally. Which expression gives apples per friend?','n ÷ '+a,'Divide the total by the number of friends.',[a+' ÷ n',a+'n','n + '+a]);
 add('Fixed fee','A bike costs $'+a+' plus $2 per hour h. Which gives the total?',a+' + 2h','The fixed charge is paid once.',[a+'h + 2',y+'h',a+' + h']);
 add('Remaining','A spool holds '+a+' m. Cut n pieces of 2 m each. How many meters remain?',a+' − 2n','Subtract the combined cut lengths.',[a+' + 2n','2n − '+a,'2('+a+' − n)']);
 add('Whole counts','A shelf holds up to '+a+' books. Which value is impossible for its book count?',a-.5,'Books are counted in whole numbers.',[0,a-1,a]);break;
 case 'EE.7':
 add('Inverse addition','Solve n + '+a+' = '+(2*a+b)+'.',d,'Subtract '+a+' from both sides.');
 add('Inverse product','Solve '+b+'x = '+p+'.',a,'Divide both sides by '+b+'.');
 add('Decimal equation','Solve x + 0.75 = '+a+'.25.',a-.5,'Subtract 0.75 from each side.');
 add('Fraction equation','Solve (1/2)n = '+a+'.',2*a,'Multiply both sides by two.');
 add('Cost model','Equal tickets for '+b+' students cost $'+p+'. What is the cost per student in dollars?',a,'Divide the group price by the student count.');break;
 case 'EE.8':
 add('Greater than','Membership requires more than '+a+' points. Which rule works?','p > '+a,'Exactly '+a+' does not qualify.',['p < '+a,'p = '+a,'p ≥ '+a]);
 add('Less than','A bag must weigh less than '+a+' kg. Which is the largest allowed whole number of kilograms?',a-1,'The limit itself is excluded.',[a,x,y]);
 add('Number line','An open circle at '+a+' has shading to the left. Which rule matches?','x < '+a,'Open excludes the endpoint and left means smaller.',['x > '+a,'x ≤ '+a,'x = '+a]);
 add('Boundary','A ride requires height above '+(100+a)+' cm. Which height in cm qualifies?',101+a,'Choose a value strictly above the cutoff.',[100+a,99+a,98+a]);
 add('Counterexample','Someone says x > '+a+' has only whole-number solutions. Which x proves otherwise?',a+.5,'A fractional number above the limit is also a solution.',[a,x,a-.5]);break;
 case 'EE.9':
 add('Input','In y = '+a+'x, what value of y corresponds to x = '+b+'?',p,'Multiply the input by the rate.');
 add('Output','A machine makes '+a+' parts per minute. The operator chooses '+b+' minutes. Which quantity is the '+(i%2?'input':'output')+'? ',i%2?'The chosen '+b+' minutes':'The '+p+' parts produced','Time is chosen first. Multiply '+b+' minutes by '+a+' parts per minute to get '+p+' parts.',[i%2?'The '+p+' parts produced':'The chosen '+b+' minutes','The constant rate','Seconds per minute']);
 add('Rule','Which rule matches the table with output '+a+' at input 1?', 'y = '+a+'x','The output is always '+a+' times the input.',['y = x + '+a,'y = '+x+'x','y = x − '+a],table(['x','y'],[[1,a],[2,2*a],[3,3*a]]));
 add('Initial value','A tank starts with '+a+' L and gains '+b+' L per minute. How many liters after 3 minutes?',a+3*b,'Add three minutes of growth to the initial volume.');
 add('Change','If y = '+a+'x + 5 and x increases by '+b+', how much does y increase?',p,'The fixed 5 cancels when comparing the two outputs.');break;
 case 'G.1':
 add('Triangle','Find the area of a triangle with base '+2*a+' and perpendicular height '+b+'.',p,'Halve the product of the base and height.');
 add('Parallelogram','A parallelogram has base '+a+', slanted side '+(b+2)+' and height '+b+'. Find its area.',p,'Use perpendicular height, not the slanted side.');
 add('Cutout','Cut a 2 by 2 square from a '+a+' by '+x+' rectangle. Find the remaining area.',a*x-4,'Subtract the four square units removed.');
 add('Trapezoid','A trapezoid has parallel sides '+a+' and '+y+' and height '+b+'. Find its area.',x*b,'The average base length is '+x+'. Multiply by height.');
 add('Missing height','A triangle has area '+p+' and base '+2*b+'. Find its height.',a,'Double the area and divide by the base.');break;
 case 'G.2':
 add('Volume','Find the volume of a rectangular prism measuring '+a+' by 2 by 0.5.',a,'Multiply the three edges.');
 add('Base area','A box has base area '+a+' square units and height 1.5 units. Find the volume.',a*1.5,'Multiply base area by height.');
 add('Unit packing','How many half-inch cubes fill a box measuring '+a+' by 1 by 1 inches?',8*a,'Each cubic inch holds eight half-inch cubes.');
 add('Missing edge','A box has volume '+a+' cubic units and edges of 0.25 and 2 units. Find the third edge.',2*a,'Divide the volume by a base area of 0.5.');
 add('Layer count','How many layers of quarter-inch cubes reach a height of '+a+'.5 inches?',4*a+2,'Four layers fit in every inch.');break;
 case 'G.3':
 add('Side length','A rectangle has adjacent corners (−'+a+', 2) and (3, 2). Find this side length.',z,'The horizontal side crosses zero.');
 add('Fourth corner','Three corners of an axis-aligned rectangle are (0,0), ('+a+',0), (0,'+x+'). Find the fourth.','('+a+', '+x+')','Use the missing combination of coordinates.',['('+x+', '+a+')','(-'+a+', '+x+')','('+a+', -'+x+')']);
 add('Area','Opposite corners of an axis-aligned rectangle are (1,1) and ('+x+', '+(b+1)+'). Find its area.',p,'Subtract 1 from each upper coordinate and multiply.');
 add('Perimeter','A square has adjacent vertices (2, −'+a+') and (2, 1). Find its perimeter.',4*x,'Multiply the vertical side length by four.');
 add('Triangle','Find the area of the triangle with vertices (0,0), ('+2*a+',0), (0,'+b+').',p,'The axes give perpendicular legs. Halve their product.');break;
 case 'G.4':
 add('Cube net','A cube net has square faces of side '+a+'. Find the total area.',6*a*a,'Add six equal square areas.');
 add('Face pairs','A closed box measures '+a+' by 2 by 1. What is its surface area?',6*a+4,'Double the sum of the three different face areas.');
 add('Open top','An open cube-shaped container has edge '+a+'. What is the area of its five exterior faces?',5*a*a,'The missing top leaves five squares.');
 add('Lateral wrap','Wrap only the four sides of a prism with square base of side '+a+' and height '+b+'. What area is covered?',4*p,'The four side rectangles each have area '+p+'.');
 add('Pyramid net','A net has a square of side '+2*a+' and four triangles each of base '+2*a+' and height '+(a+1)+'. Find its area.',4*a*a+4*a*x,'Add four times the triangle area to the base square.');break;
 case 'SP.1':{
 const v=scenarios[i],group=['classmates','teammates','neighbors','club members'][i%4];
 const across='A survey compares '+v+' among '+a+' '+group+' yesterday. ';
 const days='One student tracks '+v+' for '+a+' days. ';
 const several=i%2===0;
 const h=several?across:days;
 const statistical=['How did results differ across the group?','How did the daily results vary?','How spread out were the group’s answers?','What was the typical amount across days?'][i%4];
 add('Variation',h+'Which question expects variability in the data?',statistical,'Look for a question that needs a collection of measurements, not a single fact.',['How many letters are in the survey title?','When did the survey start?','What was the first recorded value?']);
 add('Observation',h+'What should one row in the original data table describe?',several?'One person’s result':'One day’s result',several?'Use one row per person so individual amounts can be compared.':'Each day can have a different value. Record a row for each day.',[several?'One month’s total':'A different person each time','Only the highest result','The entire total repeated']);
 add('Population',h+'How many observations should you have with one result per '+(several?'person':'day')+'?',a,'Count the '+(several?'people':'days')+' being compared. Each contributes one observation.',[1,x,2*a]);
 const unit=['yesterday','Monday','last week','last month'][i%4];
 add('Comparability','A class compares '+v+' for '+unit+'. One person submits a yearly total. What information do you need instead?','Their value for '+unit,'Use the same time interval for all classmates. A yearly total cannot recover the amount for '+unit+'.',['A yearly average','The largest number reported','The total divided by 12']);
 const zeros=i%5+1,blanks=i%3+1;
 add('Missing observations','A survey on '+v+' has '+(a+10)+' forms. '+zeros+' report zero and '+blanks+' are blank. All others have positive numbers. How many usable values are there?',a+10-blanks,'Only subtract the '+blanks+' blanks. A zero is a valid measurement.',[a+10,a+10-blanks-zeros,a+10+zeros]);break}
 case 'SP.2':
 add('Peak','Which value occurs most often in '+[a,x,x,y,z].join(', ')+'?',x,'Only '+x+' occurs twice.');
 add('Spread','What is the range of '+[a,y,z,a+10+b].join(', ')+'?',10+b,'Subtract the minimum from the maximum.');
 add('Gap','Which value lies in the gap between the clusters '+[a,x,y].join(', ')+' and '+[a+10,a+11,a+12].join(', ')+'?',a+6,'Choose a value above the low cluster and below the high one.',[a,x,a+11]);
 add('Shape','Which side has the longer tail in '+(i%2?[a,x,x,x,y,a+15]:[a,a+13,a+14,a+14,a+14,a+15]).join(', ')+'?',i%2?'Right':'Left','Look for the isolated observation farthest from the cluster.',['Left','Right','Both equally','There is no spread']);
 add('Shift','Each score in '+[a,x,a+2*b].join(', ')+' increases by '+b+'. What is the new range?',2*b,'Equal shifts preserve differences.',[0,b,3*b]);break;
 case 'SP.3':
 add('Mean','What is the mean of '+[a,x,y].join(', ')+'?',x,'Three consecutive values balance at the middle.');
 add('Median','Find the median of '+[a+20,x,a,z,y].join(', ')+'.',y,'Order the five numbers. The third is the median.');
 add('Variability','The values '+[a,a,a+2*b,a+2*b].join(', ')+' have mean '+d+'. What is the mean absolute deviation?',b,'Every observation is '+b+' units from the mean.',[0,2*b,4*b]);
 add('Absolute deviations','Find the mean absolute deviation for '+[a,a+3*b,a+6*b].join(', ')+'.',2*b,'The three absolute deviations total '+6*b+'. Divide by three.',[0,3*b,6*b]);
 add('Compare measures','In '+[a,x,y,z,a+40].join(', ')+', which measure of center '+(i%2?'is pulled upward by the largest value':'would stay fixed if the maximum doubled')+'?',i%2?'Mean':'Median','The median stays at '+y+' because the middle rank is unchanged. The mean uses every value, including the outlier.',[i%2?'Median':'Mean','Range','Maximum']);break;
 case 'SP.4':{
 const plot={kind:'distribution',mode:'dot',values:[a,x,x,y,y,y,z]};
 add('Dot count','One dot per observation. How many dots belong above '+x+' for '+[a,...Array(b).fill(x),y,z].join(', ')+'?',b,'Count the occurrences of '+x+'.',[1,b+1,b+3]);
 add('Plot peak','Which value has the tallest stack on the dot plot starting at '+a+'?',y,'Three dots share that value.',[a,x,z],plot);
 add('Histogram bins','How many of '+Array.from({length:b+2},(_,k)=>a+k).join(', ')+' fall in the interval from '+x+' inclusive to '+(d+1)+' exclusive?',b,'Start with '+x+' and stop before '+(d+1)+'.',[1,b+1,b+2]);
 add('Box plot','A box plot has Q1 = '+a+', median = '+y+', Q3 = '+(z+b)+'. How wide is the box?',3+b,'The width is Q3 minus Q1.');
 add('Cumulative count','The lowest value is '+a+'. How many observations on the dot plot are at most '+[a,x,y,z][i%4]+'?', [1,3,6,7][i%4],'Count all dots on or to the left of the specified value.',[1,3,6,7],plot);break}
 case 'SP.5':
 add('Sample size','Reading minutes are listed by frequency with '+a+' students in the first group. How many students responded?',d,'Add the frequencies, not the minutes.',[a,5*a+10*b,d+1],table(['Minutes','Students'],[[5,a],[10,b]]));
 add('Mean in context','A player scores '+[a,x,y].join(', ')+' in three games. What is the average score per game?',x,'Divide the combined score by three.');
 add('Units','A survey records '+[a,x,z].join(', ')+' '+['minutes','hours','seconds','days'][i%4]+' of travel. What unit describes the range?',['Minutes','Hours','Seconds','Days'][i%4],'The difference retains the original unit.',['Minutes','Hours','Seconds','Days']);
 add('Missing value','Four quizzes have mean '+x+'. Three scores are '+[a,a,y].join(', ')+'. Find the fourth.',y,'Subtract the known scores from four times the mean.');
 add('Outlier effect','Delivery times are '+[a,x,y].join(', ')+' minutes. A fourth delivery takes '+(x+4*b)+' minutes. By how many minutes does the mean rise?',b,'The extra '+4*b+' above the old mean is shared by four observations.',[0,2*b,4*b]);break;
 }
 if(j!==5)throw Error(code);
 }
 cache.set(code,out);return out
}
return {bank}
})();
