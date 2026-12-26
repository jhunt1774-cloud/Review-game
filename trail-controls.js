(() => {
  const fast = window.ForestFastPlay;
  if (!fast || !window.RouteGuide) return;
  const css = document.createElement('style');
  css.textContent = `
  #forest-mini-toggle {display:flex;align-items:center;justify-content:space-between}
  #trail-count {font:700 13px system-ui;color:#ffe7a6}
  #trail-meter {display:flex;gap:3px;background:#102b26;padding:0 9px 6px}
  #trail-meter i {flex:1;height:5px;border-radius:4px;background:#526e66}
  #trail-meter .cleared {background:#78edbf}
  #trail-meter .next {background:#ffda80}
  #game #forest-location-map #trail-stop {width:100%;min-height:44px;color:#fff4da;background:#743524;border:1px solid #efb987;border-radius:0;font:700 16px system-ui}
  #trail-stop:focus-visible {outline:3px solid white;outline-offset:-5px}
  #trail-stop[hidden],#forest-location-map[data-walking=true] #forest-next-stop {display:none!important}`;
  document.head.append(css);
  let box, stop, meter, toggle, count;
  function refresh() {
    const s = fast.state;
    if (!s || !fast.fast(s)) return;
    const panel = document.getElementById('forest-location-map');
    if (!panel) return;
    if (box !== panel) {
      box = panel;
      toggle = box.querySelector('#forest-mini-toggle');
      count = document.createElement('span');
      count.id = 'trail-count';
      meter = document.createElement('div');
      meter.id = 'trail-meter';
      meter.setAttribute('aria-hidden','true');
      for (let i=0;i<4;i++) meter.append(document.createElement('i'));
      stop = document.createElement('button');
      stop.id = 'trail-stop';
      stop.type = 'button';
      stop.textContent = '■  Stop walking';
      stop.onclick = () => RouteGuide.stop();
      toggle.after(meter,stop);
      toggle.addEventListener('click',refresh);
    }
    if (!count.isConnected) toggle.append(count);
    const next = ForestAdventure.next(s.campaign);
    let total = 0;
    for (let i=0;i<4;i++) {
      const id = 'm'+i, cleared = s.campaign.completed.includes(id);
      total += Number(cleared);
      const cls = cleared ? 'cleared' : next===id ? 'next' : '';
      if (meter.children[i].className !== cls) meter.children[i].className = cls;
    }
    const label = total+' / 4 cleared';
    if (count.textContent !== label) count.textContent = label;
    walking();
  }
  function walking() {
    if (!box) return;
    const active = fast.fast() && fast.state.phase==='world' && MouseNavigation.path.length>0;
    if (box.dataset.walking === String(active)) return;
    const go = box.querySelector('#forest-next-stop');
    const focused = document.activeElement;
    box.dataset.walking = String(active);
    stop.hidden = !active;
    if (active && focused===go) stop.focus({preventScroll:true});
    if (!active && focused===stop) (go.hidden ? toggle : go).focus({preventScroll:true});
  }
  for (const [owner,update] of [[fast,refresh],[RouteGuide,walking]]) {
    const original = owner.sync;
    owner.sync = function(...args) {
      const result = original.apply(this,args);
      update();
      return result;
    };
  }
  refresh();
})();
