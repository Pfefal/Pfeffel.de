'use strict';
(() => {
 const path=/^mix-full\/plates\/[a-z0-9-]+\.webp$/;
 function create(manifest,canvas){
  const {body,options}=manifest,ctx=canvas.getContext('2d'),cache=new Map();
  let seq=0;
  const bundleCache=new Map();
  function get(src){
   if(!src)return Promise.resolve(null);
   if(!path.test(src)||!Object.hasOwn(manifest.packedPlates,src))return Promise.reject(Error('Invalid garment asset'));
   if(!cache.has(src)){
    const [file,offset,length]=manifest.packedPlates[src];
    const pw=(async()=>{
      if(!/^\d{2}\.bin$/.test(file)||!Number.isSafeInteger(offset)||!Number.isSafeInteger(length)||offset<0||length<=0)throw Error('Invalid bundle index');
      if(!bundleCache.has(file)){
        bundleCache.set(file,fetch('mix-full/packs/'+file+'?v=1').then(r=>{if(!r.ok)throw Error('Garment bundle unavailable');return r.arrayBuffer();}).catch(err=>{bundleCache.delete(file);throw err;}));
      }
      const bytes=await bundleCache.get(file);
      if(offset+length>bytes.byteLength)throw Error('Incomplete garment bundle');
      const objectUrl=URL.createObjectURL(new Blob([bytes.slice(offset,offset+length)],{type:'image/webp'}));
      try {
        const image=new Image();
        await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;image.src=objectUrl;});
        return image;
      } finally {URL.revokeObjectURL(objectUrl);}
    })().catch(error=>{cache.delete(src);throw error;});
    cache.set(src,pw);
   }
   return cache.get(src);
  }

  function tiles(s){
   const t=options.tee[s.tee],p=options.pants[s.pants],sh=options.shoes[s.shoes],sock=options.socks[s.socks];
   const outer=s.layer?options.layer[s.layer][[s.rolled,s.open,s.layerTuck].map(Number).join('')]:null;
   const arm=outer?.arm||t.arm;
   const extra=id=>s.extras.includes(id)?options.accessory[id].src:null;
   const fitted=id=>s.extras.includes(id)?manifest.anchors?.[arm]?.[id]:null;
   const tuck=s.layer&&!s.open?s.layerTuck:s.teeTuck;
   const band=tuck?p.band:null;
   const belt=tuck?options.belt[s.belt]?.src:null;
   const trouser=(!tuck&&p.loose)||p.src;
   const tee=s.layer&&!s.open?null:s.open?(tuck?t.innerTucked:t.inner):(tuck?t.tucked:t.src);
   const front=s.open?outer.src:null;
   const capped=s.extras.includes('cap');
   const head=s.open?t[capped?'capHead':'head']:null;
   const yoke=s.open?null:(outer||t)[capped?'capYoke':'yoke'];
   const chain=s.extras.includes('chain')?options.accessory.chain[!outer?'tee':s.open?'open':s.layer.startsWith('lin-')?'stand':'button']:null;
   const frontBehindBand=s.open&&s.layerTuck&&s.teeTuck;
   return [
    body,head,sock?.src,sh.src,p.shadows?.[s.shoes],trouser,arm,
    outer?.back,tee,s.layer&&!s.open?outer.src:null,yoke,chain,
    frontBehindBand?front:null,band,belt,
    frontBehindBand?null:front,
    s.layer&&!s.rolled?null:fitted('watch'),fitted('ring'),fitted('onyx')
   ].filter(Boolean);

  }
  async function paint(s){
   const n=++seq;
   const imgs=await Promise.all(tiles(s).map(get));
   if(seq!==n)return false;
   ctx.clearRect(0,0,canvas.width,canvas.height);
   for(const im of imgs)ctx.drawImage(im,0,0,canvas.width,canvas.height);
   return true;
  }
  return {paint,tiles,cancel:()=>{seq++;}};
 }
 window.OutfitComposer=Object.freeze({create});
})();
