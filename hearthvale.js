(() => {
  const artRoot = new URL('.',document.currentScript.src).href;
  const by = id => document.getElementById(id);
  const api = window.HearthvaleActions, fast = window.ForestFastPlay, quest = window.ForestAdventure;
  if (!api || !fast || !quest) return;
  const names = ['Mossgate','Whispering Hollow','Ancient Crossing','Emerald Heart'];
  const sites = ['Rune forge','Woodland inn','Guildhall','Heart spring'];
  const effects = ['The smith can now strengthen your heroes.','The shortcut to camp is open.','The guild’s stained glass shines again.','The spring flows again. Hearthvale is restored!'];
  const make = (tag,txt,cls) => {
    const el=document.createElement(tag);
    el.textContent=txt;
    if(cls)el.className=cls;
    return el;
  };
  const button=(txt,fn,cls)=>{
    const b=make('button',txt,cls);
    b.type='button'; b.onclick=fn; return b;
  };
  const open=button('Hearthvale',visit);
  open.id='village-open';open.setAttribute('aria-haspopup','dialog');
  open.setAttribute('aria-label','Visit Hearthvale village');
  by('world').append(open);
  const village=make('dialog','');
  village.id='hearthvale';village.setAttribute('aria-labelledby','hv-title');
  village.innerHTML=`
   <div class="hv-map">
    <div class="hv-light hv-smith"></div><div class="hv-light hv-hearth"></div>
    <div class="hv-light hv-glass"></div><div class="hv-light hv-spring"></div>
    <div class="hv-head"><div><small>THE EMERALD ROAD</small><h2 id="hv-title">Hearthvale</h2></div>
    <span id="hv-count"></span><button id="hv-gear">Armory</button><button id="hv-exit">Back to trail</button></div>
    <div id="hv-pins"></div><div id="hv-display"></div>
    <div class="hv-note"><b id="hv-news"></b><span id="hv-next"></span></div>
   </div>
   <section id="hv-panel" hidden aria-labelledby="hv-label">
    <div class="hv-row"><h3 id="hv-label"></h3><button id="hv-back">Village square</button></div>
    <div id="hv-body"></div><p role="status" id="hv-status"></p>
   </section>`;
  by('game').append(village);
  const panel=by('hv-panel'),body=by('hv-body'),map=village.querySelector('.hv-map');
  if(document.documentElement.hasAttribute('data-full-quest')){
    const travel=button('Back to trail',()=>village.close());
    travel.id='hv-return';by('hv-back').after(travel)
  }
  const state=()=>api.current?.()||fast.state, camp=()=>state().campaign;
  const home=()=>camp().forestQuest||camp().heartJourney?.quest||{};
  const beyond=()=>!!camp().heartJourney;
  const full=document.documentElement.hasAttribute('data-full-quest');
  const done=i=>camp().completed.includes('m'+i);
  const exhibit=()=>Number.isInteger(home().exhibit)&&done(home().exhibit)
    ?home().exhibit:names.findLastIndex((_,i)=>done(i));
  const pins=sites.map((name,i)=>{
    const pin=button(name,()=>show(i),'hv-pin');
    by('hv-pins').append(pin);
    return pin;
  });
  const art=i=>{
    const img=new Image();img.src=artRoot+'relic'+i+'.webp';img.alt=FOREST_ENCOUNTERS[i].enemy;return img;
  };
  let selected=0;
  function paint(){
    window.HeartExpansion?.paint(map,state());
    window.RoadHome?.square(map,state());
    const total=names.filter((_,i)=>done(i)).length;
    by('hv-count').textContent=total+' / 4 restored';
    pins.slice(0,4).forEach((pin,i)=>{
      pin.dataset.lit=done(i);
      map.classList.toggle('lit'+i,done(i));
      pin.setAttribute('aria-label',sites[i]+(done(i)?', restored':', restore after '+names[i]));
    });
    const featured=exhibit();
    by('hv-display').replaceChildren(...(featured>=0?[art(featured)]:[]));
    const missing=names.findIndex((_,i)=>!done(i));
    by('hv-news').textContent=window.RoadHome?.headline(camp())||(total?effects[total-1]:'Bring the village back to life');
    by('hv-next').textContent=done(19)?'Open the Guildhall to read it.':missing<0?'Choose a trophy for the spring.':
      missing===3&&window.RoadHome&&!home().road?.completed?'Follow Mill Road to the Moonlit Archive for the healing rite.':
      'Clear '+names[missing]+' to restore the '+sites[missing].toLowerCase()+'.';
  }
  function visit(){
    if(!state()||state().phase!=='world'||(!fast.fast()&&!(full&&beyond()))||camp().forestQuest?.road?.visit)return;
    RouteGuide.stop();
    if(!api.ready())return;
    by('hv-gear').title='Compare and equip earned rewards';
    map.style.backgroundImage='url('+artRoot+'hearthvale.webp)';
    panel.hidden=true;map.inert=false;map.classList.toggle('still',by('movement-mode').value==='still');paint();village.showModal();
  }
  api.openLetter=()=>{
    if(!camp()?.heartJourney||!done(19))return;
    visit();if(village.open)show(2);
  };
  function back(){
    panel.hidden=true;map.inert=false;paint();pins[selected].focus();
  }
  by('hv-back').onclick=back;
  by('hv-exit').onclick=()=>village.close();
  village.addEventListener('cancel',e=>{if(!panel.hidden){e.preventDefault();back()}});
  village.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();if(!e.repeat){if(panel.hidden)village.close();else back()}}});
  new MutationObserver(()=>{
    if(village.open && by('game').dataset.scene!=='world')village.close();
  }).observe(by('game'),{attributes:true,attributeFilter:['data-scene']});
  const leave=fn=>()=>{village.close();fn()};
  const status=txt=>{by('hv-status').textContent=txt};
  function show(i){
    selected=i;panel.hidden=false;map.inert=true;body.replaceChildren();status('');
    by('hv-label').textContent=sites[i]||'Armory';if(i===4)armory();
    by('hv-back').focus();
    if(i<4)window.RoadHome?.post(body,camp(),i);
    if(i===0)forge();
    if(i===1)inn();
    if(i===2)guild();
    if(i===3)museum();
    if(i===5){
      by('hv-label').textContent='Sanctuary';
      window.HeartExpansion.menu(body,state(),status);
    }
  }
  by('hv-gear').onclick=()=>show(4);
  pins.push(by('hv-gear'));
  if(full && window.HeartExpansion){
    const hub=button('Sanctuary',()=>show(5));
    hub.id='hv-sanctuary';by('hv-gear').before(hub);pins.push(hub);
  }
  function forge(){
    body.append(button('Try on equipment',()=>show(4),'hv-armory-link'));
    const c=camp();
    if(api.bankRunes){
      const label=make('label','','hv-bank');
      const check=document.createElement('input');check.type='checkbox';check.checked=c.bankRunes===true;
      label.append(check,make('span','Save runes for me to spend here'));
      body.append(label,make('small','When unchecked, the party spends available runes automatically.'));
      check.onchange=()=>{
        if(!api.bankRunes(check.checked)){check.checked=!check.checked;return}
        show(0);body.querySelector('.hv-bank input').focus();
        status(check.checked?'Future runes will wait in the forge.':'Automatic rune upgrades enabled.');
      };
    }
    if(!done(0)){
      body.append(make('p','The smith is stranded beyond the gate. Defeat the Briar Imp to open the forge, then spend your runes here to strengthen a hero.'),guide());
      return;
    }
    body.append(make('p','Power adds 3 attack damage. Vitality adds 8 maximum HP. Choose a rank to buy it with runes.'));
    const balance=make('b','');body.append(balance);
    const controls=[];
    for(const h of quest.health(state()).heroes){
      const row=make('div','','hv-ranks');
      row.append(make('strong',h.name));
      for(const kind of ['power','vitality']){
        const b=button('',()=>{
          if(!api.upgrade(h.index,kind))return;
          refresh();
          status(h.name+' gained '+kind+' rank '+c.runeLevels[h.index][kind]+'. '+by('save-status').textContent);
          if(b.disabled)by('hv-back').focus();
        });
        controls.push({h,kind,b}); row.append(b);
      }
      body.append(row);
    }
    function refresh(){
      balance.textContent=c.runes+' runes available';
      for(const {h,kind,b} of controls){
        const n=c.runeLevels[h.index][kind];
        b.disabled=n>=3||c.runes<n+1;
        b.textContent=(kind==='power'?'Power':'Vitality')+' '+n+'/3 · '+(n===3?'Max':(n+1)+(n?' runes':' rune'));
        b.setAttribute('aria-label',h.name+' '+b.textContent);
      }
    }
    refresh();
  }
  function inn(){
    const health=quest.health(state());
    let stage=0;while(camp().completed.includes('m'+stage))stage++;
    const used=camp().campStage===stage;
    body.append(make('p',!health.hurt?'Everyone is at full health.':used?'Win the next encounter to refresh your free rest.':'Rest at camp to heal the whole party for free.'));
    for(const h of health.heroes){
      const row=make('div','','hv-health');
      const meter=make('meter','');meter.max=h.max;meter.value=h.hp;meter.setAttribute('aria-label',h.name+' health');
      row.append(make('b',h.name),meter,make('span',h.hp+' / '+h.max));body.append(row);
    }
    if(beyond()&&!api.atCamp()){
      body.append(make('p','Visit your current region’s camp to rest.'),worldMap());return;
    }
    if(api.atCamp())body.append(button('Open camp supplies',leave(()=>by('open-map-party').click()),'hv-gold'));
    else if(done(1))body.append(button('Take shortcut to camp',leave(()=>by('forest-camp').click()),'hv-gold'));
    else body.append(make('p','Find the travelling camp to rest.'));
  }
  function guide(){return button('Open field guide',leave(()=>by('relic-open').click()),'hv-gold')}
  function worldMap(){
    return button(window.GuildRoads?'Open the world map':'Open 17-area map',leave(()=>JourneyGuide.openAtlas()),'hv-gold');
  }
  function guild(){
    if(full)window.GuildRoads?.inTown(body,state(),()=>village.close());
    if(full && window.HeartLegends){
      const n=HeartLegends.count(camp()),next=HeartLegends.milestones.find(([at])=>at>n);
      body.append(make('b',n+' / 17 keepsakes found','hv-milestone'),
        make('p',next?'At '+next[0]+' keepsakes: '+next[1]:'All keepsakes recovered. The party wears the golden aura.'),worldMap());
      if(beyond())return;
    }
    const next=quest.next(camp());
    body.append(make('p',next?'Review your encounters. The remaining guards are still on patrol.':'Every road is open. Revisit your victories in the field guide.'));
    sites.forEach((name,i)=>{
      body.append(make('div',(done(i)?'✓  ':'◇  ')+names[i]+'  ·  '+name,'hv-line'));
    });
    body.append(guide());
    if(next==='m3'&&window.RoadHome&&!home().road?.completed){
      body.append(make('p','Recover the healing rite to lift the thorns.'))
    }
  }
  function armory(){
    const s=state(), c=s.campaign, inv=c.equipmentLoot, E=EquipmentAppearance, loot=EquipmentLoot;
    const heroes=quest.health(s).heroes;
    const items=loot.catalog.filter(item=>/^m[0-3]$/.test(item.source)||inv.owned.includes(item.id));
    const equipped=(role,item)=>inv.loadouts[role][item.slot]===item.id;
    let role=items.find(item=>inv.owned.includes(item.id)&&item.role!==null&&!equipped(item.role,item))?.role??0;
    let choice, original=false, revision=0;
    const shell=make('div','');shell.id='armory';body.append(shell);
    const tabs=make('div','','ar-tabs'), main=make('div','','ar-main');
    const stage=make('div','','ar-stage'), list=make('div','','ar-items');
    const figure=make('div','','ar-figure'),caption=make('b',''),details=make('div','','ar-detail');
    const compare=button('',()=>{original=!original;draw()});
    const apply=button('',()=>{
      const takingOff=equipped(role,choice);
      if(!api.equip(role,choice.id)){status('Unable to change equipment right now.');return}
      original=true;paint();
      status(heroes[role].name+(takingOff?' put away ':' equipped ')+choice.name+'. '+by('save-status').textContent);
      apply.focus({preventScroll:true});
    },'hv-gold');
    shell.append(tabs,main);main.append(stage,list);stage.append(caption,figure,compare);
    for(const h of heroes){
      const tab=button(h.name,()=>{role=h.index;pick()});
      tabs.append(tab);
    }
    function pick(){
      const valid=items.filter(x=>x.role===null||x.role===role);
      choice=valid.find(x=>inv.owned.includes(x.id)&&!equipped(role,x))||valid.find(x=>equipped(role,x))||valid[0];
      original=equipped(role,choice);status('');paint();
    }
    function paint(){
      Array.from(tabs.children).forEach((t,i)=>t.setAttribute('aria-pressed',String(i===role)));
      list.replaceChildren();
      for(const item of items){
        if(item.role!==null&&item.role!==role)continue;
        const owned=inv.owned.includes(item.id),owner=inv.loadouts.findIndex(l=>l[item.slot]===item.id);
        const row=button('',()=>{
          choice=item;original=equipped(role,item);status('');paint();
          list.querySelector('[aria-pressed=true]').focus({preventScroll:true});
        },'ar-item');
        const label=make('span','');
        const icon=ItemArt.image(item,42);icon.alt='';
        label.append(make('b',item.name),make('small',!owned?'Clear '+names[Number(item.source[1])]:owner===role?'Equipped':owner>=0?'Worn by '+heroes[owner].name:'In your pack'));
        row.setAttribute('aria-pressed',String(item===choice));
        row.append(icon,label);list.append(row);
      }
      const worn=equipped(role,choice),owned=inv.owned.includes(choice.id);
      const owner=inv.loadouts.findIndex(l=>l[choice.slot]===choice.id);
      const now=E.loadout(s,role)[choice.slot];
      const current=loot.get(now)?.name||now||'starting '+choice.slot;
      details.replaceChildren(make('b',worn?loot.describe(choice):loot.comparison(c,role,choice)),
        make('span',worn?'Equipped by '+heroes[role].name: 'Replaces '+current));
      apply.textContent=!owned?'Preview only':!done(0)?'Restore the forge first':worn?'Unequip':owner>=0?'Move from '+heroes[owner].name+' to '+heroes[role].name:'Equip on '+heroes[role].name;
      apply.disabled=!owned||!done(0);
      list.append(details,apply);
      if(api.restoreAuto && c.manualSlots?.[choice.slot]){
        const auto=button('Auto-equip '+choice.slot+' gear',()=>{
          if(api.restoreAuto(choice.slot)){
            original=true;paint();status('The party will choose the best '+choice.slot+' gear again.');
            compare.focus();
          }
        },'ar-auto');
        list.append(auto);
      }
      draw();
    }
    async function draw(){
      const token=++revision,gear=E.loadout(s,role),worn=equipped(role,choice);
      if(!original)gear[choice.slot]=worn?null:choice.id;
      caption.textContent=original?'Currently equipped':worn?'Without '+choice.name:'Trying on '+choice.name;
      compare.textContent=original?(worn?'Preview without item':'Show preview'):'Show current gear';
      figure.textContent='Preparing preview…';
      try{
        const member=PartyAppearance.member(s,role);
        const pose=window.GuildRecruits?.outfit(member,gear)||
          await window.PartyMotion?.figure?.(s,role,gear)||await E.frame(member,'battle',0,role,gear);
        if(token!==revision||!shell.isConnected)return;
        pose.setAttribute('role','img');pose.setAttribute('aria-label',heroes[role].name+' · '+caption.textContent);
        figure.replaceChildren(pose);
      }catch(err){
        if(token!==revision)return;
        figure.textContent='Preview unavailable';
        console.warn('Hearthvale preview',err);
      }
    }
    pick();
  }



  if(full){
    const syncHome=()=>{
      const active=state()?.phase==='world' && beyond() && !camp().dungeon;
      open.classList.toggle('hv-later',!!active);
      open.hidden=!!state()?.campaign?.forestQuest?.road?.visit;
    };
    new MutationObserver(syncHome).observe(by('game'),{attributes:true,attributeFilter:['data-scene','data-forest-fast']});
    syncHome();
  }
  function museum(){
    body.append(make('p','Each victory brings a new statue home. Select an earned statue to stand beside the spring.'));
    const grid=make('div','','hv-grid');body.append(grid);
    sites.forEach((_,i)=>{
      const b=button('',()=>{
        if(!api.exhibit(i))return;
        for(const item of grid.children)item.setAttribute('aria-pressed',String(item===b));
        status(FOREST_ENCOUNTERS[i].enemy+' is on display. '+by('save-status').textContent);
        paint();
      });
      if(done(i))b.append(art(i));else b.append(make('strong','◇'));
      b.append(make('span',done(i)?FOREST_ENCOUNTERS[i].enemy:'Clear '+names[i]));
      b.disabled=!done(i);b.setAttribute('aria-pressed',String(exhibit()===i));grid.append(b);
    });
  }
})();
