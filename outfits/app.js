'use strict';
const $ = (id) => document.getElementById(id);
const svgNS = 'http://www.w3.org/2000/svg';
const key = 'pfeffel-outfit-raster-v1';
const groups = {tee:'T-Shirt & Polo',layer:'Hemd als Layer',pants:'Hose',shoes:'Schuhe',accessory:'Accessoires',belt:'Gürtel'};
const statusLabels = {owned:'Im Schrank',ok:'OK-Liste',rotation:'T-Shirt-Rotation',special:'Special Outfit',idea:'Styling-Idee'};
const sockLabels = {'black-high':'Hoch schwarz','white-high':'Hoch weiß','black-low':'Niedrig schwarz','white-low':'Niedrig weiß','none':'Keine'};
const categories = {tops:'Oberteile',pants:'Hosen & Shorts',shoes:'Schuhe',others:'Accessoires'};
const frames = {
  tee:[58,100,164,174],academy:[60,100,160,166],merch:[57,100,166,169],'airism-owned':[56,99,168,165], airism:[56,99,168,181], staple:[60,101,160,175], crop:[58,100,164,164], polo:[58,98,164,173],
  shirt:[58,97,164,194],slim:[61,96,158,193],
  cargo:[80,242,120,304], linen:[80,242,120,301], chino:[83,242,114,302], denim:[75,242,130,307], baggy:[68,242,144,310],
  twill:[79,242,122,151],easy:[80,242,120,128],shoe:[87,520,106,53],
  cap:[103,16,74,43],watch:[197,270,18,9],ring:[199,297,9,5],onyx:[67,298,9,5],chain:[118,94,44,37],belt:[98,244,84,13]
};
let data, items, state, opener, raster, displayedAsset='', composer, renderSeq=0, lookFilter='', lookGroup='new', showMixed=false, storedLooks=[], pieceNotes=[], pickSlot='', tab='fit', activeRail='', topTab='tee', lookIndex=-1;
const filters={category:new Set(),color:new Set(),status:new Set(),coverage:new Set()};
const base = {tee:'polo',layer:'',pants:'denim',shoes:'reebok',socks:'white-low',teeTuck:false,layerTuck:false,open:false,rolled:true,extras:[],belt:''};
const find = (id) => items.get(id);
const valid = (id,slot) => find(id)?.slot === slot;
const el = (tag, text, cls) => { const x = document.createElement(tag); if(text!==undefined) x.textContent=text; if(cls) x.className=cls; return x; };
const svg = (tag, attrs) => { const x = document.createElementNS(svgNS,tag); for(const [k,v] of Object.entries(attrs)) x.setAttribute(k,v); return x; };
const button = (text, fn, pressed) => { const x=el('button',text); x.type='button'; x.onclick=fn; if(pressed!==undefined) x.setAttribute('aria-pressed',pressed); return x; };

function clean(raw) {
  const s={...base,...raw};
  for (const slot of ['tee','pants','shoes']) if(!valid(s[slot],slot)) s[slot]=base[slot];
  if(!valid(s.layer,'layer')) s.layer='';
  if(!valid(s.belt,'belt') || !find(s.pants)?.belt) s.belt='';
  if(!Object.hasOwn(sockLabels,s.socks)) s.socks=base.socks;
  for(const flag of ['teeTuck','layerTuck','open']) s[flag]=s[flag]===true;
  s.rolled=find(s.layer)?.shortSleeve?true:s.rolled!==false;
  if(!s.layer){s.open=false;s.layerTuck=false;s.rolled=true;}
  s.extras=Array.isArray(s.extras)?[...new Set(s.extras.filter(x=>valid(x,'accessory')))]:[];
  return s;
}
function status(item) { return statusLabels[item.status] || item.status; }
function choose(slot,id) {
  const patch = {[slot]:id};
  if (slot==='layer' && state.layer!==id) Object.assign(patch,{open:false,layerTuck:false,rolled:true});
  set(patch);
}
function set(patch, {replace=false, focus=null}={}) {
  state=clean({...replace?base:state,...patch});
  try { localStorage.setItem(key,JSON.stringify(state)); } catch {}
  draw(); updateRail();
  if($('picker').open) drawPicker();
  if(focus) document.getElementById(focus)?.focus({preventScroll:true});
}
function setTab(next) {
  tab=next;
  $('fit').hidden=next!=='fit';
  $('closet').hidden=next!=='closet';
  document.querySelectorAll('[data-tab]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.tab===next));
  if(next==='closet') {drawFilters();drawInventory();}
  window.scrollTo(0,0);
}
function localList(name){
  try {const value=JSON.parse(localStorage.getItem(name)||'[]');return Array.isArray(value)?value:[];}catch{return [];}
}
function saveList(name,value){try{localStorage.setItem(name,JSON.stringify(value));return true;}catch{return false;}}
const lookStore=key+'-saved';
const pieceStore=key+'-pieces';
function visiblePieceIds(s){
  return [s.layer,(!s.layer||s.open)?s.tee:'',s.pants,s.shoes,s.belt,...s.extras].filter(Boolean);
}
function looksFor(id){return raster.entries.filter(x=>visiblePieceIds(x.state).includes(id));}
const lookGroups={
  owned:{name:'Bestehender Schrank',help:'Alle sichtbaren Teile sind bereits in deinem Schrank.'},
  new:{name:'Neue Basics',help:'Diese Outfits bestehen nur aus Teilen der OK-Liste.'},
  special:{name:'Special Outfits',help:'Die zwei Looks aus deinem Sommer-Guide.'}
};
function categoryForLook(look){
  if(look.specialId)return 'special';
  const worn=visiblePieceIds(look.state);
  if(worn.every(id=>find(id)?.status==='owned'))return 'owned';
  return worn.every(id=>data.okList.includes(id))?'new':'mixed';
}
function currentLookGroups(){
  const matches=lookFilter?looksFor(lookFilter):raster.entries;
  const groups={owned:[],new:[],mixed:[],special:[]};
  for(const look of matches){
    const k=categoryForLook(look);
    if(k==='special'){
      const details=data.specialLooks.find(x=>x.id===look.specialId);
      if(details)groups.special.push({...details,outfit:look});
    }else groups[k].push(look);
  }
  return groups;
}
function usesRemovedPiece(s){
  return ['tee','layer','pants','shoes','belt'].some(k=>data.removedIds.includes(s[k]))||
    (Array.isArray(s.extras)&&s.extras.some(id=>data.removedIds.includes(id)));
}
function persistLooks(){
  const saved=localList(lookStore).filter(x=>x&&typeof x==='object'&&usesRemovedPiece(x));
  return saveList(lookStore,[...storedLooks,...saved]);
}
function renderSave(){
  const pressed=storedLooks.some(x=>window.OutfitRaster.stateKey(x)===window.OutfitRaster.stateKey(state));
  $('save-look').setAttribute('aria-pressed',String(pressed));
  $('save-look').textContent=pressed?'Gemerkt':'Look merken';
}
function saveSelection(){
  const id=window.OutfitRaster.stateKey(state);
  const ix=storedLooks.findIndex(x=>window.OutfitRaster.stateKey(x)===id);
  if(ix<0){if(storedLooks.length>=60){$('announce').textContent='Die Merkliste ist voll.';return;}storedLooks.push(clean(state));}
  else storedLooks.splice(ix,1);
  const written=persistLooks();
  renderSave();$('announce').textContent=(ix<0?'Look gemerkt.':'Look entfernt.')+(written?'':' Nur bis zum Schließen dieser Seite.');
}
function choiceSummary(s){
  const top=find(s.tee),outer=find(s.layer),pant=find(s.pants),shoes=find(s.shoes);
  const names=[outer?.name,(!outer||s.open)?top?.name:null,pant?.name,shoes?.name].filter(Boolean);
  const detail=s.layer?[s.open?'offen':'zu',s.layerTuck?'eingesteckt':'locker',outer?.shortSleeve?'kurze Ärmel':s.rolled?'Ärmel gekrempelt':'Ärmel lang']:[s.teeTuck?'eingesteckt':'locker'];
  const extras=[...s.extras.map(x=>find(x)?.name),s.belt?find(s.belt)?.name:null].filter(Boolean);
  return [...names,...detail,sockLabels[s.socks],...extras].filter(Boolean).join(' · ');
}
async function draw() {
  const n=++renderSeq, selected=raster.match(state), asset=selected?.asset||'';
  const image=$('outfit-render'),canvas=$('mix-canvas'),empty=$('render-empty'),fig=$('figure'),label=$('render-status');
  const detail=choiceSummary(state);
  empty.hidden=true;renderSave();
  if(selected){
    composer.cancel();canvas.hidden=true;
    image.alt='Geprüfte Illustration: '+detail;
    if(asset!==displayedAsset){displayedAsset=asset;image.src=asset;}
    image.hidden=false;label.hidden=false;label.textContent='Geprüfter Look';
    fig.dataset.mode='exact';fig.setAttribute('aria-busy','false');
    return;
  }
  displayedAsset='';image.hidden=true;image.removeAttribute('src');
  canvas.setAttribute('aria-label','Kombinierte Vorschau: '+detail);
  label.hidden=false;label.textContent='Baukasten · Vorschau';
  fig.dataset.mode='mix';fig.setAttribute('aria-busy','true');
  try {
    const shown=await composer.paint(state);
    if(n!==renderSeq||!shown)return;
    canvas.hidden=false;fig.setAttribute('aria-busy','false');
  } catch {
    if(n!==renderSeq)return;
    fig.setAttribute('aria-busy','false');canvas.hidden=true;empty.hidden=false;label.hidden=true;
    $('selection-summary').textContent=detail;
    $('verified-look').onclick=draw;
  }
}

function card(item,click,selected,caption) {
  const card=button('',click,selected);
  card.className='item';
  const pic=el('span',undefined,'product-img');
  if(item.preview){
    const thumb=el('img');thumb.src=item.preview;thumb.alt='';thumb.loading='lazy';pic.append(thumb);
  }else if(item.id)pic.append(window.OutfitContours.thumb(item));
  else pic.append(el('span',item.name));
  const info=el('span',undefined,'item-info');
  info.append(el('strong',item.name,'item-name'));
  if(item.status)info.append(el('span',[status(item),item.color,item.quantity?item.quantity+'× vorhanden':''].filter(Boolean).join(' · '),'item-meta'));
  if(item.note)info.append(el('span',item.note,'item-meta'));
  if(selected){const mark=el('span','✓','picked');mark.setAttribute('aria-hidden','true');pic.append(mark);}
  card.setAttribute('aria-label',item.name);
  card.append(pic,info);return card;
}
const railLabels={head:'Kopf',tops:'Shirts',pants:'Hose',shoes:'Schuhe',socks:'Socken',extras:'Extras',looks:'Looks'};
const paths={
  head:'M3 15h18c-1.5-2.2-3.1-3.1-5-3H4m0 0v3m0-3V10a6 6 0 0 1 6-6h1a6 6 0 0 1 6 6v2',
  tops:'M8 4 3 7l2 5 3-1v9h8v-9l3 1 2-5-5-3a4 4 0 0 1-8 0Z',
  pants:'M7 4h10l1 16h-5l-1-8-1 8H6L7 4Zm0 4h10',
  shoes:'M3 12v5c0 1 .7 2 2 2h14c1.1 0 2-.9 2-2 0-1.3-.8-2.3-2-2.7l-4-1.5-2-4h-3L8 13H6l-3-1Zm0 5h18',
  socks:'M10 3h7v10c0 2-1 3-3 4l-5 3a3 3 0 0 1-3-5l4-3V3Zm0 3h7',
  extras:'M9 8 10 3h4l1 5M9 16l1 5h4l1-5m2-4a5 5 0 1 1-10 0 5 5 0 0 1 10 0Zm-5-2v2l1.5 1',
  looks:'m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5'
};
const railCaptions={head:'Kopfbedeckung',tops:'Oberteile',pants:'Hosen und Shorts',shoes:'Schuhe',socks:'Socken',extras:'Accessoires',looks:'Start-Looks'};
function getHead(){return state.extras.find(id=>find(id)?.shape==='cap')||'';}
function putHead(id){set({extras:[...state.extras.filter(x=>find(x)?.shape!=='cap'),...(id?[id]:[])]});}
function showExtra(id,yes){set({extras:yes?[...state.extras,id]:state.extras.filter(x=>x!==id)});}
function syncRail(slot){
  activeRail=slot;
  updateRail();
}
function updateRail(){
  for(const b of document.querySelectorAll('[data-picker]')){
    const slot=b.dataset.picker;
    b.classList.toggle('rail-active',slot===activeRail);
    b.classList.toggle('has-piece',slot==='head'&&!!getHead()||slot==='extras'&&!!(state.belt||state.extras.some(x=>find(x)?.shape!=='cap')));
  }
}
function gesture(target, callback, distance=29){
  let start=null, suppressAt=0;
  target.addEventListener('pointerdown',e=>{if(target.id==='figure'&&e.target.closest?.('button,a,input,select'))return;if(e.isPrimary&&e.button===0){start={x:e.clientX,y:e.clientY,id:e.pointerId};target.setPointerCapture?.(e.pointerId);}});
  target.addEventListener('pointercancel',()=>{start=null;});
  target.addEventListener('pointerup',e=>{
    if(!start||e.pointerId!==start.id)return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;start=null;
    if(Math.abs(dx)>=distance&&Math.abs(dx)>Math.abs(dy)*1.4){
      suppressAt=performance.now();callback(dx<0?1:-1);
    }
  });
  target.addEventListener('click',e=>{if(suppressAt&&performance.now()-suppressAt<400){e.preventDefault();e.stopImmediatePropagation();}},true);
}
function mountRail(id,slots){
  $(id).replaceChildren(...slots.map(slot=>{
    const b=button('',()=>openPicker(slot));
    b.id='rail-'+slot;b.dataset.picker=slot;
    b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-label',railCaptions[slot]);
    if(slot==='looks') b.classList.add('looks');
    const icon=svg('svg',{viewBox:'0 0 24 24','aria-hidden':'true',fill:'none',stroke:'currentColor','stroke-width':1.7,'stroke-linecap':'round','stroke-linejoin':'round'});
    icon.append(svg('path',{d:paths[slot]}));b.append(icon,el('span',railLabels[slot]));
    if(slot!=='extras'){
      gesture(b,dir=>cycle(slot,dir));
      b.addEventListener('keydown',e=>{
        if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();cycle(slot,e.key==='ArrowRight'?1:-1);}
      });
    }
    return b;
  }));
}
function applyLook(look){
  if(tab!=='fit'){setTab('fit');opener='rail-looks';}
  lookIndex=data.presets.findIndex(x=>x.id===look.id);
  set(look.state,{replace:true});
  $('announce').textContent=look.label;
}
function setLook(i) {
  lookIndex=(i+data.presets.length)%data.presets.length;
  set(data.presets[lookIndex].state,{replace:true});
  $('announce').textContent=data.presets[lookIndex].name;
}
const idsFor=(slot)=>data.items.filter(d=>d.slot===slot).map(d=>d.id);
function cycle(slot,dir){
  syncRail(slot);
  if(slot==='looks'){
    if(pickSlot==='looks'&&$('picker').open){
      const groups=currentLookGroups();
      const pool=lookGroup==='special'?groups.special.map(x=>x.outfit):lookGroup==='new'&&showMixed?[...groups.new,...groups.mixed]:groups[lookGroup];
      if(!pool.length)return;
      const curr=pool.findIndex(x=>x.id===raster.match(state)?.id);
      const next=pool[curr<0?(dir>0?0:pool.length-1):(curr+dir+pool.length)%pool.length];
      return applyLook(next);
    }
    return setLook(lookIndex<0?(dir>0?0:data.presets.length-1):lookIndex+dir);
  }
  if(slot==='extras') return;
  const type=slot==='tops'?topTab:slot;
  const stock=type==='socks'?Object.keys(sockLabels):type==='head'?['',...data.items.filter(x=>x.slot==='accessory'&&x.shape==='cap').map(x=>x.id)]:type==='layer'?['',...idsFor(type)]:idsFor(type);
  if(!stock.length) return;
  const current=type==='head'?getHead():state[type];
  const next=stock[(stock.indexOf(current)+dir+stock.length)%stock.length];
  if(type==='head') putHead(next);
  else if(type==='socks') set({socks:next});
  else choose(type,next);
  $('announce').textContent= type==='socks'?sockLabels[next]:find(next)?.name||'Ohne';
}
function chip(text,pressed,fn,key){
  const b=button(text,fn,pressed);b.className='chip';if(key)b.id=key;return b;
}
function toggleField(label,flag,options){
  const f=el('fieldset',undefined,'edit-line'),c=el('div',undefined,'chips');
  f.append(el('legend',label),c);
  c.append(...options.map(([v,t])=>{
    const id='ui-'+flag+'-'+v;
    return chip(t,state[flag]===v,()=>set({[flag]:v},{focus:id}),id);
  }));
  return f;
}
function cycler(slot){
  const c=el('div',undefined,'cycler');
  for(const [dir,t,label] of [[-1,'‹','Vorherige Option'],[1,'›','Nächste Option']]){
    const id='cycle-'+(dir<0?'prev':'next');
    const b=button(t,()=>{cycle(slot,dir);$(id)?.focus({preventScroll:true});});
    b.id=id;b.setAttribute('aria-label',label);c.append(b);
  }
  return c;
}
function addActualDetail(root){
  const d=raster.match(state)?.detail;
  if(!d||!/^art\/detail-[a-z0-9-]+\.webp$/.test(d.asset))return;
  const z=el('figure',undefined,'render-detail'),im=el('img');im.alt=d.label+' im geprüften Look';im.src=d.asset;
  z.append(im,el('figcaption',d.label+' · Ausschnitt aus der Anprobe'));root.append(z);
}
function drawPicker(){
  const root=$('options');root.replaceChildren();
  const slot=pickSlot;
  if(slot==='extras'){
    const access=el('div',undefined,'cards accessory-cards');
    for(const item of data.items.filter(x=>x.slot==='accessory'&&x.shape!=='cap')){
      const id='extra-'+item.id;
      const choice=card(item,()=>{
        showExtra(item.id,!state.extras.includes(item.id));$(id)?.focus({preventScroll:true});
      },state.extras.includes(item.id));
      choice.id=id;access.append(choice);
    }
    root.append(access);addActualDetail(root);
    root.append(el('p','Accessoires werden mit dem Outfit kombiniert. Lange Ärmel können die Uhr verdecken.','hint'));
    const g=el('fieldset',undefined,'edit-group belt-group'), cs=el('div',undefined,'cards accessory-cards');g.append(el('legend','Gürtel'));
    if(find(state.pants).belt){
      for(const item of [{id:'',name:'Kein Gürtel'},...data.items.filter(x=>x.slot==='belt')]){
        const bid='pickbelt-'+item.id;
        const b=card(item,()=>set({belt:item.id},{focus:bid}),state.belt===item.id);b.id=bid;cs.append(b);
      }
      g.append(cs,el('p','Kann bei einem Oberteil über der Hose verdeckt sein.','hint'));
    } else g.append(el('p','Wähle eine Hose mit Schlaufen, um einen Gürtel anzuprobieren.','hint'));
    root.append(g);return;
  }
  const bar=el('div',undefined,'picker-bar');root.append(bar);
  if(slot==='tops'){
    const nav=el('div',undefined,'chips');bar.append(nav);
    for(const [id,title] of [['tee','T-Shirts & Polos'],['layer','Hemden']]){
      nav.append(chip(title,topTab===id,()=>{topTab=id;drawPicker();$('mode-'+id).focus({preventScroll:true});},'mode-'+id));
    }
  }
  bar.append(cycler(slot));
  if(slot==='socks'){
    const zone=el('div',undefined,'chips');
    for(const [v,t] of Object.entries(sockLabels)){const id='sock-'+v;zone.append(chip(t,state.socks===v,()=>set({socks:v},{focus:id}),id));}
    root.append(zone);return;
  }
  if(slot==='looks'){
    const groups=currentLookGroups();
    const entries=groups[lookGroup];
    const zone=el('div',undefined,'look-list');
    zone.setAttribute('aria-label',lookGroups[lookGroup].name);
    if(lookFilter){
      root.append(el('p','Geprüfte Looks mit '+find(lookFilter)?.name,'hint'));
      root.append(chip('Alle Looks',undefined,()=>{lookFilter='';showMixed=false;drawPicker();}));
    }
    const nav=el('div',undefined,'chips look-groups');
    nav.setAttribute('role','group');nav.setAttribute('aria-label','Komplette Looks');
    for(const [id,group] of Object.entries(lookGroups)){
      if(lookFilter&&id==='special'&&!groups.special.length)continue;
      const key='look-group-'+id;
      const b=chip(group.name+' · '+groups[id].length,lookGroup===id,()=>{
        lookGroup=id;showMixed=!!lookFilter&&id==='new'&&!groups.new.length;
        drawPicker();$(key)?.focus({preventScroll:true});
      },key);
      nav.append(b);
    }
    root.append(nav,el('p',lookGroups[lookGroup].help,'hint look-group-hint'));
    function populate(target,looks){
      for(const d of looks){
        const b=button('',()=>{applyLook(d);$('picker').close();});
        b.className='look-card';b.setAttribute('aria-label',d.label);
        const im=el('img');im.src=d.asset;im.alt='';im.loading='lazy';im.width=104;im.height=240;
        b.append(im,el('span',d.label));target.append(b);
      }
    }
    if(entries.length){populate(zone,lookGroup==='special'?entries.map(x=>x.outfit):entries);root.append(zone);}
    else if(lookGroup!=='new'||!groups.mixed.length)root.append(el('p','Keine geprüften Looks in dieser Gruppe.','hint'));
    if(lookGroup==='new'&&groups.mixed.length){
      const more=el('details',undefined,'mixed-looks');more.open=showMixed;
      more.append(el('summary','Weitere Kombinationen · '+groups.mixed.length),
        el('p','Mit Teilen aus deinem Schrank oder aus der T-Shirt-Rotation.','hint'));
      more.ontoggle=()=>{if(more.isConnected)showMixed=more.open;};
      const mixed=el('div',undefined,'look-list');populate(mixed,groups.mixed);more.append(mixed);
      root.append(more);
    }
    if(!lookFilter&&storedLooks.length){
      const saved=el('details',undefined,'saved-list');
      saved.append(el('summary','Meine gemerkten Looks · '+storedLooks.length));
      storedLooks.forEach(st=>{
        const item=el('div',undefined,'saved-row');
        item.append(button((raster.match(st)?'Geprüfter Look · ':'Baukasten · ')+choiceSummary(st),()=>{set(st,{replace:true});$('picker').close();}));
        item.append(button('Entfernen',()=>{storedLooks=storedLooks.filter(x=>x!==st);persistLooks();renderSave();drawPicker();}));
        saved.append(item);
      });
      root.append(saved);
    }
    if(!lookFilter)root.append(chip('Auswahl zurücksetzen',undefined,()=>{lookIndex=-1;set(base,{replace:true});$('picker').close();}));
    return;
  }
  if(slot==='tops'){
    const g=el('div',undefined,'edit-group');
    if(topTab==='tee') g.append(toggleField('T-Shirt am Bund','teeTuck',[[false,'Über der Hose'],[true,'In der Hose']]));
    else if(state.layer){
      g.append(toggleField('Hemd','open',[[false,'Zu'],[true,'Offen']]),toggleField('Hemd am Bund','layerTuck',[[false,'Über der Hose'],[true,'In der Hose']]));
      if(find(state.layer).rolledAsset) g.append(toggleField('Ärmel','rolled',[[true,'Gekrempelt'],[false,'Lang']]));
    }
    if(state.layer){
      const tuck=g.querySelector('#ui-teeTuck-false, #ui-layerTuck-false')?.parentElement;
      const remove=chip('Hemd ausziehen',undefined,()=>{
        topTab='tee'; choose('layer',''); $('mode-tee')?.focus({preventScroll:true});
      },'remove-layer');
      remove.classList.add('remove-layer');tuck?.append(remove);
    }
    if(g.children.length)root.append(g);
  }
  const type=slot==='tops'?topTab:slot;
  const none={id:'',name:type==='head'?'Ohne Cap':'Ohne Hemd'};
  const list=type==='head'?[none,...data.items.filter(x=>x.slot==='accessory'&&x.shape==='cap')]:type==='layer'?[none,...data.items.filter(x=>x.slot==='layer')]:data.items.filter(x=>x.slot===type);
  const current=type==='head'?getHead():state[type];
  const cards=el('div',undefined,'cards');
  for(const i of list) cards.append(card(i,()=>{
    if(type==='head') putHead(i.id);else choose(type,i.id);
    $('picker').close();
  },current===i.id,current===i.id?'Ausgewählt':'Anprobieren'));
  root.append(cards);if(slot==='head')addActualDetail(root);
}
function openPicker(slot,filter='',from=''){
  lookFilter=slot==='looks'?filter:'';pickSlot=slot;opener=from||'rail-'+slot;
  if(slot==='looks'){
    showMixed=false;
    if(filter){
      const groups=currentLookGroups();
      lookGroup=groups.owned.length?'owned':(groups.new.length||groups.mixed.length||!groups.special.length)?'new':'special';
      showMixed=lookGroup==='new'&&!groups.new.length;
    }
  }
  syncRail(slot);$('picker-title').textContent=railCaptions[slot];
  drawPicker();$('picker').showModal();
}
function category(d){return d.slot==='tee'||d.slot==='layer'?'tops':d.slot==='belt'||d.slot==='accessory'?'others':d.slot;}
function drawFilters(){
  const rows=[['category','Kategorie',Object.entries(categories)],['color','Farbe',[...new Set(data.items.map(i=>i.color))].sort((a,b)=>a.localeCompare(b,'de')).map(x=>[x,x])],['status','Status',Object.entries(statusLabels)],['coverage','Anprobe',[['rendered','Mit geprüftem Look'],['pending','Noch ohne Look']]]];
  document.querySelector('.filters').replaceChildren(...rows.map(([key,label,opts])=>{
    const wrap=el('div',undefined,'filter-row'), c=el('div',undefined,'chips');
    c.setAttribute('role','group');c.setAttribute('aria-label',label);
    wrap.append(el('h2',label),c);
    for(const [j,[v,text]] of opts.entries()){
      const id='filter-'+key+'-'+j;
      const b=chip(text,filters[key].has(v),()=>{
        const chosen=filters[key];
        if(chosen.has(v))chosen.delete(v); else chosen.add(v);
        drawFilters();drawInventory();$(id)?.focus({preventScroll:true});
      },id);
      if(key==='color')b.prepend(el('span',undefined,'color-dot color-'+v));
      c.append(b);
    }
    return wrap;
  }));
  $('clear-filters').hidden=!Object.values(filters).some(x=>x.size);
}
function drawInventory(){
  const has=(key,v)=>!filters[key].size||filters[key].has(v);
  const coverage=i=>looksFor(i.id);
  const visible=data.items.filter(i=>has('category',category(i))&&has('color',i.color)&&has('status',i.status)&&has('coverage',coverage(i).length?'rendered':'pending'));
  $('inventory-coverage').textContent=data.items.length+' Teile · '+data.items.filter(x=>coverage(x).length).length+' mit geprüftem Look';
  $('result').textContent=visible.length?visible.length+(visible.length===1?' Teil':' Teile'):'Keine Teile für diese Filter.';
  $('cards').replaceChildren(...visible.map(d=>{
    const tile=el('article',undefined,'closet-tile');
    const tabcard=card(d,()=>use(d),undefined,'Anprobieren');tile.append(tabcard);
    const count=coverage(d).length;
    if(count){
      const b=button(count+(count===1?' geprüfter Look':' geprüfte Looks'),()=>openPicker('looks',d.id,'closet-look-'+d.id));
      b.id='closet-look-'+d.id;b.className='item-coverage';b.setAttribute('aria-label',count+(count===1?' geprüfter Look für ':' geprüfte Looks für ')+d.name);tile.append(b);
    }else tile.append(el('p','Noch ohne geprüften Look','item-coverage pending'));
    return tile;
  }));
}
function showPieceNotes(){
  const ul=$('piece-list');ul.replaceChildren(...pieceNotes.map((d,i)=>{
    const li=el('li',undefined,'saved-row');
    const del=button('Entfernen',()=>{pieceNotes.splice(i,1);saveList(pieceStore,pieceNotes);showPieceNotes();});
    li.append(el('span',[d.name,d.slot,d.note].filter(Boolean).join(' · ')),del);return li;
  }));
  $('piece-export').disabled=!pieceNotes.length;
}
function initPieceNotes(){
  $('new-piece').onclick=()=>{showPieceNotes();$('piece-form').showModal();};
  $('piece-close').onclick=()=>$('piece-form').close();
  $('piece-form').addEventListener('close',()=>$('new-piece').focus());
  $('piece-add').onclick=()=>{
    const name=$('piece-name').value.trim(),note=$('piece-note').value.trim(),slot=$('piece-slot').value;
    if(!name){$('piece-feedback').textContent='Bitte gib dem Teil einen Namen.';$('piece-name').focus();return;}
    if(pieceNotes.length>=50){$('piece-feedback').textContent='Die Liste ist voll. Bitte exportieren oder einen Eintrag entfernen.';return;}
    pieceNotes.push({name,slot,note});
    const ok=saveList(pieceStore,pieceNotes);
    $('piece-feedback').textContent=ok?'Teil auf diesem Gerät vorgemerkt.':'Teil bis zum Schließen dieser Seite vorgemerkt.';
    $('piece-name').value='';$('piece-note').value='';showPieceNotes();
  };
  $('piece-export').onclick=()=>{
    if(!pieceNotes.length)return;
    const file=new Blob([JSON.stringify({schema:1,pendingPieces:pieceNotes},null,2)],{type:'application/json'});
    const url=URL.createObjectURL(file),a=el('a');a.href=url;a.download='Neue-Outfit-Teile.json';
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
}
function use(d){
  setTab('fit');
  if(d.slot==='belt'){
    if(find(state.pants).belt)set({belt:d.id});
    openPicker('extras');
  }else if(d.slot==='accessory'){
    if(d.shape==='cap')putHead(d.id);else showExtra(d.id,true);
  }else{
    if(d.slot==='tee'||d.slot==='layer') topTab=d.slot;
    choose(d.slot,d.id);
  }
  if(!$('picker').open)document.querySelector('[data-tab="fit"]').focus({preventScroll:true});
}
async function init(){
  const [r,rd,m]=await Promise.all([fetch('./data.json?v=20261206'),fetch('./renders.json?v=20261206'),fetch('./mix-full/manifest.json?v=20261206')]);
  if(!r.ok||!rd.ok||!m.ok)throw new Error('inventory');
  data=await r.json();items=new Map(data.items.map(d=>[d.id,d]));
  raster=window.OutfitRaster.build(await rd.json());
  composer=window.OutfitComposer.create(await m.json(),$('mix-canvas'));
  data.presets=raster.entries.filter(x=>!x.specialId).sort((a,b)=>{
    const rank={new:0,owned:1,mixed:2};
    return rank[categoryForLook(a)]-rank[categoryForLook(b)];
  }).map(x=>({id:x.id,name:x.label,state:x.state}));
  $('outfit-render').addEventListener('error',()=>{
    if($('figure').dataset.mode!=='exact')return;
    $('outfit-render').hidden=true;$('render-status').hidden=true;$('render-empty').hidden=false;
    $('selection-summary').textContent='Das Bild konnte nicht geladen werden.';
    $('verified-look').textContent='Erneut laden';
    $('verified-look').onclick=()=>{displayedAsset='';draw();};
  });
  let raw={};
  try{raw=JSON.parse(localStorage.getItem(key)||'{}');}catch{}
  state=clean(!raw||usesRemovedPiece(raw)?base:raw);
  storedLooks=localList(lookStore).slice(0,60).filter(x=>x&&typeof x==='object'&&!usesRemovedPiece(x)).map(clean);
  pieceNotes=localList(pieceStore).slice(0,50).filter(x=>x&&typeof x.name==='string');
  $('save-look').onclick=saveSelection;initPieceNotes();
  mountRail('left',['head','tops','pants','shoes']);
  mountRail('right',['socks','extras','looks']);
  gesture($('figure'),dir=>cycle('looks',dir),40);
  for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>setTab(b.dataset.tab);
  $('clear-filters').onclick=()=>{Object.values(filters).forEach(x=>x.clear());drawFilters();drawInventory();document.querySelector('.filter-row button')?.focus({preventScroll:true});};
  $('close-picker').onclick=()=>$('picker').close();
  $('picker').addEventListener('close',()=>$(opener)?.focus({preventScroll:true}));
  $('picker').addEventListener('click',e=>{if(e.target===$('picker')){const r=$('picker').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('picker').close();}});
  draw();updateRail();
}
init().catch(()=>{$('error').hidden=false;$('fit').hidden=true;});
