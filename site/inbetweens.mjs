import {FrameStore} from './frame-store.mjs';
export const tickMs=1000/30;

// Interpolation lives on a separate visual track. Only original anchors
// advance permissions, captions, chapter progress and required actions.
export function motionTrack(media,metrics){
 const streams=new Map();
 for(const key of ['camera','transport','admin','second','gateway','xaa','meeting','return','kill','outcome']){
  const id='motion-'+key;
  const pack=media.packs[id]||media.packs[id+'-'+media.tier];
  if(!pack)throw Error('Missing motion track '+key);
  streams.set(key,new FrameStore({count:pack.frames,pack,maxDecoded:key==='camera'&&media.tier==='2160'?3:6}));
 }
 const failed=new Set();
 function warm(key,index){
  const track=streams.get(key);
  if(index<1||index>track.count||track.peek(index)||track.pending.has(index)||failed.has(key+':'+index))return;
  track.get(index).catch(e=>{failed.add(key+':'+index);metrics.lastLoadError=e.message;});
 }
 // Warm a short run of consecutive pictures, then move the window by one with
 // each draw. The pack order stays continuous through cuts. Avoid
 // re-decoding pictures that are already pending at the cut.
 // Warm a wider window on the forward camera and audit path.
 // Keep the 4K decode budget unchanged.
 function lead(key){
  if(media.tier!=='2160'&&['camera','transport','admin','return'].includes(key))return 4;
  if(key==='gateway'||((key==='kill'||key==='outcome')&&media.tier!=='2160'))return 4;
  return ['second','xaa','meeting'].includes(key)?3:2;
 }
 function prime(key,frame,dir=1){
  const track=streams.get(key);
  if(!track)return;
  for(let n=0;n<6;n++){
   const [ticks,first,bridge]=track.pack.slots[frame+n*dir]||[];
   if(!first)continue;
   const start=dir>0?(bridge||first):first+ticks-2;
   for(let i=0;i<(dir>0?lead(key):2);i++)warm(key,start+dir*i);
   break;
  }
 }
 // Only used in guided mode for a second byte-identical source picture.
 // Keep the real one when offline data is missing, or when scrubbing.
 async function replacement(key,frame,dir){
  const index=span(key,frame)?.[2];
  if(!index)return;
  const track=streams.get(key);
  try{
   const frameImage=track.peek(index)||await track.get(index);
   warm(key,index+2*dir);
   return frameImage;
  }
  catch(e){metrics.fallbacks++;metrics.lastLoadError=e.message;}
 }
 function span(key,frame){return streams.get(key)?.pack.slots[frame];}
 function read(key,frame,step,dir){
  const [ticks,first]=span(key,frame);
  if(!first)return null; // exact cut or intentional still
  const track=streams.get(key),index=first+step-1;
  if(failed.has(key+':'+index)){metrics.fallbacks++;return null;}
  const image=track.peek(index);
  if(!image){
   if(!track.pending.has(index))track.get(index).catch(e=>{
    failed.add(key+':'+index);metrics.lastLoadError=e.message;
   });
   return undefined;
  }
  warm(key,index+2*dir);
  if(dir>0)for(let i=3;i<=lead(key);i++)warm(key,index+i);
  return image;
 }
 async function prepare(){
  const queue=Array.from(streams.values()).flatMap(s=>s.pack.pieces);
  await Promise.all(Array.from({length:3},async()=>{
   while(queue.length)await media.request(queue.shift());
  }));
 }
 return {prime,span,read,replacement,prepare,trim:key=>streams.get(key)?.trim()};
}
