'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),path=require('node:path'),fs=require('node:fs');
const js=path.resolve(process.env.SITE_ROOT||path.join(__dirname,'..'),'classroom');
const ctx=vm.createContext({ForestAdventure:{health:s=>({heroes:s.hp.map((hp,index)=>({name:'Hero '+index,index,hp,max:100}))})}});
ctx.window=ctx;
for(const file of ['heart-arts.js','heart-tactics.js'])vm.runInContext(fs.readFileSync(path.join(js,file),'utf8'),ctx,{filename:file});
const {HeartArts:arts,HeartTactics:tactics}=ctx;
const roster=[['thorin','branna','rowan'],['brom','orin','dain','nessa'],['lira','kestrel','aeris','iden','tavi'],['seren','nyra','maelin','eldric']];
function strike(id,tier,enemyHp=50,weak=true){
 const actor=roster.findIndex(row=>row.includes(id)),c={activeRoster:roster.map(r=>r[0]),focus:3-tier};
 c.activeRoster[actor]=id;
 const s={campaign:c,hp:[40,32,18,100],enemyHp,turn:2};
 const technique=arts.technique(s,actor),labels=[],cast={tier,good:true,actor,custom:true};
 assert.equal(technique.id,id);assert(technique.hints[tier]);assert(technique.names[tier]);
 const before=JSON.stringify(s);
 for(const override of [{good:false},{custom:false},{tier:0}]){
  assert.equal(arts.resolve(s,{...cast,...override},25,labels,weak,100),25);
  assert.equal(JSON.stringify(s),before);assert.deepEqual(labels,[])
 }
 const damage=arts.resolve(s,cast,25,labels,weak,100);
 assert(c.focus<=3&&c.focus>=0&&s.hp.every(v=>v<=100));
 if(actor===1)assert.equal(c.shield,1);
 if(actor===3)assert(c.roleChill);
 return {damage,c,hp:s.hp,name:technique.names[tier]}
}
const names=new Set();
for(const id of roster.flat())for(const tier of [1,2])names.add(strike(id,tier).name);
assert.equal(names.size,32);
assert.equal(arts.technique({campaign:{}},0).id,'thorin');
assert.equal(arts.technique({campaign:{activeRoster:['lira']}},0).id,'thorin');
assert.equal(strike('thorin',2).c.roleExpose,2);
assert(strike('branna',1).c.roleAegis);assert.equal(strike('rowan',1).damage,39);
assert(strike('brom',1).c.roleTaunt);assert(strike('brom',2).c.roleAegis);
assert.equal(strike('orin',1).hp[2],27);assert.equal(strike('dain',2).c.roleExpose,2);
assert.equal(strike('nessa',1,70,false).c.focus,2);assert.equal(strike('nessa',1).c.focus,3);
assert(strike('lira',1).c.roleMark);assert(strike('aeris',2).c.roleChill);
assert.equal(strike('kestrel',1,51).damage,37);assert.equal(strike('kestrel',1,50).damage,25);
assert.equal(strike('iden',1,51).damage,25);assert.equal(strike('iden',1,50).damage,38);
assert.equal(strike('tavi',2).c.focus,3);assert.equal(strike('tavi',2,50,false).c.focus,1);
assert.equal(strike('seren',2).hp[2],43);assert.deepEqual(strike('nyra',2).hp,[51,43,29,100]);
assert(strike('maelin',2).c.shield);assert.equal(strike('eldric',2).damage,45);
const injured={hp:[98,0,99,100],campaign:{focus:0,activeRoster:['thorin','brom','lira','nyra']}};
arts.resolve(injured,{actor:3,good:true,tier:2,custom:true},1,[],false,100);
assert.deepEqual(injured.hp,[100,0,100,100]);
const plan=(id,move,hp=[95,40,99,80],foe=90,turn=2,extra={})=>{
 const campaign={viewChapter:Math.floor(id.slice(1)/4),battleNode:id,heartFight:{outplayed:{turn,move}},...extra};
 const s={campaign,hp,enemyHp:foe,turn,actor:1,encounter:Number(id.slice(1))};
 const original={name:'Base',behavior:{},target:0,damage:18};
 const args=[s,{hp:100},{target:0,damage:18},original,{weak:'fire'},()=>100,''];
 const result=tactics.plan(...args);
 assert.deepEqual(tactics.plan(...args),result);
 assert(result.behavior.hint.length<=260);
 assert(result.behavior.actions.length<=Math.min(3,1+campaign.viewChapter));
 assert.equal(result.behavior.actions.length,result.behavior.strokes.length);
 assert(s.hp[result.target]>0&&result.damage<=25);
 return result
};
assert.equal(plan('m0','dodge').name,'Flank step');
assert.equal(plan('m1','').name,'Scent trail');
assert.equal(plan('m1','block',[90,100,99,100]).name,'Lost trail');
assert.equal(plan('m1','',[40,100,90,50],90,2,{roleTaunt:true}).target,1);
assert.equal(plan('m2','parry').name,'Shield recoil');
assert.equal(plan('m2','parry',undefined,45).name,'Shield drag');
assert.equal(plan('m4','').name,'Decoy slash');
assert.equal(plan('m6','',undefined,35).name,'Last bastion');
assert.equal(plan('m9','parry').name,'Mirror light');
assert.equal(plan('m9','',undefined,44).name,'Fading echo');
for(let i=0;i<20;i++)if(i%4!==3)for(const t of [1,2,3,4,5,6])for(const hp of [29,90]){
 const prior={heartFight:{outplayed:{move:'dodge',turn:t-1}}};
 const p=plan('m'+i,'',undefined,hp,t,prior);
 assert.equal(p.behavior.read,false);
 for(const move of ['parry','dodge','block'])plan('m'+i,move,[80,0,92,21],hp,t)
}
console.log('PASS 16 companions, 32 techniques, healing and energy bounds, enemy responses and caps across 15 encounters.');
