'use strict';

// The installed game and GitHub Pages are built from the same source. Keep
// build paths, timestamps, user profiles and machine identifiers out of the stamp.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {execFileSync} = require('node:child_process');
const assert = require('node:assert/strict');
const root = fs.realpathSync(path.resolve(__dirname,'..'));
const site = path.join(root,'work','site');
const stamp = 'forest-path-version.json';
const entry = 'classroom/quest-preview.html';
const published = 'https://jhunt1774-cloud.github.io/Review-game/';

function git(...args) {
  return execFileSync('git',args,{
    cwd:root, encoding:'utf8', windowsHide:true, timeout:45000,
    env:{...process.env,GIT_TERMINAL_PROMPT:'0',GCM_INTERACTIVE:'Never'},
    stdio:['ignore','pipe','pipe'], maxBuffer:8388608
  }).trimEnd();
}
function changes() {
  return git('status','--porcelain=v1','--untracked-files=normal','-z').split('\0').filter(Boolean);
}
function buildRevision() {
  // Downloaded source archives and local previews still work. Only a clean
  // checkout is allowed to claim an exact Git revision.
  try {
    const top = fs.realpathSync(git('rev-parse','--show-toplevel'));
    if (path.relative(root,top) === '' && !changes().length) return git('rev-parse','HEAD');
  } catch (err) {
    if (process.env.GITHUB_ACTIONS === 'true') throw err;
  }
  assert(process.env.GITHUB_ACTIONS !== 'true','Build from a clean checkout on CI.');
  return null;
}
function filesIn(dir) {
  return fs.readdirSync(dir,{recursive:true,withFileTypes:true})
    .filter(d=>d.isFile())
    .map(d=>path.relative(dir,path.join(d.parentPath,d.name)).split(path.sep).join('/'))
    .sort();
}
function normalizeText(dir) {
  // Git can check out LF on Linux and CRLF on Windows. Normalize only build
  // output, before deriving content-addressed bundles and stylesheet URLs.
  for (const name of filesIn(dir)) {
    if (!/\.(?:css|html|m?js|md|json|txt|csv)$/i.test(name)) continue;
    const file = path.join(dir,name), body = fs.readFileSync(file);
    if (!body.includes('\r\n')) continue;
    const text = body.toString('utf8');
    assert(Buffer.from(text).equals(body), 'Check text encoding of ' + name);
    fs.writeFileSync(file,text.replace(/\r\n/g,'\n'));
  }
}
function fingerprint(dir) {
  const files = filesIn(dir).filter(file=>file!==stamp);
  const hash = createHash('sha256');
  for (const file of files) {
    const digest = createHash('sha256').update(fs.readFileSync(path.join(dir,file))).digest('hex');
    hash.update(JSON.stringify([file,digest])+'\n');
  }
  return {files:files.length,sha256:hash.digest('hex')};
}
function recordBuild() {
  const revision = buildRevision();
  const manifest = {schema:1,game:'Forest Path',entry,revision,...fingerprint(site)};
  fs.writeFileSync(path.join(site,stamp),JSON.stringify(manifest,null,2)+'\n');
  console.log('Forest Path',revision||'local preview',manifest.sha256);
}
function verifyCheckout(offline) {
  assert.equal(path.relative(root,fs.realpathSync(git('rev-parse','--show-toplevel'))),'','Wrong checkout root.');
  const expected=/^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)jhunt1774-cloud\/Review-game(?:\.git)?$/i;
  for (const args of [[],['--push']]) {
    const url=git('remote','get-url',...args,'--all','origin');
    assert(expected.test(url),'Expected a single Review-game origin for fetch and push.');
  }
  assert(git('branch','--show-current')==='main','Check the main branch before continuing.');
  const head=git('rev-parse','HEAD');
  const remote=offline ? git('rev-parse','refs/remotes/origin/main') :
    git('ls-remote','--exit-code','--refs','origin','refs/heads/main').split(/\s/)[0];
  console.log('Review-game main',head,offline?'(cached remote only)':'(checked against GitHub)');
  assert(head===remote,'Local and remote main differ. Preserve local work and compare commits before updating.');
  const dirty=changes();
  assert(!dirty.length,dirty.length+' pending changes. Preserve them and review git status before continuing.');
  return head;
}
async function check(args) {
  const offline=args.includes('--offline'), live=args.includes('--published');
  assert(!(offline&&live)&&args.every(arg=>['--offline','--published','--build'].includes(arg)),
    'Usage: node tools/forest-version.cjs [--offline] [--build] or [--published]');
  const head=verifyCheckout(offline);
  if (args.includes('--build') || live) {
    const local=JSON.parse(fs.readFileSync(path.join(site,stamp),'utf8'));
    assert.equal(local.revision,head,'The built site is from a different commit or a local preview.');
    assert.deepEqual(local,{schema:1,game:'Forest Path',entry,revision:head,...fingerprint(site)},
      'The local build has changed since it was packaged.');
    console.log('Verified local game',local.sha256);
    if (live) {
      const response=await fetch(published+stamp+'?revision='+head,{
        cache:'no-store',signal:AbortSignal.timeout(30000),redirect:'error'
      });
      assert(response.ok,'Pages returned HTTP '+response.status+' for the version file.');
      assert.deepEqual(await response.json(),local,'Pages is serving a different build. Check the deployment before publishing again.');
      console.log('Verified published game',published);
    }
  }
}
module.exports={normalizeText,recordBuild,fingerprint};
if(require.main===module) check(process.argv.slice(2)).catch(error=>{
  console.error('Forest Path version check failed.',error.message, error.cause?.code||'');
  process.exitCode=1;
});
