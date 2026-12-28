// Package the existing static game; never publish test profiles or source downloads.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..'), output = path.join(root, 'work', 'site');
assert.equal(path.relative(root, output), path.join('work', 'site'));
fs.rmSync(output, {recursive:true, force:true});
fs.mkdirSync(output, {recursive:true});
for (const entry of fs.readdirSync(root, {withFileTypes:true})) {
 const include = ['beacon.png','hearthvale.webp','relic0.webp','relic1.webp','relic2.webp','relic3.webp','relic-hollow.webp','relic-mossgate.webp','relic-crossing.webp','relic-guardian.webp'].includes(entry.name) || entry.isFile() && /\.(html|js|css|json|csv|md|txt)$/i.test(entry.name) ||
  entry.isDirectory() && ['assets','document-libs','question-sets','forest-path'].includes(entry.name);
 if (include && entry.name !== 'AGENTS.md') fs.cpSync(path.join(root, entry.name), path.join(output, entry.name), {recursive:true});
}
fs.writeFileSync(path.join(output, '.nojekyll'), '');
const pilot = path.join(output, 'classroom');
fs.cpSync(path.join(root,'classroom'),pilot,{recursive:true});
const version = require('./forest-version.cjs');
version.normalizeText(output);
const html = fs.readFileSync(path.join(output, 'index.html'), 'utf8');
for (const match of html.matchAll(/(?:src|href)="([^"?#]+)(?:[?#][^"]*)?"/g)) {
 const file = match[1];
 if (/^(?:https?:|data:)/.test(file)) continue;
 assert.ok(!file.startsWith('/'), 'Pages project paths must be relative: '+file);
 assert.ok(fs.existsSync(path.join(output, file)), 'Missing published file: '+file);
}
assert.ok(!html.includes('cloud-saves.js'), 'Account saves must not load in the classroom game');
for (const file of ['pdf.mjs','pdf.worker.mjs','mammoth.browser.js']) assert.ok(fs.existsSync(path.join(output,'document-libs',file)));
console.log('PASS static Pages package, relative entry paths and local document readers: '+output);

for (const name of ['index.html','student.html','teacher.html','rates.html']) {
 const page=fs.readFileSync(path.join(pilot,name),'utf8');
 for(const match of page.matchAll(/(?:src|href)="([^"?#]+)(?:[?#][^"]*)?"/g)){
  if(!/^(?:https?:|data:|mailto:)/.test(match[1]))assert.ok(fs.existsSync(path.join(pilot,match[1])),match[1]);
 }
}

// The 17-area game shares the village, equipment and route UI with the launcher.
for(const asset of ['heart-entry.js','hearthvale.js','hearthvale.webp','field-guide.js','trail-controls.js','classroom/heart-expansion.js','classroom/heart-expansion.css','classroom/class-board.js','classroom/class-board.html','classroom/open-atlas.js','classroom/raven-world.js','classroom/quest-preview.html']){
 assert.ok(fs.existsSync(path.join(output,asset)), 'Missing Emerald Heart file: '+asset);
}
for(const folder of [output,pilot]){
 for(const name of ['assets/trail-compass.png','question-sets/local-2468ad5233c51458.js']){
  assert.ok(fs.existsSync(path.join(folder,name)), 'Missing local support: '+name);
 }
}
const journey=fs.readFileSync(path.join(pilot,'quest-preview.html'),'utf8');
assert.ok(journey.includes('data-full-quest') && journey.includes('../hearthvale.js'));
for(const [,file] of journey.matchAll(/(?:src|href)="([^"?#]+)(?:[?#][^"]*)?"/g)){
 if(!/^(?:https?:|data:|mailto:)/.test(file))assert.ok(fs.existsSync(path.resolve(pilot,file)),file);
}
// Bundle consecutive local classic scripts in HTML order. Keep inline configuration,
// special tags, and per-page entry points intact. Files stay available for dynamic loaders.
const {Script}=require('node:vm');
const {createHash}=require('node:crypto');
// The trail needs the small actor index and enemy tracks. Large outfit rigs and
// battle poses are fetched as the player approaches a fight. Keep original files
// for unbundled pages, offline tools and the classic game.
function battleChunks(folder){
 const read=name=>fs.readFileSync(path.join(folder,name),'utf8');
 const poses=read('combat-poses.js'),at=poses.indexOf('window.ActorOutfits=');
 assert(at>0&&poses.indexOf('window.ActorClips=')<at,'Check combat-poses.js sections');
 const source=read('heart-motion.js').trim().replace(/;$/,'');
 assert(source.startsWith('window.HeartMotion='));
 const [first,...additions]=source.split(/\r?\n/);
 const motion=JSON.parse(first.slice('window.HeartMotion='.length).replace(/;$/,'')),trail={};
 for(const line of additions){
  const part=/^window\.HeartMotion\.(\w+)=(.*)$/.exec(line);
  assert(part,'Expected a motion data assignment');motion[part[1]]=JSON.parse(part[2].replace(/;$/,''))
 }
 for(const key of ['camera','heroPages','versions','wardrobe','places','trails','patrols','drives']){
  assert(key in motion,'Missing motion index '+key);trail[key]=motion[key];delete motion[key]
 }
 function payload(code){
  const name='battle-'+createHash('sha256').update(code).digest('hex').slice(0,16)+'.js';
  new Script(code,{filename:name});
  fs.writeFileSync(path.join(folder,name),code);return name
 }
 const metadata=payload('Object.assign(window.HeartMotion,'+JSON.stringify(motion)+');');
 const rigs=payload(poses.slice(at));
 return {'combat-poses.js':poses.slice(0,at),
   'heart-motion.js':'window.HeartMotion='+JSON.stringify(trail)+';\nwindow.BattleFiles='+JSON.stringify({metadata,rigs})+';'}
}
const battleFiles=battleChunks(pilot);
function packScripts(folder, page){
 const split=folder===pilot&&['quest-preview.html','adventure.html'].includes(page);
 const target=path.join(folder,page);
 const html=fs.readFileSync(target,'utf8');
 // Preserve parser timing. Group only adjacent scripts with matching
 // execution semantics and leave external paths in their original order.
 const tags=/<script(?: defer(?:="defer")?)? src="([\w.-]+\.js)(?:\?[^"]*)?"><\/script>/g;
 function pack(block){
  const timing=block.startsWith('<script defer')?' defer':'';
  let chunk='',out='';
  function flush(){
   if(!chunk)return;
   const name='forest-'+createHash('sha256').update(chunk).digest('hex').slice(0,16)+'.js';
   new Script(chunk,{filename:name});
   fs.writeFileSync(path.join(folder,name),chunk);
   out+='<script'+timing+' src="'+name+'"></script>\n';chunk='';
  }
  for(const [,file] of block.matchAll(tags)){
   const src=(split&&battleFiles[file])||fs.readFileSync(path.join(folder,file),'utf8');
   if(chunk.length+src.length>480000)flush();
   chunk+='\n/* '+file+' */\n'+src+'\n;\n';
  }
  flush();return out;
 }
 let built=html.replace(/(?:<script src="[\w.-]+\.js(?:\?[^"]*)?"><\/script>\s*){2,}/g,pack);
 if(split)built=built.replace(/(?:<script defer(?:="defer")? src="[\w.-]+\.js(?:\?[^"]*)?"><\/script>\s*){2,}/g,pack);
 fs.writeFileSync(target,built);
}
packScripts(output,'index.html');
for(const page of ['index.html','student.html','teacher.html','adventure.html','quest-preview.html'])packScripts(pilot,page);
// The remaining styles and standalone scripts need the same cache handling
// as the generated bundles, including when a student uses an old assignment URL.
function versionPage(folder,filename){
 const file=path.join(folder,filename);
 const html=fs.readFileSync(file,'utf8').replace(/(<(?:script|link)\b[^>]*?\s(?:src|href)=")((?:\.\.\/)?[\w.-]+\.(?:css|js))(?:\?v=[a-f0-9]+)?"/g,
  (match,tag,relative)=>{
    if(/^forest-[a-f0-9]{16}\.js$/.test(relative))return match;
    const src=path.resolve(folder,relative);
    assert(src.startsWith(output+path.sep)&&fs.existsSync(src),'Missing asset '+relative);
    const version=createHash('sha256').update(fs.readFileSync(src)).digest('hex').slice(0,12);
    return tag+relative+'?v='+version+'"'
  });
 fs.writeFileSync(file,html);
}
versionPage(output,'index.html');
for(const page of ['index.html','student.html','teacher.html','adventure.html','quest-preview.html','vault-D.html','raven-road.html'])versionPage(pilot,page);
version.recordBuild();
