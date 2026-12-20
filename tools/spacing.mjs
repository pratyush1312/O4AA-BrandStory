// Relative time between successive real exposures, measured inside each
// shot. A 2 means the source moved two exposure steps. Zero is a verified
// duplicate. The final 1 at each cut is one screen refresh at 30 fps.
// Do not create intermediate pictures across cuts or thumb contact.
export function space(key,base,physical){
 const spans={...base},repeats=new Set();
 const total=(lo,hi)=>{let t=0;for(let i=lo;i<=hi;i++)t+=base[i];return t};
 function shot(lo,hi,double=[],dup=[],cut=true){
  const end=hi-(cut?1:0),budget=total(lo,hi)-(cut?1:0);
  const weights=[];
  for(let n=lo;n<=end;n++)weights.push(dup.includes(n)?0:double.includes(n)?2:1);
  const units=weights.reduce((a,b)=>a+b);
  // Quantize accumulated exposure time, not each interval independently.
  let seen=0,spent=0;
  for(let n=lo;n<=end;n++){
   seen+=weights[n-lo];
   const due=Math.round(seen*budget/units);
   spans[n]=due-spent;spent=due;
   if(!spans[n])repeats.add(n+1);
  }
  if(cut)spans[hi]=1;
 }
 if(key==='second'){
  // Seven logical positions map to the previous sheet exposure. Replace
  // each repeat with a step to the next distinct image, preserving duration.
  for(let n=131;n<192;n++){
   if(physical(key,n).frame===physical(key,n-1).frame)repeats.add(n);
  }
  for(const [held,move] of [[129,128],[152,151],[187,186]]){
   spans[move]+=base[held]-1;spans[held]=1;
  }
 }
 if(key==='meeting'){
  shot(1,31,[2,4,7,9,12,14,17,20,24,28,30]);
  shot(32,50,[33,38,40,43,45,48]);
  shot(51,66,[53,56,59,62,65]);
  shot(67,73,[71]);
  spans[74]=1; // single original frame at contact
  shot(75,85,[77,83]);spans[78]+=base[74]-1;
  shot(86,95,[88,93],[],false);
 }
 if(key==='xaa'){
  spans[123]+=base[124]-1;spans[124]=1;
  shot(125,147,[129,133],[131,145]);
  shot(148,179,[155],[158,172]);spans[178]+=base[180]-1;spans[180]=1;
  shot(181,195,[185,190],[],false);
  shot(196,209,[200]);
  shot(210,232,[],[215,228]);
  shot(233,248,[236,240],[242],false);
 }
 if(key==='gateway'){
  spans[336]+=base[337]-1;spans[337]=1;
  for(const [lo,hi] of [[1,50],[148,204],[301,326]]){
   const dup=[];
   for(let n=lo;n<hi;n++)if(physical(key,n).frame%5===2)dup.push(n);
   shot(lo,hi,[],dup,hi!==326);
  }
  spans[49]+=base[51]-1;spans[51]=1;
  shot(52,147);shot(205,230);shot(231,254);shot(255,279);shot(280,300);
  shot(338,396,[349,370,385],[],false);
 }
 if(key==='return'){shot(1,60,[21,30,38,40,59]);spans[87]+=base[88]-1;spans[88]=1;}
 // The extra logical position is retained. Its picture is the first
 // interpolation towards the next distinct exposure. Explore is untouched.
 for(const n of repeats){
  if(key==="second")continue; // already one tick for the preceding exposure
  if(spans[n]<2||spans[n-1]!==0)throw Error('Unsafe repeat '+key+':'+n);
  spans[n-1]=1;spans[n]--;
 }
 return {spans,repeats};
}
