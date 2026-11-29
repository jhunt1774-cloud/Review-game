const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const compare = async ({evaluate, send, wait, errors, missing, root}) => {
  const variants = process.env.WILDWOOD_COMPARE_UNREAL === '1' ? ['painted', 'unreal'] : ['painted'];
  fs.mkdirSync(path.join(root,'work','map-factory','wildwood-unreal'),{recursive:true});
  const prefix = process.env.SITE_PREFIX || '/';
  for (const art of variants) {
    await send('Page.navigate', {url:'http://127.0.0.1:8138'+prefix+'index.html?map=wildwood&terrain=valley&art='+art});
    await wait('!!window.WildwoodValley && !!window.GameProgress');
    await send('Emulation.setDeviceMetricsOverride',{width:768,height:600,deviceScaleFactor:1,mobile:false});
    await evaluate(`localStorage.clear(); MotionPreference.set('still'); document.querySelector('#forest-quest-start').click();`);
    await evaluate(`document.querySelector('#begin-chapter').click()`);
    await wait(`document.querySelector('#game').dataset.scene==='world' && OpenPaintedMaps.ready() && document.querySelector('#forest-map').dataset.canvasActors==='true'`,45000);
    assert.equal(await evaluate(`WildwoodBoard.active()`),true);
    if(art==='unreal'){
      const assets=await evaluate(`performance.getEntriesByType('resource').filter(r=>r.name.includes('/assets/wildwood-unreal/')).map(r=>r.encodedBodySize)`);
      assert.equal(assets.length,24);
      console.log('Candidate tile body bytes:',assets.reduce((a,b)=>a+b,0));
    }
    const data = await evaluate('GameProgress.exportData()');
    for (const open of [false,true]) {
      const points = await evaluate(`(() => {
        const save=${JSON.stringify(data)}, layout=OpenPaintedMaps.layout;
        const gate=layout.gate, west=WildwoodValley.west, east=WildwoodValley.east;
        if(!west||!east)throw Error('Missing crossing approaches');
        save.data.campaign.completed=${JSON.stringify(open?['m0','m1','m2']:['m0','m1'])};
        save.data.campaign.explorePosition={x:west.x,y:west.y,chapter:0};
        save.data.campaign.location='entry';
        GameProgress.restoreData(save);
        return {west,east,gate};
      })()`);
      await wait(`document.querySelector('#game').dataset.scene==='world' && OpenPaintedMaps.ready()`,45000);
      assert.equal(await evaluate(`RegionGates.open(0,DungeonRules.campaign.completed)`),open);
      assert.equal(await evaluate(`!!ForestWorld.route(${JSON.stringify(points.west)},${JSON.stringify(points.east)},${!open})`),open);
      const image=await send('Page.captureScreenshot',{format:'png'});
      fs.writeFileSync(path.join(root,'work','map-factory','wildwood-unreal',art+'-bridge-'+(open?'open':'locked')+'.png'),Buffer.from(image.data,'base64'));
    }
    for (const destination of ['wildwood-mill-cache','m3']) {
      await evaluate(`(() => {
        const save=${JSON.stringify(data)}, west=WildwoodValley.west;
        save.data.phase='victory'; save.data.encounter=2; save.data.enemyHp=0;
        save.data.campaign.battleNode='m2';
        save.data.campaign.completed=['m0','m1','m2'];
        save.data.campaign.explorePosition={x:west.x,y:west.y,chapter:0};
        GameProgress.restoreData(save);
      })()`);
      await wait(`document.querySelector('#game').dataset.scene==='result' &&
                 document.querySelectorAll('[data-bridge-route]').length===2`);
      if (destination==='wildwood-mill-cache') {
        await send('Page.reload');
        await wait(`document.readyState==='complete' && !!window.WildwoodBoard &&
                   document.querySelector('#forest-quest-continue')?.disabled===false`);
        await evaluate(`document.querySelector('#forest-quest-continue').click()`);
        await wait(`document.querySelector('#game').dataset.scene==='result' &&
                   document.querySelectorAll('[data-bridge-route]').length===2`);
        assert.match(await evaluate(`document.querySelector('#result-copy').textContent`),/The bridge is open/);
        await evaluate(`Promise.all(document.querySelector('#result').getAnimations().map(animation=>animation.finished))`);
        const image=await send('Page.captureScreenshot',{format:'png'});
        fs.writeFileSync(path.join(root,'work','map-factory','wildwood-unreal',art+'-bridge-choices.png'),Buffer.from(image.data,'base64'));
      }
      await evaluate(`document.querySelector('[data-bridge-route="${destination}"]').click()`);
      await wait(`document.querySelector('#game').dataset.scene==='world' && MouseNavigation.path.length>0`);
      assert.equal(await evaluate(`(() => {
        const target=FOREST_NODES.find(n=>n.id==='${destination}'), end=MouseNavigation.path.at(-1);
        return Math.hypot(end.x-target.x,end.y-target.y)<2;
      })()`),true,`The route should end at ${destination}`);
      if (destination==='wildwood-mill-cache') {
        await wait(`WildwoodValley.bank(DungeonRules.campaign.explorePosition)===1`,30000);
      }
    }
    console.log('PASS',art,'bridge lock, victory reload, both route choices, and walking across at 768 × 600');
  }
  assert.deepEqual(errors,[]);
  assert.deepEqual(missing.filter(p=>!p.endsWith('favicon.ico')),[]);
};
require('./browser-harness.cjs')(compare).catch(error=>{console.error(error);process.exitCode=1;});
