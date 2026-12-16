// Scroll displacement, not elapsed time, determines camera progress.
export const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
export function wheelPixels(delta,mode,height){
 return Number.isFinite(delta)?delta*(mode===1?16:mode===2?height:1):0;
}
export function scrubPosition(position,delta,lo,hi){
 // A single high-momentum input cannot traverse a complete scene.
 // There is no residual movement after this update.
 const maxStep=Math.min(160,Math.max(12,(hi-lo)*.12));
 return clamp(position+clamp(delta*.9,-maxStep,maxStep),lo,hi);
}
export function freshGesture(now,previous,dir,previousDir){
 return now-previous>=160||dir!==previousDir;
}
