import {decisions, evidence} from './guidance.mjs';
// Cues start on painted frames. Decisions always use the existing visible button.
export function installTour({start,ready,frame,scene,painted,paused,opening,openingLoad,full,script,snapshot}){
 const $=s=>document.querySelector(s),body=document.body;
 const params=new URLSearchParams(location.search);
 if(!params.has('tour'))params.set('tour','guided');
 if(params.get('tour')==='off'||params.get('mode')==='explore'||location.hash)return;
 // Reloading a finished tour must not restore the old scroll offset.
 if('scrollRestoration' in history)history.scrollRestoration='manual';
 const panel=document.createElement('dialog');
 panel.id='voice-start';panel.setAttribute('aria-labelledby','voice-title');
 panel.innerHTML=`<img src="brand/okta-black.png" alt="Okta"><p class="voice-tag">AI AGENTS &nbsp; / &nbsp; PARTNER EDITION</p><h2 id="voice-title">The price of a promise</h2><p>Maya promised a customer a renewal quote today. Can her AI agent get the one record she needs without exposing the entire customer list?</p>
 <button id="watch"><b><i aria-hidden="true"></i>Watch the story</b><span>Follow Maya’s renewal as the demo plays each action for you.</span></button>
 <button id="learn"><b>Make the decisions</b><span>Select each button when its blue outline appears.</span></button>
 <button id="original">Explore without narration →</button><div role="status"></div>`;
 body.append(panel);
 const controls=document.createElement('div');
 controls.id='voice-controls';controls.hidden=true;
 controls.innerHTML='<button id="v-pause">Pause</button><button id="v-mute">Mute</button><button id="v-exit">Exit tour</button>';
 $('header').append(controls);
 const launch=()=>{if(!ready())return setTimeout(launch,100);panel.showModal()};
 launch();
 let ctx,gain,active=false,interactive=false,armed=null,finished=false;
 const reload=(silent=false)=>{if(!silent){location.reload();return}const url=new URL(location.href);url.hash='';if(silent)url.searchParams.set('tour','off');location.replace(url)};
 $('#v-exit').onclick=()=>reload(true);
 $('#v-mute').onclick=()=>{gain.gain.value=1-gain.gain.value;$('#v-mute').textContent=gain.gain.value?'Mute':'Unmute'};
 function toggle(){
  if(finished)return reload();
  paused.value=!paused.value;
  (paused.value?ctx.suspend():ctx.resume()).catch(error);
  body.classList.toggle('voice-paused',paused.value);
  if(interactive&&armed){
   armed.setAttribute('aria-disabled',String(paused.value));
   status.textContent=paused.value?'Paused':'Select the highlighted button.';
  }
  $('#v-pause').textContent=paused.value?'Resume':'Pause';
 }
 $('#v-pause').onclick=toggle;
 document.addEventListener('visibilitychange',()=>{if(active&&document.hidden&&!paused.value&&!finished)toggle()});
 for(const name of ['wheel','touchmove','keydown','click'])addEventListener(name,e=>{
  if(!active)return;
  const control=e.target.closest?.('#voice-controls, #media-recovery, #restart-demo');
  if(control&&(control.id!=='restart-demo'||finished)&&
     (name==='click'||(name==='keydown'&&['Enter',' ','Tab'].includes(e.key)))){
   if(name==='keydown')e.stopImmediatePropagation();
   return;
  }
  if(name==='keydown'&&e.key==='Tab')return;
  if(name==='keydown'&&e.repeat&&['Enter',' '].includes(e.key)){
   e.preventDefault();e.stopImmediatePropagation();return;
  }
  if(name==='keydown'&&armed?.contains(e.target)&&['Enter',' '].includes(e.key)&&interactive&&!paused.value){e.stopImmediatePropagation();return}
  if(name==='click'&&armed?.contains(e.target)&&!paused.value&&(interactive||!e.isTrusted)){
   const used=armed;armed=null;
   used.classList.remove('voice-ready');
   used.removeAttribute('aria-describedby');used.removeAttribute('aria-disabled');
   return;
  }
  if(name==='keydown'&&e.code==='Space'&&!e.repeat)toggle();
  if(name==='keydown'&&e.key==='Escape')reload(true);
  if((e.ctrlKey||e.metaKey)&&name!=='click')return;
  e.stopImmediatePropagation();
  if(e.cancelable)e.preventDefault();
 },{capture:true,passive:false});
 function error(err){
  console.error(err);active=false;paused.value=false;paused.boundary=null;paused.started=false;
  document.querySelectorAll('header nav a,header .brand').forEach(el=>el.inert=false);
  ctx?.close().catch(()=>{});controls.hidden=true;
  body.classList.remove('voiced','voice-paused');
  if(!panel.open)panel.showModal();
  panel.querySelector('[role=status]').textContent='The tour could not continue. Reload to retry, or explore without narration.';
  $('#watch').onclick=$('#learn').onclick=()=>reload();
  $('#watch').disabled=$('#learn').disabled=$('#original').disabled=false;
 }
 // Decode the original file once. Every boundary is inside a natural pause.
 const ids=Object.keys(script);
 let preparing,track;
 const recording=fetch('voice/mike.mp3',{priority:'high'}).then(r=>{
  if(!r.ok)throw Error('Narration '+r.status);
  return r.arrayBuffer();
 });
 recording.catch(()=>{}); // begin() reports errors in the existing dialog
 const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 async function wait(test){
  let elapsed=0,previous;
  for(;;){
   if(!paused.value&&!document.hidden){
    const value=test();if(value)return value;
    // On slower hardware, count only time without progress toward the cue.
    const position=scene()+'/'+frame();
    if(previous!==position){elapsed=0;previous=position}
    if((elapsed+=45)>90000)throw Error('Timed out at '+scene());
   }
   await sleep(45);
  }
 }
 // Let the end of a sentence carry across a related cut. Guard the
 // last relevant picture, never an earlier cue's first result frame.
 // The next line still requires its own painted frame. User actions
 // remain locked until decide() has played the entire prompt.
 const boundaries={
  secure:['secure',284],lookup:['secure',284],export:['secure',397],
  folder:['secure',397],price:['cross-app',124],discount:['cross-app',124],
  grant:['meeting',51],handoff:['meeting',96],
  audit:['return-room',60],denied:['conclusion',32]
 };
 async function speech(id){
  const index=ids.indexOf(id);
  if(index<0)throw Error('Unknown line '+id);
  const from=script[id].start;
  const to=script[ids[index+1]]?.start??track.duration;
  if(!(from<to && to<=track.duration))throw Error('Invalid range '+id);
  await wait(()=>true);
  paused.boundary=boundaries[id]||null;
  const player=ctx.createBufferSource();
  player.buffer=track;player.connect(gain);
  await wait(()=>true);
  const button=document.querySelector('section.active .decision-focus');
  if(button&&['create','discover','browser','endpoint','apps','print','register','owner','activate','badge','gateway','authorise','inspect','kill','retest'].includes(id)){
   button.style.setProperty('--line-duration',((to??player.buffer.duration)-from)+'s');
   button.classList.add('listening');
  }
  document.dispatchEvent(new CustomEvent('tour-line',{detail:{id,from,to:to??player.buffer.duration}}));
  
  const duration=(to??player.buffer.duration)-from;
  // Some browsers finish rendering a cue but never dispatch "ended".
  // Use the audio clock so pauses and background tabs cannot consume a cue.
  await new Promise((resolve,reject)=>{
   let timer,done=false;
   function finish(){
    if(done)return;
    done=true;
    clearInterval(timer);
    player.onended=null;
    player.disconnect();
    resolve();
   }
   player.onended=finish;
   try{player.start(0,from,duration)}
   catch(err){player.onended=null;player.disconnect();reject(err);return}
   const deadline=ctx.currentTime+duration+0.25;
   timer=setInterval(()=>{
    if(ctx.state==='running'&&!paused.value&&!document.hidden&&ctx.currentTime>=deadline)finish();
   },100);
  });
  paused.boundary=null;
  button?.classList.remove('listening');
  
 }
 // A section can become active before its first picture is decoded.
 // A chapter title or a later scene cannot satisfy the cue.
 const until=(key,f=1)=>wait(()=>scene()===key&&!body.classList.contains('introducing')&&painted()>=f);
 // Announce verified results to assistive technology without adding a second visible card.
 const status=document.createElement('div');
 status.className='tour-announcement';status.id='decision-mode';status.setAttribute('role','status');
 body.append(status);
 function confirm(id){
  const result=evidence(id,snapshot());
  if(!result)throw Error('Missing result for '+id);
  document.dispatchEvent(new CustomEvent('tour-proof',{detail:{id,result}}));
  status.textContent=result;
 }
 async function holdFor(ms){
  const until=ctx.currentTime+ms/1000;
  await wait(()=>ctx.currentTime>=until);
 }
 async function decide(id,label,before){
  const visible=()=>[...document.querySelectorAll('section.active .guide-next,section.active .film-action')].find(b=>{
   const r=b.getBoundingClientRect();
   return ready()&&!b.disabled&&!b.hidden&&r.width&&r.height&&getComputedStyle(b).visibility==='visible'&&b.innerText.toLowerCase().includes(label);
  });
  const button=await wait(visible);
  const card=button.closest('.film-caption,.copy');
  const [chapter,title,why]=decisions[id];
  const heading=card.querySelector('h2');
  const eyebrow=card.querySelector('.film-kicker,.eyebrow');
  eyebrow.firstChild.nodeValue=chapter;
  heading.textContent=title;card.querySelector('h2+p').textContent=why;
  card.dataset.explaining=id;
  const detail=card.querySelector('h2+p');
  detail.id='explain-'+id;
  button.setAttribute('aria-describedby',detail.id);
  button.setAttribute('aria-disabled','true');
  button.classList.add('decision-focus');
  const bringIntoView=()=>{
   const box=card.getBoundingClientRect(),r=button.getBoundingClientRect();
   if(r.bottom>box.bottom-7)card.scrollTop+=Math.ceil(r.bottom-box.bottom+7);
   if(r.top<box.top)card.scrollTop-=Math.ceil(box.top-r.top+6);
   const rect=button.getBoundingClientRect();
   return visible()===button && rect.top>=0 && rect.bottom<=innerHeight+0.5 &&
     button.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2));
  };
  await wait(bringIntoView);
  const began=ctx.currentTime;
  if(before)await before();else await speech(id);
  // Some lines start in the previous shot. Give muted viewers time to read, too.
  await wait(()=>ctx.currentTime-began>=3.2&&bringIntoView());
  button.classList.add('voice-ready');
  status.textContent=(interactive?'Select ':'Playing ')+button.textContent.trim().replace(/[↗→]/g,'');
  if(interactive){
   button.setAttribute('aria-disabled','false');armed=button;button.focus({preventScroll:true});
   while(armed)await sleep(50);
  }else{
   await holdFor(720);await wait(bringIntoView);
   button.classList.add('auto-press');
   await holdFor(250);await wait(bringIntoView);
   armed=button;button.click();
   if(armed)throw Error('Could not select '+id);
  }
  button.classList.remove('voice-ready','decision-focus','auto-press');
  delete card.dataset.explaining;

  if(['browser','endpoint','apps'].includes(id)){
   status.textContent='Checking…';
   await wait(()=>ready()&&evidence(id,snapshot()));
  }
  if(id==='discover')await until('discover',142);
  if(id==='kill'){
   await until('govern',25);await speech('stop');
   await until('govern',97);await wait(()=>snapshot().revoked);await speech('people');
   await speech('token');
  }
  await wait(()=>evidence(id,snapshot()));
  confirm(id);


 }
 async function run(){
  start();await speech('welcome');
  await decide('create','create aria');
  await decide('discover','review ai activity');
  await speech('robot');
  // Complete each spoken prompt before enabling its button.
  await decide('browser','scan browser');
  await decide('endpoint','scan endpoint');
  await decide('apps','scan managed apps');
  await decide('print','print discovery');
  await until('receipt',185);await speech('receipt');await until('transport',85);await speech('review');
  await decide('register','register aria');await decide('owner','approve owner');
  await decide('activate','activate aria');await decide('badge','print identity');
  await until('second-receipt');await speech('walk');await until('secure');await speech('maya');
  await decide('gateway','enforce agent gateway');await until('secure',148);await speech('secure');
  await until('secure',223);await speech('lookup');
  await until('secure',285);await speech('export');
  await until('secure',338);await speech('folder');
  await until('cross-app');await speech('price');await until('cross-app',66);await speech('discount');
  await until('cross-app',125);await speech('door');
  await decide('authorise','request pricing for marcus');await until('cross-app',196);await speech('grant');
  await until('meeting');await speech('handoff');
  await until('return-room');await speech('audit');
  await until('return-room',49);await speech('case');
  await decide('inspect','inspect the export');await decide('kill','activate the kill');
  await decide('retest','retest the customer read');await until('govern',122);await speech('denied');
  await until('conclusion',33);await speech('end');await until('conclusion',58);
  finished=paused.finished=true;$('#restart-demo').disabled=false;$('#v-pause').textContent='Replay';$('#v-mute').hidden=true;
  $('#restart-demo').onclick=()=>reload();
  document.dispatchEvent(new Event('tour-complete'));
 }
 async function begin(manual){
  try{
   interactive=manual;$('#watch').disabled=$('#learn').disabled=$('#original').disabled=true;
   const status=panel.querySelector('[role=status]');status.textContent='Preparing narration…';
   ctx=new AudioContext();await ctx.resume();gain=ctx.createGain();gain.connect(ctx.destination);
   function report(){
    const pct=openingLoad.total?Math.floor(openingLoad.done*100/openingLoad.total):100;
    status.textContent=pct<100?'Preparing the campus · '+pct+'%':'Preparing narration…';
   }
   report();preparing=setInterval(report,180);
   [track]=await Promise.all([recording.then(data=>ctx.decodeAudioData(data.slice(0))),opening()]);
   if(track.duration<218.67)throw Error('Incomplete narration');
   clearInterval(preparing);status.textContent='';
   if(!panel.open||document.hidden){ctx.close();if(panel.open)reload();return}
   panel.close();active=true;body.classList.add('voiced');body.classList.toggle('voice-manual',manual);
   document.querySelectorAll('header nav a,header .brand').forEach(el=>el.inert=true);controls.hidden=false;
   await run();
  }catch(err){clearInterval(preparing);error(err)}
 }
 // Direct links select one of the two existing modes. Audio still starts on a user click.
 if(params.get('tour')==='guided')$('#watch').style.display='none';
 if(params.get('tour')==='watch')$('#learn').style.display='none';
 panel.addEventListener('cancel',e=>{if($('#watch').disabled)e.preventDefault()});
 $('#watch').onclick=()=>begin(false);$('#learn').onclick=()=>begin(true);
 $('#original').onclick=()=>panel.close();
}
