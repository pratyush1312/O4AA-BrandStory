import {space} from './spacing.mjs';
// Each distinct source picture remains an exact anchor. Carry rounding error forward
// within a shot so the total duration stays within a video tick.
import {filmSource,filmLengths} from '../site/renewal-film.mjs';
import {guidedFrameTime} from '../site/timing.mjs';
const cuts={
 // The hands make contact between 74 and 75. Retain the native contact.
 'film-outcome':[32,51,67,74,75,86],'film-gateway':[27,51,76],
 'film-delegate':[24,57,86,109],return:[77]
};
const first={transport:85};
const lengths={meeting:96,xaa:249,gateway:397,return:132,kill:146,camera:240,transport:243,admin:192,second:192,outcome:58};
function physical(k,f){
 if(k==='camera')return {source:'opening',frame:f};
 if(k==='second'&&f>=130)return {source:'opening',frame:185+Math.round((f-130)*55/62)};
 if(k==='outcome')return {source:'opening',frame:59-f};
 return filmSource(k,f);
}
const timeline={};
for(const [key,count] of Object.entries(lengths)){
 if(filmLengths[key]&&filmLengths[key]!==count)throw Error(key);
 const start=first[key]||1,base={},frames={};
 let error=0;
 for(let f=start;f<count;f++){
  const exact=guidedFrameTime(key,f)*.03+error;
  base[f]=Math.max(1,Math.round(exact));
  error=exact-base[f];
 }
 const {spans,repeats}=space(key,base,physical);
 for(let f=start;f<count;f++){
  const a=physical(key,f),b=physical(key,f+1);
  const ticks=spans[f],bridge=repeats.has(f);
  if(ticks===1&&!bridge)continue;
  const cut=a.source!==b.source||a.frame===b.frame||cuts[a.source]?.includes(b.frame);
  if(bridge&&cut)throw Error('Bridge over cut '+key+':'+f);
  frames[f]={ticks,...(bridge&&{bridge:1}),...(!cut&&{src:a.source,a:a.frame,b:b.frame})};
 }
 timeline[key]=frames;
}
console.log(JSON.stringify(timeline));
