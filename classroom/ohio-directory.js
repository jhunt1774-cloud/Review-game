// Ohio directory checked 2026-12-17. Links are separate from local practice coverage.
(()=>{
const D=window.OhioStandardsData;
D.directory={
  "English language arts": "https://education.ohio.gov/Topics/Learning-in-Ohio/English-Language-Art/English-Language-Arts-Standards",
  "Fine arts": "https://education.ohio.gov/Topics/Learning-in-Ohio/Fine-Arts/Fine-Arts-Standards",
  "Math": "https://education.ohio.gov/Topics/Learning-in-Ohio/Ohio-s-Learning-Standards-in-Mathematics/Ohio-s-Learning-Standards-in-Mathematics",
  "Physical education": "https://education.ohio.gov/Topics/Learning-in-Ohio/Physical-and-Health-Education",
  "Science": "https://education.ohio.gov/Topics/Learning-in-Ohio/Science/Ohios-Learning-Standards-and-MC",
  "Social studies": "https://education.ohio.gov/Topics/Learning-in-Ohio/Social-Studies/Ohio-s-Learning-Standards-for-Social-Studies",
  "Technology": "https://education.ohio.gov/Topics/Learning-in-Ohio/Technology/Ohios-Learning-Standards-for-Technology",
  "Computer Science": "https://education.ohio.gov/Topics/Learning-in-Ohio/Computer-Science/Ohio-s-Learning-Standards-in-Computer-Science",
  "Social and emotional learning": "https://education.ohio.gov/Topics/Learning-in-Ohio/Social-and-Emotional-Learning",
  "All Ohio standards": "https://education.ohio.gov/Topics/Learning-in-Ohio/OLS-Graphic-Sections/Learning-Standards",
  "Health education": "https://education.ohio.gov/Topics/Learning-in-Ohio/Physical-and-Health-Education",
  "World languages and cultures": "https://education.ohio.gov/Topics/Learning-in-Ohio/World-Languages-and-Cultures",
  "English language proficiency": "https://education.ohio.gov/Topics/Student-Supports/English-Learners/English-Learner-Programs/Ohio-English-Language-Proficiency-ELP-Standards",
  "Extended standards": "https://education.ohio.gov/Topics/Special-Education/Educating-Students-with-Disabilities/Students-With-Disabilities-1",
  "Financial literacy": "https://education.ohio.gov/Topics/Learning-in-Ohio/Financial-Literacy/Financial-Literacy-Standards",

};
const source='oh-math2017';
function practice(grade,code,page,label,items){
 const current=D.standards.find(r=>r.source===source&&r.code===code);
 if(current){current.practiceLabel=label;current.contentStatus='Partial practice'}
 else D.standards.push({id:source+':'+code,code,grade,subject:'Math',source,page,label,contentStatus:'Partial practice'});
 for(const [text,right,wrong,explanation] of items){
  OhioContent.starters.push({source,subject:'Math',grade,code,text,answers:[right,...wrong],correct:0,explanation})
 }
}
practice(4,'4.OA.1',29,'Multiplication as comparison',[
 ['Which story matches 6 × 4 = 24?','A 24 m trail is 6 times as long as a 4 m trail.',['A trail is 6 m longer than a 4 m trail.','A 24 m trail is 4 m longer than a 6 m trail.','A 6 m trail is 4 times as long as a 24 m trail.'],'Six lengths of 4 meters make 24 meters.'],
 ['A pine is 5 times as tall as a 3 m sapling. Which equation shows the comparison?','5 × 3 = 15',['5 + 3 = 8','5 − 3 = 2','15 × 3 = 45'],'Five times as tall means five equal groups of 3 meters.']
]);
practice(4,'4.NF.2',30,'Compare fractions of the same whole',[
 ['Two equal jars are 3/8 full and 2/3 full. Which comparison is true?','3/8 < 2/3',['3/8 > 2/3','3/8 = 2/3','It is impossible to compare these fractions.'],'Three eighths is less than half. Two thirds is more than half.'],
 ['A scout says 4/5 is less than 3/4 because fifths are smaller. Which evidence corrects this?','4/5 is 16/20 and 3/4 is 15/20.',['4/5 is 14/20 and 3/4 is 15/20.','A larger denominator always makes a larger fraction.','Both fractions equal 15/20.'],'Compare equal-size twentieths. Sixteen twentieths is greater than fifteen twentieths.']
]);
practice(5,'5.OA.2',35,'Write and interpret expressions',[
 ['Choose the expression for adding 8 and 5, then doubling the result.','2 × (8 + 5)',['2 × 8 + 5','8 + 5 × 2','(8 + 5) ÷ 2'],'The parentheses keep the sum together before doubling it.'],
 ['Without calculating the total, how does 3 × (47 + 19) compare with 47 + 19?','It is three times as large.',['It is three larger.','It is one third as large.','Only 47 has been tripled.'],'The factor of 3 multiplies the entire sum.']
]);
practice(5,'5.NF.2',36,'Solve fraction word problems',[
 ['A hike covers 1/2 mile before lunch and 1/3 mile after lunch. How far is the hike?','5/6 mile',['2/5 mile','1/6 mile','2/6 mile'],'One half is three sixths and one third is two sixths. Add the sixths.'],
 ['A jug holds 3/4 liter of water. A camper pours out 1/3 liter. How much remains?','5/12 liter',['1/2 liter','2/12 liter','7/12 liter'],'Subtract four twelfths from nine twelfths.']
]);
practice('HS','A.REI.3',70,'Linear equations and inequalities',[
 ['Solve 5x − 7 = 18.','x = 5',['x = 11','x = 2.2','x = 25'],'Add 7 to get 5x = 25. Divide both sides by 5.'],
 ['Which inequality has exactly the solutions of −3x + 4 > 16?','x < −4',['x > −4','x < 4','x > 4'],'Subtract 4, then divide by −3. Dividing by a negative reverses the inequality.'],
 ['The equation 2(x + 6) = 2x + 12 holds for which real values of x?','Every real number',['Only 0','Only 6','No real numbers'],'Distributing gives identical expressions on both sides.']
]);
practice('HS','F.IF.2',73,'Evaluate and interpret functions',[
 ['If f(x) = x² − 2x, what is f(−3)?','15',['3','−3','−15'],'Substitute −3. Its square is 9 and subtracting 2 times −3 adds 6.'],
 ['C(d) is the cost in dollars of traveling d miles. What does C(12) = 19 mean?','12 miles cost $19',['19 miles cost $12','Each mile costs $19','The starting fee is $12'],'The input is miles and the output is dollars.'],
 ['A function has values g(1) = 4, g(2) = 7 and g(3) = 5. Find g(2) − g(3).','2',['−1','−2','12'],'Read the outputs first. Subtract 5 from 7.']
]);
practice('HS','A.CED.1',69,'Model constraints with one variable',[
 ['A climbing gym charges $12 plus $4 per hour. Which equation finds the hours h that cost $32?','12 + 4h = 32',['12h + 4 = 32','16h = 32','12 + h = 4 × 32'],'Add the flat fee to the hourly rate times the number of hours.'],
 ['A club has $90. It spends $18 on supplies and buys tickets at $6 each. Which inequality gives all affordable ticket counts t?','18 + 6t ≤ 90',['18 + 6t ≥ 90','6 + 18t ≤ 90','18 + 6t < 90'],'The club can spend exactly $90 or less.']
]);
practice('HS','G.SRT.8',81,'Right triangles',[
 ['A 13-foot ladder reaches 12 feet up a vertical wall. How far is its base from the wall on level ground?','5 ft',['1 ft','25 ft','√313 ft'],'The base is the square root of 13² − 12², which is 5.'],
 ['From a point 30 m from the base of a tower on level ground, the angle of elevation to the top is 40°. Which expression gives the height in meters?','30 tan(40°)',['30 sin(40°)','30 cos(40°)','30 ÷ tan(40°)'],'The tangent equals opposite over adjacent, or height divided by 30.']
]);
practice('HS','G.GMD.3',83,'Volume of solids',[
 ['A cone and cylinder have the same base and height. The cylinder holds 54 liters. How much does the cone hold?','18 L',['27 L','54 L','162 L'],'The cone has one third of the cylinder volume.'],
 ['A cylinder has diameter 8 cm and height 5 cm. What is its volume?','80π cm³',['320π cm³','40π cm³','20π cm³'],'The radius is 4 cm. Multiply π by 4² and by 5.']
]);
practice('HS','F.LE.1',75,'Linear and exponential change',[
 ['Which balance grows exponentially?','A balance that increases 3% each month',['A balance that increases $3 each month','A balance that increases $6 every two months in equal monthly steps','A balance of $100 that never changes'],'A fixed percentage of the current balance produces a constant growth factor.'],
 ['A sequence follows a linear or exponential rule. Its first four values are 81, 27, 9, 3. Which feature identifies the rule?','Successive values have ratio 1/3',['Successive values differ by 3','Successive values differ by 1/3','Each term is the square root of the previous term'],'Multiplying each term by one third gives the next.']
]);
practice('HS','S.ID.9',86,'Correlation and causation',[
 ['Ice cream sales and sunburn reports both rise in summer. Which factor could explain both trends?','More hot, sunny days',['Ice cream causes sunburn','Sunburn causes all ice cream purchases','A correlation proves one causes the other'],'A third variable can affect both measurements.'],
 ['Students who chose tutoring scored higher. Which study would better test whether tutoring caused the difference?','Randomly assign volunteers to tutoring or a comparison group',['Survey only students with high scores','Compare two more self-selected groups','Collect more scores only from tutored students'],'Random assignment helps balance other influences between groups.']
]);
})();
