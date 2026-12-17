// This tiny loader runs while the browser parses the page. The manifest is inlined at build time.
(()=>{
 const packs=/*MANIFEST*/;
 const tier=Math.max(innerWidth,innerHeight*16/9)*devicePixelRatio>1920?'2160':'1080';
 const opening=packs['opening-'+tier].pieces;
 const inflight=new Map(),metrics={hits:0,downloaded:0};
 const cache=Promise.resolve().then(()=>caches.open('o4aa-v21')).catch(()=>null);
 async function valid(blob,piece){
  if(blob.size!==piece.offsets.at(-1))return false;
  if(!globalThis.crypto?.subtle)return true;
  const hash=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());
  return [...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,'0')).join('')===piece.hash;
 }
 async function retrieve(piece){
  const local=await cache;
  if(local){
   try{
    const hit=await local.match(piece.url);
    if(hit){
     const blob=await hit.blob();
     if(await valid(blob,piece)){metrics.hits++;return blob;}
     await local.delete(piece.url);
    }
   }catch{} // Storage may be unavailable or evicted mid-session.
  }
  for(let attempt=0;attempt<2;attempt++){
   try{
    const r=await fetch(piece.url,{cache:attempt?'reload':'force-cache'});
    if(!r.ok)throw Error('Media HTTP '+r.status);
    const blob=await r.blob();
    if(!await valid(blob,piece))throw Error('Invalid media '+piece.url);
    metrics.downloaded+=blob.size;
    if(local)void local.put(piece.url,new Response(blob)).catch(()=>{});
    return blob;
   }catch(e){if(attempt)throw e;}
  }
 }
 function request(piece){
  if(!inflight.has(piece.url)){
   const task=retrieve(piece).then(blob=>{piece.blob=blob;return blob});
   inflight.set(piece.url,task);
   task.catch(()=>inflight.delete(piece.url));
  }
  return inflight.get(piece.url);
 }
 window.storyMedia={packs,tier,request,metrics};
 request(opening[0]).then(blob=>{
  const url=URL.createObjectURL(blob);
  const img=new Image();
  img.onload=()=>{
   if(!window.storyMedia.started){
    document.documentElement.style.setProperty('--opening-image','url("'+url+'")');
    window.storyMedia.poster=url;
    performance.mark('campus-visible');
   }else URL.revokeObjectURL(url);
  };
  img.src=url;
 }).catch(()=>{});
 for(const piece of opening.slice(1,5))void request(piece);
})();
