'use strict';
const assert = require('node:assert/strict');
const withBrowser = require('./browser-harness.cjs');

// Exercise the primary route through its actual launch link on the Pages subpath.
withBrowser(async ({evaluate:e, wait, send, errors, missing}) => {
  const primary = 'web-wizardry-studio-quest-preview-v1';
  await send('Emulation.setDeviceMetricsOverride',
    {width:1280, height:660, deviceScaleFactor:1, mobile:false});
  await wait("document.querySelector('#heart-journey')?.checkVisibility()");
  assert.equal(await e("document.querySelector('#heart-journey').getAttribute('href')"),
    'classroom/quest-preview.html');
  await e("document.querySelector('#heart-journey').click()");
  await wait("location.pathname.endsWith('/classroom/quest-preview.html') && document.querySelector('#trail-walk')?.checkVisibility()");
  assert.equal(await e("document.documentElement.hasAttribute('data-full-quest')"),true);
  assert.equal(await e("GameProgress.exportData().slot"),primary);
  const button = (selector, name) =>
    `[...document.querySelectorAll('${selector} button')].find(b=>b.textContent.trim()==='${name}'&&b.checkVisibility())`;
  await e(button('#study-trail','Map')+'.click()');
  await wait("document.querySelector('#raven-atlas')?.open");
  assert.equal(await e("document.querySelectorAll('#raven-atlas .heart-world button').length"),19);
  // Both story maps start locked. Every landmark must be reachable by foot
  // in both directions, including the trip back to the arrival point.
  assert.deepEqual(await e("GuildRoads.pins(HearthvaleActions.current().campaign).map(b=>[b.id,b.open,!!b.go])"),
    [['yard',false,false],['tidebell',false,false]]);
  const routes=await e(`Object.values(GuildMaps.maps).map(map=>{
    const floor=GuildMaps.floor(map);
    const stops={entry:map.entry,...Object.fromEntries(Object.entries(map.stops).map(([k,s])=>[k,s.p]))};
    let count=0;
    for(const [a,from] of Object.entries(stops))for(const [b,to] of Object.entries(stops)){
      if(a===b)continue;
      const steps=GuildMaps.path(floor,from,to);
      if(!steps.length||GuildMaps.distance(steps.at(-1),to)>1.1)return map.title+' '+a+' to '+b;
      count++;
    }
    return count;
  })`);
  // Includes the lamp and both skill-dependent salvage sites on each map.
  assert.deepEqual(routes,[156,132]);
  await e(button('#raven-atlas','Explore here')+'.click()');
  await wait("document.querySelector('#trail-walk')?.checkVisibility()");
  await e("GameProgress.restoreData(JSON.parse(JSON.stringify(GameProgress.exportData())))");
  await wait("document.querySelector('#trail-walk')?.checkVisibility()");
  assert.equal(await e("GameProgress.exportData().slot"),primary);
  await e("document.querySelector('#trail-walk').click()");
  assert(await e("document.getElementById('trail-tip').checkVisibility() && MouseNavigation.path.length===0"));
  await e("document.querySelector('#trail-walk').click()");
  const point=await e("("+require('./roadmap-explore.cjs').pick.toString()+")('m0')");
  assert(point.final);
  for(const type of ['mousePressed','mouseReleased'])await send('Input.dispatchMouseEvent',{type,x:point.x,y:point.y,button:'left',clickCount:1});
  await wait("document.querySelector('#answers button:enabled')?.checkVisibility() && window.BattleArt?.ready()",30000);
  assert.equal(await e("GameProgress.exportData().data.campaign.battleNode"),'m0');
  assert.equal(await e("localStorage.getItem('web-wizardry-forest-v1')"),null);
  assert.deepEqual(errors,[]);
  assert.deepEqual(missing.filter(name=>!name.endsWith('/favicon.ico')),[]);
  console.log('PASS Emerald Heart launch, 19 map locations, 288 side routes, backup restore and first playable battle.');
}).catch(error=>{console.error(error);process.exitCode=1});
