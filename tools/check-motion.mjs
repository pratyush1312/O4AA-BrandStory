import {execFileSync} from 'node:child_process';
import {readFileSync as read} from 'node:fs';
import assert from 'node:assert/strict';
import {guidedFrameTime} from '../site/timing.mjs';
import {filmLengths} from '../site/renewal-film.mjs';
const plan=JSON.parse(execFileSync(process.execPath,['tools/timeline.mjs']));
const idx=JSON.parse(read('motion30/index.json'));
let inserts=0;
const srcPacks=JSON.parse(read('site/media/packs/manifest.json'));
const cached=new Map();
function original(src,n){
 const {url,offsets}=srcPacks[src];
 if(!cached.has(src))cached.set(src,read('site/'+url));
 return cached.get(src).subarray(offsets[n-1],offsets[n]);
}
const boundaries={
 meeting:[31,50,66,73,85,95],
 xaa:[124,147,180,195,209,232,248],
 gateway:[51,147,204,230,254,279,300,326,337,396],
 second:[129,152,187,191],return:[60,88]
};
for(const [key,spans] of Object.entries(plan)){
 const tracks=Object.keys(idx).filter(id=>id==='motion-'+key||id.startsWith('motion-'+key+'-'));
 assert(tracks.length>0);
 let anchor=1;
 for(const [f,{ticks,src,bridge=0,a,b}] of Object.entries(spans)){
  for(const id of tracks)assert.deepEqual(idx[id].slots[f],[ticks,src?anchor+bridge:0,...(bridge?[anchor]:[])]);
  if(bridge){
   if(key==='second'){
    const sheet=n=>185+Math.round((n-130)*55/62);
    assert.equal(sheet(+f-1),a);
    assert.equal(sheet(+f),a);
    assert.equal(sheet(+f+1),b);
    assert.equal(src,'opening');
    for(const tier of ['540','1080','2160'])assert(!original('opening-'+tier,a).equals(original('opening-'+tier,b)));
   }else{
   assert(original(src,a-1).equals(original(src,a)),key+' nonduplicate '+f);
   assert(!original(src,a).equals(original(src,b)),key+' repeated destination '+f);
   }
  }
  if(src)anchor+=ticks-1+bridge;
 }
 for(const id of tracks)assert.equal(idx[id].frames,anchor-1);
 inserts+=anchor-1;
 const count=filmLengths[key]||({camera:240,admin:192,transport:243,second:192})[key];
 let duration=0,ticks=0;
 for(let n=key==='transport'?85:1;n<count;n++){
  duration+=guidedFrameTime(key,n);
  ticks+=spans[n]?.ticks||1;
  const exact=!boundaries[key]||boundaries[key].includes(n)||n===count-1;
  assert(Math.abs(duration-ticks*1000/30)<(exact?18:220),key+' timing '+n);
 }
}
for(const n of [135,144,153,162,170,179,188])assert(plan.second[n].bridge);
for(const n of [129,152,187])assert(!plan.second[n]);
for(const n of [31,50,66,73,74,85])assert(!plan.meeting[n]);
for(const n of [124,147,180,209,232])assert(!plan.xaa[n]);
for(const n of [132,146,159,173,216,229,243])assert(plan.xaa[n].bridge);
for(const n of [131,145,158,172,179,215,228,242])assert(!plan.xaa[n]);
console.log('Verified timing, pack offsets and protected cuts for '+inserts+' in-betweens available per display tier.');
// Review windows include motion only, never time waiting for a user's input.
// Guard against stacking a caption delay on top of an already timed shot.
function checkShot(key,from,until,lower,upper){
 let ticks=0;
 for(let f=from;f<until;f++)ticks+=plan[key][f]?.ticks||1;
 const seconds=ticks/30;
 assert(seconds>=lower&&seconds<=upper,key+' '+from+'..'+until+' took '+seconds+'s');
}
checkShot('gateway',205,285,4.4,4.9);
checkShot('gateway',338,397,3.4,3.9);
checkShot('xaa',1,66,3.6,4.1);
checkShot('xaa',66,125,3.8,4.3);
checkShot('xaa',234,249,1.9,2.3);
checkShot('meeting',1,96,8.8,9.3);
// Check local motion patterns independently of total playback duration.
// A correct total alone did not prevent a lurch on every third meeting frame.
for(const [key,large,small] of [
 ['meeting',[4,7,9],[5,6,8]],
 ['meeting',[38,40,43,45,48],[39,41,44,46,49]],
 ['meeting',[53,56,59,62],[54,57,60,63]],
 ['xaa',[236,240],[235,239]]
]){
 const ticks=n=>plan[key][n]?.ticks||1;
 assert(Math.min(...large.map(ticks))>Math.max(...small.map(ticks)),key+' step weighting');
}
for(const k of ['meeting','xaa','gateway','return']){
 for(const [n,part] of Object.entries(plan[k])){
  assert(part.src,k+' held image at '+n);
  assert(part.ticks>=1&&part.ticks<=9,k+' invalid interval at '+n);
 }
}
