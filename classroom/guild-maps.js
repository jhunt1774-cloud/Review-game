// Geometry is measured in the 1536 by 1024 paintings. The same 300 by 200
// grid as the main journey drives walking, tap routes and companion footing.
(() => {
 'use strict';
 const home='assets/guild/';
 const maps={
  yard:{
   title:'Millwright’s Yard',region:'Alderwick Mill',image:'mill-yard',start:[393,830],face:0,
   paths:[
    [57,[347,1012],[391,874],[394,814],[348,768],[268,706],[268,655],[346,559],[341,516]],
    [37,[268,706],[356,749],[424,747]],
    [46,[341,516],[288,462],[331,413],[416,376],[507,369]],
    [43,[323,423],[210,424],[114,397]],
    [39,[320,490],[425,488],[515,488]],
    [19,[491,487],[1153,487],3],
    [38,[1144,488],[1211,466],[1260,429],[1385,401],[1452,353]],
    [34,[1260,429],[1166,388],[1063,349],[1007,299],[1107,266]],
    [30,[1060,349],[1155,371],[1211,384]],
    [38,[1166,487],[1267,521],[1408,604],[1456,661],[1449,711],[1398,750],[1277,783],[1171,799]],
    [24,[1171,799],[1099,789]]
   ],
   // Per site, record ground contact, actual painted object, and its hit size.
   sites:{
    road:['Alderwick Mill',361,956,362,975,157,93],
    post:['Mill post',334,775,286,748,92,105],
    beams:['Stacked timber',395,746,455,672,237,134],
    workshop:['Open workshop',387,393,343,301,214,146],
    wheel:['Waterwheel',507,369,619,250,151,188],
    crane:['Timber crane',1110,267,1206,151,210,159],
    bench:['Measuring bench',1243,413,1251,325,197,129],
    wharf:['Wharf bell',1362,760,1343,662,99,142],
    pier:['River pier',1141,792,1141,812,168,81],
    bird:['A crooked kingfisher',394,487,476,402,111,103],
    bird0:['Blue feather vane',1059,349,1004,290,77,77],
    bird1:['Blue feather vane',1247,786,1215,680,81,81]
   }
  },
  tidebell:{
   title:'Tidebell Cavern',region:'Sunken Coast',image:'tidebell',start:[864,900],face:2,
   paths:[
    [45,[784,1011],[797,908],[713,906],[550,864],[341,807],[218,744],[208,688],[259,613],[333,600],[397,600]],
    [42,[262,609],[204,560],[190,539],[263,487],[365,459]],
    [23,[397,601],[1187,601],3],
    [44,[1185,601],[1292,603],[1382,561],[1391,498],[1339,446],[1230,424]],
    [33,[1391,498],[1403,462],[1380,428],[1230,424]],
    [38,[1293,605],[1359,676],[1216,770],[1042,831],[906,888],[797,908]],
    [23,[1222,420],[1116,375],[1021,320],[905,329],[826,327],[826,245]],
    [32,[703,246],[827,240],[918,241]],
    [19,[1028,318],[1095,265],[1137,216],[1064,172]]
   ],
   sites:{
    road:['Sunken Coast',790,966,780,980,168,88],
    wreck:['Broken mast',239,503,236,366,296,244],
    rope:['Rope coil',193,527,213,484,109,63],
    light:['Harbor lantern',1384,469,1447,385,127,180],
    steps:['Crystal ledge',1123,374,1268,290,180,161],
    bell:['Signal bell',826,252,825,119,210,198],
    pool:['Tide pool',340,806,307,920,179,114],
    boat:['Pilot boat',1360,540,1231,497,138,94],
    whale:['A whale in the net',363,617,321,539,115,96],
    whale0:['Glass star',1042,831,1028,754,80,80],
    whale1:['Glass star',1116,375,1134,310,76,75]
   }
  }
 };
 const point=(x,y)=>({x:x/15.36,y:y/10.24});
 const distance=(a,b)=>Math.hypot((a.x-b.x)*1.5,a.y-b.y);
 for(const m of Object.values(maps)){
  m.preview=home+m.image+'-postcard.webp';
  m.background=home+m.image+'.webp';
  m.entry=point(...m.start);
  m.stops=Object.fromEntries(Object.entries(m.sites).map(([id,[name,x,y,u,v,w,h]])=>
   [id,{id,name,p:point(x,y),x:u,y:v,w,h}]));
 }
 function floor(map){
  const world=Object.assign(Object.create(ForestWorld),{chapter:0,init(){},cells:new Uint8Array(60000)});
  const {width,height,cells}=world,scale=1536/width;
  for(const [radius,...line] of map.paths){
   const type=line.at(-1)===3?3:1;
   for(let i=1;i<line.length&&Array.isArray(line[i]);i++){
    const [x,y]=line[i-1],[a,b]=line[i],dx=a-x,dy=b-y;
    const pad=radius+scale;
    for(let row=Math.max(0,Math.floor((Math.min(y,b)-pad)/scale));row<height&&row*scale<Math.max(y,b)+pad;row++){
     const v=(row+.5)*scale-y;
     for(let col=Math.max(0,Math.floor((Math.min(x,a)-pad)/scale));col<width&&col*scale<Math.max(x,a)+pad;col++){
      const u=(col+.5)*scale-x,t=Math.max(0,Math.min(1,(u*dx+v*dy)/(dx*dx+dy*dy)));
      if((u-t*dx)**2+(v-t*dy)**2<=radius**2)cells[row*width+col]=type
     }
    }
   }
  }
  // Inset the guided trail by two grid cells. A diagonal that grazes the
  // edge of one tile can be valid as a whole but fail a fractional step
  // taken at a different display refresh rate. Manual steps keep the full lane.
  const inner=cells.slice();
  for(let i=0;i<cells.length;i++){
   if(!cells[i])continue;
   for(let dy=-2;dy<=2&&inner[i];dy++)for(let dx=-2;dx<=2;dx++){
    if(!cells[i+dy*width+dx]){inner[i]=0;break}
   }
  }
  world.lane=Object.assign(Object.create(world),{cells:inner});
  return world
 }
 function path(world,from,goal){
  const lane=world.lane;
  const step=lane.walkable(from)&&lane.walkable(goal)?lane:world;
  const raw=step.route(from,goal,false);
  if(!raw?.length)return [];
  const out=[];
  for(let i=0;i<raw.length;){
   let j=Math.min(i+18,raw.length-1);
   while(j>i&&!step.stepClear(from,raw[j]))j--;
   if(!world.stepClear(from,raw[j]))return [];
   from=raw[j];out.push(from);i=j+1
  }
  return out
 }
 window.GuildMaps={maps,floor,path,distance,point};
})();
