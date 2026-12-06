'use strict';
(() => {
  const fields=s=>[
    s.tee||'',s.layer||'',s.pants||'',s.shoes||'',s.socks||'',
    !!s.teeTuck,
    s.layer?!!s.layerTuck:false,s.layer?!!s.open:false,s.layer?s.rolled!==false:true,
    s.belt||'',JSON.stringify([...new Set(s.extras||[])].sort())
  ];
  const stateKey=s=>JSON.stringify(fields(s));
  function build(data){
    if(data.schema!==1||!Array.isArray(data.renders)) throw Error('render schema');
    const index=new Map();
    const id=/^art\/[a-z0-9-]+\.webp$/;
    const ordered=[];
    for(const entry of data.renders){
      if(!id.test(entry.asset)||!entry.state)throw Error('render asset');
      const k=stateKey(entry.state);
      if(index.has(k))throw Error('duplicate render state');
      index.set(k,entry);ordered.push(entry);
    }
    if(!ordered.length)throw Error('missing renders');
    const match=s=>index.get(stateKey(s))||null;
    const weights=[8,12,7,5,4,3,4,4,2,4,4];
    const distance=(a,b)=>fields(a).reduce((x,v,i)=>x+(v===b[i]?0:weights[i]),0);
    const nearest=s=>{
      const f=fields(s);
      return ordered.reduce((prev,n)=>distance(n.state,f)<distance(prev.state,f)?n:prev,ordered[0]);
    };
    return {total:ordered.length,match,nearest,entries:ordered};
  }
  window.OutfitRaster=Object.freeze({stateKey,build});
})();
