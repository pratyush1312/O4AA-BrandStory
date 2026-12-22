import {guidedBeat,decisions,introduceStory} from './guidance.mjs';
import {motionTrack,tickMs} from './inbetweens.mjs';
import {governDisplay} from './media/govern-display.mjs';
import {chapters,filmLengths,filmSource,makeReel,storyBeat} from './renewal-film.mjs';
import {displayTracks} from './media/display-tracks.mjs';
import {clamp,wheelPixels,scrubPosition} from './journey-pacer.mjs';
import {FrameStore} from './frame-store.mjs';
import {attachStory} from './story.mjs';
import {attachReview} from './review-context.mjs';
import {createStore,receipt} from './state.mjs';
import {records} from './discovery-engine.mjs';
import {renderPrintedInventory,printTexture} from './media/paper.js';
import {attachWorkstationSurface} from './screen.mjs';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const store=createStore();window.o4aa=store;
store.subscribe(state=>{
 const audited=(action,scope,outcome)=>state.audit.some(e=>e.action===action&&e.scope===scope&&e.outcome===outcome);
 const complete={discover:state.findings.some(f=>f.id==='aria'),transport:state.audit.some(e=>e.key==='activate'),
 secure:audited('Gateway request','bulk.export','DENY')&&audited('Gateway request','opportunities.read','ALLOW'),
 'cross-app':state.xaa.step===3,govern:state.revoked&&audited('Gateway request','opportunities.read','DENY')};
 for(const link of document.querySelectorAll('header nav a')){
  const done=complete[link.hash.slice(1)]===true;
  link.classList.toggle('stage-complete',done);
  link.setAttribute('aria-label',link.textContent+(done?' · completed':''));
 }
});
let navigationState=store.snapshot();store.subscribe(s=>{navigationState=s;});
// A compositor can coalesce a canvas-only update between two scrolls.
// Ask for low-latency presentation. Keep the photo and every overlay on
// the same canvas in one task. Browsers without this hint use normal 2D.
const filmOptions={alpha:false,desynchronized:true};
const canvas=$('#camera'),ctx=canvas.getContext('2d',filmOptions),sections=$$('main section');
const stage=$('#stage'),sequenceCanvas=$('#motion-sequence'),sequenceContext=sequenceCanvas.getContext('2d',filmOptions);
const sequenceCounts={transport:243,admin:192,second:192,...filmLengths};
const reel=makeReel(store), opened=new Set();
const framesPlayed=new Map();
const filmFrame=key=>framesPlayed.get(key)??1;
const pendingGate=key=>chapters[key]?.find(([n])=>!opened.has(key+'-'+n));
function cueAction(){
 const target=active.querySelector('.film-action:not([hidden]),.guided .guide-next:not(:disabled)');
 if(!target)return;active.querySelector('.folded .caption-toggle')?.click();if(target.classList.contains('beckon'))return;
 target.classList.add('beckon');target.addEventListener('animationend',()=>target.classList.remove('beckon'),{once:true});
}
// Context belongs to the caption, never to moving pixels in the footage.
const sceneLabels={
 gateway:{1:'Maya · Account manager',52:'Aria · Renewal agent',122:'Records room · Customer files',148:'Aria · Renewal agent',205:'Agent Gateway · Access check',285:'Records room · Customer files',338:'Maya · Account manager'},
 xaa:{1:'Aria · Renewal agent',66:'Marcus · VP of Sales',125:'Pricing app · Badge reader',148:'Aria · Renewal agent',181:'Marcus · VP of Sales',196:'Marcus · VP of Sales',210:'Pricing app · Badge reader',234:'Pricing app · Approved read',241:'Marcus · VP of Sales'},
 meeting:{1:'Marcus & Maya · Quote handoff',52:'Maya & the client team',74:'Maya & the client team'},
 return:{1:'Okta bot · Evidence courier',24:'Gateway · Request history',49:'Evidence case · Request records',61:'Okta courier · Review room'},
 kill:{1:'Security review · Activity log',2:'Aria · Renewal agent',3:'Okta admin · Kill switch',96:'Security console · Agent status',122:'Gateway · Access test'}
};
function identifyBeat(key,beat,panel){
 if(!sceneLabels[key])return;
 const title=panel.querySelector('.film-kicker');
 const label=document.createElement('span');
 label.className='scene-label';
 label.textContent=sceneLabels[key][beat[0]] || (key==='gateway'&&beat[0]===223?'Agent Gateway · Access check':'');
 title.append(label);
}
function showFilmCaption(key,frame){
 const beat=guidedBeat(key,frame)||storyBeat(key,frame),panel=active.querySelector('.film-caption');if(!beat||!panel)return;
 const gate=pendingGate(key),waiting=gate&&gate[0]===frame&&decisionReady(),button=panel.querySelector('.film-action');
 const end=key==='outcome'&&frame===filmLengths.outcome;
 if(panel.dataset.frame!==String(frame)){
  panel.style.setProperty('--chapter-progress',(100*frame/filmLengths[key])+'%');
  panel.dataset.frame=frame;
 }
 if(key==='outcome'){
  panel.classList.toggle('finale',frame>=33);
  panel.classList.remove('folded');
  panel.style.setProperty('--shade',Math.min(1,Math.max(0,(frame-23)/24)));
  panel.style.setProperty('--reveal',Math.min(1,Math.max(0,(frame-32)/11)));
  panel.querySelector('.result-line').hidden=frame<33;
 }
 if(waiting)button.disabled=sequenceCanvas.dataset.frame!==key+':'+frame;
 const signature=[beat[0],waiting,end,guided&&direction].join('/');
 if(panel.dataset.beat===signature)return;
 panel.dataset.beat=signature;
 panel.querySelector('.scene-label')?.remove();
 panel.querySelector('.film-kicker').textContent=key==='gateway'?(frame<148?'Without Agent Gateway':'With Agent Gateway'):panel.querySelector('.film-kicker').textContent;
 panel.querySelector('.film-kicker').textContent=({gateway:frame<148?'Secure · What if?':'Secure · Okta Agent Gateway',xaa:'Delegate · Cross App Access',meeting:'The renewal',return:'Govern · Activity log',kill:'Govern · Agent Gateway',outcome:'Okta for AI Agents'})[key];
 identifyBeat(key,beat,panel);
 const prompt=waiting&&decisions[({gateway:'gateway',xaa:'authorise',kill:frame===1?'inspect':frame===2?'kill':'retest'})[key]];
 panel.querySelector('h2').textContent=(prompt||beat)[1];panel.querySelector('p').textContent=(prompt||beat)[2];
 button.hidden=!waiting;button.textContent=waiting?gate[1]:'';
 panel.querySelector('small').textContent=waiting?'Your decision':end?'Demo complete':guided?partnerCue():'Scroll to follow';
 panel.dataset.waiting=String(Boolean(waiting));
 panel.style.setProperty('--chapter-progress',(100*frame/filmLengths[key])+'%');
 if(key==='outcome'){
  $('#restart-demo').hidden=!end;
  $('#restart-demo').disabled=voicePause.started&&!voicePause.finished;
 }
 $('#cue p').textContent=beat[2];
}
function installFilmPanels(){
 const titles={gateway:'Agent Gateway',xaa:'Cross App Access',meeting:'The renewal',return:'Audit trail',kill:'Governance',outcome:'Okta for AI Agents'};
 for(const section of sections.filter(s=>s.dataset.video in chapters)){
  const key=section.dataset.video,panel=document.createElement('article');
  panel.className='film-caption';
  panel.innerHTML='<div class="film-kicker"></div><h2></h2><p></p><small></small><button hidden type="button" class="film-action"></button>';
  panel.querySelector('.film-kicker').textContent=titles[key];
  panel.querySelector('.film-action').onclick=()=>{
   const gate=pendingGate(key);
   if(direction||section!==active||!gate||sequenceCanvas.dataset.frame!==key+':'+gate[0])return;
   opened.add(key+'-'+gate[0]);
   writeJourney(frameY(section,gate[0]+1),true);locate();
   if(guided&&(key!=='kill'||gate[0]!==1))advance(1);
  };
  const inspect=section.querySelector('.story-inspect');if(inspect)panel.append(inspect);
  if(key==='outcome'){const restart=$('#restart-demo');restart.hidden=true;
   panel.insertAdjacentHTML('afterbegin','<img class="closing-logo" alt="Okta" src="brand/okta-white.png">');
   panel.querySelector('small').insertAdjacentHTML('beforebegin','<div class="result-line" hidden><span>Quote delivered</span><span>Export blocked</span><span>Agent deactivated</span></div>');
   restart.textContent='Restart demo';panel.append(restart);}
  section.append(panel);
 }
}
let packManifest={};
const sequences={},preparing={},sequenceFailed=new Set(),videoMetrics=window.o4aaVideoMetrics={ready:[],frames:0,errors:[]};
// Load only the next needed pack; never block the opening on unrelated footage.
// Follow the actual reel, excluding unused alternate cuts and opening tiers.
let inserts;
const cadence=window.o4aaCadence={target:30,inserted:0,fallbacks:0,waits:0};
const presentationMode=new URLSearchParams(location.search).get('present')==='1';
function playbackOrder(){
 const keys=new Set();
 for(const section of sections){
  const key=section.dataset.video;
  if(!key)continue;
  for(let f=1;f<=(filmLengths[key]||1);f++){
   const source=filmSource(key,f).source;
   if(source!=='campus-exit')keys.add(source);
  }
 }
 return [...keys];
}
async function prepareStory(){
 const order=playbackOrder(),queue=order.slice();
 const bytes=k=>packManifest[k].pieces.reduce((n,p)=>n+p.offsets.at(-1),0);
 const total=order.reduce((sum,k)=>sum+bytes(k),0);
 let loaded=0;
 async function worker(){
  while(queue.length){
   const key=queue.shift();
   const stream=await ensureSequence(key);
   if(!stream)continue; // Normal navigation retries failed preloads on demand.
   loaded+=bytes(key);
   if(presentationMode)$('#loader p').textContent='Preparing presentation · '+Math.floor(loaded*100/total)+'%';
  }
 }
 await Promise.all(Array.from({length:4},worker));
 videoMetrics.prepared=order.every(k=>!!sequences[k]);
 if(presentationMode&&!videoMetrics.prepared)throw Error('Could not load all presentation media');
}
function ensureSequence(key){
 if(key==='campus-exit')return Promise.resolve(motion);
 if(sequences[key])return Promise.resolve(sequences[key]);
 if(preparing[key])return preparing[key];
 // A slow decode must never permanently disable a chapter or its controls.
 const task=(async()=>{try{
   if(!packManifest[key]){
    const response=await fetch('media/packs/manifest.json?edition=guided',{cache:'reload'});
    if(response.ok)Object.assign(packManifest,await response.json());
    if(!packManifest[key])throw Error('Missing indexed film '+key);
   }
   const count=packManifest[key].frames;
   const stream=new FrameStore({url:n=>`media/sequence/${key}/${String(n).padStart(4,'0')}.webp`,count,pack:packManifest[key],maxDecoded:4});
   await stream.prepare();sequences[key]=stream;
   videoMetrics.ready.push({key,frames:count,bytes:stream.metrics.bytes});invalidate();return stream;
 }catch(e){videoMetrics.lastLoadError=e.message;return null;}
 finally{delete preparing[key];}})();
 preparing[key]=task;return task;
}
const recoveryPanel=$('#media-recovery'),retryButton=recoveryPanel.querySelector('button');
let failure=null, retryTimer=0;
function clearRecovery(){
 clearTimeout(retryTimer);failure=null;recoveryPanel.hidden=true;
}
function retryFrame(){
 if(!failure || active!==failure.section)return;
 const {key,frame}=failure;
 failure.retrying=true;recoveryPanel.hidden=true;
 if(key==='opening')draw(frame);else drawSequence(key,frame);
}
function reportFailure(key,frame,error,source){
 if((key==='opening'&&active.dataset.video)||(key!=='opening'&&active.dataset.video!==key))return;
 if(failure && (failure.section!==active||failure.key!==key||failure.frame!==frame))clearRecovery();
 const attempts=(failure?.attempts??0)+1;
 failure={section:active,key,frame,attempts,retrying:false};
 videoMetrics.errors.push({key,frame,message:error.message});
 if(source && sequences[source]){sequences[source].trim();delete sequences[source];}
 if(attempts===1)retryTimer=setTimeout(retryFrame,250);
 else{recoveryPanel.hidden=false;retryButton.disabled=false;}
}
retryButton.onclick=retryFrame;
let seekVersion=0;
let lastFilmStream=null;
let sequenceDrawing=false,sequenceQueued=null,sequenceLast='',killFrame=null,killPlaying=false,killDone=false,killRun=0,shotKey=null,shotFrame=null,shotPlaying=false,shotRun=0,printingVideo=false;
async function drawSequence(key,frame){
 if(failure?.section===active && !failure.retrying)return;
 if(sequenceDrawing){sequenceQueued=[key,frame];return;}sequenceDrawing=true;
 const version=seekVersion;
 let physical=filmSource(key,frame);
 // Prepare the next shot before crossing a pack boundary.
 if(key in filmLengths){
  const next=filmSource(key,Math.min(filmLengths[key],frame+16)).source;
  if(next!==physical.source&&packManifest[next]&&!sequences[next]&&!preparing[next])void ensureSequence(next);
 }
 const stock=key==='second'&&frame>=130;
 if(stock)physical={source:'opening-camera',frame:185+Math.round((frame-130)*55/62)};
 if(physical.source==='campus-exit')physical={source:'opening-camera',frame:59-physical.frame};
 try{const stream=physical.source==='opening-camera'?motion:(sequences[physical.source]||await ensureSequence(physical.source));if(!stream)throw Error('Media pack unavailable: '+physical.source);let image=await stream.get(physical.frame);
 let bridged=false;
 if(guided&&direction&&inserts.span(key,frame)?.[2]){
  const replacement=await inserts.replacement(key,frame,direction);
  if(replacement){image=replacement;bridged=true;}
 }
 // Continuous wheel input can advance faster than image decoding. Present
 // completed frames along the current path, then service the newest request.
 const shown=sequenceCanvas.dataset.frame?.split(':');
 const last=shown?.[0]===key?Number(shown[1]):NaN;
 const wanted=filmFrame(key);
 const onPath=Number.isFinite(last)&&(frame-last)*(wanted-frame)>=0;
 if(image && version===seekVersion && active.dataset.video===key && (!(key in chapters)||frame===wanted||onPath||!Number.isFinite(last))){
  markDrawStart();
  if(guided)inserts.prime(key,direction<0?frame-1:frame,direction||1);
  renderFilmImage(image,key,frame,physical,stock,0,bridged);
  sequenceCanvas.dataset.frame=key+':'+frame;
  const action=active.querySelector('.film-action:disabled');
  if(action)action.disabled=false;
  // Keep the camera underneath the first opaque film paint. Chrome may
  // promote the second canvas one refresh after it changes from display:none.
  if(!stage.classList.contains('show-video')){
   canvas.style.display='block';
   canvas.style.visibility='visible';
   requestAnimationFrame(()=>requestAnimationFrame(()=>{
    canvas.style.removeProperty('display');
    canvas.style.removeProperty('visibility');
   }));
  }
  stage.classList.remove('scene-loading');stage.classList.add('show-video');
  if(failure?.section===active)clearRecovery();
  videoMetrics.frames++;
  // Guided playback already located this position on the current tick.
  // Recheck on the following paint only where the image unlocks a control.
  if(!guided||!direction||frame===sequenceCounts[key]||frame===pendingGate(key)?.[0])invalidate();
  // The second printer switches to the opening camera at 130, inside
  // the chapter. Decode the first pictures ahead of the cut and prepare
  // the dynamic ink before the paper moves. Keep the normal draw fallback.
  if(guided&&direction===1&&key==='second'&&frame===121){
   void motion.warm(185,187).catch(()=>{});
   if(navigationState.registrationPrinted&&navigationState.identity){
    printTexture([],{...navigationState.identity,scopes:navigationState.connections});
   }
  }
  // Prepare the next camera cut while this shot is playing. Reuse the
  // same bounded store on entry. A failed warm-up never bypasses a retry.
  if(guided&&direction===1&&key==='kill'){
   if(frame===90){
    void ensureSequence('xaa-story').then(track=>track?.warm(289,291)).catch(()=>{});
   }
   // The outro uses the opening pack in reverse, starting at frame 58.
   if(frame===139){
    void motion.warm(56,58).catch(()=>{});
    inserts.prime('outcome',1,1);
   }
  }
  if(guided&&direction===1&&key==='gateway'&&frame===44){
   const direct=sequences['film-direct'];
   if(direct)void direct.warm(1,3).catch(()=>{});
  }
  if(guided&&direction===1&&frame===sequenceCounts[key]-7){
   const next=sections[sections.indexOf(active)+1];
   if(next?.dataset.video&&next.dataset.video!==key&&!next.dataset.hold){
    const k=next.dataset.video;
    const first=filmSource(k,limits(next)[0]);
    const ahead=sequences[first.source];
    if(ahead)void ahead.warm(first.frame,first.frame+(k==='gateway'?2:1)).catch(()=>{});
    inserts.prime(k,limits(next)[0],1);
   }
  }
  const superseded=sequenceQueued&&(sequenceQueued[0]!==key||sequenceQueued[1]!==frame);
  if(!superseded&&!actionBusy&&!shotPlaying&&!killPlaying&&!flowBusy&&!tourMoving){
   const dir=guided&&direction?direction:sequenceLast.startsWith(key+':')&&frame<Number(sequenceLast.split(':')[1])?-1:1;
   stream.prefetch(physical.frame,key==='outcome'?-dir:dir,guided&&!!direction,stream===motion&&!stock&&key!=='outcome'?2:3);
  }
  // Logical chapters span multiple physical packs. Release the last
  // decoded window at a real cut, including cuts within a chapter. Keep
  // compressed bytes for instant rewind and leave the next warm pack alone.
  if(lastFilmStream&&lastFilmStream!==stream&&(lastFilmStream!==motion||key==='gateway'))lastFilmStream.trim();
  lastFilmStream=stream;
  sequenceLast=key+':'+frame;
 }}catch(error){if(!(key in chapters)||frame===filmFrame(key))reportFailure(key,frame,error,physical.source);}
 finally{sequenceDrawing=false;if(sequenceQueued){const next=sequenceQueued;sequenceQueued=null;if(active.dataset.video===next[0]&&next[0]+':'+next[1]!==sequenceCanvas.dataset.frame)drawSequence(...next);}}
}
// Only the open case needs extra local contrast. Work on the card area
// at source resolution, leaving the camera and the original packs alone.
let cardContext;
function clarifyCards(image,cw,ch,strength){
 if(!cardContext){
  const patch=document.createElement('canvas');
  patch.width=768;patch.height=368;
  cardContext=patch.getContext('2d',{willReadFrequently:true,alpha:false});
 }
 const c=cardContext,w=c.canvas.width,h=c.canvas.height,x=270,y=352;
 c.drawImage(image,x,y,w,h,0,0,w,h);
 const pixels=c.getImageData(0,0,w,h),data=pixels.data,row=w*4;
 const src=new Uint8Array(data);
 // Bound luminance boost to avoid bright outlines. Feather the margins.
 for(let j=2;j<h-2;j++){
  const gain=strength*Math.min(1,j/32,(h-j)/16)*0.17;
  for(let k=2,i=j*row+8;k<w-2;k++,i+=4){
   const g=i+1;
   const contrast=4*src[g]-src[g-8]-src[g+8]-src[g-row*2]-src[g+row*2];
   const d=Math.max(-20,Math.min(20,contrast*gain))*Math.min(1,k/32,(w-k)/32);
   data[i]+=d;data[g]+=d;data[g+1]+=d;
  }
 }
 c.putImageData(pixels,0,0);
 sequenceContext.drawImage(c.canvas,x*cw/image.width,y*ch/image.height,w*cw/image.width,h*ch/image.height);
}
function renderFilmImage(image,key,frame,physical,stock,fraction,bridged=false){
  const bounds=stage.getBoundingClientRect(),ratio=image.width/image.height;
  const width=Math.max(bounds.width,bounds.height*ratio),height=width/ratio;
  if(stage.style.getPropertyValue('--film-width')!==width+'px')stage.style.setProperty('--film-width',width+'px');
  if(stage.style.getPropertyValue('--film-height')!==height+'px')stage.style.setProperty('--film-height',height+'px');
  // A caption can change height after the frame is painted. Use a stable
  // portrait raster so revisiting a shot reproduces the same pixels.
  const rasterWidth=innerWidth<=760?Math.max(innerWidth,innerHeight*ratio):width;
  const cw=Math.min(image.width,3840,Math.max(1,Math.round(rasterWidth*devicePixelRatio))),ch=Math.round(cw/ratio);
  // Draw the photo and any ink in one synchronous pass. The browser
  // composites the result only after this task, so no full-frame copy is needed.
  if(sequenceCanvas.width!==cw||sequenceCanvas.height!==ch){sequenceCanvas.width=cw;sequenceCanvas.height=ch;}
  sequenceContext.drawImage(image,0,0,cw,ch);
  if(key==='return'&&frame>=35&&frame<=60&&image.width===1280&&image.height===720)
   clarifyCards(image,cw,ch,Math.min(1,(frame+fraction-35)/8));
  const focal=key==='xaa'?
    (frame<20?'50%':frame<=48?(95-(frame-20)*1.12)+'%':frame<125?Math.max(29,64-(frame-48)*.88)+'%':frame<148?'36%':frame<=180?(44-(frame-148)*0.32)+'%':frame<=209?'29%':frame<=232?'55%':'50%'):
    key==='meeting'&&frame<=96?(frame>=86?'73%':frame>=74?'39%':frame>=32&&frame<=51?'88%':frame>=12&&frame<=31?'77%':'50%'):
   physical.source==='gateway-story'?'39%':physical.source==='film-review'?'57%':'50%';
  if(stage.style.getPropertyValue('--portrait-focus')!==focal)stage.style.setProperty('--portrait-focus',focal);
  if(key in filmLengths){
   if(!fraction){reel.sync(key,frame);showFilmCaption(key,frame);}
   if(physical.source==='gateway-story')paintWallOutcome(key,physical.frame,cw,ch,image);
  }

  if(key==='kill'&&(frame<=3||frame>=97)){
   const rect=frame>=97?governDisplay[frame-97]:[340,173,607,336];
   const next=frame>=97&&governDisplay[frame-96];
   const [l,t,r,b]=fraction&&next?rect.map((v,i)=>v+(next[i]-v)*fraction):rect;
   const w=r-l,h=b-t,c=sequenceContext;c.save();c.scale(cw/945,ch/540);
   c.beginPath();c.rect(l+4,t+4,w-8,h-8);c.clip();c.fillStyle='#e0eaf2';c.font='600 '+h*.075+'px Arial';
   c.fillText('SECURITY REVIEW',l+w*.07,t+h*.24);
   c.font='600 '+h*.109+'px Arial';c.fillText(frame>=122?'Opportunity read denied':frame>=97?'Aria deactivated':frame===2?'Aria flagged':'Review the export attempt',l+w*.07,t+h*.47,w*.86);
   c.font=h*.08+'px Arial';c.fillText(frame>=97?'Maya and Marcus · Active':'Employee sessions remain active',l+w*.07,t+h*.70,w*.86);c.restore();
  }
  if(key==='second'){
   if(stock && navigationState.registrationPrinted && navigationState.identity){
    // A bridged exposure is already one step beyond the original. Keep
    // the receipt text attached to the sheet between real exposures.
    const span=inserts?.span(key,frame);
    const inkStep=(bridged||(fraction&&span?.[2]))?(1+fraction*span[0])/(span[0]+1):fraction;
    renderPrintedInventory(sequenceContext,physical.frame+inkStep,[],{blankPlate:true,identity:{
      ...navigationState.identity,scopes:navigationState.connections
    }});
   }
   const card=$('#second-receipt .copy');
   const cue=frame<130?'walk':frame<170?'feed':frame<173?'printed':'ready';
   document.body.classList.toggle('registration-print-complete',frame>=170);
   if(card.dataset.printCue===cue)return;
   card.dataset.printCue=cue;
    card.querySelector('h2').textContent=frame<130?'Aria has an owner':'A badge for Aria';
    card.querySelector('h2 + p').textContent=frame<130?'This receipt shows who owns Aria and which sales records it can read.':'The badge shows Aria’s identity. Now each door represents an app that checks what Aria can do.';

  }

}
// Draw light emitted by the two filmed displays. Both bezels and the
// foreground silhouette remain part of the source photography.
function paintWallOutcome(key,frame,width,height){
 const bounds=displayTracks[key]?.[frame]??(key==='gateway'&&frame>=48&&frame<68?[374,107,565,218]:null);
 if(!bounds)return;
 const [left,top,right,bottom]=bounds;
 const ctx=sequenceContext,s=navigationState;
 const events=s.audit;
 const allowed=scope=>events.some(e=>e.action==='Gateway request'&&e.scope===scope&&e.outcome==='ALLOW');
 const blocked=events.some(e=>e.action==='Gateway request'&&e.scope==='bulk.export'&&e.outcome==='DENY');
 const direct=events.some(e=>e.action==='Direct request (fictional baseline)'&&e.outcome==='ALLOW');
 const lines=key==='gateway'?[(!direct?'Sales workspace':s.gateway?'Okta Agent Gateway':'Direct sales connection'),blocked?'Bulk export blocked':allowed('opportunities.read')?'Opportunity read approved':direct?(s.gateway?'Read policy configured':'Bulk export allowed'):'One customer renewal']:
 ['Cross App Access',['Pricing request','Delegation grant issued','Scoped token issued','Pricing read approved'][s.xaa.step]];
 ctx.save();ctx.scale(width/945,height/540);
 const w=right-left,h=bottom-top;
 // The desktop monitor occludes the lower left corner of the wall display.
 const progress=clamp((frame-68)/124,0,1);
 const deskRight=438-3*progress,deskTop=186-3*progress;
 ctx.beginPath();ctx.moveTo(left+3,top+3);ctx.lineTo(right-3,top+3);
 ctx.lineTo(right-3,bottom-3);ctx.lineTo(deskRight,bottom-3);
 ctx.lineTo(deskRight,deskTop);ctx.lineTo(left+3,deskTop-2);ctx.closePath();ctx.clip();
 ctx.fillStyle='#133548';ctx.fillRect(left,top,w,h);
 ctx.fillStyle='#c6dce5';ctx.font='600 '+Math.round(h*.10)+'px Arial';
 ctx.fillText(lines[0],left+w*.07,top+h*.25,w*.86);
 ctx.fillStyle='#fff';ctx.font='600 '+Math.round(h*.135)+'px Arial';
 ctx.fillText(lines[1],left+w*.07,top+h*.52,w*.86);
 ctx.fillStyle='#93c5bf';ctx.fillRect(left+w*.07,top+h*.64,w*.86,1);
 ctx.font=Math.round(h*.084)+'px Arial';ctx.textAlign='right';
 ctx.fillText(direct&&s.gateway?'Policy · Read only':direct?'Direct credential':'Maya  /  Aria',right-w*.07,top+h*.84,w*.54);
 ctx.restore();
 // The desk leaves the shot during the closing push toward the wall.
 const anchors=key==='gateway'?[[68,342,202,79],[192,327,200,92]]:
 [[149,351,203,75],[205,339,203,78],[250,319,207,92],[295,266,303,130],[318,193,419,173]];
 if(frame>anchors.at(-1)[0])return;
 let i=0;while(i<anchors.length-2&&frame>anchors[i+1][0])i++;
 const a=anchors[i],b=anchors[i+1],t=Math.max(0,Math.min(1,(frame-a[0])/(b[0]-a[0])));
 const at=n=>a[n]+(b[n]-a[n])*t;
 ctx.save();ctx.scale(width/945,height/540);ctx.fillStyle='#f4f8fa';ctx.font='600 8px Arial';
 ctx.fillText(key==='gateway'?'Maya · Sales':'Pricing desk',at(1)+3,at(2)+3,at(3)-6);
 ctx.font='7px Arial';ctx.fillText(key==='gateway'?'Renewal briefing':'Marcus · Renewal',at(1)+3,at(2)+15,at(3)-6);ctx.restore();
}
let current=1,target=1,active=sections[0],override=null,appIndex=0,inspect='overview',printAnimation=false;
// Paper coordinates measured in the 200 × 160 reference view. Clip at the
// printer slot so each line emerges with the stock as the camera approaches.
let motionReady=false;
const apps=[['Salesforce','Aria · Deal Desk Agent'],['AWS Bedrock','Atlas · Forecast assistant'],['Claude','Claude local · AI application'],['Cursor','Code review · AI application'],['Copilot','Case triage · Agent']];
const mapping=[records[0],records[6],records[3],records[4],records[1]];
const surface=attachWorkstationSurface(canvas,apps,mapping,i=>selectApp(i));
const cues={overview:'AI is already working across the enterprise. Ask what it can access. Continue into the same campus.',campus:'Meet Marcus. One employee uses several platforms; each leaves different evidence.',workspace:'Choose a tool. An application is not automatically an agent identity. Continue to discovery.',discover:'Salesforce identifies Aria via its configured connection. Browser grants and endpoint evidence are separate types. Print the findings.',receipt:'This first receipt records evidence, not approved access. Continue to identity review.',register:'Register Aria as Staged. Review the owner, authentication and read-only resources before activating.',secure:'Compare downstream keys. Try approved read, then unapproved export. Inspect the policy decision.',govern:'Deactivate the agent while Marcus remains active. Explain that enforcement applies to supported Gateway-mediated access.',conclusion:'Return through the same campus. Distinguish this fictional scenario from a customer tenant deployment.'};
function tier(){if(innerWidth<=600)return '540';return innerWidth>1920?'2160':'1080';}
function path(f){return `media/motion/${tier()}/${String(f).padStart(4,'0')}.webp`;}
const motion=new FrameStore({url:path,count:240,maxDecoded:4});
window.o4aaMotionMetrics=motion.metrics;
function within(p,ms,label){let timer;return Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(label+' timed out')),ms);})]).finally(()=>clearTimeout(timer));}
const load=f=>motion.get(f);


function paint(im,f,fraction=0){if(!fraction){markDrawStart();if(guided)inserts?.prime('camera',direction<0?f-1:f,direction||1);}const bounds=stage.getBoundingClientRect(),ratio=16/9;const w=Math.max(bounds.width,bounds.height*ratio),h=w/ratio;const cw=Math.min(im.width,3840,Math.max(1,Math.round(w*devicePixelRatio))),ch=Math.round(cw/ratio);if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}ctx.drawImage(im,0,0,canvas.width,canvas.height);const s=navigationState;if(s.discoveryPrinted)renderPrintedInventory(ctx,f+fraction,s.findings,{blankPlate:true});if(!fraction)canvas.dataset.frame=f;document.body.classList.toggle('discovery-print-complete',f>=215&&s.discoveryPrinted);stage.dataset.marcusReady=String(active.id==='campus'&&f>=64&&f<=88);canvas.dataset.sourceWidth=im.width;stage.classList.remove('show-video');const scan=$('#spy-scan');if(guided&&!direction&&active.id==='discover')invalidate();if(scan){scan.style.left=((bounds.width-w)/2+w*.755)+'px';scan.style.top=((bounds.height-h)/2+h*.49)+'px';scan.style.width=Math.round(w*.115)+'px';scan.style.height=Math.round(w*.115)+'px';scan.hidden=f!==153;}surface.place(f+fraction);}
let drawing=false,queued=null,failedOpeningFrame=null;
async function draw(f){if(failure?.section===active&&!failure.retrying)return;if(drawing){queued=f;return;}drawing=true;const section=active;try{const im=await load(f);if(im&&!active.dataset.video&&active===section){const previous=Number(canvas.dataset.frame)||f;paint(im,f);
 if(guided&&direction===1&&f===233&&sequences.transport)void sequences.transport.warm(85,86).catch(()=>{});
 failedOpeningFrame=null;if(failure?.section===active)clearRecovery();if(f===(override??target))motion.prefetch(f,f>=previous?1:-1,guided&&!!direction);}}catch(error){failedOpeningFrame=f;(window.assetFailures??=[]).push({frame:f,path:path(f),error:error.message});if(active===section)reportFailure('opening',f,error);}finally{drawing=false;if(queued!==null){const next=queued;queued=null;if(next!==f)draw(next);}if(!active.dataset.video&&Number(canvas.dataset.frame)!==(override??target)&&(override??target)!==failedOpeningFrame)invalidate();}}

// Director mode: a single physical route. Mandatory actions cannot be bypassed by wheel,
// trackpad, scrollbar, touch or keyboard. A boundary waits for the actual last frame.
const visited=new Set(['overview']);
function stopReason(section,s=navigationState){
 if(section.dataset.video in filmLengths)return pendingGate(section.dataset.video)?.[1]||'';
 switch(section.id){
 case 'workspace':return s.created.includes('Aria · Deal Desk Agent')?'':'Create the Salesforce renewal agent.';
 case 'discover':return !['browser','endpoint','managed'].every(k=>s.sources.includes(k))||!s.discoveryPrinted?'Complete the discovery actions and print the evidence.':'';
 case 'register':return !s.registrationPrinted||!s.identity||!['ACTIVE','DEACTIVATED'].includes(s.identity.status)?'Register, approve access, activate and print the record.':'';
 case 'secure':return !s.audit.some(e=>e.action==='Direct request (fictional baseline)'&&e.scope==='bulk.export'&&e.outcome==='ALLOW')||!s.audit.some(e=>e.action==='Gateway request'&&e.scope==='opportunities.read'&&e.outcome==='ALLOW')||!s.audit.some(e=>e.action==='Gateway request'&&e.scope==='bulk.export'&&e.outcome==='DENY')?'Complete the same-request Gateway comparison.':'';
 case 'cross-app':return !s.xaaBaseline||s.xaa.step!==3||!s.audit.some(e=>e.action==='Compare delegated resource authorization'&&e.human==='Maya'&&e.scope==='margin.read'&&e.outcome==='DENY')||!s.audit.some(e=>e.action==='Compare delegated resource authorization'&&e.human==='Marcus Vance'&&e.scope==='margin.read'&&e.outcome==='ALLOW')?'Complete the delegated access and employee-permission comparison.':'';
 case 'govern':return !s.flagged||!s.revoked||!s.audit.some(e=>e.key.startsWith('request:opportunities.read:true:true:')&&e.outcome==='DENY')?'Deactivate Aria and retest its access.':'';
 default:return '';
 }
}
const endY=section=>Math.max(0,Math.min(document.documentElement.scrollHeight-innerHeight,section.offsetTop+section.offsetHeight-innerHeight*.55-3));
const startY=section=>Math.max(0,Math.min(document.documentElement.scrollHeight-innerHeight,section.offsetTop-innerHeight*.55+3));
function visualAtEnd(section){
 if(section.dataset.video){const k=section.dataset.video;const final=sequenceCounts[k];return sequenceCanvas.dataset.frame===k+':'+final;}
 return Number(canvas.dataset.frame)===Number(section.dataset.end);
}
function gateScroll(){
 if(!motionReady||actionBusy)return;
 const gate=sections.find(x=>stopReason(x,navigationState));
 if(gate&&(voicePause.started?position:scrollY)>gateY(gate)+1)writeJourney(gateY(gate),true);
}
function gateY(section){
 if(section.id==='discover'){
  const collected=['browser','endpoint','managed'].filter(k=>navigationState.sources.includes(k)).length;
  return startY(section)+(endY(section)-startY(section))*[11,17,26,37][collected]/42;
 }
 return frameY(section,pendingGate(section.dataset.video)?.[0]??1);
}
function frameY(section,frame){
 const count=sequenceCounts[section.dataset.video]??1;
 return startY(section)+(endY(section)-startY(section))*(frame-1)/Math.max(1,count-1);
}
// Keep the visible playhead on the same clock as the pictures. In a slow
// shot several pictures can share one decision position. Only advance the
// bar between them, never the scroll position, permissions or controls.
let insertProgress=null;
const journeyHeader=$('header');
function paintProgress(y,extent){
 const progress=String(clamp(y/Math.max(1,extent),0,1));
 if(journeyHeader.style.getPropertyValue('--overall-progress')!==progress)
  journeyHeader.style.setProperty('--overall-progress',progress);
}
let lastJourney='';function updateJourney(s=navigationState){
 const reason=stopReason(active,s),busy=actionBusy||shotPlaying||killPlaying||flowBusy||tourMoving;
 const action=!!reason, end=visualAtEnd(active);
 const approaching=(active.id==='secure'||active.id==='cross-app')&&position<gateY(active)-1;
 
 
 const waiting=action&&position>=gateY(active)-1&&decisionReady();
 const discoverPrompt=decisionReady()&&active.id==='workspace'&&s.created.includes(apps[0][1]);
 const showDecision=waiting||discoverPrompt;
 const mode=busy?'Collecting evidence':showDecision?'Your decision':guided?partnerCue():'Scroll to follow';
 const hint=guided&&!showDecision?(direction?'Pause playback':'Scroll once or press the right arrow.'):discoverPrompt?'Select Review AI activity.':waiting?reason:'Stop to hold the moment. Scroll up to retrace it.';
 const extent=document.documentElement.scrollHeight-innerHeight;
 // Cache layout only until the next original frame or resize. Interpolated
 // pictures only move the progress transform, with no scroll geometry reads.
 insertProgress=null;
 if(guided&&direction&&!active.dataset.hold){
  const [lo,hi]=limits(active),start=startY(active);
  if(hi>lo)insertProgress={section:active,start,lo,hi,extent,perFrame:(endY(active)-start)/(hi-lo)};
 }
 paintProgress(position,extent);
 const el=$('#journey-cue');el.dataset.mode=busy?'busy':showDecision?'action':'travel';document.body.classList.toggle('tour-moving',tourMoving);
 const icon=guided&&direction?'Ⅱ':busy?'·':showDecision?'↵':'↓';if(el.querySelector('.journey-icon').textContent!==icon)el.querySelector('.journey-icon').textContent=icon;
 if($('#journey-mode').textContent!==mode)$('#journey-mode').textContent=mode;if($('#journey-hint').textContent!==hint)$('#journey-hint').textContent=hint;
 if((waiting||(guided&&discoverPrompt))&&active.querySelector('.folded'))active.querySelector('.folded .caption-toggle')?.click();
 const picker=$('#moment-picker'),scrubber=$('#moment-position');
 if(picker){if(picker.value!==active.id)picker.value=active.id;scrubber.value=Math.round(1000*clamp((position-startY(active))/Math.max(1,endY(active)-startY(active)),0,1));}
 if(guided&&active.id==='overview'){
  const el=$('.first-instruction'),label=direction?'Pause':'Play the renewal  →';
  if(el.textContent!==label)el.textContent=label;
 }
 if(guided&&active.dataset.video in chapters&&active.querySelector('.film-caption'))showFilmCaption(active.dataset.video,filmFrame(active.dataset.video));
 partnerControls();
 if(guided&&showDecision&&!busy)revealDecision();
 else lastDecisionButton=null;
 publishPresenter();
}
let tourMoving=false;
function locate(){gateScroll();const previousActive=active;const playhead=voicePause.started?position:scrollY;const y=playhead+innerHeight*.55;active=sections.find(section=>y>=section.offsetTop&&y<section.offsetTop+section.offsetHeight)||sections.at(-1);const t=clamp((playhead-startY(active))/Math.max(1,endY(active)-startY(active)),0,1);if(voicePause.started)voicePause.fraction=t;
 if(stage.dataset.scene!==active.id)stage.dataset.scene=active.id;visited.add(active.id);if(previousActive!==active&&innerWidth<=760&&([previousActive.id,active.id].some(id=>id==='register'||id==='cross-app')))sequenceCanvas.dataset.frame='';
 if(previousActive!==active){
  if(previousActive.dataset.video!==active.dataset.video)inserts?.trim(previousActive.dataset.video||'camera');
  seekVersion++;sequenceQueued=null;clearRecovery();failedOpeningFrame=null;}
 document.body.dataset.atDecision=String(Boolean(stopReason(active))&&position>=gateY(active)-1&&decisionReady());
 if(active.dataset.video){const key=active.dataset.video;stage.classList.toggle('show-wall',active.id==='register'&&sequenceCanvas.dataset.frame==='admin:'+sequenceCounts.admin);stage.classList.remove('show-xaa');stage.classList.toggle('show-paper',active.id==='second-receipt'&&Number(sequenceCanvas.dataset.frame?.split(':')[1])>=160&&navigationState.registrationPrinted);
 let frame=active.dataset.hold==='true'?sequenceCounts[key]:Math.max(1,Math.min(sequenceCounts[key],Math.round(1+t*(sequenceCounts[key]-1))));
 
 // Keep the Okta courier at the glass boundary until the delegated request is authorized.
 if(key in chapters){frame=Math.min(frame,pendingGate(key)?.[0]??Infinity);framesPlayed.set(key,frame);if(previousActive!==active)showFilmCaption(key,frame);}
 if(key==='transport')frame=Math.round(85+t*(sequenceCounts.transport-85));
 if(key==='second'&&shotKey===key&&shotFrame!==null)frame=shotFrame;
 if(!(key==='second'&&printingVideo)&&(sequenceCanvas.dataset.frame!==key+':'+frame||!stage.classList.contains('show-video'))){drawSequence(key,frame);}
 }
 else{stage.classList.remove('show-wall','show-xaa','show-paper');const a=+active.dataset.start,b=+active.dataset.end;target=Math.round(a+(b-a)*t);if(active.id==='receipt'&&!navigationState.discoveryPrinted)target=184;}
 stage.dataset.marcusReady=String(active.id==='campus'&&Number(canvas.dataset.frame)>=64&&Number(canvas.dataset.frame)<=88);
 if(previousActive!==active||!active.classList.contains('active')){
   if(previousActive!==active){const panel=active.querySelector('.film-caption')||active.querySelector('.copy');if(panel)requestAnimationFrame(()=>document.body.style.setProperty('--caption-height',Math.ceil(panel.getBoundingClientRect().height)+'px'));flowEpoch++;flowBusy=false;flowVisual=null;}
   updateFlow(store.snapshot());
   if(previousActive.dataset.video&&!active.dataset.video){if(lastFilmStream!==motion)lastFilmStream?.trim();lastFilmStream=null;}
   if(!previousActive.dataset.video&&active.dataset.video)motion.trim();
   if(previousActive.id==='govern'&&active.id!=='govern'){killRun++;killPlaying=false;killFrame=null;}
   if(shotKey&&active.dataset.video!==shotKey){shotRun++;shotKey=null;shotPlaying=false;shotFrame=null;}
   if(previousActive.dataset.video in filmLengths&&!(active.dataset.video in filmLengths))reel.sync('',0);
   
   const nextSection=sections[sections.indexOf(active)+1];const nextKey=nextSection?.dataset.video;if(nextKey&&nextKey!==active.dataset.video&&!actionBusy&&!flowBusy)void ensureSequence(filmSource(nextKey,1).source);
if(!actionBusy&&(previousActive.id==='discover'||previousActive.id==='receipt'))override=null;if(active.id!=='discover')stage.classList.remove('scanning');const chapter={overview:'overview',campus:'overview',workspace:'discover',discover:'discover',receipt:'discover',transport:'transport',admin:'transport',register:'transport','second-receipt':'transport',secure:'secure','cross-app':'cross-app',meeting:'cross-app','return-room':'govern',govern:'govern',conclusion:'govern'}[active.id];$$('header nav a').forEach(a=>a.hash==='#'+chapter?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));const snapshot=store.snapshot();if(active.id==='cross-app'){ $('#wall-title').textContent='Delegated access';$('#wall-records').textContent='Marcus → Aria → pricing resource';$('#wall-decision').textContent=['Request human context','ID-JAG assertion issued','Resource authorization server issues scoped token','Pricing read attributed to both identities'][snapshot.xaa.step];}else if(active.id==='register'){ $('#wall-title').textContent=snapshot.identity?'Aria · '+snapshot.identity.status:'Discovered agents';$('#wall-records').textContent=`${snapshot.findings.filter(record=>record.kind==='agent').length} agent identities · ${snapshot.findings.length} evidence records`;$('#wall-decision').textContent=snapshot.identity?snapshot.identity.id+' · '+(snapshot.connections.join(', ')||'No approved resources'):'Aria · Salesforce Agentforce · Owner Marcus Vance';}sections.forEach(section=>{section.classList.toggle('active',section===active);section.inert=section!==active;});$('#cue p').textContent=cues[active.id]||'Review the evidence and continue in the same workplace.';renderGuide(store.snapshot());}updateJourney();}
let dirty=true,lastJourneyPaint=0;function invalidate(){dirty=true;}addEventListener('scroll',onNativeScroll,{passive:true});addEventListener('resize',()=>{
 lastDecisionButton=null;
 // Keep the last logical position even at a stationary button. The same
 // scroll offset in pixels can land deep in the next shot after a resize.
 if(voicePause.started){
  insertProgress=null;
  const start=startY(active);
  writeJourney(start+(endY(active)-start)*voicePause.fraction);
 }else syncJourney();
 invalidate();
},{passive:true});
function tick(now){if(motionReady&&dirty){dirty=false;locate();if(!active.dataset.video){const desired=override??target;if(desired!==current||Number(canvas.dataset.frame)!==desired||stage.classList.contains('show-video')){if(!drawing){const shown=Number(canvas.dataset.frame);const a=Number(active.dataset.start),b=Number(active.dataset.end);const inRange=shown>=Math.min(a,b)&&shown<=Math.max(a,b);current=desired;draw(current).catch(err=>notify('Image could not load. '+err.message));}}}}requestAnimationFrame(tick);}requestAnimationFrame(tick);
function notify(message){$('#notice').textContent=message;clearTimeout(notify.timer);notify.timer=setTimeout(()=>$('#notice').textContent='',5000);}
function dispatch(type,value){try{return store.dispatch(type,value);}catch(e){notify(e.message);return null;}}
function selectApp(i){appIndex=i;surface.select(i);$('#app-description').textContent=apps[i][1];$$('#apps button').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));}
apps.forEach(([name],i)=>{const b=document.createElement('button');b.textContent=name;b.onclick=()=>selectApp(i);$('#apps').append(b);});selectApp(0);
$('#create').onclick=()=>dispatch('create',apps[appIndex][1]);
const details={browser:['Browser OAuth evidence','A configured Secure Access Monitor browser plugin supplies OAuth grant signals to ISPM: client, authorizing user, resource and consented scopes. Review eligible grants before registering an agent. Not every grant is an agent.','https://help.okta.com/ispm/en-us/content/topics/ispm/review-browser-oauth-grants.htm'],endpoint:['Endpoint evidence','A configured CrowdStrike Falcon integration supplies supported AI application activity and observed remote MCP connections. Device and user context support investigation. Local MCP server detection and complete endpoint permissions are not claimed.','https://help.okta.com/ispm/en-us/content/topics/ispm/supported-endpoint-ai-agent-platforms.htm'],managed:['Managed application evidence','Configured managed connectors retrieve agent metadata, ownership and permission evidence for supported applications. Review Aria through the Salesforce Agentforce connector; supported Copilot Studio discovery requires its documented integration prerequisites. Registration is a separate step.','https://help.okta.com/ispm/en-us/content/topics/ispm/ai-agents.htm'],import:['Provider import','A configured supported provider integration imports an agent identity. This is onboarding rather than a fourth detection method. The example uses Bedrock AgentCore via AWS IAM Identity Center; review configuration before activation.','https://help.okta.com/oie/en-us/Content/Topics/ai-agents/ai-agent-import-view-monitor.htm']};
let actionBusy=false;
async function animateFrames(from,to,ms){if(matchMedia('(prefers-reduced-motion: reduce)').matches){override=to;invalidate();return;}
 if(guided){
  // Do not let a slow decode drop a frame between the three scans.
  const stride=Math.sign(to-from);
  let due=0;
  for(let frame=from;frame!==to;frame+=stride){
   if(active.id!=='discover'||!actionBusy)return;
   while(voicePause.value||document.hidden)await new Promise(requestAnimationFrame);
   override=frame+stride;invalidate();
   do{await new Promise(requestAnimationFrame)}
   while(active.id==='discover'&&actionBusy&&Number(canvas.dataset.frame)!==override);
   due=nextGuidedFrame(performance.now(),due,tickMs);
   const anchor=stride>0?override:override-1;
   const [ticks]=inserts.span('camera',anchor)||[1];
   if(override!==to)for(let i=1;i<ticks;i++){
    do{await new Promise(requestAnimationFrame);}
    while(voicePause.value||document.hidden||performance.now()+0.25<due);
    if(active.id!=='discover'||!actionBusy)return;
    while(voicePause.value||document.hidden||!paintInsert('camera',anchor,stride>0?i:ticks-i,ticks)){
     await new Promise(requestAnimationFrame);
     if(active.id!=='discover'||!actionBusy)return;
    }
    due=nextGuidedFrame(performance.now(),due,tickMs);
   }
   while(active.id==='discover'&&actionBusy&&performance.now()<due)await new Promise(requestAnimationFrame);
  }
  return;
 }
 const start=performance.now();return new Promise(resolve=>{function step(now){const p=Math.min(1,(now-start)/ms);override=Math.round(from+(to-from)*p);invalidate();if(p<1)requestAnimationFrame(step);else resolve();}requestAnimationFrame(step);});}
const scanVisual={
browser:{steps:['Observe OAuth consent','Identify client, user and scopes','Add AI-related grant'],label:'Browser · SAM + ISPM'},
endpoint:{steps:['Read endpoint activity','Identify local AI applications','Correlate remote MCP connection'],label:'Endpoint · Falcon + ISPM'},
managed:{steps:['Query connected applications','Collect agent metadata and owner','Identify discovered agent identities'],label:'Managed apps · ISPM'},
import:{steps:['Query configured provider','Import supported agent identity','Add record for review'],label:'Separate provider import'}};
function showFindings(route){const rows=store.snapshot().findings.filter(r=>r.source===route);const out=$('#scan-evidence');out.replaceChildren();const label=document.createElement('strong');label.textContent=scanVisual[route].label;out.append(label);for(const r of rows){const line=document.createElement('div');line.className='evidence-line';const name=document.createElement('b');name.textContent=r.name;const sub=document.createElement('small');sub.textContent=({agent:'Agent identity',oauth_grant:'OAuth grant',endpoint_app:'AI application',remote_mcp:'Remote MCP connection'})[r.kind]+' · '+r.scope;line.append(name,sub);out.append(line);}}
$$('[data-source]').forEach(b=>b.onclick=async()=>{
 if(actionBusy)return;const route=b.dataset.source,d=details[route];const prev=store.snapshot();
 $('#route-details').replaceChildren();const p=document.createElement('p');p.textContent=d[1];const link=document.createElement('a');link.href=d[2];link.textContent='Official documentation';link.target='_blank';link.rel='noopener';$('#route-details').append(p,link);
 if(prev.sources.includes(route)){showFindings(route);$('#route-status').textContent='Already collected · no duplicate evidence';return;}
 actionBusy=true;override=Number(canvas.dataset.frame)||153;stage.dataset.scanRoute=route;invalidate();renderGuide(store.snapshot());
 const out=$('#scan-evidence');out.replaceChildren();const label=document.createElement('strong');label.textContent=scanVisual[route].label;out.append(label);
 try{for(const step of scanVisual[route].steps){const line=document.createElement('div');line.className='scan-step';line.textContent=step;out.append(line);$('#route-status').textContent=step+'…';const live=$('#guide-discover .guide-live');if(live)live.textContent=step+'…';await new Promise(r=>setTimeout(r,matchMedia('(prefers-reduced-motion: reduce)').matches?0:280));line.classList.add('complete');}
 dispatch('discover',route);
 // Keep the same Discovery camera stops and move to the next one on scan completion.
 if(active.id==='discover'&&route!=='import'){
  const dest=gateY(active);
  const nextFrame=142+Math.round(42*(dest-startY(active))/(endY(active)-startY(active)));
  await animateFrames(override,nextFrame,360);
  if(active.id!=='discover'||!actionBusy)return;
  writeJourney(dest,true);
  locate();
 }
 showFindings(route);const s=store.snapshot(),added=s.findings.length-prev.findings.length;$('#route-status').textContent=added+' new '+(added===1?'record':'records')+' found.';}
 finally{stage.classList.remove('scanning');delete stage.dataset.scanRoute;override=null;actionBusy=false;invalidate();renderGuide(store.snapshot());}
});
$('#print-discovery').onclick=()=>{if(actionBusy||navigationState.discoveryPrinted)return;dispatch('printDiscovery');override=null;invalidate();if(guided)advance(1);};
$('#copy-receipt').onclick=async()=>{try{await navigator.clipboard.writeText(receipt(store.snapshot()));notify('Discovery receipt copied.');}catch{notify('Select and copy the readable receipt text.');}};
$$('[data-inspect]').forEach(b=>b.onclick=()=>{inspect=b.dataset.inspect;render(store.snapshot());});
$('#register-agent').onclick=()=>dispatch('register');
$$('[data-config]').forEach(b=>b.onchange=()=>{if(!b.checked){b.checked=true;notify('Use Reset to clear reviewed configuration.');return;}if(!dispatch(b.dataset.config))b.checked=false;});
$('#activate').onclick=()=>dispatch('activate');
$('#registration-receipt').onclick=()=>playRegistrationPrint();
$('#print-second').onclick=()=>playRegistrationPrint();
$('#without').onclick=()=>dispatch('gateway',false);$('#with').onclick=()=>dispatch('gateway',true);
$$('[data-request]').forEach(b=>b.onclick=()=>dispatch('request',b.dataset.request));$('#xaa-start').onclick=()=>dispatch('xaaStart');$('#xaa-exchange').onclick=()=>dispatch('xaaExchange');$('#xaa-read').onclick=()=>dispatch('xaaRead');$('#flag').onclick=()=>dispatch('flag');$('#revoke').onclick=()=>playKill();
$('#reset').onclick=()=>{hold();opened.clear();reel.clear();framesPlayed.clear();const killButton=$('#govern .film-action');if(killButton)killButton.textContent='Deactivate Aria';document.body.classList.remove('registration-print-complete','discovery-print-complete','discovery-printing');tourToken++;tourMoving=false;visited.clear();visited.add('overview');flowEpoch++;flowBusy=false;flowVisual=null;killRun++;killPlaying=false;killDone=false;killFrame=null;shotRun++;shotKey=null;shotFrame=null;shotPlaying=false;dispatch('reset');override=null;$('#scan-evidence').replaceChildren();$('#route-status').textContent='Select Browser to begin.';$$('[data-config]').forEach(b=>b.checked=false);writeJourney(startY($('#overview')),true);invalidate();};
$('#presenter').onclick=()=>{const win=window.open('presenter.html','o4aa-presenter','popup,width=560,height=760');if(!win)notify('Open presenter.html in a separate window.');publishPresenter(true);};
addEventListener('resize',()=>{
 if(!motionReady)return;
 const key=active.dataset.video;
 if(!key){void draw(current);return;}
 // Keep the acknowledged frame and button focus while repainting a
 // stationary shot. Clearing the marker hides and then re-shows the button.
 if(voicePause.started&&!direction&&decisionReady())void drawSequence(key,here(active));
 else{sequenceCanvas.dataset.frame='';invalidate();}
});
addEventListener('keydown',e=>{
 if(e.target.matches('input,select,textarea,[contenteditable]')||e.target.closest('dialog'))return;
 if(e.shiftKey&&e.key.toLowerCase()==='i'){window.open('presenter.html#field-brief','o4aa-presenter','popup,width=560,height=760');return;}
 if(e.key.toLowerCase()==='p'&&!e.ctrlKey&&!e.metaKey)$('#presenter').click();
 if(e.altKey&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){e.preventDefault();const i=sections.indexOf(active);goTo(sections[clamp(i+(e.key==='ArrowRight'?1:-1),0,sections.length-1)]);return;}
 if(guided&&direction&&e.key===' '&&!e.ctrlKey&&!e.altKey&&!e.metaKey){e.preventDefault();if(!e.repeat)hold();return;}
 if(e.altKey||e.ctrlKey||e.metaKey||(e.key===' '&&e.target.closest('button,a,summary,details')))return;
 if(guided&&['ArrowDown','ArrowUp','ArrowLeft','ArrowRight','PageDown','PageUp',' ','End','Home'].includes(e.key)){
  e.preventDefault();if(e.repeat)return;
  if(direction)return;
  advance(['ArrowUp','ArrowLeft','PageUp','Home'].includes(e.key)||e.shiftKey?-1:1);return;
 }
 const delta={ArrowDown:80,ArrowUp:-80,PageDown:innerHeight*.85,PageUp:-innerHeight*.85,End:innerHeight,Home:-innerHeight,' ':innerHeight*.8}[e.key];
 if(delta!==undefined){e.preventDefault();offerJourney(e.shiftKey&&e.key===' '?-delta:delta,!e.repeat);}
});
function render(s){
 const nextSource=['browser','endpoint','managed'].find(source=>!s.sources.includes(source));
 $$('[data-source]').forEach(b=>b.classList.toggle('primary',b.dataset.source===nextSource));
 $('#print-discovery').classList.toggle('primary',!nextSource&&s.findings.length>0);
 $('#register-agent').classList.toggle('primary',!s.identity&&s.findings.some(r=>r.id==='aria'));
 $('#activate').classList.toggle('primary',!!s.identity&&s.identity.status==='STAGED'&&s.ownerReviewed&&s.credentialConfigured&&!!s.connections.length);
 $('#registration-receipt').classList.toggle('primary',s.identity?.status==='ACTIVE'&&!s.registrationPrinted);
 $('#registration-receipt').disabled=!s.identity;
 {const a=$('#register a.button')||$('[data-chapter="register"] a.button');if(a)a.hidden=!s.registrationPrinted;}
 $('#second-receipt a.button').hidden=!s.registrationPrinted;
 $('#xaa-start').classList.toggle('primary',s.xaa.step===0);
 $('#xaa-exchange').classList.toggle('primary',s.xaa.step===1);
 $('#xaa-read').classList.toggle('primary',s.xaa.step===2);
 $('#flag').classList.toggle('primary',!!s.outcome&&!s.flagged);
 $('#revoke').classList.toggle('primary',s.flagged&&!s.revoked);
$('#created').textContent=s.created.length?s.created.length+' work item'+(s.created.length===1?'':'s')+' created.':'';$('#counts').textContent=`${s.findings.length} evidence records · ${s.findings.filter(r=>r.kind==='agent').length} agent identities`;$$('[data-source]').forEach(b=>b.setAttribute('aria-pressed',String(s.sources.includes(b.dataset.source))));$('#receipt-text').textContent=s.discoveryPrinted?receipt(s):'Choose evidence sources and print a receipt.';const aria=s.findings.find(r=>r.id==='aria');$('#agent-inspector').textContent=!aria?'Aria has not been discovered. Return to Managed apps.':inspect==='permissions'?'Observed: Opportunity read. Approved resource connections: '+(s.connections.join(', ')||'None. Observed permissions are not inherited.'):'Aria · Salesforce Agentforce · observed owner Marcus Vance · source: managed connector · '+(s.identity?.status||'UNREGISTERED');$('#identity-status').textContent=s.identity?`${s.identity.status} · ${s.identity.id}`:'Not registered';$('#registration-text').textContent=s.registrationPrinted?receipt(s,true):'';$('#physical-paper-text').textContent=s.registrationPrinted?receipt(s,true):'';$('#wall-title').textContent=active.id==='cross-app'?'Delegated access':s.identity?'Aria · '+s.identity.status:'Discovered agents';$('#wall-records').textContent=active.id==='cross-app'?'Marcus → Aria → pricing resource':`${s.findings.filter(record=>record.kind==='agent').length} agent identities · ${s.findings.length} evidence records`;$('#wall-decision').textContent=active.id==='cross-app'?['No delegation started.','ID-JAG assertion issued for Aria acting for Marcus.','Resource authorization server issues a scoped token.','Pricing read allowed · attributed to Marcus and Aria.'][s.xaa.step]:s.identity?`${s.identity.id} · owner ${s.identity.owner} · ${s.connections.join(', ')||'No approved resources'}`:'Aria · Salesforce Agentforce · Owner Marcus Vance';stage.classList.toggle('show-paper',active.id==='second-receipt'&&Number(sequenceCanvas.dataset.frame?.split(':')[1])>=160&&s.registrationPrinted);$('#without').setAttribute('aria-pressed',String(!s.gateway));$('#with').setAttribute('aria-pressed',String(s.gateway));$('#gateway-description').textContent=s.gateway?'0 downstream tool keys held by Aria · fictional brokered scenario.':'14 downstream tool keys held by Aria · fictional direct-access scenario.';$('#policy-outcome').textContent=s.outcome?`${s.outcome.allowed?'Allowed':'Denied'} — ${s.outcome.reason}`:'Try a read or export request.';$('#policy-detail').textContent=JSON.stringify({agent:s.identity?.id||null,status:s.identity?.status||'UNREGISTERED',owner:'Marcus Vance',approvedScopes:s.connections,outcome:s.outcome},null,2);$('#xaa-status').textContent=['No delegation started.','ID-JAG issued for Aria acting with Marcus’s context.','Resource authorization server exchanged the assertion for a scoped token.','Pricing read attributed to Aria and Marcus.'][s.xaa.step];$('#xaa-evidence').textContent=JSON.stringify({requestingClient:s.identity?.id||null,human:s.xaa.human,assertion:s.xaa.assertion,resourceToken:s.xaa.token,stage:s.xaa.step},null,2);$('#flag-status').textContent=s.flagged?'Aria flagged for investigation. Flagging alone does not deactivate every session.':'';$('#revoke-status').textContent=s.revoked?'Aria deactivated. Supported Gateway-mediated requests are blocked. Marcus remains active.':'Marcus is active. Aria has not been deactivated.';$('#audit').textContent=JSON.stringify(s.audit,null,2);
$('#conclusion .outcome-summary').textContent=s.revoked?'Marcus stays active. Aria’s supported Gateway access is blocked.':'Discover, register and govern agents without disrupting the human workforce.';
$('#print-discovery').disabled=!s.findings.length;$('#register-agent').disabled=!!s.identity;$('#activate').disabled=!s.identity||s.identity.status!=='STAGED'||!s.ownerReviewed||!s.credentialConfigured||!s.connections.length;$('#registration-receipt').disabled=!s.identity;$('#print-second').hidden=s.registrationPrinted;$('#xaa-exchange').disabled=s.xaa.step!==1;$('#xaa-read').disabled=s.xaa.step!==2;$('#prerequisites').hidden=!s.identity;$$('[data-config]').forEach(b=>b.checked=({reviewOwner:s.ownerReviewed,credential:s.credentialConfigured,connect:!!s.connections.length})[b.dataset.config]);if(active.id==='receipt'&&canvas.dataset.frame){const im=motion.peek(Number(canvas.dataset.frame));if(im)paint(im,Number(canvas.dataset.frame));}invalidate();renderGuide(s);updateReceipts(s);updateFlow(s);updateJourney(s);}
let presenterChannel=null;try{if(typeof BroadcastChannel==='function')presenterChannel=new BroadcastChannel('o4aa-director');}catch{}
let presenterLast='';
function publishPresenter(force=false){
 const panel=active.querySelector('.film-caption'); const s=navigationState,action=panel?panel.querySelector('.film-action:not([hidden])'):active.querySelector('.guide-next')||active.querySelector('.copy > a.button');
 const payload={section:active.id,title:(panel||active).querySelector('h1,h2')?.textContent||'Okta for AI Agents',say:$('#cue p').textContent||cues[active.id]||'Follow the camera and explain the current action.',next:action?.textContent?.trim()||'Scroll to the next moment',mode:$('#journey-mode').textContent,detail:stopReason(active,s)||'The camera journey is ready.',identity:s.identity?.status||'Not registered',evidence:s.findings.length};
 if(panel){payload.say=panel.querySelector('p').textContent;if(active.id==='conclusion'&&!$('#restart-demo').hidden)payload.next='Demo complete · Restart demo';}
 if(guided){
  const decision=decisionReady()&&(active.id==='workspace'||(stopReason(active)&&position>=gateY(active)-1));
  if(!decision&&payload.next!=='Demo complete · Restart demo')payload.next=direction?'Playing · Space to pause':'Scroll once or press →';
  if(actionBusy)payload.next='Collecting evidence…';
 }
 const encoded=JSON.stringify(payload);if(force||encoded!==presenterLast){presenterLast=encoded;presenterChannel?.postMessage(payload);try{localStorage.setItem('o4aa-director-state',encoded);}catch{}}
}
if(presenterChannel)presenterChannel.onmessage=e=>{if(e.data==='ready')publishPresenter(true);};
// Anchor to the beginning of each physical segment; do not jump over the opening of a clip.
let tourToken=0;
// A gesture sets a finite travel distance. Each step still uses the original scene limits.
// Only user input changes the camera position; actions retain their own short animations.
let position=scrollY,expected=scrollY,lastInputAt=-Infinity,lastInputDir=0;
let touchY=null,touchPanel=false;
const metrics=window.o4aaJourneyMetrics={chapterEntries:[],maxStep:0,inputs:0,mode:'adaptive-scrub'};
function currentSection(){const y=position+innerHeight*.55;return sections.find(x=>y>=x.offsetTop&&y<x.offsetTop+x.offsetHeight)||sections.at(-1);}
function syncJourney(){cancelGlide();position=expected=scrollY;lastInputAt=-Infinity;lastInputDir=0;tourMoving=false;invalidate();}
function writeJourney(y,sync=false){
 const max=Math.max(0,document.documentElement.scrollHeight-innerHeight);
 position=clamp(y,0,max);
 if(sync){cancelGlide();lastInputAt=-Infinity;lastInputDir=0;tourMoving=false;}
 const top=Math.round(position);
 if(scrollY!==top)scrollTo({top,behavior:'instant'});
 expected=scrollY;invalidate();
}
function busyAction(){return actionBusy||flowBusy||killPlaying||shotPlaying;}
function panelTarget(target){return target?.closest?.('.copy,.film-caption,.projected-monitor,dialog');}
function insideScrollable(target){const panel=panelTarget(target);return !!panel&&(panel.matches('dialog')||panel.scrollHeight>panel.clientHeight+2);}
function clearOverrides(){
 if(!killPlaying)killFrame=null;
 if(!shotPlaying){shotFrame=null;shotKey=null;}
 if(!actionBusy)override=null;
}
// Only natural forward boundaries introduce a chapter. Seeking remains immediate.
const chapterTitles={
 transport:['02','Register','We found Aria. Who owns it?'],
 secure:['03','Secure','Maya needs one record. Can Aria take them all?'],
 'cross-app':['04','Delegate','Maya has the file. Who can approve pricing?'],
 'return-room':['05','Govern','The meeting is over. Why did Aria ask for the whole list?']
};
const intro=document.createElement('div');
intro.id='chapter-intro';intro.hidden=true;intro.setAttribute('role','status');
intro.innerHTML='<div><strong></strong><div class="chapter-question"></div></div>';
document.body.append(intro);
let introTimer;
// A gesture starts one shot. The renderer must acknowledge every requested frame.
const playback=$('#playback');
const initialMode=new URLSearchParams(location.search).get('mode');
let guided=initialMode?initialMode!=='explore':!matchMedia('(prefers-reduced-motion: reduce)').matches;
let direction=0, nextAt=0, raf=0, wheelAt=-Infinity, swipe=0, swiped=false;
// A chapter boundary never consumes another gesture. Only a painted
// decision frame or the end of the story stops forward playback.
function decisionReady(){
 if(!guided)return true;
 if(direction||actionBusy||!intro.hidden)return false;
 const k=active.dataset.video,f=here(active);
 return k?sequenceCanvas.dataset.frame===k+':'+f:Number(canvas.dataset.frame)===f;
}
function limits(s){
 const key=s.dataset.video;
 return key?[s.dataset.hold?sequenceCounts[key]:key==='transport'?85:1,sequenceCounts[key]]:[+s.dataset.start,+s.dataset.end];
}
function here(s){
 const [a,b]=limits(s);
 return a+Math.round((b-a)*clamp((position-startY(s))/Math.max(1,endY(s)-startY(s)),0,1));
}
function hold(){
 direction=0;cancelAnimationFrame(raf);raf=0;invalidate();
}
// Frame phase is local to an original frame pair. Never change story state
// mid-pair or generate a morph between two different camera angles.
let phase=0, phaseKey='';
function paintInsert(key,frame,step,ticks){
 const image=inserts.read(key,frame,step,direction||1);
 if(image===undefined){cadence.waits++;return false;}
 if(image){
  markDrawStart();
  const fraction=step/ticks;
  if(direction&&!busyAction()&&insertProgress?.section===active){
   const {start,perFrame,lo,hi,extent}=insertProgress;
   const f=frame+fraction;
   if(f>=lo&&f<=hi)paintProgress(start+(f-lo)*perFrame,extent);
  }
  if(key==='camera')paint(image,frame,fraction);
  else{
   const stock=key==='second'&&frame>=130;
   const physical=stock?{source:'opening-camera',frame:185+Math.round((frame-130)*55/62)}:filmSource(key,frame);
   renderFilmImage(image,key,frame,physical,stock,fraction);
  }
  cadence.inserted++;
 }
 return true;
}
function nextGuidedFrame(now,previous,interval=tickMs){
 // Correct refresh rounding only. After a stall resume at the current
 // frame without skipping ahead or accelerating to reclaim lost time.
 nextInterval=interval;
 const late=now-previous;
 return (previous&&late>=-1&&late<17?previous:now)+interval;
}
// Redistribute exposure time inside each uninterrupted play range.
 // Third value is the number of nominal 30Hz periods; keep every picture.
 // Never move time across a click, or extend a cut or the handshake contact.
const exposureRanges={
 xaa:[[196,209,38],[210,232,59],[233,240,28],[241,248,22]],
 meeting:[[1,11,36],[32,39,25],[40,49,21],[51,65,37],[86,95,38]],
 kill:[[3,29,32],[30,54,35],[55,79,41],[80,95,31],[97,120,111]]
};
function setExposures(){
 for(const [key,ranges] of Object.entries(exposureRanges)){
  let balance=0;
  for(const range of ranges){
   let count=0;
   for(let f=range[0];f<=range[1];f++)count+=inserts.span(key,f)?.[0]||1;
   balance+=range[2]-count;
   range[3]=tickMs*range[2]/count;
  }
  if(balance)throw Error('Exposure duration changed: '+key+' '+balance);
 }
}
function exposure(key,f){
 return exposureRanges[key]?.find(r=>r[0]<=f&&f<=r[1])?.[3]??tickMs;
}
const guidedIntervalMs=tickMs;
let nextInterval=tickMs;
let lastDrawStart=-Infinity;
function markDrawStart(){
 // Measure decoded frames at draw start, so rasterization time is not added twice.
 if(!guided||!direction)return;
 lastDrawStart=performance.now();
}
function stepPartner(now){
 if(!direction)return;
 raf=requestAnimationFrame(stepPartner);
 // A busy browser can deliver adjacent callbacks with old timestamps.
 if(performance.now()-lastDrawStart<(nextInterval<tickMs?9:guidedIntervalMs*0.49))return;
 if(voicePause.value||now+1<nextAt||!intro.hidden||document.hidden||document.querySelector('dialog[open],#jump-menu[open]')||busyAction())return;
 const s=currentSection(),key=s.dataset.video,n=here(s),[a,b]=limits(s);
 if(s!==active||(key?sequenceCanvas.dataset.frame!==key+':'+n:Number(canvas.dataset.frame)!==n))return;
 if(direction>0&&((stopReason(s)&&position>=gateY(s)-1)||(s.id==='workspace'&&!leavingDesk))){
  hold();return;
 }
 if(s.id!=='workspace')leavingDesk=false;
 const barrier=voicePause.boundary;
 if(barrier&&barrier[0]===s.id&&n>=barrier[1])return;
 const end=direction>0?b:a;
 const name=key||'camera',anchor=direction>0?n:n-1;
 const token=name+':'+anchor+':'+direction;
 if(phaseKey!==token){phaseKey=token;phase=0;}
 const [duration,first]=inserts.span(name,anchor)||[1];
 // The deactivation cut has no intermediate picture. Do not spend a
 // display tick on a no-op. Both original pictures and the revoke stay.
 const ticks=name==='kill'&&anchor===96&&!first?1:duration;
 // A held dashboard is already at its terminal source frame.
 if((n!==end||!key&&anchor>0)&&phase+1<ticks){
  if(!paintInsert(name,anchor,direction>0?phase+1:ticks-phase-1,ticks))return;
  phase++;
  nextAt=nextGuidedFrame(now,nextAt,exposure(name,anchor));
  return;
 }
 if(n===end){
  if(!crossBoundary(s,direction,now)){hold();return;}
  locate();
 }else{
  // Narration has a single forward playhead. The stage and captions are
  // fixed. Keep the physical scroll position at the last checkpoint until
  // a decision or section boundary needs it. No repeated layout, focus,
  // presenter or control updates while decoding an uninterrupted shot.
  const next=n+direction;
  if(voicePause.started&&direction===1&&insertProgress?.section===s&&
     next<b&&s.id!=='discover'&&next!==pendingGate(key)?.[0]){
   const {start,perFrame,extent}=insertProgress;
   voicePause.fraction=(next-a)/(b-a);
   position=start+(next-a)*perFrame;
   paintProgress(position,extent);
   if(key){
    if(key in chapters)framesPlayed.set(key,next);
    if(key==='second')stage.classList.toggle('show-paper',next>=161&&navigationState.registrationPrinted);
    void drawSequence(key,next);
   }else{
    current=target=next;void draw(next);
   }
   nextAt=nextGuidedFrame(now,nextAt,exposure(name,anchor));
   return;
  }
  writeJourney(startY(s)+(endY(s)-startY(s))*(next-a)/(b-a));
  dirty=false;
  locate();
 }
 const dest=currentSection(),f=here(dest);
 nextAt=nextGuidedFrame(now,nextAt,exposure(name,anchor));
 // Schedule camera frames on the same animation tick as film frames.
 // Waiting for the general redraw loop would add one display refresh.
 if(!dest.dataset.video&&!drawing&&override==null&&Number(canvas.dataset.frame)!==f){
  current=f;void draw(f);
 }
 if(direction<0&&f===limits(dest)[0]&&dest.dataset.hold!=='true')hold();
}
let leavingDesk=false;
function advance(dir,fromButton=false){
 if(!motionReady||direction||busyAction()||document.querySelector('dialog[open],#jump-menu[open]'))return;
 if(dir>0&&!fromButton&&!(active.id==='workspace'&&leavingDesk)&&((stopReason(active)&&position>=gateY(active)-1)||active.id==='workspace')){
  cueAction();return;
 }
 cancelGlide();clearOverrides();leavingDesk=fromButton||(active.id==='workspace'&&leavingDesk&&dir>0);
 direction=dir;nextAt=0;
 const origin=currentSection(),from=here(origin);
 inserts.prime(origin.dataset.video||'camera',dir>0?from:from-1,dir);invalidate();raf=requestAnimationFrame(stepPartner);
}
function playbackMode(){
 hold();cancelGlide();clearIntro();
 document.body.classList.toggle('guided-play',guided);
 playback.value=guided?'guided':'explore';
 $('.first-instruction').textContent=guided?'Play the renewal  →':'↓  Scroll to enter the campus';
 $$('.film-caption').forEach(panel=>delete panel.dataset.beat);
 if(active.dataset.video in chapters)showFilmCaption(active.dataset.video,filmFrame(active.dataset.video));
 invalidate();
}
playback.onchange=()=>{guided=playback.value==='guided';$('#jump-menu').open=false;playback.blur();playbackMode()};
function partnerCue(){
 if(direction)return 'Pause';
 if(!decisionReady()&&stopReason(active)&&position>=gateY(active)-1)return 'Preparing…';
 if(active.id==='conclusion'&&here(active)===filmLengths.outcome)return 'Demo complete';
 return 'Continue';
}
function bindPlayback(el){
 el.onclick=()=>{if(guided&&el.hasAttribute('role')){if(direction)hold();else advance(1)}};
 el.onkeydown=e=>{if(guided&&el.hasAttribute('role')&&['Enter',' '].includes(e.key)){e.preventDefault();e.stopPropagation();if(!e.repeat)el.click()}};
}
let lastDecisionButton;
function revealDecision(){
 // Scroll only the caption, never the page or its frame position.
 const button=active.querySelector('.film-caption .film-action:not([hidden]):enabled')||
  active.querySelector('.copy .guided .guide-next:enabled');
 if(!button||!button.offsetWidth||lastDecisionButton===button)return;
 const panel=button.closest('.copy,.film-caption');
 const bounds=panel.getBoundingClientRect(),rect=button.getBoundingClientRect();
 if(rect.bottom>bounds.bottom-10)panel.scrollTop+=Math.ceil(rect.bottom-bounds.bottom+10);
 else if(rect.top<bounds.top)panel.scrollTop+=Math.floor(rect.top-bounds.top-10);
 lastDecisionButton=button;
}
function partnerControls(){
 document.body.classList.toggle('moving',!!direction);
 const el=active.querySelector('.film-caption small')||(active.id==='overview'?$('.first-instruction'):$('#journey-cue'));
 const usable=guided&&!['Your decision','Collecting evidence','Preparing…','Demo complete'].includes(el.textContent.trim())&&
  !(el.id==='journey-cue'&&el.dataset.mode!=='travel');
 if(usable!==el.hasAttribute('role')){
  if(usable){el.setAttribute('role','button');el.tabIndex=0}
  else{el.removeAttribute('role');el.removeAttribute('tabindex')}
 }
}

function clearIntro(){
 clearTimeout(introTimer);intro.hidden=true;document.body.classList.remove('introducing');
}
function introduce(id){
 const entry=chapterTitles[id];if(!entry)return;
 const [number,name,base]=entry;
 const question=({transport:'Who owns Aria?',secure:'What can Aria access?','cross-app':'Who is asking for the price?', 'return-room':'What else did Aria try to do?'})[id]??base;
 intro.querySelector('strong').textContent=number+'  /  '+name;
 intro.querySelector('.chapter-question').textContent=question;
 intro.hidden=false;document.body.classList.add('introducing');
 let remaining=2000,previous=performance.now();
 function finishIntro(){
  const now=performance.now();
  if(!voicePause.value&&!document.hidden)remaining-=now-previous;
  previous=now;
  if(remaining<=0)clearIntro();
  else introTimer=setTimeout(finishIntro,Math.min(100,remaining));
 }
 introTimer=setTimeout(finishIntro,100);
}
intro.onclick=clearIntro;
function crossBoundary(section,dir,now){
 const next=sections[sections.indexOf(section)+dir];
 if(!next||(dir>0&&stopReason(section)))return false;
 clearOverrides();
 writeJourney(dir>0?startY(next):endY(next));
 if(dir>0)introduce(next.id);
 metrics.chapterEntries.push({id:next.id,at:now,direction:dir});
 if(metrics.chapterEntries.length>200)metrics.chapterEntries.shift();
 return true;
}
const reduceScroll=matchMedia('(prefers-reduced-motion: reduce)');
let remaining=0,glideId=0,previousTick=0,glideSection=null,lastGesture=0;
function cancelGlide(){
 cancelAnimationFrame(glideId);
 glideId=0;remaining=0;glideSection=null;
}
// Express the speed limit in story frames per second, independent of input
// frequency. Keep the requested frame close to what actually reached the canvas.
function travelLimit(section,dir,dt){
 const key=section.dataset.video;
 const first=key?(key==='transport'?85:1):Number(section.dataset.start);
 const last=key?sequenceCounts[key]:Number(section.dataset.end);
 if(section.dataset.hold==='true'||last<=first)return 160;
 const lo=startY(section),span=endY(section)-lo;
 const spacing=span/(last-first);
 const tag=sequenceCanvas.dataset.frame?.split(':');
 const shown=key?(tag?.[0]===key?Number(tag[1]):NaN):Number(canvas.dataset.frame);
 const at=first+(position-lo)/spacing;
 // Cap velocity and avoid jumping ahead during a slow decode. Allow a
 // little rounding room at either end so the final pixels remain reachable.
 let frames=Math.min(1,dt*0.042);
 if(shown>=first&&shown<=last){
  frames=Math.min(frames,Math.max(0,1.4-dir*(at-shown)));
 }
 return Math.min(160,frames*spacing);
}
function glideTick(t){
 glideId=0;
 const age=performance.now()-lastGesture;
 if(!remaining||age>135||currentSection()!==glideSection||document.hidden||reduceScroll.matches||
    !intro.hidden||busyAction()||document.querySelector('dialog[open]'))return cancelGlide();
 const dt=clamp(t-previousTick,1,32);
 previousTick=t;
 const before=position,dir=Math.sign(remaining);
 const limit=travelLimit(glideSection,dir,dt);
 // Discard excess momentum under load instead of replaying it later.
 if(limit<.01)return cancelGlide();
 const eased=Math.abs(remaining)<1?remaining:remaining*(1-Math.exp(-dt/29));
 const step=dir*Math.min(Math.abs(eased),limit/.9);
 remaining-=step;
 offerJourney(step,false,true);
 if(before===position||!remaining||currentSection()!==glideSection)return cancelGlide();
 glideId=requestAnimationFrame(glideTick);
}
function gesture(delta){
 if(!motionReady||busyAction()||!Number.isFinite(delta)||Math.abs(delta)<.01)return;
 if(reduceScroll.matches){offerJourney(delta);return;}
 const section=currentSection(),dir=Math.sign(delta);
 if(section!==glideSection||dir*remaining<0)cancelGlide();
 // Only a physical event may cross a boundary or dismiss a chapter title.
 if(!intro.hidden||(dir>0?position>=endY(section)-.5:position<=startY(section)+.5)){
  cancelGlide();offerJourney(delta);return;
 }
 glideSection=section;
 // Accumulate fractional trackpad input, compress large wheel notches,
 // and bound the outstanding distance to about 90 ms at full speed.
 const distance=Math.abs(delta);
 const gain=1.62+.85/(1+distance/20);
 const key=section.dataset.video;
 const span=endY(section)-startY(section);
 const count=key?sequenceCounts[key]-(key==='transport'?85:1):section.dataset.end-section.dataset.start;
 const budget=Math.min(190,span*.22,4.2*span/Math.max(1,count));
 lastGesture=performance.now();
 remaining=clamp(remaining+dir*gain*Math.min(distance,110),-budget,budget);
 if(!glideId){previousTick=lastGesture-12;glideId=requestAnimationFrame(glideTick);}
}
for(const type of ['pointerdown','keydown','blur','resize','touchcancel','visibilitychange'])
 addEventListener(type,cancelGlide,true);
function offerJourney(delta,explicit=false,gliding=false){
 if(!gliding)cancelGlide();
 if(!intro.hidden){if(delta>0&&!explicit)return;clearIntro();}
 if(failure?.section===active)return;
 if(!motionReady||!Number.isFinite(delta)||Math.abs(delta)<.01||busyAction()||document.querySelector('dialog[open]:not(#story-inspector)'))return;
 const now=performance.now(),section=currentSection(),dir=Math.sign(delta);
 if(dir>0&&!section.dataset.video&&motion.pack?.pieces){
  const requested=override??target;
  if(!motion.pack.pieces.some(p=>requested>=p.first&&requested<=p.last&&p.blob))return;
 }
 const stop=dir>0&&stopReason(section),limit=stop?gateY(section):endY(section);
 if(stop&&position>=limit-1){writeJourney(limit);cueAction();return;}
 lastInputAt=now;lastInputDir=dir;metrics.inputs++;
 const lo=startY(section),hi=limit;
 // Excess input ends at the boundary; it is never queued into the next chapter.
 if(dir>0&&position>=hi-.5){if(!gliding&&!stopReason(section)&&visualAtEnd(section))crossBoundary(section,1,now);return;}
 if(dir<0&&position<=lo+.5){if(!gliding)crossBoundary(section,-1,now);return;}
 clearOverrides();
 const before=position;
 // Keep quick gestures from skipping the head turn or the badge reader.
 const key=section.dataset.video;
 // Don't scroll past unseen frames if a cold connection is still catching up.
 if(dir>0&&key in filmLengths){
  const source=filmSource(key,filmFrame(key)).source;
  if(source!=='campus-exit'&&!sequences[source])return;
 }
 const f=key==='xaa'?1+(position-lo)*(sequenceCounts[key]-1)/(endY(section)-lo):0;
 const stride=f>=177&&f<=211?1.15:f>=122?2.25:5;
 const cap=stride*(endY(section)-lo)/sequenceCounts[key];
 writeJourney(scrubPosition(position,key in filmLengths?clamp(delta,-cap,cap):delta,lo,hi));
 metrics.maxStep=Math.max(metrics.maxStep,Math.abs(position-before));
}
function onNativeScroll(){
 if(voicePause.started&&motionReady){
  if(Math.abs(scrollY-expected)>1)scrollTo({top:expected,behavior:'instant'});
  return;
 }
 if(guided&&direction&&motionReady&&Math.abs(scrollY-expected)<=1)return;
 if(!motionReady){position=expected=scrollY;invalidate();return;}
 const gate=sections.find(x=>stopReason(x,navigationState));
 if(gate&&scrollY>gateY(gate)+1){writeJourney(gateY(gate),true);invalidate();return;}

 if(Math.abs(scrollY-expected)<=1){invalidate();return;}
 // Native scrollbar/focus movement must not jump across a mandatory checkpoint.
 const delta=scrollY-expected;
 writeJourney(position);
 if(!guided)offerJourney(delta);
}
addEventListener('wheel',e=>{
 if(e.ctrlKey||e.metaKey||insideScrollable(e.target)||document.querySelector('dialog[open]'))return;
 if(Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
 if(e.cancelable)e.preventDefault();
 if(guided){
  const now=performance.now(),rest=now-wheelAt;wheelAt=now;
  if(rest>280&&Math.abs(e.deltaY)>0)advance(Math.sign(e.deltaY));return;
 }
 gesture(wheelPixels(e.deltaY,e.deltaMode,innerHeight));
},{passive:false});
addEventListener('touchstart',e=>{swipe=0;swiped=false;cancelGlide();touchPanel=insideScrollable(e.target);touchY=e.touches.length===1?e.touches[0].clientY:null;lastInputAt=-Infinity;},{passive:true});
addEventListener('touchmove',e=>{
 if(touchPanel||touchY===null||e.touches.length!==1||document.querySelector('dialog[open]'))return;
 const y=e.touches[0].clientY,delta=touchY-y;touchY=y;
 if(e.cancelable)e.preventDefault();
 if(guided){swipe+=delta;if(!swiped&&Math.abs(swipe)>26){swiped=true;advance(Math.sign(swipe))}return}
 gesture(delta);
},{passive:false});
addEventListener('touchend',()=>{touchY=null;},{passive:true});
addEventListener('visibilitychange',()=>{lastInputAt=-Infinity;});
function goTo(section,fraction=0){
 hold();leavingDesk=false;
 clearIntro();
 if(!section||!motionReady)return;
 if(busyAction()){notify('The current action is finishing.');return;}
 const index=sections.indexOf(section),after=id=>index>sections.indexOf($('#'+id));
 const k=section.dataset.video,frame=1+Math.round(fraction*((sequenceCounts[k]||1)-1));
 const seed=createStore();
 if(after('workspace'))seed.dispatch('create',apps[0][1]);
 const routes=['browser','endpoint','managed'];
 routes.forEach((route,i)=>{
  if(after('discover')||(section.id==='discover'&&fraction>[11,17,26][i]/42))seed.dispatch('discover',route);
 });
 if(after('discover')||(section.id==='discover'&&fraction>37/42))seed.dispatch('printDiscovery');
 if(after('register')||(section.id==='register'&&fraction>0)){
  for(const step of ['register','reviewOwner','credential','connect','activate','printRegistration'])seed.dispatch(step);
 }
 seekVersion++;sequenceQueued=null;clearRecovery();failedOpeningFrame=null;
 reel.clear();opened.clear();framesPlayed.clear();clearOverrides();
 for(const part of sections.slice(0,index+1)){
  const key=part.dataset.video;
  for(const [n] of chapters[key]||[])if(part!==section||n<frame)opened.add(key+'-'+n);
 }
 store.restore(seed.snapshot());sequenceCanvas.dataset.frame='';
 writeJourney(startY(section)+fraction*(endY(section)-startY(section)),true);locate();invalidate();
}
$$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{
 const section=document.getElementById(a.hash.slice(1));if(!sections.includes(section))return;
 e.preventDefault();goTo(section);
}));
const picker=$('#moment-picker'),scrubber=$('#moment-position');
const names=['Opening','Campus entrance','Marcus’s workspace','Discovery','Discovery receipt','Evidence delivery','Security review','Registration','ISPM receipt','Agent Gateway','Delegated pricing','Renewal meeting','Audit trail','Governance','Closing'];
sections.forEach((section,i)=>picker.add(new Option(names[i],section.id)));
picker.onchange=()=>{goTo(document.getElementById(picker.value));$('#jump-menu').open=false;picker.blur()};
scrubber.oninput=()=>goTo(active,Number(scrubber.value)/1000);
const screenCreate=document.createElement('button');screenCreate.textContent='Create work item';screenCreate.onclick=()=>dispatch('create',apps[appIndex][1]);document.querySelector('.monitor-main').append(screenCreate);

// Guided presentation: one clear next action, no loss of the existing expert controls.
const discoveryOrder=['browser','endpoint','managed'];
const routeCards={
 browser:{heading:'Browser',caption:'Find what an employee authorized.',icon:'browser',title:'OAuth consent',nodes:['Employee approves app','SAM observes consent','ISPM classifies grant'],result:'AI research client · files.read',source:'SAM browser plugin + ISPM'},
 endpoint:{heading:'Endpoint',caption:'Find AI tools on a managed computer.',icon:'endpoint',title:'Device activity',nodes:['Managed workstation','Falcon observes AI activity','ISPM correlates evidence'],result:'Claude Code, Cursor, remote MCP activity',source:'CrowdStrike Falcon + ISPM'},
 managed:{heading:'Managed apps',caption:'Find agents inside connected enterprise apps.',icon:'managed',title:'Connected app inventory',nodes:['Salesforce / Copilot Studio','Connector reads agent metadata','ISPM lists identities'],result:'Aria and Case assistant · review ownership',source:'ISPM managed-app connectors'},
 import:{heading:'Provider import',caption:'Bring a known identity into Okta.',icon:'managed',title:'Provider onboarding',nodes:['Configured Bedrock provider','Import agent identity','Review before activation'],result:'Forecast assistant · imported identity',source:'Provider integration (not detection)'}
};
const safe=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function cardVisual(route,state){
 const r=routeCards[route],done=state.sources.includes(route),running=stage.dataset.scanRoute===route;
 const icon=route==='browser'?`<svg viewBox="0 0 64 50" aria-hidden="true"><rect x="3" y="4" width="58" height="42" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 14h58" stroke="currentColor" stroke-width="2"/><circle cx="10" cy="9" r="2" fill="currentColor"/><circle cx="17" cy="9" r="2" fill="currentColor"/><rect x="14" y="20" width="36" height="20" rx="2" fill="none" stroke="currentColor"/><path d="m25 30 5 5 10-10" stroke="currentColor" fill="none" stroke-width="2"/></svg>`:route==='endpoint'?`<svg viewBox="0 0 64 50" aria-hidden="true"><rect x="9" y="5" width="46" height="30" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="m9 35-6 8h58l-6-8M20 21h7l4-8 5 15 4-7h7" fill="none" stroke="currentColor" stroke-width="2"/></svg>`:`<svg viewBox="0 0 64 50" aria-hidden="true"><rect x="5" y="6" width="22" height="15" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><rect x="37" y="6" width="22" height="15" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><rect x="21" y="31" width="22" height="15" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 21v5h32v-5M32 26v5" stroke="currentColor" fill="none" stroke-width="2"/></svg>`;
 const preview=!done && route==='managed';
 const badge=done?'Recorded':running?'Collecting…':preview?'Next check':'Example';
 const graphic=route==='browser'?`<div class="mini-consent"><div class="mini-browser-bar">● ● ● <span>Authorization request</span></div><b>AI research client</b><span>Requests permission: <code>files.read</code></span><div class="mini-consent-footer"><span>Browser grant</span><b>✓ Consent</b></div></div><div class="mini-link">SAM observes grant <i>→</i> ISPM</div>`:route==='endpoint'?`<div class="mini-endpoint"><small>MANAGED WORKSTATION</small><div><i></i><b>Claude Code</b><span>AI app</span></div><div><i></i><b>Cursor</b><span>AI app</span></div><div><i></i><b>Remote MCP</b><span>Connection</span></div></div><div class="mini-link">Falcon reports activity <i>→</i> ISPM</div>`:route==='managed'?`<div class="mini-connectors"><div><b>Salesforce</b><b>Copilot Studio</b></div><span>↓ Metadata from configured connectors ↓</span><div class="mini-inventory"><b>ISPM inventory</b>${preview?'<span>Agent names</span><span>Assigned owners</span>':'<span>Aria · Marcus Vance</span><span>Case assistant · Marcus Vance</span>'}</div></div>`:`<div class="mini-connectors"><div><b>Bedrock AgentCore</b></div><span>↓ Configured import ↓</span><div class="mini-inventory"><b>Forecast assistant</b><span>Review identity before activation</span></div></div>`;
 return `<div class="source-visual source-${route} ${running?'is-running':''} ${done?'is-complete':''}"><div class="source-art">${icon}<div><b>${safe(r.title)}</b><small>${safe(r.source)}</small></div></div><div class="source-illustration">${graphic}</div><div class="source-result"><small>${safe(badge)} · ${done?'Evidence collected':preview?'Connected apps':'Illustrative evidence'}</small><b>${safe(preview?'Look for agent names and owners':r.result)}</b></div></div>`;
}
function decision(title,result,detail,kind='neutral'){return `<div class="guide-decision ${kind}"><small>${safe(title)}</small><strong>${safe(result)}</strong><p>${safe(detail)}</p></div>`;}
function stepsBadge(labels,current){return `<div class="guide-steps" aria-label="Progress">${labels.map((x,i)=>`<span class="${i===current?'now':i<current?'done':''}">${i<current?'✓ ':''}${safe(x)}</span>`).join('')}</div>`;}
const guideCues={};
let guideSignature={};
function renderGuide(s){
 const progress=$('#guide-progress');if(progress){const n={overview:0,campus:0,workspace:1,discover:1,receipt:1,transport:2,admin:2,register:2,'second-receipt':2,secure:3,'cross-app':4,meeting:4,'return-room':5,govern:5,conclusion:6}[active.id]||0;progress.textContent=n===0?'Overview':n===6?'Demo complete':`${n} / 5 · ${['','Discover','Register','Secure','Delegate','Govern'][n]}`;}
 const has=(key)=>s.audit.some(e=>e.key===key);
 const directDone=s.audit.some(e=>e.action==='Direct request (fictional baseline)'&&e.scope==='bulk.export');
 const readDone=s.audit.some(e=>e.action==='Gateway request'&&e.scope==='opportunities.read'&&e.outcome==='ALLOW');
 const exportDone=s.audit.some(e=>e.action==='Gateway request'&&e.scope==='bulk.export'&&e.outcome==='DENY');
 const postKill=s.revoked&&s.outcome?.path==='gateway'&&s.outcome?.scope==='opportunities.read'&&!s.outcome.allowed;
 const next=discoveryOrder.find(k=>!s.sources.includes(k));
 const last=s.sources.filter(k=>discoveryOrder.includes(k)).at(-1);
 const view=stage.dataset.scanRoute||next||last||'browser';
 const group={};
 const agentCreated=s.created.includes(apps[0][1]);
 group.workspace={body:'',label:agentCreated?'Review AI activity':'Create Aria in Salesforce',act:()=>agentCreated?(guided?advance(1,true):goTo($('#discover'))):dispatch('create',apps[0][1]),cue:'Marcus creates Aria to prepare renewal cases. He keeps discount approval.'};
 group.discover={body:stepsBadge(['Browser','Endpoint','Apps'],next?discoveryOrder.indexOf(next):3)+cardVisual(view,s)+`<div class="evidence-tray" aria-label="Collected evidence">${discoveryOrder.map(k=>`<span class="${s.sources.includes(k)?'collected':''}"><i>${s.sources.includes(k)?'✓':'·'}</i>${safe(routeCards[k].heading)} <b>${s.findings.filter(r=>r.source===k).length}</b></span>`).join('')}</div>`+`<p class="guide-live" role="status">${actionBusy?safe($('#route-status').textContent):s.findings.length+(s.findings.length===1?' evidence record collected':' evidence records collected')}</p>`,label:actionBusy?'Collecting evidence…':next?`Scan ${routeCards[next].heading.toLowerCase()}`:'Print discovery receipt',disabled:actionBusy,act:()=>next?$(`[data-source="${next}"]`).onclick():$('#print-discovery').onclick(),cue:actionBusy?'Explain what the configured integration is collecting.':next?routeCards[next].caption+' The demo collects evidence, not permissions.':'We found different types of evidence. Print the inventory before the security team reviews it.'};
 if(s.discoveryPrinted&&!actionBusy&&!next){group.discover.label='Continue to receipt';group.discover.act=()=>goTo($('#receipt'));}
 const registered=!!s.identity,configured=s.ownerReviewed&&s.credentialConfigured&&s.connections.length>0,activated=s.identity?.status==='ACTIVE';
 const regStage=!registered?0:!configured?1:!activated?2:3;
 group.register={body:stepsBadge(['Register','Approve','Activate'],regStage)+decision('Aria · Salesforce Agentforce',!registered?'Not registered':s.identity.status==='STAGED'?'Identity created':s.identity.status==='ACTIVE'?'Active identity':s.identity.status,!registered?'Owner observed: Marcus Vance · opportunity read':configured?'Owner reviewed · agent authentication configured · read-only access approved':'Staged · no inherited permissions',activated?'good':'neutral'),label:!s.findings.some(r=>r.id==='aria')?'Go back and discover Aria':!registered?'Register Aria':!configured?'Approve owner and read-only access':!activated?'Activate Aria':!s.registrationPrinted?'Print identity receipt':'Continue to identity receipt',act:()=>{if(!s.findings.some(r=>r.id==='aria'))return goTo($('#discover'));if(!registered)return dispatch('register');if(!configured){if(!s.ownerReviewed)dispatch('reviewOwner');if(!s.credentialConfigured)dispatch('credential');if(!s.connections.length)dispatch('connect');return;}if(!activated)return dispatch('activate');if(!s.registrationPrinted)return playRegistrationPrint();goTo($('#second-receipt'));},cue:!registered?'Aria is eligible for registration after review. Give it a unique identity.':!configured?'Registration is not authorization. Here we review Marcus, configure agent authentication, and approve only read access.':!activated?'Activate the staged identity once its prerequisites are set.':'Aria now has a managed identity and explicitly approved access. Print the identity record.'};
 let gwLabel,gwAction,gwCue,gwBody;
 const gwReady=activated||s.revoked;
 const compare=`<div class="comparison-ledger"><div><span>Without Gateway</span><b class="${directDone?'risk-ink':''}">${directDone?'Export allowed':'Not tested'}</b></div><div><span>With Gateway</span><b class="${exportDone?'good-ink':''}">${exportDone?'Export blocked':readDone?'Read allowed':'Not tested'}</b></div></div>`;
 gwBody=compare;
 if(!gwReady){gwLabel='Register and activate Aria first';gwAction=()=>goTo($('#register'));gwCue='First give Aria a managed identity and approved read-only access.';}
 else if(!directDone){gwLabel='Test export without Gateway';gwAction=()=>{dispatch('gateway',false);return animateFlow('direct-export',()=>dispatch('request','bulk.export'));};gwCue='In this fictional baseline, Aria holds a broad downstream credential. Follow the request straight to the sales system.';}
 else if(!s.gateway){gwLabel='Configure Gateway route';gwAction=()=>animateFlow('insert',()=>dispatch('gateway',true));gwCue='Configure Aria to use the Gateway endpoint and remove the broad direct credential from this secured path. Gateway checks the configured tool policy.';}
 else if(!readDone&&!s.revoked){gwLabel='Read the approved opportunity';gwAction=()=>animateFlow('gateway-read',()=>dispatch('request','opportunities.read'));gwCue='Follow the request through Okta. The approved read reaches the resource and the renewal briefing continues.';}
 else if(!exportDone&&!s.revoked){gwLabel='Repeat the same export';gwAction=()=>animateFlow('gateway-export',()=>dispatch('request','bulk.export'));gwCue='Maya gets the approved opportunity read. The same excessive export is stopped at Gateway by the configured read-only policy.';}
 else{gwLabel='Continue to delegated access';gwAction=()=>goTo($('#cross-app'));gwCue='Maya has the opportunity details. The briefing still needs pricing from a separate application: whose authority does Aria use?';}
 if(s.outcome&&active.id==='secure')gwBody+=decision(s.outcome.scope==='bulk.export'?'Customer data export':'Read sales opportunity',s.outcome.allowed?'Allowed':'Blocked',s.outcome.path==='direct'?'Broad credential in this example.':s.outcome.allowed?'Approved read-only access.':'The request is outside the approved policy.',s.outcome.allowed&&s.outcome.path==='direct'?'risk':'good');
 group.secure={body:gwBody,label:flowBusy&&active.id==='secure'?'Following the request…':shotPlaying&&shotKey==='gateway'?'Moving to the access review…':gwLabel,disabled:(flowBusy&&active.id==='secure')||(shotPlaying&&shotKey==='gateway'),act:gwAction,cue:gwCue};
 const x=s.xaa.step;
 const baseline=s.xaaBaseline;
  const compared=s.audit.some(a=>a.human==='Maya'&&a.scope==='margin.read'&&a.outcome==='DENY')&&s.audit.some(a=>a.human==='Marcus Vance'&&a.scope==='margin.read'&&a.outcome==='ALLOW');
 const xaaSummary=baseline?`<div class="comparison-ledger"><div><span>Without delegated context</span><b class="risk-ink">User context missing</b></div><div><span>With Cross App Access</span><b class="${x===3?'good-ink':''}">${['Not started','Context verified','Scoped access','Read allowed'][x]}</b></div></div>`:'<p class="guide-context">First see why a service credential alone cannot establish Marcus’s delegated authority.</p>';
 group['cross-app']={body:xaaSummary+stepsBadge(['Request','Authorize','Read'],x)+decision('Delegated request',[baseline?'Marcus authenticated':'No delegated context yet','ID-JAG issued','Resource token issued','Read attributed to both'][x],[baseline?'Marcus is signed in. Pricing must authorize the request.':'Check whether the service credential identifies the employee.','Okta issues an ID-JAG assertion in this configured flow.','The resource authorization server evaluates policy and issues a scoped token.','Marcus is the user; Aria is the requesting agent.'][x],x===3?'good':'neutral'),label:flowBusy&&active.id==='cross-app'?'Following the request…':shotPlaying&&shotKey==='xaa'?['Checking the pricing request…','Presenting the identity grant…','Receiving scoped access…','Reading approved pricing…'][x]:!activated?'Activate Aria first':!baseline?'Check the pricing request':['Request pricing for Marcus','Complete resource exchange','Read approved pricing',compared?'Continue to governance':'Compare employee permissions'][x],disabled:(flowBusy&&active.id==='cross-app')||(shotPlaying&&shotKey==='xaa'),act:async()=>{if(!activated)return goTo($('#register'));if(!baseline){await animateFlow('xaa-baseline',()=>dispatch('xaaBaseline'));await playShot('xaa',92,86);return;}if(x<3)return runXaaStory();if(!compared)return animateFlow('xaa-read',()=>{dispatch('xaaCompare',{human:'Maya',scope:'margin.read'});dispatch('xaaCompare',{human:'Marcus Vance',scope:'margin.read'});});goTo($('#return-room'));},cue:!baseline?'Scroll with the Okta courier through the glass door, then enter the pricing room. A service credential alone cannot establish Marcus’s delegation.':['Aria requests delegated access for Marcus. XAA may be used without Gateway in supported configurations.','The resource authorization server evaluates the assertion and policy.','The scoped token permits the approved read.','The read can be attributed to the user and agent.'][x]};
 const killed=s.revoked;
 const governanceReady=activated||killed;
 group.govern={body:`<div class="people-status"><div><small>AI agent · Aria</small><strong class="${killed?'stopped':'working'}">${killed?'Deactivated':activated?'Active':'Not active'}</strong><span>${killed?'Gateway requests blocked':activated?'Authorized work allowed':'Register and activate first'}</span></div><div><small>Employees · Maya and Marcus</small><strong class="working">Active</strong><span>Human access unchanged</span></div></div>`+(s.flagged&&!killed?decision('Review','Flagged','The agent is still active until you deactivate it.','risk'):'')+(killPlaying?decision('Runtime control','Stopping Aria…','Watch the administrator activate the switch.','neutral'):killed&&postKill?decision('Same read after deactivation','Blocked','Gateway rejected Aria’s request. Marcus keeps working.','good'):killed?decision('Agent deactivated','Test enforcement','Repeat the previously approved read.','neutral'):''),label:!governanceReady?'Activate Aria first':flowBusy&&active.id==='govern'?'Testing access…':killPlaying?'Stopping Aria…':!s.flagged?'Flag Aria for investigation':!killed?'Deactivate Aria · Kill Switch':!postKill?'Retest approved read':'See the business outcome',disabled:killPlaying||(flowBusy&&active.id==='govern'),act:()=>{if(!governanceReady)return goTo($('#register'));if(!s.flagged)return dispatch('flag');if(!killed)return playKill();if(!postKill){if(!s.gateway)dispatch('gateway',true);return animateFlow('kill-test',()=>dispatch('request','opportunities.read'));}goTo($('#conclusion'));},cue:!s.flagged?'The denied export is a fictional risk signal. Mark the agent for investigation; flagging alone does not stop access.':!killed?'Deactivate only Aria. This prevents new tokens and Gateway rejects its subsequent requests, including those carrying still-valid tokens.':!postKill?'Prove enforcement: repeat a previously allowed read. Marcus remains active.':'Aria is blocked through Gateway, while Marcus continues working. This is the value of identity-based control.'};
 for(const [key,g] of Object.entries(group)){
  guideCues[key]=g.cue;
  const el=$('#guide-'+key);if(!el)continue;
 // Keep the existing panel, controls and frame boundaries in both modes.
 if(!document.body.classList.contains('voiced')&&['workspace','discover','register'].includes(key)){
  const id=key==='workspace'?(agentCreated?'discover':'create'):
   key==='discover'?({browser:'browser',endpoint:'endpoint',managed:'apps'}[next]||'print'):
   !registered?'register':!configured?'owner':!activated?'activate':'badge';
  const [chapter,title,why]=decisions[id],card=el.closest('.copy');
  if(card && card.dataset.storyStep!==id){
   card.dataset.storyStep=id;
   card.querySelector('.eyebrow').firstChild.nodeValue=chapter;
   card.querySelector('h2').textContent=title;
   card.querySelector('h2+p').textContent=why;
  }
 }
 const html=g.body+`<button class="guide-next" type="button" ${g.disabled?'disabled':''}>${safe(g.label)} <span aria-hidden="true">→</span></button>`;
  if(guideSignature[key]!==html){const focused=el.contains(document.activeElement);el.innerHTML=html;guideSignature[key]=html;if(focused&&active.id===key&&!g.disabled)el.querySelector('button').focus({preventScroll:true});}
  el.querySelector('button').onclick=g.act;
 }
 if(guideCues[active.id]&&!(active.dataset.video in chapters))$('#cue p').textContent=guideCues[active.id];publishPresenter();
}

// Guided actions advance the relevant existing camera clip before showing the
// outcome. Manual scrolling remains reversible; no footage is generated.
async function playShot(key,endFrame=sequenceCounts[key],fromFrame=null){
 if(shotPlaying||active.dataset.video!==key)return false;
 const count=Math.min(sequenceCounts[key],endFrame);
 const shown=sequenceCanvas.dataset.frame?.startsWith(key+':')?Number(sequenceCanvas.dataset.frame.split(':')[1]):1;
 const startFrame=Math.max(1,Math.min(count,fromFrame??shown??1));
 const run=++shotRun;shotKey=key;shotFrame=startFrame;shotPlaying=true;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const begin=performance.now();renderGuide(store.snapshot());invalidate();
 await new Promise(resolve=>{
  function play(now){
   if(run!==shotRun||active.dataset.video!==key||now-begin>9500){resolve();return;}
   const shown=sequenceCanvas.dataset.frame?.startsWith(key+':')?Number(sequenceCanvas.dataset.frame.split(':')[1]):startFrame-1;const due=Math.min(count,startFrame+Math.floor(Math.max(0,now-begin)*24/1000));shotFrame=reduced?count:due;invalidate();
   if(shotFrame<count||(!reduced&&shown<count))requestAnimationFrame(play);else resolve();
  }requestAnimationFrame(play);
 });
 if(run!==shotRun||active.dataset.video!==key)return false;
 if(!reduced&&sequenceCanvas.dataset.frame!==key+':'+count){shotPlaying=false;shotFrame=null;shotKey=null;notify('Motion unavailable; continuing the security demonstration on the current frame.');renderGuide(store.snapshot());return true;}
 shotFrame=count;shotPlaying=false;void drawSequence(key,count);invalidate();renderGuide(store.snapshot());updateFlow(store.snapshot());return true;
}

async function playKill(){
 if(killPlaying||store.snapshot().revoked)return;
 if(!store.snapshot().identity){notify('Register Aria first.');return;}
 killPlaying=true;killDone=false;const run=++killRun;
 if(!store.snapshot().gateway)dispatch('gateway',true);
 const shown=sequenceCanvas.dataset.frame?.startsWith('kill:')?Number(sequenceCanvas.dataset.frame.split(':')[1]):1;
 const startFrame=Math.max(1,Math.min(78,shown||1)),endFrame=105;
 killFrame=startFrame;
 const reduced=prefersReduced(),start=performance.now();
 renderGuide(store.snapshot());invalidate();
 await new Promise(resolve=>{
  const tickKill=now=>{
   if(run!==killRun||active.id!=='govern'){resolve();return;}
   const elapsed=Math.max(0,now-start);killFrame=reduced?endFrame:Math.min(endFrame,startFrame+Math.floor(elapsed*24/1000));
   if((reduced||killFrame>=94)&&!store.snapshot().revoked)dispatch('revoke');
   invalidate();
   if(killFrame<endFrame&&elapsed<4500)requestAnimationFrame(tickKill);else resolve();
  };requestAnimationFrame(tickKill);
 });
 if(run!==killRun||active.id!=='govern')return;
 if(!store.snapshot().revoked)dispatch('revoke');
 killPlaying=false;killDone=true;
 // Resume the original footage from the switch interaction, not from a jumped final frame.
 const section=$('#govern');
 writeJourney(clamp(section.offsetTop-innerHeight*.55+section.offsetHeight*(endFrame-1)/(sequenceCounts.kill-1),startY(section),endY(section)),true);
 killFrame=endFrame;invalidate();renderGuide(store.snapshot());
}

// The registration action plays the existing camera move and physical printer.
// Scroll and chapter navigation wait until the paper has visibly fed out.
async function playRegistrationPrint(){
 if(busyAction())return;
 const s=store.snapshot();
 if(!s.identity||s.identity.status!=='ACTIVE'){notify('Activate Aria before printing its identity record.');return;}
 if(!s.registrationPrinted&&!dispatch('printRegistration'))return;
 writeJourney(startY($('#second-receipt')),true);locate();if(guided)advance(1);
}

// A single live explanatory layer on the existing film. Each action moves a
// request through the actual illustrated decision path. No AI-generated text.
let flowEpoch=0,flowBusy=false,flowVisual=null;
const prefersReduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
let receiptSignature='';function updateReceipts(s){
 const sig=JSON.stringify([s.discoveryPrinted,s.findings,s.registrationPrinted,s.registrationSnapshot]);if(sig===receiptSignature)return;receiptSignature=sig;
 const first=$('#first-reading'),second=$('#second-reading');
 const ticket=(label,number,content,raw)=>`<div class="receipt-brand"><img src="brand/okta-black.png" alt="Okta"><span>AI AGENTS</span></div><div class="receipt-kicker">${number} · ${label}</div><div class="receipt-rule"></div>${content}<div class="receipt-rule"></div><small>Illustrative narrative record · no live tenant</small><div class="receipt-barcode" aria-hidden="true"></div><details><summary>Full record</summary><pre>${safe(raw)}</pre></details>`;
 const n=s.findings.filter(r=>r.kind==='agent').length;
 first.innerHTML=s.discoveryPrinted?ticket('DISCOVERY RECORD','01',`<div class="receipt-count"><strong>${s.findings.length}</strong> evidence records · ${n} agent identities</div>${s.sources.map(k=>`<div class="receipt-line"><span>${safe(routeCards[k].heading)}</span><b>${s.findings.filter(r=>r.source===k).length} found</b></div>`).join('')}<p>Observed evidence does not grant access.</p>`,receipt(s)):'';
 const i=s.identity;
 second.innerHTML=s.registrationPrinted&&i?ticket('IDENTITY RECORD','02',`<div class="receipt-name">${safe(i.name)} <span>${safe(i.status==='DEACTIVATED'?'Active at printing':i.status)}</span></div><dl><dt>Identity ID</dt><dd>${safe(i.id)}</dd><dt>Owner</dt><dd>${safe(i.owner)}</dd><dt>Access</dt><dd>${safe(s.connections.join(', ')||'Not approved')}</dd><dt>Authentication</dt><dd>${s.credentialConfigured?'Configured in demo':'Not configured'}</dd></dl>`,receipt(s,true)):'';
 $('#physical-paper-text').textContent=s.registrationPrinted&&i?`Okta for AI Agents / Registration\n--------------------\n${i.name}\n${i.id}\nOwner: ${i.owner}\n${s.connections.join(' / ')}\n${s.credentialConfigured?'Authentication reviewed':''}`:'';
}
const flowCases={
 'direct-export':{title:'Direct access',nodes:['Aria','Salesforce'],subtitle:'Broad downstream credential',request:'Export customer data',stop:1,result:'Export allowed in this example',kind:'risk'},
 'insert':{title:'Introduce Okta Gateway',nodes:['Aria','Okta Gateway','Salesforce'],subtitle:'Authenticate · policy · broker credentials',request:'Route requests through Okta',stop:1,result:'Gateway now in the path',kind:'neutral'},
 'gateway-read':{title:'Gateway · approved request',nodes:['Aria','Okta Gateway','Salesforce'],subtitle:'Identity verified · read scope approved',request:'Read sales opportunity',stop:2,result:'Read allowed',kind:'good'},
 'gateway-export':{title:'Gateway · unapproved request',nodes:['Aria','Okta Gateway','Salesforce'],subtitle:'Configured read-only policy',request:'Export customer data',stop:1,result:'Export blocked at Gateway',kind:'risk'},
 'xaa-baseline':{title:'Without delegated context',nodes:['Aria','Pricing API'],subtitle:'Service credential alone',request:'Read pricing as Marcus',stop:1,result:'Marcus’s delegation not established',kind:'risk'},
 'xaa-context':{title:'Cross App Access · request',nodes:['Marcus / Aria','Okta IdP','Resource authorization'],subtitle:'Verified agent and user context',request:'Request ID-JAG',stop:1,result:'ID-JAG issued',kind:'neutral'},
 'xaa-token':{title:'Cross App Access · exchange',nodes:['Aria','Resource authorization','Pricing API'],subtitle:'ID-JAG exchange · policy evaluation',request:'Exchange identity assertion',stop:1,result:'Scoped resource token issued',kind:'good'},
 'xaa-read':{title:'Cross App Access · read',nodes:['Marcus / Aria','Scoped access','Pricing API'],subtitle:'Configured resource · approved scope',request:'Read approved pricing',stop:2,result:'Read allowed · user and agent attributed',kind:'good'},
 'kill-test':{title:'After Kill Switch',nodes:['Aria','Okta Gateway','Salesforce'],subtitle:'Agent deactivated · human remains active',request:'Repeat previously allowed read',stop:1,result:'Request blocked · Marcus unaffected',kind:'risk'}
};
function currentFlow(s){
 if(flowVisual)return flowVisual;
 if(active.id==='secure'){
   if(!s.identity||s.identity.status!=='ACTIVE')return null;
   const r=s.outcome;
   const k=r?(r.path==='direct'?'direct-export':r.allowed?'gateway-read':'gateway-export'):s.gateway?'insert':'direct-export';
   return {key:k,phase:r?'done':'idle'};
 }
 if(active.id==='cross-app')return {key:['xaa-baseline','xaa-context','xaa-token','xaa-read'][s.xaa.step],phase:s.xaaBaseline||s.xaa.step?'done':'idle'};
 if(active.id==='govern'&&s.revoked&&!killPlaying)return {key:'kill-test',phase:s.outcome?.scope==='opportunities.read'&&!s.outcome.allowed?'done':'idle'};
 return null;
}
let lastFlowHtml='';
function updateFlow(s){
 const box=$('#live-flow'),view=currentFlow(s);
  if(active.dataset.video in filmLengths){box.hidden=true;return;}
 const eligible=['secure','cross-app','govern'].includes(active.id)&&view&&!shotPlaying&&!killPlaying&&(flowBusy||view.phase==='done'||(sequenceCanvas.dataset.frame?.startsWith(active.dataset.video+':')&&Number(sequenceCanvas.dataset.frame.split(':')[1])>=Math.floor(sequenceCounts[active.dataset.video]*.87)));
 box.hidden=!eligible;
 if(!eligible){if(lastFlowHtml||box.childNodes.length)box.replaceChildren();lastFlowHtml='';return;}
 const d=flowCases[view.key]; if(!d)return;
 const blocked=['gateway-export','kill-test'].includes(view.key)&&view.phase==='done';
 const path=d.nodes.map((n,j)=>`<div class="flow-node ${n.startsWith('Okta')?'okta-node':''} ${blocked&&j===d.stop?'stopped-node':''} ${view.phase==='done'&&j<=d.stop?'visited':''}"><span class="node-mark">${n.includes('Aria')?'A':n.includes('Okta')?'O':n.includes('Salesforce')?'S':'✓'}</span><b>${safe(n)}</b></div>`).join('');
 const pos=d.nodes.length===2?100:d.stop*50;
 const body=`<div class="flow-topline"><span>LIVE REQUEST · ILLUSTRATIVE</span><span>${safe(d.title)}</span></div><div class="flow-request">${safe(d.request)}</div><div class="flow-subtitle">${safe(d.subtitle)}</div><div class="flow-track" style="--travel:${pos}%"><div class="flow-rail"><div class="flow-fill ${view.phase==='done'?'arrived':''} ${view.phase==='moving'?'moving':''}"></div><span class="flow-packet ${view.phase==='moving'?'moving':''} ${view.phase==='done'?'arrived':''}"></span></div><div class="flow-nodes">${path}</div></div><div class="flow-result ${view.phase==='done'?d.kind:''}"><span>${safe(view.phase==='done'?d.result:view.phase==='moving'?'Request in progress…':'Ready to demonstrate')}</span>${view.phase==='done'?'<b>'+ (d.kind==='risk'?'!':'✓')+'</b>':''}</div>`;
 if(body!==lastFlowHtml){box.innerHTML=body;lastFlowHtml=body;}
}
async function runXaaStory(){
 const step=store.snapshot().xaa.step;
 if(step>=3)return;
 const actions=['xaaStart','xaaExchange','xaaRead'];
 const visuals=['xaa-context','xaa-token','xaa-read'];
 await animateFlow(visuals[step],()=>dispatch(actions[step]));
 await playShot('xaa',[98,110,124][step]);
 // The room passage plays once on entry; subsequent controls update the
 // authorization evidence on its physical wall display.
}
async function animateFlow(key,finish){
 if(flowBusy)return;
 const epoch=++flowEpoch,section=active.id;
 flowBusy=true;flowVisual={key,phase:'moving'};renderGuide(store.snapshot());updateFlow(store.snapshot());
 const gatewayStops={'direct-export':98,insert:118,'gateway-read':155,'gateway-export':192};
 if(section==='secure'&&gatewayStops[key])await playShot('gateway',gatewayStops[key]);
 else await new Promise(r=>setTimeout(r,prefersReduced()?0:240));
 if(epoch!==flowEpoch||section!==active.id){if(epoch===flowEpoch)flowBusy=false;return;}
 try{flowVisual={key,phase:'done'};finish();if(section==='secure'&&shotFrame)void drawSequence('gateway',shotFrame);}finally{flowBusy=false;renderGuide(store.snapshot());updateFlow(store.snapshot());invalidate();}
}

$('#restart-demo').onclick=()=>$('#reset').click();
store.subscribe(render);
store.subscribe(()=>{if(active.dataset.video in filmLengths)return;const [key,num]=(sequenceCanvas.dataset.frame||'').split(':');if(['xaa','kill','gateway'].includes(key)&&active.dataset.video===key)void drawSequence(key,Number(num));});
attachReview(store);
attachStory(store);
installFilmPanels();
for(const el of $$('.first-instruction,#journey-cue,.film-caption small'))bindPlayback(el);
playbackMode();
for(const section of sections){
 const panel=section.querySelector('.film-caption')||section.querySelector('.copy');
 if(!panel||section.id==='overview')continue;
 if(section.id==='conclusion')continue;const toggle=document.createElement('button');toggle.className='caption-toggle';toggle.type='button';
 function folded(value){
  panel.classList.toggle('folded',value);toggle.setAttribute('aria-expanded',String(!value));
  toggle.setAttribute('aria-label',value?'Show story caption':'Minimize story caption');
  toggle.textContent=value?'＋':'−';
 }
 folded(false);toggle.onclick=()=>folded(!panel.classList.contains('folded'));panel.prepend(toggle);
}
const captionSize=new ResizeObserver(entries=>{
 for(const {target} of entries)if(target.closest('section')===active)
  document.body.style.setProperty('--caption-height',Math.ceil(target.getBoundingClientRect().height)+'px');
});
for(const section of sections)captionSize.observe(section.querySelector('.film-caption')||section.querySelector('.copy'));
// A narrated start needs both the camera and the interpolated track.
let openingReady=Promise.resolve();
const openingLoad={done:0,total:0};
async function prepareOpening(){
  try{
    const media=window.storyMedia;
    packManifest=media.packs;
    inserts=motionTrack(media,cadence);setExposures();
    inserts.prime('camera',1);
    motion.pack=packManifest['opening-'+media.tier];
    const parts=motion.pack.pieces;
    videoMetrics.cache=media.metrics;
    window.o4aaOfflineReady=false;
    if(presentationMode)$('#loader p').textContent='Preparing presentation…';
    else $('#loader p').textContent='Preparing the campus…';
    await media.request(parts[0]);
    const guidedStart=!location.hash&&initialMode!=='explore'&&new URLSearchParams(location.search).get('tour')!=='off';
    if(guidedStart){
      const track=packManifest['motion-camera-'+media.tier];
      const needed=[...parts.filter(p=>p.first<=141),...track.pieces.filter(p=>p.first<=track.slots[140][1])];
      openingLoad.total=needed.reduce((sum,p)=>sum+p.offsets.at(-1),0);
      openingReady=Promise.all(needed.map(async p=>{
        const data=await media.request(p);openingLoad.done+=data.size;
      }));
      openingReady.catch(()=>{}); // handled by the start dialog
    }
    // Both tracks up to the desk get priority over later chapters.
    const first=await load(1);
    paint(first,1);
    const warm=motion.warm(1,3);
    warm.catch(()=>{});
    if(guidedStart)openingReady=Promise.all([openingReady,warm]);
    else await warm;
    async function preload(){
      await openingReady.catch(()=>{});
      // The first two camera shots are already resident. Let them play
      // without racing hundreds of MB of cache writes and hash checks.
      if(guidedStart&&!presentationMode){
        // A start click can arrive while the audio is still decoding.
        // Do not launch the bulk transfer in the middle of that decode.
        const since=performance.now();
        await new Promise(resolve=>{
          const check=()=>{
            const starting=document.querySelector('#voice-start[open] button:disabled');
            if(active.id==='workspace'||(!direction&&!starting&&performance.now()-since>15000)){
              resolve();return;
            }
            setTimeout(check,250);
          };
          check();
        });
      }
      await Promise.all([motion.prepare(),prepareStory(),inserts.prepare()]);
      window.o4aaOfflineReady=videoMetrics.prepared;
    }
    if(presentationMode)await preload();
    else void preload().catch(error=>{videoMetrics.lastLoadError=error.message;});
    media.started=true;
    if(media.poster)URL.revokeObjectURL(media.poster);
    document.body.classList.remove('starting');
    $('#overview').classList.remove('active');
    performance.mark('story-interactive');
    motionReady=true;syncJourney();invalidate();$('#loader').hidden=true;motion.prefetch(1);
  }catch(error){$('#loader p').textContent='The workplace could not finish preparing. Please reload to retry.';window.assetFailures=[{error:error.message}];}
}
prepareOpening();
for(const [id,text] of Object.entries({
 campus:'Marcus · VP of Sales', workspace:'Aria · Salesforce renewal agent',
 discover:'Okta · Evidence courier',receipt:'Printer · Discovery receipt',
 transport:'Okta bot · Evidence courier', admin:'Security room · Okta admin',
 register:'Edwin · Okta admin', 'second-receipt':'Printer · Registration receipt'
})){
 const heading=document.querySelector('#'+id+' .copy .eyebrow');
 if(heading){const label=document.createElement('span');label.className='scene-label';label.textContent=text;heading.append(label);}
}

import {installTour} from './tour.mjs';
import {lines} from './voice-lines.mjs';
const voicePause={value:false,boundary:null,started:false,fraction:0};
introduceStory();
renderGuide(store.snapshot());
installTour({opening:()=>openingReady,openingLoad,full:presentationMode,script:lines,snapshot:()=>store.snapshot(),paused:voicePause,ready:()=>motionReady&&decisionReady()&&!busyAction(),
 scene:()=>active.id,frame:()=>here(active),
 painted:()=>{
  const key=active.dataset.video;
  if(!key)return Number(canvas.dataset.frame)||0;
  const [shown,f]=(sequenceCanvas.dataset.frame||'').split(':');
  return shown===key?Number(f):0;
 },
 start:()=>{voicePause.started=true;guided=true;playbackMode();advance(1)}});
