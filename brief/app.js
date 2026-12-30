'use strict';
(() => {
  const $=id=>document.getElementById(id);
  const keyInput=$('key'),status=$('status'),open=$('open'),gate=$('gate'),experience=$('experience');
  const scene=$('scene'),back=$('envelope-back'),front=$('envelope-front'),flap=$('envelope-flap'),card=$('card'),shadow=$('cast-shadow'),actions=$('actions'),particleHost=$('particles');
  const fields=['headline','intro','gift','budget-label','amount','closing','signature','download-label'];
  let packet=null,motionPacket=null,photoURL=null,data=null,animId=0,particles=[],running=false;
  let sprites=[],spriteURLs=[];
  const motionCanvas=$('motion'),motionCtx=motionCanvas.getContext('2d');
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
  async function getMotion(){
    if(motionPacket)return motionPacket;
    const response=await fetch('./motion.bin',{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
    if(!response.ok)throw new Error('network');
    const bytes=new Uint8Array(await response.arrayBuffer());
    if(bytes.length<40||String.fromCharCode(...bytes.subarray(0,4))!=='MOT1')throw new Error('network');
    motionPacket=bytes;return motionPacket;
  }
  async function loadMotion(key){
    const bytes=await getMotion();
    const plaintext=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(4,16),additionalData:bytes.subarray(0,4),tagLength:128},key,bytes.subarray(16)));
    try{
      const n=new DataView(plaintext.buffer).getUint32(0,false);
      if(n<1||n>=plaintext.length-4)throw new Error('payload');
      const parts=[plaintext.subarray(4,4+n),plaintext.subarray(4+n)];
      sprites=await Promise.all(parts.map(async part=>{
        const img=new Image(),url=URL.createObjectURL(new Blob([part],{type:'image/webp'}));
        spriteURLs.push(url);img.src=url;await img.decode();return img;
      }));
      if(sprites[0].naturalWidth!==960||sprites[0].naturalHeight!==960||sprites[1].naturalWidth!==960||sprites[1].naturalHeight!==720)throw new Error('payload');
    }finally{plaintext.fill(0);}
  }
  function releaseMotion(){
    for(const url of spriteURLs)URL.revokeObjectURL(url);
    spriteURLs=[];sprites=[];motionCanvas.hidden=true;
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
      await loadMotion(key);
    }finally{plaintext.fill(0);}
  }
  $('unlock').addEventListener('submit',async e=>{
    e.preventDefault();if(running)return;running=true;open.disabled=true;status.textContent='Der Brief wird geöffnet …';
    try{
      await unlock(keyInput.value);
      keyInput.value='';keyInput.type='password';status.textContent='';
      gate.hidden=true;experience.hidden=false;play();
    }catch(err){
      data=null;releaseMotion();if(photoURL){URL.revokeObjectURL(photoURL);photoURL=null;}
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
    particles=Array.from({length:40},()=>{
      const el=document.createElement('i');el.className='particle';
      const palette=['#a77654','#843c37','#d8c4a4','#9d8c68','#f6efe1'];
      const w=3+rnd()*7,h=w*(.6+rnd()*1.3),delay=rnd()*.38;
      el.style.cssText='width:'+w+'px;height:'+h+'px;background:'+palette[Math.floor(rnd()*palette.length)]+';opacity:0';
      particleHost.append(el);
      return {el,delay,x:360+(rnd()-.5)*350,y:310+rnd()*80,vx:(rnd()-.5)*520,vy:-150-rnd()*220,rot:rnd()*360,spin:(rnd()-.5)*680};
    });
  }
  // The two authenticated sprite atlases are never requested as plaintext.
  function drawSprite(img,frame,x,y,size){
    const cell=240,col=frame%4,row=Math.floor(frame/4);
    motionCtx.drawImage(img,col*cell,row*cell,cell,cell,x,y,size,size);
  }
  function hopProgress(v){
    v=clamp(v);
    if(v<.23)return .045*smooth(v/.23);
    if(v<.77)return .045+.895*((v-.23)/.54);
    return .94+.06*smooth((v-.77)/.23);
  }
  function drawMotion(t){
    if(t<0||sprites.length!==2){motionCanvas.hidden=true;return;}
    motionCanvas.hidden=false;
    const W=720,H=900,ratio=Math.min(2,devicePixelRatio||1);
    const pw=Math.round(W*ratio),ph=Math.round(H*ratio);
    if(motionCanvas.width!==pw||motionCanvas.height!==ph){motionCanvas.width=pw;motionCanvas.height=ph;}
    motionCtx.setTransform(pw/W,0,0,ph/H,0,0);motionCtx.clearRect(0,0,W,H);
    // Align against the actual transformed card, not guessed screen coordinates.
    const cr=card.getBoundingClientRect(),cv=motionCanvas.getBoundingClientRect();
    if(!cv.width||!cv.height)return;
    const left=(cr.left-cv.left)*W/cv.width,top=(cr.top-cv.top)*H/cv.height;
    const width=cr.width*W/cv.width,height=cr.height*H/cv.height,right=left+width;
    const firstSize=Math.min(150,width*.267,Math.max(90,(top-5)/.83));
    const begin=left,finish=right-firstSize*.96,middle=(begin+finish)/2;
    const cycle=1.38,first=.25,second=first+cycle+.12;
    let frame=0,x=begin;
    if(t>=first&&t<first+cycle){
      const v=(t-first)/cycle;frame=Math.min(15,Math.floor(v*16));x=mix(begin,middle,hopProgress(v));
    }else if(t>=first+cycle&&t<second){frame=15;x=middle;}
    else if(t>=second&&t<second+cycle){
      const v=(t-second)/cycle;frame=Math.min(15,Math.floor(v*16));x=mix(middle,finish,hopProgress(v));
    }else if(t>=second+cycle){frame=15;x=finish;}
    const boundaries=[280,282,285,286,295,294,283,234,215,230,255,282,282,282,281,282];
    const flight=frame>=7&&frame<=10,foot=flight?282:boundaries[frame],y=top-foot*firstSize/312+1;
    motionCtx.save();motionCtx.globalAlpha=flight?.045:.13;motionCtx.fillStyle='#514438';motionCtx.beginPath();
    motionCtx.ellipse(x+firstSize*.74,top+2,flight?16:27,2.2,0,0,Math.PI*2);motionCtx.fill();motionCtx.restore();
    drawSprite(sprites[0],frame,x,y,firstSize);
    const peek=smooth((t-1.72)/1.25);
    if(peek>0){
      const size=Math.min(122,width*.23),f=Math.min(11,Math.max(0,Math.floor((t-1.72)/.185)));
      // Move the held figure farther onto the card: claws overlap the edge,
      // but the body remains outside the text area.
      const target=Math.min(right-size*.32,W-size*.92),sx=mix(W+size*.25,target,peek);
      const sy=top+height*.39+mix(-21,0,peek)+Math.sin(peek*Math.PI)*5;
      motionCtx.save();motionCtx.globalAlpha=Math.min(1,peek*2.5);motionCtx.fillStyle='rgba(47,38,32,.10)';
      motionCtx.beginPath();motionCtx.ellipse(right,sy+size*.55,7,32,-.05,0,Math.PI*2);motionCtx.fill();
      drawSprite(sprites[1],f,sx,sy,size);motionCtx.restore();
    }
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
    let cardY=mix(159,70,lift)-35*Math.sin(lift*Math.PI)+40*flip;
    let cardScale=mix(.97,1.015,settle)-.075*flip;
    let tilt=mix(-4,0,settle)+3*Math.sin(lift*Math.PI);
    let yaw=mix(0,180,flip), pitch=-8*Math.sin(lift*Math.PI)+3*Math.sin(flip*Math.PI);
    card.style.top='0px';
    card.style.zIndex=t<2.53?2:5;
    card.style.visibility=t<.48?'hidden':'visible';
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
    drawMotion(t-8.55);
  }
  function play(){
    cancelAnimationFrame(animId);makeParticles();actions.hidden=true;
    if(reducedMotion.matches){showFrame(13.15);return;}
    const start=performance.now();showFrame(0);
    const frame=now=>{const t=(now-start)/1000;showFrame(Math.min(t,13.15));if(t<13.15)animId=requestAnimationFrame(frame);};
    animId=requestAnimationFrame(frame);
  }
  $('replay').addEventListener('click',play);
  function wrap(ctx,text,width){const lines=[];for(const para of text.split('\n')){let line='';for(const w of para.split(/\s+/)){const probe=line?line+' '+w:w;if(ctx.measureText(probe).width>width&&line){lines.push(line);line=w;}else line=probe;}lines.push(line);}return lines;}
  $('download').addEventListener('click',async()=>{
    if(!data)return;const button=$('download');button.disabled=true;
    try{
      await document.fonts.ready;
      const canvas=document.createElement('canvas');canvas.width=1240;canvas.height=1400;const c=canvas.getContext('2d');
      c.fillStyle='#f8f5ee';c.fillRect(0,0,1240,1400);
      c.textAlign='left';c.textBaseline='top';
      const left=102, width=1036, font='"Plex Paper", Arial, sans-serif';
      function block(str,y,size,lineHeight,weight,color){
        c.font=weight+' '+size+'px '+font;c.fillStyle=color;
        const lines=wrap(c,str,width);lines.forEach((line,i)=>c.fillText(line,left,y+i*lineHeight));
        return y+lines.length*lineHeight;
      }
      let y=block(data.headline,116,110,110,700,'#282624')+36;
      y=block(data.intro,y,48,61,400,'#393632')+28;
      y=block(data.gift,y,48,61,400,'#393632')+35;
      c.strokeStyle='#bfb5a8';c.lineWidth=2;c.beginPath();c.moveTo(left,y);c.lineTo(left+width,y);c.stroke();y+=27;
      y=block(data['budget-label'],y,38,43,400,'#625a52')+12;
      y=block(data.amount,y,165,164,700,'#843c37')+26;
      y=block(data.closing,y,48,61,400,'#393632')+32;
      block(data.signature,y,48,60,700,'#282624');
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      if(!blob)throw new Error('download');
      const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Gutschein.png';a.rel='noopener';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),15000);
    }finally{button.disabled=false;}
  });
  addEventListener('pagehide',e=>{if(e.persisted){location.reload();return;}if(photoURL)URL.revokeObjectURL(photoURL);releaseMotion();});
})();
