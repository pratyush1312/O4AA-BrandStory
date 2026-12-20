import {clamp} from './journey-pacer.mjs';
// Timing cues are [story frame, milliseconds per frame]. The same camera
// move can span many more source frames than a handoff. Ease between cues
// rather than changing speed at a caption or reacting to wheel magnitude.
const guidedTiming={
 // Treat print, courier and admin as one trip. Keep the pickup and the
 // walk near 30 fps, with a little extra time for the actual exchange.
 camera:[[1,67],[179,67],[194,40],[211,34],[240,34]],
 transport:[[85,34],[153,34],[179,39],[206,39],[231,33],[243,33]],
 admin:[[1,33],[29,33],[48,43],[63,43],[83,34],[165,34],[192,40]],
 second:[[1,40],[32,34],[103,37],[137,42],[169,44],[192,60]],
 // Keep the approval legible. Carry the folder into the pricing trip
 // at the same pace instead of stretching the last seconds at Maya's desk.
 gateway:[[1,59],[36,58],[60,60],[133,64],[166,55],[190,55],[213,58],
          [295,58],[317,56],[338,60],[357,63],[381,63],[397,60]],
 // The desk, denial and grant are separate beats. Budget for both final
 // results here, once, so the door does not crawl under a second timer.
 xaa:[[1,60],[22,57],[48,58],[66,65],[90,69],[124,67],[146,70],
      [158,61],[178,61],[195,69],[210,71],[229,74],[234,130],[240,144],[249,136]],
 // The quote and the handshake have only 22 and 23 frames respectively.
 meeting:[[1,96],[24,86],[38,87],[52,100],[96,100]],
 return:[[1,92],[60,92],[82,65],[110,55],[132,52]],
 kill:[[1,57],[34,58],[56,65],[78,78],[96,87],[121,90],[146,98]],
 outcome:[[1,100],[28,86],[58,80]]
};
export function guidedFrameTime(key,frame){
 const cues=guidedTiming[key||'camera'];
 if(!cues)return 1000/15;
 for(let i=1;i<cues.length;i++){
  const [end,to]=cues[i];
  if(frame>end)continue;
  const [start,from]=cues[i-1];
  const t=clamp((frame-start)/(end-start),0,1);
  return from+(to-from)*t*t*(3-2*t);
 }
 return cues.at(-1)[1];
}
