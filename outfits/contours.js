'use strict';
// All lengths use one frontal 585-unit body, not a stretched garment photo.
// y=237 waistband; y=385 knee; y=543 ankle; approximate scale, not body measurements.
window.OutfitContours = (() => {
  const NS='http://www.w3.org/2000/svg';
  const make=(tag,a={})=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(a))n.setAttribute(k,v);return n;};
  const p=(d,fill='none',stroke='none',w=.75)=>make('path',{d,fill,stroke,'stroke-width':w,'stroke-linejoin':'round','stroke-linecap':'round'});
  const e=(cx,cy,rx,ry,fill)=>make('ellipse',{cx,cy,rx,ry,fill});
  const C={skin:'#c29a83',skinLine:'#a67c65',hair:'#3d2c28',ink:'#322829'};
  const mix=(h,offset)=>{let n=parseInt(h.slice(1),16);return '#'+[n>>16,(n>>8)&255,n&255].map(x=>Math.max(0,Math.min(255,x+offset)).toString(16).padStart(2,'0')).join('');};
  const tee={
    'tee-black':['#292729',162,172,87], 'tee-white':['#ece7df',162,172,87],
    'academy-black':['#252628',158,167,84], 'plini-tee':['#302d30',163,168,86,'plini'],
    'rufus-tee':['#2a292c',162,168,86,'rufus'],
    'airism-charcoal':['#3c3b37',159,192,91], 'airism-tobacco':['#876b50',159,192,91],
    'airism-petrol':['#293a40',159,192,91], 'airism-navy':['#242f46',159,192,91],
    'airism-rose':['#855456',159,192,91], 'airism':['#f0ece5',165,192,91],
    'polo':['#d8cdbc',161,173,84,'polo'], 'coal':['#575253',162,169,83],
    'ecru':['#ded2bb',162,169,83], 'stripe':['#26374e',152,171,89,'stripe']
  };
  // y rises are stable; the profiles are measured relative to the on-body photo or packshot.
  // Profile fields: waist, peak hip half-width, cross-over Y, cuff left/right half-width,
  // hem Y, ankle/short leg midpoint offset, finish, confirmed fit/colour anchor.
  const pants={
    'olive':['#706a5c',43,52,333,14,12,542,28,'button','H06'],
    'navy':['#242a34',43,50,324,15,12,546,29,'white-button','H11'],
    'cargo-black':['#29282a',43,55,332,20,17,550,28,'cargo','kept-cargo'],
    'cargo-beige':['#b8a38d',43,55,332,20,17,550,28,'cargo','kept-cargo'],
    'linen-cream':['#ded1bd',43,53,334,19,16,548,28,'draw','H01'],
    'denim':['#333238',43,58,336,24,22,552,29,'jeans','official reference'],
    'twill':['#303032',43,56,313,27,24,365,29,'draw','official packshot'],
    'easy':['#262426',43,54,309,27,24,351,28,'light-draw','official packshot'],
    'baggy':['#cdbda3',43,64,335,29,27,554,31,'draw','OK preview']
  };
  const shirt={
    'lin-white':['#e8e2d5',166,89,'band'],
    'lin-black':['#313031',166,89,'band'],
    'poplin':['#2c2c30',162,83,'point'],
    'wine-shirt':['#584245',168,87,'point']
  };
  const backBody=()=>{
    const g=make('g',{'data-contour':'body'});
    g.append(e(140,574,63,5,'#d4c7bd'),p('M116 42 Q114 25 133 22 Q145 18 157 23 Q168 29 167 46 L164 65 Q161 80 149 87 L150 93 Q159 98 174 101 L198 114 Q205 130 207 150 L208 194 Q208 210 213 235 L214 267 Q215 278 212 287 L214 314 Q214 326 209 326 L205 315 L204 328 Q201 335 197 332 L195 319 L194 330 Q189 333 188 328 L190 312 Q185 308 187 299 L194 277 Q193 252 189 224 Q185 203 184 183 L181 159 L178 216 Q177 238 174 255 L182 304 L180 380 L176 462 L174 541 Q180 550 180 558 Q176 566 159 564 L152 550 L149 468 L145 392 L140 341 L135 392 L131 468 L128 550 L121 564 Q104 566 100 558 Q100 550 106 541 L104 462 L100 380 L98 304 L106 255 Q103 238 102 216 L99 159 L96 183 Q95 203 91 224 Q87 252 86 277 L93 299 Q95 308 90 312 L92 328 Q91 333 86 330 L85 319 L83 332 Q79 335 76 328 L75 315 L71 326 Q66 326 66 314 L68 287 Q65 278 66 267 L67 235 Q72 210 72 194 L73 150 Q75 130 82 114 L106 101 Q121 98 130 93 L131 87 Q119 80 116 65 Z',C.skin,C.skinLine,1));
    g.append(p('M113 48 Q112 45 113 39 Q112 33 117 29 Q119 23 126 23 Q129 18 135 20 Q143 16 148 21 Q156 18 161 24 Q165 25 169 32 Q171 39 167 49 L162 50 Q160 39 155 38 Q151 34 147 38 Q142 33 137 38 Q130 39 128 36 Q120 42 119 50 Z',C.hair));
    return g;
  };
  const yH=(t)=>t?240:267;
  function top(id,tucked,under){
    const [c,len,sleeve,shoulder,print]=tee[id]||tee['tee-black'];
    const outline=mix(c,-33),seam=mix(c,-16),lit=mix(c,13);
    const ym=tucked?240:98+len, cw=tucked?43:48;
    const ty=sleeve;const sx=shoulder-25;const mx=280-sx;
    const g=make('g',{'data-contour':id,'data-sleeve-end':ty,'data-hem':ym});
    const full='M120 96 Q127 103 140 103 Q153 103 160 96 Q174 102 193 111 Q203 116 209 137 L'+mx+' '+(ty-5)+' Q'+(mx-7)+' '+ty+' 192 '+ty+' L186 '+(ty-20)+' L'+(140+cw)+' '+(ym-5)+' Q140 '+(ym+5)+' '+(140-cw)+' '+(ym-5)+' L94 '+(ty-20)+' L88 '+ty+' Q'+(sx+7)+' '+ty+' '+sx+' '+(ty-5)+' L71 137 Q77 116 87 111 Q106 102 120 96 Z';
    const core='M121 99 Q140 107 159 99 Q169 106 177 125 L182 '+(ym-3)+' Q140 '+(ym+3)+' 98 '+(ym-3)+' L103 125 Q111 106 121 99 Z';
    g.append(p(under?core:full,c,outline,1.02));
    g.append(p('M121 100 Q140 112 159 100 M'+(140-cw+3)+' '+(ym-6)+' Q140 '+(ym+1)+' '+(140+cw-3)+' '+(ym-6),'none',seam,.77));
    if(!under){
      g.append(p('M'+(sx+2)+' '+(ty-8)+' Q77 '+(ty-3)+' 87 '+(ty-4)+' M193 '+(ty-4)+' Q204 '+(ty-3)+' '+(mx-2)+' '+(ty-8),'none',seam,1));
      g.append(p('M87 115 Q93 129 90 151 M193 115 Q187 129 190 151','none',seam,.65));
    }
    g.append(p('M103 146 Q99 177 104 '+(ym-14)+' M176 149 Q181 170 176 '+(ym-14),'none',lit,1));
    if(tucked)g.append(p('M101 229 Q110 235 124 233 M155 233 Q167 236 178 229','none',seam,1.15));
    if(print==='stripe'){
      for(let y=121;y<ym-9;y+=8)g.append(p('M103 '+y+' Q140 '+(y+2)+' 177 '+y,'none','#627991',1));
    }
    if(print==='plini'||print==='rufus'){
      const text=(s,y,color,font)=>{const t=make('text',{x:140,y,'text-anchor':'middle','font-size':font,fill:color,'font-weight':650});t.textContent=s;return t;};
      if(print==='plini'){
        g.append(text('PLINI',144,'#96464e',18),text('MIRAGE',221,'#96464e',15));
        for(const [x,y] of [[121,160],[153,158],[130,176],[162,177],[115,196],[144,196]])g.append(p('M'+(x-5)+' '+y+'h10m-5 -5v10m-3 -8l6 6m0-6l-6 6','none','#9e9487',.7));
      }else g.append(text('RÜFÜS DU SOL',151,'#9ba58f',7));
    }
    if(print==='polo'){
      g.append(p('M120 99 L136 108 L131 122 L115 109 Z M160 99 L144 108 L149 122 L165 109 Z',lit,seam,1),p('M140 108v37','none',seam,1));
    }
    return g;
  }
  function openShirt(id,open,rolled,tucked,front){
    const [c,len,sh,neck]=shirt[id]||shirt['wine-shirt'];
    const out=mix(c,-34),hi=mix(c,14),seam=mix(c,-17);
    const y=rolled?197:274, h=tucked?241:100+len;
    const neckBack=p('M119 95 Q140 101 161 95 L159 113 Q140 118 121 113 Z',mix(c,-15),out,1);
    if(!front)return neckBack;
    const g=make('g',{'data-contour':id,'data-sleeve-end':y,'data-hem':h});
    const l=rolled?63:67,r=280-l;
    const left='M119 96 Q109 103 '+sh+' 109 Q76 116 72 135 L'+l+' '+(y-3)+' Q73 '+(y+1)+' 87 '+y+' L92 161 L94 '+(h-10)+' Q109 '+h+' '+(open?126:140)+' '+(h-1)+' L'+(open?128:140)+' 116 Z';
    const right='M161 96 Q171 103 '+(280-sh)+' 109 Q204 116 208 135 L'+r+' '+(y-3)+' Q207 '+(y+1)+' 193 '+y+' L188 161 L186 '+(h-10)+' Q171 '+h+' '+(open?154:140)+' '+(h-1)+' L'+(open?152:140)+' 116 Z';
    g.append(p(left,c,out,.95),p(right,c,out,.95));
    if(neck==='point')g.append(p('M118 96 L137 112 L125 131 L112 108 Z M162 96 L143 112 L155 131 L168 108 Z',hi,out,.85));
    else g.append(p('M118 97 Q126 101 133 105 L131 114 Q123 112 115 106 Z M162 97 Q154 101 147 105 L149 114 Q157 112 165 106 Z',hi,out,.85));
    if(open)g.append(p('M129 118 Q125 180 126 '+(h-5)+' M151 118 Q155 180 154 '+(h-5),'none',hi,1.13));
    else g.append(p('M139 117 V'+(h-3)+' M143 117 V'+(h-4),'none',seam,.8));
    for(let j=132;j<h-6;j+=21)g.append(e(open?124:141,j,1.35,1.35,hi));
    if(id==='wine-shirt')g.append(p('M158 140h21v21l-11 4-10-4Z','none',seam,.8));
    if(rolled)g.append(p('M'+l+' '+(y-12)+' Q77 '+(y-7)+' 90 '+(y-10)+' M190 '+(y-10)+' Q203 '+(y-7)+' '+r+' '+(y-12),'none',hi,2.2),p('M'+l+' '+(y-5)+' Q77 '+y+' 88 '+(y-1)+' M192 '+(y-1)+' Q203 '+y+' '+r+' '+(y-5),'none',seam,1.2));
    return g;
  }
  function bottom(id,shoe){
    const [c,w,hip,rise,q1,q2,baseHem,feet,finish]=pants[id]||pants['cargo-black'];
    const hem=baseHem-(baseHem>548&&shoe==='reebok'?2:0);
    const below=hem>450;
    const g=make('g',{'data-contour':id,'data-waist':237,'data-hem':hem});
    const seam=mix(c,-19),hi=mix(c,16),edge=mix(c,-29);
    const l=140-feet,r=140+feet;
    const width=(q1+q2)/2;
    const ym=below?386:hem-24;
    const rod='M'+(140-w)+' 236 Q140 242 '+(140+w)+' 236 Q'+(140+hip)+' 263 '+(140+hip)+' 300 Q'+(r+width+4)+' '+ym+' '+(r+width)+' '+(hem-6)+' Q'+r+' '+(hem+3)+' '+(r-width)+' '+hem+' Q'+(140+Math.max(4,feet-width-1))+' '+(rise+30)+' 140 '+rise+' Q'+(140-Math.max(4,feet-width-1))+' '+(rise+30)+' '+(l+width)+' '+hem+' Q'+l+' '+(hem+3)+' '+(l-width)+' '+(hem-6)+' Q'+(l-width-4)+' '+ym+' '+(140-hip)+' 300 Q'+(140-hip)+' 263 '+(140-w)+' 236 Z';
    g.append(p(rod,c,edge,1.04));
    g.append(p('M'+(140-w+2)+' 244 Q140 249 '+(140+w-2)+' 244 M'+(l-width+2)+' '+(hem-10)+' Q'+l+' '+(hem-2)+' '+(l+width-2)+' '+(hem-5)+' M'+(r-width+2)+' '+(hem-5)+' Q'+r+' '+(hem-2)+' '+(r+width-2)+' '+(hem-10),'none',seam,1.05));
    g.append(p('M'+(140-w+9)+' 255 Q'+(140-w+12)+' 273 '+(140-w+5)+' 283 M'+(140+w-9)+' 255 Q'+(140+w-12)+' 273 '+(140+w-5)+' 283','none',seam,1.14));
    if(['white-button','button','jeans'].includes(finish)){
      g.append(e(140,244,2.7,2.8,finish==='white-button'?'#ece6d4':mix(c,28)),p('M140 248v44q11 0 11-14v-26','none',seam,.8));
    }else{
      const cord=finish==='light-draw'?'#e9d4a4':mix(c,-27);
      g.append(p('M140 247 C123 236 119 249 132 250 L140 247 C157 236 161 249 148 250 L140 247 Q133 262 132 274 M141 247 Q149 261 148 271','none',cord,1.75));
    }
    if(finish==='cargo'){
      g.append(p('M'+(l-width+1)+' 310 l25 2v32h-25Z M'+(r+width-26)+' 312 l25-2v34h-25Z',mix(c,5),seam,.95));
    }
    if(!below)g.append(p('M140 '+(rise-10)+' q1 11 2 19','none',hi,.85));
    if(below)g.append(p('M'+(l+width-3)+' '+(hem-10)+' q'+(-width*.55)+' -8 '+(-Math.min(2*width-7,31))+' -4 M'+(r-width+3)+' '+(hem-10)+' q'+(width*.55)+' -8 '+Math.min(2*width-7,31)+' -4','none',hi,.85));
    return g;
  }
  function socksChoice(mode){
    const g=make('g'); if(mode==='none')return g;
    const c=mode.startsWith('black')?'#2b2529':'#efeadf';
    const y=mode.endsWith('high')?497:533;
    g.append(p('M101 '+y+' Q112 '+(y-4)+' 123 '+y+' L121 554 L108 554 Z M157 '+y+' Q168 '+(y-4)+' 179 '+y+' L172 554 L159 554 Z',c,mix(c,-25),.8));
    return g;
  }
  function shoes(id){
    const g=make('g',{'data-contour':id});
    const dark=id==='vans',c=dark?'#30292b':'#e9e5db',seam=mix(c,-32);
    for(const [cx,flip] of [[112,1],[168,-1]]){
      const x=u=>cx+u*flip;
      g.append(p('M'+x(-10)+' 529 Q'+x(0)+' 524 '+x(11)+' 533 L'+x(17)+' 547 Q'+x(27)+' 558 '+x(22)+' 567 Q'+cx+' 577 '+x(-22)+' 565 L'+x(-24)+' 560 Q'+x(-17)+' 546 '+x(-10)+' 529 Z',c,'#766d68',1));
      g.append(p('M'+x(-23)+' 560 Q'+cx+' 571 '+x(24)+' 560 L'+x(22)+' 568 Q'+cx+' 579 '+x(-22)+' 568 Z','#eee8df','#81766e',.9));
      for(let j=0;j<4;j++)g.append(p('M'+x(-7+j)+' '+(537+j*4)+' l'+(14*flip)+' 1','none',dark?'#f0e9dd':'#b9afa5',1.4));
      g.append(p('M'+x(-16)+' 548 q'+(15*flip)+' -5 '+(30*flip)+' 3','none',dark?'#eee7dd':'#768771',dark?1.8:1.05));
    }
    return g;
  }
  function cap(){
    const c='#b4937b',g=make('g',{'data-contour':'cap'});
    g.append(p('M106 39 Q105 23 121 17 Q137 11 152 15 Q169 18 174 31 L177 42 Q140 49 104 43 Z',c,'#796052',.95));
    g.append(p('M104 41 Q142 47 178 41 Q190 46 179 55 Q145 61 105 53 Q99 48 104 41Z','#a9876e','#796052',.95));
    g.append(e(141,14,2.5,1.3,'#a7856d'));
    g.append(p('M139 17 Q125 24 123 41 M142 17 Q158 25 160 41 M109 46 Q146 53 177 45','none','#8d705f',.76));
    return g;
  }
  let clipCounter=0;
  function render(canvas,state){
    const g=make('g');
    const layer=state.layer,hidden=layer&&!state.open;
    if(layer&&state.open)g.append(openShirt(layer,true,state.rolled,state.layerTuck,false));
    const model=backBody();
    const lower=pants[state.pants]||pants['cargo-black'];
    if(lower[6]>450){
      // No skin can show through the gap between full-length trouser legs.
      // Keep separate arms, upper body and only the ankle/foot area.
      const id='contour-body-clip-'+(++clipCounter);
      const def=make('defs'), cc=make('clipPath',{id,clipPathUnits:'userSpaceOnUse'});
      cc.append(p('M0 0 H280 V234 H0 Z M0 224 H96 V343 H0 Z M184 224 H280 V343 H184 Z','black'));
      def.append(cc);g.append(def);model.setAttribute('clip-path','url(#'+id+')');
    }
    g.append(model,socksChoice(state.socks),shoes(state.shoes),bottom(state.pants,state.shoes));
    const beltItems={'belt-red':'#85554b','belt-brown':'#684d42','belt-woven':'#73523d'};
    const belt=()=>{if(state.belt){g.append(p('M96 239 Q140 243 184 239 L184 246 Q140 250 96 246 Z',beltItems[state.belt]||'#64493c','#4d392e',.6));g.append(make('rect',{x:135,y:239,width:10,height:8,rx:1,fill:'#b9b5b2',stroke:'#716965','stroke-width':.5}));}};
    if(!state.teeTuck&&!state.layerTuck)belt();
    if(!hidden)g.append(top(state.tee,state.teeTuck,!!layer));
    if(state.extras.includes('chain')&&!hidden)g.append(p('M119 101 Q125 129 140 131 Q155 129 161 101','none','#a6a8a9',1.1),p('M119 101 Q125 129 140 131 Q155 129 161 101','none','#ece6df',.38));
    if(!hidden&&state.teeTuck)belt();
    if(layer)g.append(openShirt(layer,state.open,state.rolled,state.layerTuck,true));
    if(hidden&&state.layerTuck)belt();
    if(state.extras.includes('watch')&&(!layer||state.rolled)){
      g.append(p('M195 273 L211 272 L212 279 L195 281 Z','#a4a4a6','#645b5e',.6),e(205,276,3.65,3.85,'#273945'));
    }
    if(state.extras.includes('ring'))g.append(p('M200 317 Q203 319 206 318','none','#ded8d3',1.65));
    if(state.extras.includes('onyx'))g.append(p('M76 312 Q79 315 82 313','none','#b5b1ae',1.65),e(79,312,1.8,1.4,'#2b2a2d'));
    if(state.extras.includes('cap'))g.append(cap());
    canvas.replaceChildren(g);
  }
  function thumb(item) {
    const g=make('svg',{width:142,height:98,'aria-hidden':'true'});
    let b;
    switch(item.slot){
      case 'tee':g.setAttribute('viewBox','48 86 184 190');b=top(item.id,false,false);break;
      case 'layer':g.setAttribute('viewBox','50 85 180 210');b=openShirt(item.id,false,true,false,true);break;
      case 'pants':g.setAttribute('viewBox',(item.shape==='easy'||item.shape==='twill')?'68 227 144 153':'65 227 150 345');b=bottom(item.id);break;
      case 'shoes':g.setAttribute('viewBox','82 516 116 67');b=shoes(item.id);break;
      case 'belt':
        g.setAttribute('viewBox','90 219 100 44');b=make('g');
        b.append(p('M93 231 Q139 227 185 231 L185 246 Q140 243 93 246 Z',item.id==='belt-red'?'#85554b':'#73523d','#594138',1),make('rect',{x:134,y:228,width:13,height:19,rx:2,fill:'none',stroke:'#b6ae9f','stroke-width':2}));
        break;
      default:
        if(item.id==='cap'){g.setAttribute('viewBox','97 10 90 58');b=cap();break;}
        g.setAttribute('viewBox','0 0 75 55');b=make('g');
        if(item.id==='watch'){
          b.append(make('rect',{x:31,y:4,width:13,height:47,rx:3,fill:'#b6b3b1',stroke:'#8d8381'}),e(37.5,27.5,11,11,'#314455'),p('M37.5 20v8l5 3','none','#f4ece4',1.3));
        }else if(item.id==='chain'){
          b.append(p('M14 12 Q22 47 38 47 Q55 47 61 12','none','#d3cdca',2.7),p('M14 12 Q22 47 38 47 Q55 47 61 12','none','#8e8887',.7));
        }else{
          b.append(make('ellipse',{cx:38,cy:30,rx:17,ry:14,fill:'none',stroke:'#a6a1a0','stroke-width':4}));
          if(item.id==='onyx')b.append(make('rect',{x:29,y:12,width:18,height:13,rx:3,fill:'#343035',stroke:'#a6a1a0','stroke-width':2}));
        }
    }
    g.append(b);return g;
  }
  return {render,thumb};
})();
