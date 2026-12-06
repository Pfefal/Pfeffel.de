'use strict';
const $ = (id) => document.getElementById(id);
const svgNS = 'http://www.w3.org/2000/svg';
const key = 'pfeffel-outfits-v1';
const groups = {tee:'T-Shirt & Polo',layer:'Hemd als Layer',pants:'Hose',shoes:'Schuhe',accessory:'Accessoires',belt:'Gürtel'};
const statusLabels = {owned:'Im Schrank',ok:'OK-Liste',rotation:'T-Shirt-Rotation',idea:'Styling-Idee'};
const sockLabels = {'black-high':'Hoch schwarz','white-high':'Hoch weiß','black-low':'Niedrig schwarz','white-low':'Niedrig weiß','none':'Keine'};
const categories = {tops:'Oberteile',pants:'Hosen & Shorts',shoes:'Schuhe',others:'Accessoires'};
const frames = {
  tee:[58,100,164,174],academy:[60,100,160,166],merch:[57,100,166,169],'airism-owned':[56,99,168,165], airism:[56,99,168,181], staple:[60,101,160,175], crop:[58,100,164,164], polo:[58,98,164,173],
  shirt:[58,97,164,194],slim:[61,96,158,193],
  cargo:[80,242,120,304], linen:[80,242,120,301], chino:[83,242,114,302], denim:[75,242,130,307], baggy:[68,242,144,310],
  twill:[79,242,122,151],easy:[80,242,120,128],shoe:[87,520,106,53],
  cap:[103,16,74,43],watch:[197,270,18,9],ring:[199,297,9,5],onyx:[67,298,9,5],chain:[118,94,44,37],belt:[98,244,84,13]
};
let data, fitted, items, state, opener, pickSlot='', tab='fit', activeRail='', topTab='tee', lookIndex=-1;
const filters={category:new Set(),color:new Set(),status:new Set()};
const base = {tee:'tee-black',layer:'',pants:'cargo-black',shoes:'vans',socks:'black-high',teeTuck:false,layerTuck:false,open:false,rolled:true,extras:[],belt:''};
const find = (id) => items.get(id);
const valid = (id,slot) => find(id)?.slot === slot;
const asset = (name) => /^[a-z0-9-]+$/.test(name) ? './art/'+name+'.webp' : '';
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
  s.rolled=s.rolled!==false;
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
function image(name,frame,clip) {
  const [x,y,width,height]=frame;
  return svg('image',{href:asset(name),x,y,width,height,preserveAspectRatio:'none',...(clip?{'clip-path':'url(#'+clip+')'}:{})});
}
function clip(def,id,d) { const c=svg('clipPath',{id,clipPathUnits:'userSpaceOnUse'}); c.append(svg('path',{d,'fill-rule':'evenodd','clip-rule':'evenodd'}));def.append(c); }
function shoeSocks() {
  const tall=state.socks.endsWith('high'), white=state.socks.startsWith('white');
  const color=white?'#f3f0e9':'#29272a', edge=white?'#cbc6bd':'#3b383b';
  const y=tall?496:526;
  const g=svg('g',{'aria-hidden':'true'});
  g.append(svg('path',{d:`M102 ${y} Q112 ${y-3} 122 ${y} L123 551 L108 551 Z M158 ${y} Q168 ${y-3} 179 ${y} L171 551 L156 551 Z`,fill:color,stroke:edge,'stroke-width':.7}));
  for(const x of [107,111,115,119,161,165,169,173]) g.append(svg('path',{d:`M${x} ${y+2} L${x+(x<140?1:-1)} ${Math.min(y+37,551)}`,stroke:edge,'stroke-width':.6,opacity:.8}));
  return g;
}
// One avatar coordinate system: the same documented waist, sole and arm anchors in every tile.
function fittedTile(name,mask) {
  const fit=fitted[name];if(!fit)return null;
  const [x,y,width,height]=fit.frame;
  const layer=svg('svg',{x,y,width,height,viewBox:fit.crop.join(' '),overflow:'hidden','data-fit':name,
  });
  layer.append(svg('image',{href:asset(fit.art),x:0,y:0,width:fit.size[0],height:fit.size[1]}));
  if(!mask)return layer;
  const group=svg('g',{'clip-path':'url(#'+mask+')'});group.append(layer);return group;
}
function draw() {
  const canvas=$('figure'),def=svg('defs',{});
  const top=find(state.tee),outer=find(state.layer),pant=find(state.pants),shoes=find(state.shoes);
  const waist=237;
  const rolled=outer&&state.rolled&&outer.rolledAsset;
  const arms=!outer? 'M54 173 H92 V339 H54 Z M188 173 H226 V339 H188 Z':
    rolled?'M53 174 H92 V338 H53 Z M188 174 H227 V338 H188 Z':'M53 277 H90 V339 H53 Z M190 277 H227 V339 H190 Z';
  clip(def,'body-top','M0 0 H280 V96 H167 L174 123 H106 L113 96 H0 Z '+arms);
  clip(def,'short-legs','M0 353 H280 V550 H0 Z');
  // The tee centre remains visible without leaking sleeves through an open shirt.
  clip(def,'inner', 'M118 96 H162 L172 117 L179 173 L182 287 H98 L101 173 L108 117 Z');
  const g=[def,svg('ellipse',{cx:140,cy:572,rx:65,ry:8,fill:'#302019',opacity:'.13'})];
  const add=(n,mask)=>{const t=fittedTile(n,mask);if(t)g.push(t);};
  const layer=outer?outer.id+'-'+Number(state.rolled)+Number(state.open)+Number(state.layerTuck):'';
  if(outer&&state.open)add(layer+'-back');
  g.push(image('model',[65,15,150,551],'body-top'));
  if(fitted[pant.id+'-'+shoes.id])add(pant.id+'-'+shoes.id);
  else {
    g.push(image('model-legs',[65,353,150,213],'short-legs'));
    if(state.socks!=='none')g.push(shoeSocks());
    add(shoes.id);add(pant.id);
  }
  const belt=()=>{if(state.belt)g.push(image(find(state.belt).asset,[94,waist+1,92,11]));};
  const closedOuter=outer&&!state.open;
  const tuckedVisible=closedOuter?state.layerTuck:state.teeTuck;
  if(!tuckedVisible)belt();
  const tee=top.id+'-'+Number(state.teeTuck);
  const chain=state.extras.includes('chain');
  if(!closedOuter)add(tee,outer?'inner':null);
  if(!closedOuter&&chain)g.push(image('chain',frames.chain));
  if(!closedOuter&&tuckedVisible)belt();
  if(outer)add(layer+(state.open?'-front':''));
  if(closedOuter&&tuckedVisible)belt();
  if(state.extras.includes('watch')&&(!outer||rolled))g.push(image(find('watch').previewAsset,frames.watch));
  if(state.extras.includes('ring'))g.push(image('ring',frames.ring));
  if(state.extras.includes('onyx'))g.push(image('onyx',frames.onyx));
  const cap=find(getHead());if(cap){if(fitted['cap-new'])add('cap-new');else g.push(image(cap.previewAsset||cap.asset,frames.cap));}
  canvas.replaceChildren(...g);
  canvas.setAttribute('aria-label',[outer?.name,top.name,pant.name,shoes.name,sockLabels[state.socks]].filter(Boolean).join(', ')+' · gesichtslose Outfit-Vorschau');
}
function card(item,click,selected,caption) {
  const card=button('',click,selected);
  card.className='item';
  const pic=el('span',undefined,'product-img');
  const thumb=item.id==='cap'?'cap-new':item.id==='wine-shirt'?'wine-shirt-100':null;
  if(thumb&&fitted?.[thumb]){const f=fitted[thumb];const picSvg=svg('svg',{viewBox:f.crop.join(' '),'aria-hidden':'true',width:120,height:83,overflow:'hidden'});picSvg.append(svg('image',{href:asset(f.art),x:0,y:0,width:f.size[0],height:f.size[1]}));pic.append(picSvg);}
  else if(item.asset){const img=el('img');img.src=asset(item.asset);img.alt='';img.loading='lazy';pic.append(img);}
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
  target.addEventListener('pointerdown',e=>{if(e.isPrimary&&e.button===0){start={x:e.clientX,y:e.clientY,id:e.pointerId};target.setPointerCapture?.(e.pointerId);}});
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
function setLook(i) {
  lookIndex=(i+data.presets.length)%data.presets.length;
  set(data.presets[lookIndex].state,{replace:true});
  $('announce').textContent=data.presets[lookIndex].name;
}
const idsFor=(slot)=>data.items.filter(d=>d.slot===slot).map(d=>d.id);
function cycle(slot,dir){
  syncRail(slot);
  if(slot==='looks') return setLook(lookIndex<0?(dir>0?0:data.presets.length-1):lookIndex+dir);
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
    root.append(access);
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
    const zone=el('div',undefined,'chips');
    data.presets.forEach((d,i)=>zone.append(chip(d.name,lookIndex===i,()=>{setLook(i);$('picker').close();})));
    zone.append(chip('Zurücksetzen',undefined,()=>{lookIndex=-1;set(base,{replace:true});$('picker').close();}));
    root.append(zone,el('p','Auf der Figur nach links oder rechts wischen, um den Look zu wechseln.','hint'));return;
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
  root.append(cards);
}
function openPicker(slot){
  pickSlot=slot;opener='rail-'+slot;
  syncRail(slot);$('picker-title').textContent=railCaptions[slot];
  drawPicker();$('picker').showModal();
}
function category(d){return d.slot==='tee'||d.slot==='layer'?'tops':d.slot==='belt'||d.slot==='accessory'?'others':d.slot;}
function drawFilters(){
  const rows=[['category','Kategorie',Object.entries(categories)],['color','Farbe',[...new Set(data.items.map(i=>i.color))].sort((a,b)=>a.localeCompare(b,'de')).map(x=>[x,x])],['status','Status',Object.entries(statusLabels)]];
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
  const visible=data.items.filter(i=>has('category',category(i))&&has('color',i.color)&&has('status',i.status));
  $('result').textContent=visible.length?visible.length+(visible.length===1?' Teil':' Teile'):'Keine Teile für diese Filter.';
  $('cards').replaceChildren(...visible.map(d=>card(d,()=>use(d),undefined,'Anprobieren')));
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
  const [r,m]=await Promise.all([fetch('./data.json?v=6'),fetch('./fit5.json')]);
  if(!r.ok||!m.ok)throw new Error('inventory');
  data=await r.json();fitted=await m.json();items=new Map(data.items.map(d=>[d.id,d]));
  let raw={};
  try{raw=JSON.parse(localStorage.getItem(key)||'{}');}catch{}
  state=clean(raw);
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
