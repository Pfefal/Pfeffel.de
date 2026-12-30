'use strict';
(() => {
  const $=id=>document.getElementById(id);
  const keyInput=$('key'),status=$('status'),open=$('open'),gate=$('gate'),experience=$('experience');
  const scene=$('scene'),back=$('envelope-back'),front=$('envelope-front'),flap=$('envelope-flap'),card=$('card'),shadow=$('cast-shadow'),actions=$('actions'),particleHost=$('particles');
  const fields=['headline','intro','gift','budget-label','amount','closing','signature','download-label'];
  let packet=null,photoURL=null,data=null,animId=0,particles=[],running=false;
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  function resize(){document.documentElement.style.setProperty('--k',Math.min(1.12,(innerWidth-14)/720,(innerHeight-12)/900));}
  addEventListener('resize',resize);resize();
  $('toggle').addEventListener('click',()=>{const isHidden=keyInput.type==='password';keyInput.type=isHidden?'text':'password';$('toggle').textContent=isHidden?'Verbergen':'Anzeigen';$('toggle').setAttribute('aria-label',isHidden?'Schlüssel verbergen':'Schlüssel anzeigen');});
  function decodeKey(value) {
    const s=value.trim();
    if(!/^[A-Za-z0-9_-]{43}$/.test(s)) throw new Error('key');
    return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='),c=>c.charCodeAt(0));
  }
  async function getPacket(){
    if(packet)return packet;
    const response=await fetch('./payload.bin',{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
    if(!response.ok)throw new Error('network');
    const bytes=new Uint8Array(await response.arrayBuffer());
    if(bytes.length<40||String.fromCharCode(...bytes.subarray(0,4))!=='BRF1')throw new Error('network');
    packet=bytes;return packet;
  }
  async function unlock(value){
    if(!window.isSecureContext||!crypto.subtle)throw new Error('https');
    const raw=decodeKey(value);
    let key;
    try{key=await crypto.subtle.importKey('raw',raw,{name:'AES-GCM'},false,['decrypt']);}finally{raw.fill(0);}
    const bytes=await getPacket();
    const plaintext=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(4,16),additionalData:bytes.subarray(0,4),tagLength:128},key,bytes.subarray(16)));
    try{
      const n=new DataView(plaintext.buffer).getUint32(0,false);
      if(n<1||n>plaintext.length-4)throw new Error('payload');
      const decoded=JSON.parse(new TextDecoder().decode(plaintext.subarray(4,4+n)));
      if(!fields.every(field=>typeof decoded[field]==='string'))throw new Error('payload');
      const image=new Blob([plaintext.subarray(4+n)],{type:'image/jpeg'});
      data=decoded;
      for(const field of fields)$(field).textContent=decoded[field];
      photoURL=URL.createObjectURL(image);$('photo').src=photoURL;
      await $('photo').decode();
    }finally{plaintext.fill(0);}
  }
  $('unlock').addEventListener('submit',async e=>{
    e.preventDefault();if(running)return;running=true;open.disabled=true;status.textContent='Der Brief wird geöffnet …';
    try{
      await unlock(keyInput.value);
      keyInput.value='';keyInput.type='password';status.textContent='';
      gate.hidden=true;experience.hidden=false;play();
    }catch(err){
      data=null;if(photoURL){URL.revokeObjectURL(photoURL);photoURL=null;}
      $('photo').removeAttribute('src');
      for(const field of fields)$(field).textContent='';
      status.textContent=err.message==='https'?'Bitte öffne den Brief über HTTPS.':err.message==='network'?'Der Brief konnte nicht geladen werden. Bitte erneut versuchen.':'Dieser Schlüssel passt leider nicht.';
      keyInput.select();
    }finally{running=false;open.disabled=false;}
  });
  const clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
  const easeOut=x=>1-Math.pow(1-clamp(x),3);
  const mix=(a,b,t)=>a+(b-a)*t;
  const advance=(t,start,end)=>smooth((t-start)/(end-start));
  let seed=123456;
  function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  function makeParticles(){
    seed=72183;particleHost.replaceChildren();
    particles=Array.from({length:58},()=>{
      const el=document.createElement('i');el.className='particle';
      const palette=['#d2a86c','#b96c73','#edd7b1','#8d595c','#fff5df'];
      const w=3+rnd()*7,h=w*(.6+rnd()*1.3),delay=rnd()*.38;
      el.style.cssText='width:'+w+'px;height:'+h+'px;background:'+palette[Math.floor(rnd()*palette.length)]+';opacity:0';
      particleHost.append(el);
      return {el,delay,x:360+(rnd()-.5)*350,y:310+rnd()*80,vx:(rnd()-.5)*520,vy:-150-rnd()*220,rot:rnd()*360,spin:(rnd()-.5)*680};
    });
  }
  function showFrame(t){
    const opening=advance(t,.5,1.75),lift=advance(t,1.28,3.65),fall=advance(t,2,4.5),settle=advance(t,3.2,4.5),flip=advance(t,6.65,8.45);
    const envY=150+fall*545,envScale=mix(1,.83,fall),envTilt=mix(-4,-10,fall);
    const envTransform='translateY('+envY+'px) rotateZ('+envTilt+'deg) scale('+envScale+')';
    back.style.top=front.style.top='0px';flap.style.top='0px';
    back.style.transform=front.style.transform=envTransform;
    back.style.opacity=front.style.opacity=1-fall*.72;
    flap.style.transform=envTransform+' rotateX('+(-174*opening)+'deg)';
    flap.style.opacity=1-fall;flap.style.zIndex=opening>.48?1:4;
    flap.querySelector('.seal').style.opacity=1-advance(t,.5,1.12);
    let cardY=mix(159,70,lift)-65*Math.sin(lift*Math.PI);
    let cardScale=mix(.97,1.015,settle);
    let tilt=mix(-4,0,settle)+3*Math.sin(lift*Math.PI);
    let yaw=mix(0,180,flip), pitch=-8*Math.sin(lift*Math.PI)+3*Math.sin(flip*Math.PI);
    card.style.top='0px';
    card.style.zIndex=t<2.53?2:5;
    card.style.transform='translateY('+cardY+'px) translateZ('+mix(0,24,settle)+'px) rotateZ('+tilt+'deg) rotateX('+pitch+'deg) rotateY('+yaw+'deg) scale('+cardScale+')';
    shadow.style.opacity=String(.22-.09*fall);
    shadow.style.transform='translateY('+fall*14+'px) scale('+mix(1,.9,fall)+',.5)';
    for(const p of particles){
      const s=t-1.7-p.delay,life=3.5;
      if(s<0||s>life){p.el.style.opacity='0';continue;}
      const x=p.x+p.vx*s*.6+Math.sin(s*3+p.rot)*17;
      const y=p.y+p.vy*s+145*s*s;
      p.el.style.opacity=String(Math.min(1,s*7,(life-s)*1.7)*.84);
      p.el.style.transform='translate3d('+x+'px,'+y+'px,0) rotate('+ (p.rot+p.spin*s)+'deg) rotateY('+s*240+'deg)';
    }
    const revealed=t>=8.45;
    actions.hidden=!revealed;card.setAttribute('aria-hidden',String(!revealed));
  }
  function play(){
    cancelAnimationFrame(animId);makeParticles();actions.hidden=true;
    if(reducedMotion.matches){showFrame(9);return;}
    const start=performance.now();showFrame(0);
    const frame=now=>{const t=(now-start)/1000;showFrame(Math.min(t,9));if(t<9)animId=requestAnimationFrame(frame);};
    animId=requestAnimationFrame(frame);
  }
  $('replay').addEventListener('click',play);
  function wrap(ctx,text,width){const lines=[];for(const para of text.split('\n')){let line='';for(const w of para.split(/\s+/)){const probe=line?line+' '+w:w;if(ctx.measureText(probe).width>width&&line){lines.push(line);line=w;}else line=probe;}lines.push(line);}return lines;}
  $('download').addEventListener('click',async()=>{
    if(!data)return;const button=$('download');button.disabled=true;
    try{
      const canvas=document.createElement('canvas');canvas.width=1240;canvas.height=1400;const c=canvas.getContext('2d');
      const grad=c.createLinearGradient(0,0,1240,1400);grad.addColorStop(0,'#fffdf5');grad.addColorStop(1,'#f4e5d0');c.fillStyle=grad;c.fillRect(0,0,1240,1400);
      c.strokeStyle='#ba946c';c.lineWidth=2;c.strokeRect(34,34,1172,1332);c.strokeStyle='#dfc5a4';c.strokeRect(46,46,1148,1308);
      c.textAlign='center';c.textBaseline='top';c.fillStyle='#ac8259';c.font='45px Georgia';c.fillText('✦',620,86);
      c.strokeStyle='#bf9b75';c.beginPath();c.moveTo(488,111);c.lineTo(562,111);c.moveTo(678,111);c.lineTo(752,111);c.stroke();
      function block(str,y,size,lineHeight,font,color,maxWidth=1020){
        c.font=font; c.fillStyle=color;const lines=wrap(c,str,maxWidth);lines.forEach((line,i)=>c.fillText(line,620,y+i*lineHeight));return y+lines.length*lineHeight;
      }
      let y=block(data.headline,143,94,100,'94px Georgia','#774047',1040)+27;
      y=block(data.intro,y,49,63,'49px Arial','#554035')+35;
      y=block(data.gift,y,49,63,'49px Arial','#554035')+29;
      c.strokeStyle='#c7a77e';c.beginPath();c.moveTo(180,y);c.lineTo(1060,y);c.stroke();y+=23;
      y=block(data['budget-label'].toUpperCase(),y,31,42,'600 31px Arial','#956c54')+5;
      y=block(data.amount,y,145,145,'145px Georgia','#7b4045')+14;
      c.beginPath();c.moveTo(180,y);c.lineTo(1060,y);c.stroke();y+=39;
      y=block(data.closing,y,49,63,'49px Arial','#554035')+35;
      block(data.signature,y,57,66,'italic 57px Georgia','#86575a');
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      if(!blob)throw new Error('download');
      const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Gutschein.png';a.rel='noopener';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),15000);
    }finally{button.disabled=false;}
  });
  addEventListener('pagehide',e=>{if(e.persisted){location.reload();return;}if(photoURL)URL.revokeObjectURL(photoURL);});
})();
