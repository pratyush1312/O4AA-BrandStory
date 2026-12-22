async function decodeFrame(blob) {
  try { return await createImageBitmap(blob); }
  catch (error) {
    const image = new Image(), url = URL.createObjectURL(blob);
    try { image.src=url; await image.decode(); return image; }
    finally { URL.revokeObjectURL(url); }
  }
}
// Compressed assets are prepared once; only a small directional window is decoded.
export class FrameStore {
  constructor({url, count, pack=null, maxDecoded=8, fetcher=(url,options)=>fetch(url,options), decoder=decodeFrame}) {
    Object.assign(this,{url,count,pack,maxDecoded,fetcher,decoder});
    this.blobs=new Map(); this.decoded=new Map(); this.pending=new Map();
    this.metrics={fetched:0,bytes:0,decodedPeak:0,decodeMs:[],failures:0};
    this.epoch=0;this.trimEpoch=0;
  }
  async prepare(onProgress=()=>{}) {
    if(this.pack?.pieces){
      await Promise.all(this.pack.pieces.map(piece=>window.storyMedia.request(piece)));
      this.metrics.fetched=this.pack.pieces.reduce((n,p)=>n+p.last-p.first+1,0);
      this.metrics.bytes=this.pack.pieces.reduce((n,p)=>n+p.blob.size,0);
      onProgress(this.count,this.count);return;
    }
    if(this.pack){
      if(this.pack.frames!==this.count)throw Error('Frame pack count mismatch');
      const readPack=async(url,retry=false)=>{
        const response=await this.fetcher(url,{cache:retry?'reload':this.pack.version?'force-cache':'default'});
        if(!response.ok)throw Error('Motion pack HTTP '+response.status);
        const blob=await response.blob();
        if(blob.size!==this.pack.offsets.at(-1))throw Error('Motion pack length mismatch');
        return blob;
      };
      const version=this.pack.version;
      const url=this.pack.url+(version?'?v='+version:'');
      try { this.packedBlob=await readPack(url); }
      catch { this.packedBlob=await readPack(url+(version?'&':'?')+'bytes='+this.pack.offsets.at(-1),true); }
      this.metrics.fetched=this.count;this.metrics.bytes=this.packedBlob.size;
      onProgress(this.count,this.count);return;
    }
    let next=1;
    const worker=async()=>{while(next<=this.count){const f=next++;
      const response=await this.fetcher(this.url(f));
      if(!response.ok)throw Error(`Motion asset ${f}: HTTP ${response.status}`);
      const blob=await response.blob();this.blobs.set(f,blob);
      this.metrics.fetched++;this.metrics.bytes+=blob.size;
      onProgress(this.blobs.size,this.count);
    }};
    await Promise.all(Array.from({length:4},worker));
  }
  async warm(first,last){for(let f=first;f<=Math.min(last,this.count);f++)await this.get(f);}
  peek(f){return this.decoded.get(f);}
  async get(f) {
    if(this.decoded.has(f)){const im=this.decoded.get(f);this.decoded.delete(f);this.decoded.set(f,im);return im;}
    if(this.pending.has(f))return this.pending.get(f);
    if(!Number.isInteger(f)||f<1||f>this.count)throw Error(`Invalid frame ${f}`);
    let blob;
    if(this.pack?.pieces){
      const piece=this.pack.pieces.find(p=>f>=p.first&&f<=p.last);
      if(!piece)throw Error('Frame outside reel '+f);
      const bytes=piece.blob||await window.storyMedia.request(piece),i=f-piece.first;
      if(this.pending.has(f))return this.pending.get(f);
      blob=bytes.slice(piece.offsets[i],piece.offsets[i+1],'image/webp');
    }else blob=this.packedBlob?this.packedBlob.slice(this.pack.offsets[f-1],this.pack.offsets[f],'image/webp'):this.blobs.get(f);if(!blob)throw Error(`Motion frame ${f} was not prepared`);
    const task=(async()=>{const start=performance.now(),generation=this.trimEpoch;
      try{const bitmap=await this.decoder(blob);if(generation!==this.trimEpoch){setTimeout(()=>bitmap.close?.(),0);return bitmap;}this.decoded.set(f,bitmap);
        while(this.decoded.size>this.maxDecoded){const oldest=this.decoded.keys().next().value;this.decoded.get(oldest).close?.();this.decoded.delete(oldest);}
        this.metrics.decodedPeak=Math.max(this.metrics.decodedPeak,this.decoded.size);
        this.metrics.decodeMs.push(performance.now()-start);if(this.metrics.decodeMs.length>600)this.metrics.decodeMs.shift();
        return bitmap;
      }catch(error){this.metrics.failures++;throw error;}finally{this.pending.delete(f);}
    })();this.pending.set(f,task);return task;
  }
  trim(keep=[]) {
    this.epoch++;this.trimEpoch++;this.nextWindow=null;
    for(const [f,im] of this.decoded)if(!keep.includes(f)){im.close?.();this.decoded.delete(f);}
  }
  prefetch(center,direction=1,forwardOnly=false,ahead=2) {
    const epoch=++this.epoch;
    // One active window. Rapid reverse scrolling supersedes queued work.
    this.nextWindow={center,direction,epoch,forwardOnly,ahead};
    if(this.prefetching)return;
    this.prefetching=true;
    (async()=>{try{while(this.nextWindow){const job=this.nextWindow;this.nextWindow=null;
      if(job.forwardOnly){
        // Pipeline the bounded forward window, keeping one slot for the
        // current image. A cache hit must not evict the next needed frame.
        const work=[];
        for(let d=1;d<=Math.min(job.ahead,this.maxDecoded-1);d++){
          const f=job.center+d*job.direction;
          if(f<1||f>this.count||this.peek(f))continue;
          if(!this.pack?.pieces||this.pack.pieces.some(p=>p.blob&&f>=p.first&&f<=p.last))work.push(this.get(f));
        }
        await Promise.all(work);continue;
      }
      for(const delta of [1,-1]){if(job.epoch!==this.epoch)break;
        const f=job.center+delta*job.direction;if(f>0&&f<=this.count&&(!this.pack?.pieces||this.pack.pieces.some(p=>p.blob&&f>=p.first&&f<=p.last)))await this.get(f);
      }
    }}catch(error){this.lastPrefetchError=error.message;}finally{this.prefetching=false;}})();
  }
}
