'use strict';
const $ = (id) => document.getElementById(id);
const svgNS = 'http://www.w3.org/2000/svg';
const key = 'pfeffel-outfits-v1';
const groups = {tee:'T-Shirt & Polo',layer:'Hemd als Layer',pants:'Hose',shoes:'Schuhe',accessory:'Accessoires',belt:'Gürtel'};
const statusLabels = {owned:'Im Schrank',ok:'OK-Liste',rotation:'T-Shirt-Rotation',idea:'Styling-Idee'};
const sockLabels = {'black-high':'Hoch schwarz','white-high':'Hoch weiß','black-low':'Niedrig schwarz','white-low':'Niedrig weiß','none':'Keine'};
const categories = {tops:'Oberteile',pants:'Hosen & Shorts',shoes:'Schuhe',others:'Accessoires'};
const frames = {
  tee:[58,100,164,174], airism:[56,99,168,181], staple:[60,101,160,175], crop:[58,100,164,164], polo:[58,98,164,173],
  shirt:[58,97,164,194],slim:[61,96,158,193],
  cargo:[80,242,120,304], linen:[80,242,120,301], chino:[83,242,114,302], denim:[75,242,130,307], baggy:[68,242,144,310],
  twill:[79,242,122,151],easy:[80,242,120,128],shoe:[90,531,100,40],
  cap:[103,13,74,50],watch:[62,270,22,23],ring:[198,300,12,6],onyx:[64,302,12,7],chain:[118,94,44,37],belt:[98,244,84,13]
};
let data, items, state, opener, pickSlot = '', tab = 'fit';
const base = {tee:'tee-black',layer:'',pants:'cargo-black',shoes:'vans',socks:'black-high',teeTuck:false,layerTuck:false,open:false,extras:[],belt:''};
const find = (id) => items.get(id);
const valid = (id,slot) => find(id)?.slot === slot;
const asset = (name) => /^[a-z0-9-]+$/.test(name) ? './art/'+name+'.webp' : '';
const el = (tag, text, cls) => { const x = document.createElement(tag); if(text!==undefined) x.textContent=text; if(cls) x.className=cls; return x; };
const svg = (tag, attrs) => { const x = document.createElementNS(svgNS,tag); for(const [k,v] of Object.entries(attrs)) x.setAttribute(k,v); return x; };
const button = (text, fn, pressed) => { const x=el('button',text); x.type='button'; x.onclick=fn; if(pressed!==undefined) x.setAttribute('aria-pressed',pressed); return x; };
const select = (id, all, values) => { $(id).replaceChildren(new Option(all,''),...values.map(([v,t])=>new Option(t,v))); };
function clean(raw) {
  const s={...base,...raw};
  for (const slot of ['tee','pants','shoes']) if(!valid(s[slot],slot)) s[slot]=base[slot];
  if(!valid(s.layer,'layer')) s.layer='';
  if(!valid(s.belt,'belt') || !find(s.pants)?.belt) s.belt='';
  if(!Object.hasOwn(sockLabels,s.socks)) s.socks=base.socks;
  for(const flag of ['teeTuck','layerTuck','open']) s[flag]=s[flag]===true;
  if(!s.layer){s.open=false;s.layerTuck=false;}
  s.extras=Array.isArray(s.extras)?[...new Set(s.extras.filter(x=>valid(x,'accessory')))]:[];
  return s;
}
function status(item) { return statusLabels[item.status] || item.status; }
function choose(slot,id) {
  const patch = {[slot]:id};
  if (slot==='layer' && state.layer!==id) Object.assign(patch,{open:false,layerTuck:false});
  set(patch);
}
function set(patch, {replace=false, focus=null}={}) {
  state=clean({...replace?base:state,...patch});
  try { localStorage.setItem(key,JSON.stringify(state)); } catch {}
  draw(); drawControls();
  if(focus) document.getElementById(focus)?.focus({preventScroll:true});
}
function setTab(next) {
  tab=next;
  $('fit').hidden=next!=='fit';
  $('closet').hidden=next!=='closet';
  document.querySelectorAll('[data-tab]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.tab===next));
  if(next==='closet') drawInventory();
}
function image(name,frame,clip) {
  const [x,y,width,height]=frame;
  return svg('image',{href:asset(name),x,y,width,height,preserveAspectRatio:'none',...(clip?{'clip-path':'url(#'+clip+')'}:{})});
}
function clip(def,id,d) { const c=svg('clipPath',{id,clipPathUnits:'userSpaceOnUse'}); c.append(svg('path',{d,'fill-rule':'evenodd','clip-rule':'evenodd'}));def.append(c); }
function shoeSocks() {
  const tall=state.socks.endsWith('high'), white=state.socks.startsWith('white');
  const color=white?'#f3f0e9':'#29272a', edge=white?'#cbc6bd':'#3b383b';
  const y=tall?496:533;
  const g=svg('g',{'aria-hidden':'true'});
  g.append(svg('path',{d:`M102 ${y} Q112 ${y-3} 122 ${y} L123 551 L108 551 Z M158 ${y} Q168 ${y-3} 179 ${y} L171 551 L156 551 Z`,fill:color,stroke:edge,'stroke-width':.7}));
  for(const x of [107,111,115,119,161,165,169,173]) g.append(svg('path',{d:`M${x} ${y+2} L${x+(x<140?1:-1)} ${Math.min(y+37,551)}`,stroke:edge,'stroke-width':.6,opacity:.8}));
  return g;
}
function draw() {
  const canvas=$('figure'), def=svg('defs',{});
  const top=find(state.tee), outer=find(state.layer), pant=find(state.pants), shoes=find(state.shoes);
  const waist=frames[pant.shape][1]+2;
  clip(def,'tee-tuck',`M0 0 H280 V${waist} H0 Z`);
  clip(def,'short-legs','M0 353 H280 V550 H0 Z');
  const bodyArms=outer?'M52 269 H89 V337 H52 Z M191 269 H228 V337 H191 Z':'M52 181 H91 V337 H52 Z M189 181 H228 V337 H189 Z';
  clip(def,'body-top','M0 0 H280 V96 H167 L174 123 H106 L113 96 H0 Z '+bodyArms);
  clip(def,'under-shirt','M107 0 H173 V300 H107 Z');
  clip(def,'under-tuck',`M107 0 H173 V${waist} H107 Z`);
  const sideCuts = 'H84 V330 H0 Z M196 0 H280 V330 H196 Z';
  clip(def,'shirt-tuck',`M0 0 H198 V${waist} ${sideCuts}`);
  const slit='M138 109 Q129 117 126 132 L117 295 H163 L154 132 Q152 117 142 109 Z';
  clip(def,'open',`M0 0 H280 V600 H0 Z ${slit}`);
  clip(def,'open-tuck',`M0 0 H198 V${waist} ${sideCuts} M127 128 L121 ${waist} H159 L153 128 Q140 112 127 128 Z`);
  const g=[def,svg('ellipse',{cx:140,cy:569,rx:67,ry:9,fill:'#302019',opacity:'.13'})];
  const model=[65,15,150,551];
  g.push(image('model',model,'body-top'));
  g.push(image('model-legs',[65,353,150,213],'short-legs'));
  if (state.socks!=='none') g.push(shoeSocks());
  g.push(image(shoes.asset,frames[shoes.shape]));
  const leg=frames[pant.shape].slice();
  // Longer shafts sit over the tongues. Shorts leave the ribbed socks visible.
  g.push(image(pant.asset,leg));
  if (state.belt) {
    const beltW={twill:94,denim:87,chino:87}[pant.shape]||84;
    g.push(image(find(state.belt).asset,[140-beltW/2,waist+1,beltW,10]));
  }
  g.push(image(top.asset,frames[top.shape],outer?(state.teeTuck?'under-tuck':'under-shirt'):(state.teeTuck?'tee-tuck':null)));
  if(state.extras.includes('chain') && (!outer || state.open)) g.push(image('chain',frames.chain));
  if(outer) {
    const dedicated=state.open&&outer.openAsset;
    const clipName=state.open&&!dedicated?(state.layerTuck?'open-tuck':'open'):(state.layerTuck?'shirt-tuck':null);
    g.push(image(dedicated||outer.asset,frames[outer.shape],clipName));
  }
  if(state.extras.includes('watch')) g.push(image('watch',frames.watch));
  if(state.extras.includes('ring')) g.push(image('ring',frames.ring));
  if(state.extras.includes('onyx')) g.push(image('onyx',frames.onyx));
  if(state.extras.includes('cap')) g.push(image('cap',frames.cap));
  canvas.replaceChildren(...g);
  canvas.setAttribute('aria-label',[outer?.name,top.name,pant.name,shoes.name,sockLabels[state.socks]].filter(Boolean).join(', ')+' · gesichtslose Outfit-Vorschau');
}
function segment(text, fn, active, id) {
  const b=button(text,fn,active);
  if(id) b.id=id;
  return b;
}
function toggleGroup(label, values, flag) {
  const div=el('div',undefined,'chips');div.setAttribute('role','group');div.setAttribute('aria-label',label);
  for(const [v,t] of values) {
    const id=flag+'-'+v;
    div.append(segment(t,()=>set({[flag]:v},{focus:id}),state[flag]===v,id));
  }
  return div;
}
function drawControls() {
  const old=$('slots');old.replaceChildren();
  for(const slot of ['tee','layer','pants','shoes']) {
    const sel=find(state[slot]),wrap=el('div',undefined,'slot');
    const b=button('',()=>openPicker(slot));
    b.className='slot-select'; b.id='pick-'+slot; b.setAttribute('aria-haspopup','dialog');
    const label=el('span');label.append(el('span',groups[slot],'label'),el('strong',sel?.name||'Kein Hemd'));
    b.append(label,el('span',sel?'Wechseln':'Hinzufügen','change'));
    wrap.append(b);
    if(slot==='tee' || slot==='layer'&&sel){
      if(slot==='layer') wrap.append(toggleGroup('Hemdverschluss',[[false,'Zu'],[true,'Offen']],'open'));
      wrap.append(toggleGroup(slot==='tee'?'T-Shirt am Bund':'Hemd am Bund',[[false,'Über der Hose'],[true,'In der Hose']],slot==='tee'?'teeTuck':'layerTuck'));
    }
    old.append(wrap);
  }
  $('socks').replaceChildren(...Object.entries(sockLabels).map(([v,t])=>segment(t,()=>set({socks:v},{focus:'socks-'+v}),state.socks===v,'socks-'+v)));
  $('extras').replaceChildren(...data.items.filter(d=>d.slot==='accessory').map(item=>{
    const tag=el('label'), input=el('input');input.id='extra-'+item.id;input.type='checkbox';input.checked=state.extras.includes(item.id);
    input.onchange=()=>set({extras:input.checked?[...state.extras,item.id]:state.extras.filter(x=>x!==item.id)},{focus:input.id});
    tag.append(input,el('span',item.name+(item.status==='idea'?' · Idee':'')));return tag;
  }));
  const beltable=find(state.pants)?.belt;
  $('belts').replaceChildren(...(beltable?[['','Kein Gürtel'],...data.items.filter(d=>d.slot==='belt').map(d=>[d.id,d.name])].map(([v,t])=>segment(t,()=>set({belt:v},{focus:'belt-'+v}),state.belt===v,'belt-'+v)):[]));
  $('belt-note').textContent=!beltable?'Für diese Hose gibt’s keine Gürteloption.':state.belt&&((state.layer&&!state.open&&!state.layerTuck)||(!state.teeTuck&&(!state.layer||state.open)))?'Der Gürtel kann unter dem Oberteil verdeckt sein.':'';
  const count=state.extras.length+Number(Boolean(state.belt));$('addon-count').textContent=count?' · '+count:'';
}
function card(item,click,selected,caption) {
  const div=el('article',undefined,'item'),pic=el('div',undefined,'product-img');
  if(item.asset){const img=el('img');img.src=asset(item.asset);img.alt='';img.loading='lazy';pic.append(img);}else pic.append(el('span','Ohne Layer'));
  const info=el('div',undefined,'item-info');
  info.append(el('h3',item.name));
  if(item.status) info.append(el('p',[status(item),item.color,item.quantity?item.quantity+'× vorhanden':''].filter(Boolean).join(' · ')));
  if(item.note) info.append(el('p',item.note));
  const action=button(caption,click,selected);
  action.setAttribute('aria-label',caption+': '+item.name);
  div.append(pic,info,action);return div;
}
function openPicker(slot) {
  pickSlot=slot;opener='pick-'+slot;
  $('picker-title').textContent=groups[slot]+' wählen';
  const options=data.items.filter(d=>d.slot===slot);
  if(slot==='layer') options.unshift({id:'',name:'Kein Hemd'});
  $('options').replaceChildren(...options.map(i=>card(i,()=>{$('picker').close();choose(pickSlot,i.id);},state[slot]===i.id,state[slot]===i.id?'Ausgewählt':'Anprobieren')));
  $('picker').showModal();
}
function itemCategory(d) { return d.slot==='tee'||d.slot==='layer'?'tops':d.slot==='belt'||d.slot==='accessory'?'others':d.slot; }
function useFromCloset(item) {
  if(item.slot==='belt'&&!find(state.pants)?.belt) {
    setTab('fit');
    $('addon').open=true;
    $('belt-note').textContent='Wähle für '+item.name+' zuerst eine Hose mit Gürtelschlaufen.';
    $('addon').querySelector('summary').focus({preventScroll:true});
    $('addon').scrollIntoView({block:'center'});
    return;
  } else if(item.slot==='accessory') {
    set({extras:[...state.extras,item.id]});
  } else {
    choose(item.slot,item.id);
  }
  setTab('fit');
  if(item.slot==='belt'||item.slot==='accessory') $('addon').open=true;
  document.querySelector('[data-tab="fit"]').focus({preventScroll:true});
  document.querySelector('[data-tab="fit"]').scrollIntoView({block:'start'});
}
function drawInventory() {
  const c=$('category').value, color=$('color').value, s=$('status').value;
  const visible=data.items.filter(d=>(!c||itemCategory(d)===c)&&(!color||d.color===color)&&(!s||d.status===s));
  $('result').textContent=visible.length?visible.length+' '+(visible.length===1?'Teil':'Teile'):'Keine Teile für diese Filter.';
  $('cards').replaceChildren(...visible.map(d=>card(d,()=>useFromCloset(d),undefined,'Anprobieren')));
}
async function init() {
  const r=await fetch('./data.json');
  if(!r.ok) throw new Error('inventory');
  data=await r.json();
  items=new Map(data.items.map(d=>[d.id,d]));
  let raw={};
  try {raw=JSON.parse(localStorage.getItem(key)||'{}');}catch{}
  state=clean(raw);
  select('category','Alle Kategorien',Object.entries(categories));
  select('color','Alle Farben',[...new Set(data.items.map(d=>d.color))].sort((a,b)=>a.localeCompare(b,'de')).map(c=>[c,c]));
  select('status','Alle Status',Object.entries(statusLabels));
  for(const id of ['category','color','status']) $(id).onchange=drawInventory;
  document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>setTab(b.dataset.tab));
  $('presets').replaceChildren(...data.presets.map(d=>button(d.name,()=>set(d.state,{replace:true}))));
  $('reset').onclick=()=>set(base,{replace:true});
  $('picker').addEventListener('close',()=>$(opener)?.focus({preventScroll:true}));
  $('picker').addEventListener('click',e=>{if(e.target===$('picker')) $('picker').close();});
  $('picker').querySelector('form').addEventListener('submit',e=>{e.preventDefault();$('picker').close();});
  draw(); drawControls();
}
init().catch(()=>{$('error').hidden=false;$('fit').hidden=true;});
