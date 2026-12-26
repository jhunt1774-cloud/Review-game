(() => {
  const artRoot = new URL('.',document.currentScript.src).href;
  const fast = window.ForestFastPlay, quest = window.ForestAdventure;
  if (!fast || !quest) return;
  const get = id => document.getElementById(id);
  const names = ['Gate','Hollow','Bridge','Heart'];
  const places = ['mossgate','hollow','crossing','guardian'];
  const story = [
    'Thorns curl around the gateposts. A tiny imp stands between the party and the road into the woods.',
    'Blue mushrooms light a trail of paw prints. The wolf is circling back through the hollow.',
    'A stone fist strikes the bridge. Beyond the sentinel lies the path to the Moonwell.',
    'Dark roots coil around the Guardian. Break their hold to bring the forest back to life.'
  ];
  const originalResult = quest.result;
  quest.result = function(s,...args) {
    const result = originalResult.call(this,s,...args);
    get('relic-earned')?.remove();
    if (quest.active(s) && ['victory','complete'].includes(s.phase) && s.encounter>=0 && s.encounter<4) {
      const trophy = document.createElement('img');
      trophy.id = 'relic-earned';
      trophy.src =artRoot+'relic'+s.encounter+'.webp';
      trophy.alt = FOREST_ENCOUNTERS[s.encounter].enemy+' cleared';
      get('result-title').prepend(trophy);
    }
    return result;
  };
  const open = document.createElement('button');
  open.type = 'button';
  open.id = 'relic-open';
  open.textContent = 'Field guide';
  open.setAttribute('aria-haspopup','dialog');
  get('open-map-party').before(open);
  const book = document.createElement('dialog');
  book.id = 'relic-book';
  book.setAttribute('aria-labelledby','relic-title');
  book.innerHTML = `
    <div class="relic-head"><strong id="relic-title">Forest field guide</strong><span id="relic-count"></span><button type="button" id="relic-close">Close</button></div>
    <div id="relic-tabs" role="group" aria-label="Choose encounter"></div>
    <div id="relic-page" aria-live="polite">
      <div id="relic-stage"><img id="relic-figure" alt=""></div>
      <div id="relic-copy">
        <strong id="relic-state"></strong><h2 id="relic-enemy"></h2>
        <p id="relic-story"></p>
        <div id="relic-goal"><strong>Optional goal · +1 rune</strong><b id="relic-task"></b><span id="relic-hint"></span></div>
        <button type="button" id="relic-walk"></button>
      </div>
    </div>`;
  get('game').append(book);
  const tabs = names.map((name,i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.onclick = () => select(i);
    get('relic-tabs').append(btn);
    return btn;
  });
  function select(i) {
    const s = fast.state, c = s.campaign, id = 'm'+i, next = quest.next(c);
    const done = j => c.completed.includes('m'+j);
    const encounter = FOREST_ENCOUNTERS[i];
    const goal = quest.challengeInfo({...s,campaign:{...c,battleNode:id}});
    tabs.forEach((btn,j) => {
      btn.textContent = (done(j)?'✓ ': (j+1)+'  ')+names[j];
      btn.setAttribute('aria-pressed',String(i===j));
    });
    get('relic-count').textContent = names.filter((_,j)=>done(j)).length+' / 4 cleared';
    get('relic-state').textContent = (done(i)?'Cleared':id===next?'Up next':'Ahead')+' · '+encounter.name;
    get('relic-enemy').textContent = encounter.enemy;
    get('relic-story').textContent = story[i];
    get('relic-task').textContent = goal.title;
    get('relic-hint').textContent = goal.hint;
    get('relic-stage').style.backgroundImage = 'linear-gradient(0deg,#071e1bf5,#08262a66),url('+artRoot+'relic-'+places[i]+'.webp)';
    get('relic-figure').src =artRoot+'relic'+i+'.webp';
    const walk = get('relic-walk'), target = get('forest-next-stop');
    walk.hidden = next!==id || !target || target.disabled || target.hidden;
    walk.textContent = 'Walk to '+names[i]+' →';
    walk.onclick = () => {
      book.close();
      if(fast.state.phase==='world' && quest.next(fast.state.campaign)===id) target.click();
    };
  }
  open.onclick = () => {
    if(!fast.fast() || fast.state.phase!=='world') return;
    RouteGuide.stop();
    const next = quest.next(fast.state.campaign);
    const i = next ? Number(next.slice(1)) : 3;
    select(i);
    book.showModal();
    tabs[i].focus({preventScroll:true});
  };
  get('relic-close').onclick = () => book.close();
  book.addEventListener('keydown',event=>event.stopPropagation());
  book.addEventListener('click',event=>{if(event.target===book)book.close()});
  new MutationObserver(()=>{
    if(book.open && get('game').dataset.scene!=='world')book.close();
  }).observe(get('game'),{attributes:true,attributeFilter:['data-scene']});
})();
