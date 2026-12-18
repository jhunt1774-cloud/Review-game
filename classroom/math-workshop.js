// Original questions. The three rows for each skill target recall, use, then reasoning.
(()=>{
const bar=(parts,filled)=>({kind:'fraction-strip',parts,filled});
const line=(parts,at)=>({kind:'fraction-line',parts,at});
const angle=degrees=>({kind:'protractor',degrees});
const table=(headers,rows)=>({kind:'table',headers,rows});
const plot=values=>({kind:'distribution',mode:'dot',values});
const task=(text,choices,explanation,mathModel)=>({text,choices,explanation,mathModel});
function set(code,label,...rows){
 const record=OhioStandardsData.standards.find(r=>r.code===code&&r.source==='oh-math2017');
 if(!record||rows.length!==3)throw Error('Invalid math group '+code);
 record.practiceLabel=label;record.contentStatus='Partial practice';
 rows.forEach(({text,choices,explanation,mathModel},i)=>{
  const answers=choices.split('|');
  if(new Set(answers).size!==4||answers.length!==4)throw Error('Check choices for '+code);
  const correct=(code.charCodeAt(code.length-1)+i*3+code.length)%4;
  answers.splice(correct,0,answers.shift());
  OhioContent.starters.push({source:record.source,grade:record.grade,code,subject:'Math',text,answers,correct,explanation,mathModel,depth:i,mathFormat:'practice-'+code+'-'+i})
 })
}
set('4.OA.2','Multiplicative comparisons',
 task('A trail is 4 times as long as a 6 km trail. How long is it?','24 km|10 km|2 km|18 km','Four equal lengths of 6 km make 24 km.'),
 task('A 35 cm branch is 5 times as long as a twig. How long is the twig?','7 cm|30 cm|40 cm|175 cm','The shorter length is 35 divided by 5.'),
 task('A hall holds 48 people and a cabin holds 8. Which comparison uses multiplication correctly?','The hall holds 6 times as many.|The hall holds 40 times as many.|The cabin holds 6 times as many.|The hall holds 6 more.','Divide 48 by 8 for the factor. Subtraction gives a difference of 40.'));
set('4.OA.3','Multistep whole-number problems',
 task('A shop packs 6 trays of 8 rolls and sells 13 rolls. How many remain?','35|48|61|1','Multiply 6 by 8, then subtract 13.'),
 task('Three classes of 22 and four adults need vans with 8 seats each. How many vans are needed?','9|8|10|7','70 people fill 8 vans with 6 people left, so send one more.'),
 task('A team needs 84 flags. It has 17 and buys six packs of 11. What should it do?','Get 1 more flag.|Return 1 flag.|Get 7 more flags.|Nothing, it has exactly 84.','17 + 66 = 83. Compare this with the target.'));
set('4.OA.4','Factors and multiples',
 task('Which pair consists of factors whose product is 42?','6 and 7|4 and 8|5 and 9|6 and 8','6 × 7 = 42.'),
 task('Which number under 50 is a multiple of both 6 and 8?','24|18|32|42','24 equals 4 groups of 6 and 3 groups of 8.'),
 task('Which number has exactly three different positive factors?','25|15|23|16','The factors of 25 are 1, 5 and 25. Count 5 only once.'));
set('4.OA.5','Number patterns',
 task('Start at 4 and add 7 each time. What comes after 4, 11, 18?','25|24|29|32','Add 7 to the last term.'),
 task('A shape grows as shown. If each step adds the same number of tiles, how many are in step 5?','17|14|15|20','Add 3 twice after step 3.',table(['Step','Tiles'],[[1,5],[2,8],[3,11]])),
 task('A pattern starts at 3 and adds 6 repeatedly. Which statement is always true?','Every term is odd.|It alternates odd and even.|Every term is even.|Every term is a multiple of 6.','Adding an even number preserves an odd starting value.'));
set('4.NBT.1','Place value relationships',
 task('In 44, how many times as much is the left 4 worth as the right 4?','10|4|40|100','40 is ten times 4.'),
 task('A digit is worth 700. What is it worth one place farther left?','7,000|70|710|70,000','One place left multiplies its value by ten.'),
 task('A student says the two 6s in 6,060 have values ten times apart. What is the actual factor?','100|10|1,000|1','The values are 6,000 and 60. There are two place shifts.'));
set('4.NBT.2','Read and compare whole numbers',
 task('Which number is sixty thousand forty-two?','60,042|60,420|6,042|64,002','Use zeros in the thousands and hundreds places.'),
 task('Which number equals 400,000 + 8,000 + 30 + 1?','408,031|480,031|408,301|408,310','The hundreds place is zero.'),
 task('Which is the smallest number greater than 305,490 among these choices?','305,509|305,409|305,590|350,049','305,409 is too small. The smallest remaining hundreds and tens give 305,509.'));
set('4.NBT.3','Round whole numbers',
 task('Round 7,648 to the nearest hundred.','7,600|7,650|7,700|8,000','The tens digit is 4, so round down.'),
 task('A forest covers 48,501 acres. To the nearest thousand, how many acres is that?','49,000|48,000|48,500|50,000','The last three digits exceed 500.'),
 task('What is the smallest whole number that rounds to 3,700 to the nearest hundred?','3,650|3,649|3,699|3,750','3,650 is halfway between 3,600 and 3,700. Halfway rounds up.'));
set('4.NF.4','Multiply a fraction by a whole number',
 task('Which fraction equals 3 × 1/8?','3/8|1/24|3/24|4/8','Three copies of one eighth make three eighths.',bar(8,3)),
 task('Four campers each use 2/5 meter of cord. How much cord is used?','8/5 m|6/5 m|8/20 m|2/20 m','Four copies of two fifths make eight fifths.'),
 task('A bottle holds 2 liters. Can it hold five portions of 3/8 liter?','Yes, with 1/8 L left.|Yes, with 3/8 L left.|No, it overflows by 1/8 L.|It fits exactly.','15/8 liter is one eighth less than 16/8 liters.'));
set('4.NF.5','Tenths and hundredths',
 task('The strip shows tenths. How many hundredths are shaded?','60|6|16|40','Six tenths equals sixty hundredths.',bar(10,6)),
 task('What is 3/10 + 17/100?','47/100|20/110|20/100|34/100','Write 3/10 as 30/100 before adding.'),
 task('What must be added to 7/10 to make 93/100?','23/100|86/100|16/100|3/10','Subtract 70 hundredths from 93 hundredths.'));
set('4.NF.6','Decimals on a number line',
 task('Which decimal names the marked point?','0.7|0.07|0.3|7.0','Count seven of the ten equal intervals from zero.',line(10,7)),
 task('A ribbon is 9/100 meter long. How is this written as a decimal?','0.09 m|0.9 m|9.0 m|0.19 m','The nine belongs in the hundredths place.'),
 task('Which point is exactly three hundredths to the right of 4/10?','0.43|0.34|0.07|0.70','Start at 0.40 and add 0.03.'));
set('4.NF.7','Compare decimals',
 task('Which comparison is true?','0.6 > 0.56|0.6 < 0.56|0.6 = 0.56|0.06 > 0.56','Compare 60 hundredths with 56 hundredths.'),
 task('Which runner ran farthest?','Mina|Ari|Jay|Luz','0.8 equals 0.80, the greatest distance.',table(['Runner','Kilometers'],[['Ari','0.76'],['Mina','0.8'],['Jay','0.68'],['Luz','0.79']])),
 task('Why is 0.5 equal to 0.50?','Five tenths equals fifty hundredths.|A zero anywhere never matters.|Five is greater than fifty.|Both numbers equal five hundredths.','Each tenth contains ten hundredths.'));
set('4.MD.2','Time, money and measurement',
 task('How long is it from 2:45 pm to 3:20 pm?','35 minutes|25 minutes|75 minutes|45 minutes','Count 15 minutes to 3 pm and another 20.'),
 task('You pay $10 for two notebooks at $3.25 each. What change do you get?','$3.50|$6.50|$6.75|$4.50','Two cost $6.50. Subtract that from $10.'),
 task('A 2 m cord is cut into three 45 cm lengths. How many centimeters remain?','65|155|135|55','Convert to 200 cm and subtract 135 cm.'));
set('4.MD.3','Area and perimeter',
 task('Find the area of a 9 cm by 4 cm rectangle.','36 cm²|26 cm²|13 cm²|18 cm²','Area is length times width.'),
 task('A 7 m by 5 m garden needs a fence with a 2 m opening. How much fencing is needed?','22 m|24 m|33 m|10 m','Subtract the opening from twice the sum of the sides.'),
 task('Which rectangle has the same perimeter as a 6 by 4 rectangle but a smaller area?','8 by 2|5 by 5|7 by 4|4 by 4','The perimeter must be 20. Eight by two has area 16, less than 24.'));
set('4.MD.4','Interpret plots',
 task('How many measurements are shown by dots?','6|4|3|5','Each dot represents one observation.',plot([1,1,2,3,3,4])),
 task('Which length in inches occurs most often?','2|1|3|4','The tallest stack is above 2.',plot([1,2,2,2,3,4,4])),
 task('Each dot represents a ribbon length in feet. How much longer is the longest than the shortest?','2½ ft|3 ft|2 ft|3½ ft','Subtract 0.5 from 3.',plot([0.5,1,1,1.5,2,3])));
set('4.MD.5','Angles as turns',
 task('How many degrees are in a quarter turn?','90°|45°|180°|360°','Divide 360 by four.'),
 task('A compass needle turns halfway around, then another quarter turn in the same direction. How far has it turned?','270°|180°|90°|360°','Add 180 and 90 degrees.'),
 task('Six equal angles meet at a point and fill one complete turn. What is each angle?','60°|6°|30°|90°','Divide 360 degrees into six equal parts.'));
set('4.MD.6','Read a protractor',
 task('Read the angle from the right-hand zero mark.','40°|140°|50°|90°','Count four 10-degree steps from the right.',angle(40)),
 task('How wide is this open gate? Use the horizontal ray pointing right as the start.','120°|60°|110°|130°','The opening passes 90 by three 10-degree intervals.',angle(120)),
 task('A classmate reads 30°. Which measure matches the highlighted opening?','150°|30°|60°|180°','Start on the right. The angle is 30 degrees short of a straight angle.',angle(150)));
set('4.G.1','Lines, rays and angles',
 task('Which figure has one endpoint and extends forever in one direction?','Ray|Line|Line segment|Point','A ray starts at one point and continues in one direction.'),
 task('Two paths meet at a right angle. What kind of lines do they follow?','Perpendicular|Parallel|Identical|Curved','Perpendicular lines intersect at 90 degrees.'),
 task('Which part of a rectangle gives an example of parallel line segments?','Opposite sides|Adjacent sides|Its two diagonals|A side and a diagonal','Opposite sides lie on lines that never meet.'));
set('4.G.2','Classify plane figures',
 task('Which triangle has a 90° angle?','Right|Acute|Obtuse|Equilateral','A right triangle has one right angle.'),
 task('Which figure always has two pairs of parallel sides and four right angles?','Rectangle|Triangle|Pentagon|Hexagon','Both pairs of opposite sides of a rectangle are parallel.'),
 task('A quadrilateral has exactly one pair of parallel sides. Which statement must be true?','It cannot be a rectangle.|It must be a square.|It has no parallel sides.|It must have four right angles.','Every rectangle has two pairs of parallel sides.'));
set('5.OA.3','Compare two patterns',
 task('Both patterns start at 0. A adds 3 each step. B adds 6. Which pair comes after three steps?','(9, 18)|(6, 12)|(3, 6)|(9, 12)','Three steps give three copies of each increment.'),
 task('What rule connects each pair in the table?','B is three times A.|B is always 4 more.|A is three times B.|B is twice A.','Divide each B value by its matching A value.',table(['A','B'],[[2,6],[4,12],[6,18]])),
 task('Pattern A starts at 1 and adds 2. B starts at 2 and adds 4. Which pair cannot occur at the same step?','(7, 12)|(3, 6)|(5, 10)|(9, 18)','B always doubles A. With A equal to 7, B must be 14.'));
set('5.NBT.1','Decimal place relationships',
 task('How does the first 5 in 0.55 compare in value with the second?','10 times as much|5 times as much|One tenth as much|Equal','Five tenths equals fifty hundredths.'),
 task('A sensor reading drops from 0.8 to 0.08. What fraction of its former value remains?','1/10|1/100|8/10|1/2','Moving one place right divides the value by ten.'),
 task('How many times as much is the 3 in 3.2 worth as the 3 in 0.032?','100|10|1,000|3','Compare 3 ones with 3 hundredths.'));
set('5.NBT.2','Powers of ten',
 task('Find 4.72 × 10².','472|47.2|4,720|0.0472','Ten squared is 100. Each digit moves two places left.'),
 task('A package has 1,000 identical parts totaling 325 grams. How many grams is one part?','0.325|3.25|32.5|325,000','Divide by ten three times.'),
 task('Find the missing exponent in 0.043 × 10^n = 43.','3|2|4|1','Three place shifts take 0.043 to 43.'));
set('5.NBT.3','Decimals to thousandths',
 task('Write seven thousandths as a decimal.','0.007|0.07|0.7|7.000','Two zeros after the decimal point precede the seven.'),
 task('Which is the least mass?','0.398 kg|0.4 kg|0.409 kg|0.403 kg','Compare 398, 400, 409 and 403 thousandths.'),
 task('Which value is strictly between 6.08 and 6.09?','6.085|6.008|6.090|6.8','Write the endpoints as 6.080 and 6.090.'));
set('5.NBT.4','Round decimals',
 task('Round 3.684 to the nearest hundredth.','3.68|3.69|3.7|3.60','The thousandths digit is 4, so the hundredths digit stays.'),
 task('A jump measures 2.958 m. Round it to the nearest tenth.','3.0 m|2.9 m|2.96 m|2.8 m','The hundredths digit is 5. Rounding up carries into the ones.'),
 task('Which value rounds to 4.7 to the nearest tenth and 4.65 to the nearest hundredth?','4.652|4.648|4.659|4.701','4.652 has a 5 in the hundredths place and a 2 in the thousandths place.'));
set('5.NBT.5','Multi-digit multiplication',
 task('Calculate 34 × 26.','884|304|824|680','Add 34 × 20 and 34 × 6.'),
 task('A theater sells 126 tickets at $24 each. What is the revenue?','$3,024|$2,520|$756|$3,124','Add 2,520 and 504.'),
 task('A student calculates 42 × 31 as 42 × 3 + 42. Which partial product should replace 42 × 3?','1,260|126|420|1,302','The 3 is in the tens place. Multiply 42 by 30.'));
set('5.NBT.6','Divide by two-digit numbers',
 task('What is 864 ÷ 24?','36|34|46|32','24 × 30 is 720 and 24 × 6 is 144.'),
 task('A warehouse packs 1,575 cans into crates of 35. How many crates are filled?','45|40|55|35','35 × 40 leaves 175 cans. Five more crates hold them.'),
 task('A student says 2,432 ÷ 32 equals 74. Which correction is right?','Increase by 2.|Decrease by 2.|Increase by 1.|No correction.','32 × 74 is 2,368. The missing 64 equals two groups of 32.'));
set('5.NF.3','Fractions as division',
 task('Which fraction means 7 divided by 4?','7/4|4/7|7/3|3/4','The dividend is the numerator.'),
 task('Three equal pizzas are shared equally by eight people. How much pizza does each person get?','3/8|8/3|1/8|3/5','Each person receives one eighth of each of three pizzas.'),
 task('Eleven liters of juice fill four identical jugs equally. How much more than 2 liters is in each?','3/4 L|1/4 L|3 L|2¾ L','Two liters per jug uses eight. Share the remaining three among four.'));
set('5.NF.5','Fraction scaling',
 task('How does 3/4 × 20 compare with 20?','Smaller|Larger|Equal|Cannot tell','Three fourths is less than one.'),
 task('A map is enlarged by a factor of 7/5. What happens to a road length on the map?','It increases.|It decreases.|It stays the same.|It becomes seven times as long.','Seven fifths exceeds one but is less than two.'),
 task('For positive n, which product is larger than n but less than twice n?','9/8 × n|8/9 × n|6/3 × n|3/3 × n','Only 9/8 lies strictly between 1 and 2.'));
set('5.NF.6','Fraction multiplication in context',
 task('One batch uses 2/3 cup of oats. How much does half a batch need?','1/3 cup|1/6 cup|2/5 cup|4/3 cup','Half of two thirds is one third.'),
 task('A trail is 2½ miles long. How far is 3/5 of the trail?','1½ miles|2 miles|1 mile|2¼ miles','Multiply 5/2 by 3/5 to obtain 3/2.'),
 task('A garden uses 3/4 of a field. Beans occupy 2/3 of the garden. What fraction of the whole field is garden space without beans?','1/4|1/2|1/3|1/12','One third of the garden remains. Multiply 1/3 by 3/4.'));
set('5.NF.7','Divide with unit fractions',
 task('How many one-fourth portions fit into 3 wholes?','12|7|3/4|4/3','Each whole contains four quarters.'),
 task('Half a liter of milk is shared equally among 5 cups. How much is in each cup?','1/10 L|5/2 L|1/7 L|2/5 L','Split one half into five equal parts.'),
 task('A chef packs 4 liters into 1/3-liter jars, then gives away 5 full jars. How many full jars remain?','7|12|3|9','There are 12 one-third portions in four liters. Subtract five.'));
set('5.MD.1','Customary units',
 task('Convert 3 pounds to ounces.','48|36|16|64','Each pound is 16 ounces.'),
 task('A board is 4 feet 7 inches long. How many inches is that?','55|47|52|43','Four feet gives 48 inches. Add seven.'),
 task('Two gallons of juice are poured into 3-cup pitchers. How many pitchers can be completely filled?','10|11|8|12','Two gallons is 32 cups. Ten full pitchers leave two cups.'));
set('5.MD.2','Interpret fractional data',
 task('How many ribbon lengths are greater than 1 foot?','3|5|2|4','Count the dots strictly to the right of 1.',plot([0.5,1,1,1.5,1.5,2])),
 task('The table gives weights in kilograms. How much heavier is the heaviest parcel than the lightest?','1¼ kg|1½ kg|2 kg|3/4 kg','Subtract three quarters from two.',table(['Parcel','kg'],[['A','3/4'],['B','1½'],['C','2']])),
 task('Each dot shows liters in one bottle. If the liquid is shared equally, how many liters are in each bottle?','1|1½|2|4','The total is 4 liters in 4 bottles.',plot([0.5,0.5,1,2])));
set('5.MD.3','Understand volume',
 task('Which unit measures volume?','Cubic centimeter|Square centimeter|Centimeter|Degree','Volume counts equal-sized cubes filling space.'),
 task('A box is completely filled with 18 one-inch cubes with no gaps. What is its volume?','18 cubic inches|18 square inches|6 cubic inches|54 cubic inches','Each unit cube contributes one cubic inch.'),
 task('Why can a box filled with 20 large cubes have more volume than one filled with 30 small cubes?','The units have different sizes.|Fewer cubes always mean more volume.|The count measures surface area.|A cube has no volume.','Compare volumes using the same unit cube.'));
set('5.MD.4','Count unit cubes',
 task('A layer has 4 rows of 3 unit cubes. How many cubes are in the layer?','12|7|14|24','Multiply rows by cubes per row.'),
 task('A stack has three complete layers as shown. What is its volume in cubic units?','30|10|13|20','Add the cube counts across all three layers.',table(['Layer','Cubes'],[['Top',10],['Middle',10],['Bottom',10]])),
 task('A solid has a 5 by 4 base of unit cubes and two full layers. Three cubes are removed from the top. How many remain?','37|17|40|34','Each layer contains 20 cubes. Remove three from 40.'));
set('5.G.2','Real-world coordinates',
 task('A campsite is marked on the grid. What is its ordered pair?','(4, 3)|(3, 4)|(0, 4)|(4, 0)','Read the horizontal position first.',{kind:'coordinates',points:[[4,3]]}),
 task('A hiker moves from (2, 3) to (7, 3). Each grid unit is 2 km. How far did the hiker travel in a straight line?','10 km|5 km|14 km|4 km','The horizontal change is five units. Multiply by two.'),
 task('From (1, 2), walk 3 blocks east and 4 north. Which point is one more block west? East increases x and north increases y.','(3, 6)|(4, 6)|(5, 6)|(3, 5)','The net change is two east and four north.'));
set('5.G.3','Classify triangles',
 task('A triangle has sides of 4, 5 and 6 cm. What type is it by side length?','Scalene|Equilateral|Isosceles|Square','All three lengths are different.'),
 task('A triangle has angles 40°, 40° and 100°. Which description fits?','Obtuse and isosceles|Acute and scalene|Right and isosceles|Equilateral','The 100° angle is obtuse and two equal angles give two equal sides.'),
 task('Can a triangle have two right angles?','No, no degrees would remain for the third angle.|Yes, if two sides are equal.|Yes, if it is very large.|No, every triangle has three equal angles.','Two right angles already total 180 degrees.'));
set('5.G.4','Classify quadrilaterals',
 task('Which figure must have four equal sides and four right angles?','Square|Any rectangle|Any rhombus|Any parallelogram','A square has both defining properties.'),
 task('A quadrilateral has two pairs of parallel sides and four right angles. Its adjacent sides are 4 and 7 cm. Which best describes it?','A rectangle that is not a square|A square|A rhombus|A triangle','Right angles make a rectangle. Unequal side lengths rule out a square.'),
 task('Which observation disproves the claim that every rectangle is a square?','A 3 by 5 rectangle has four right angles but unequal adjacent sides.|Squares have four corners.|A square is a rectangle.|All rectangles have opposite sides parallel.','One rectangle without four equal sides is enough to disprove the claim.'));
})();
