// Contextual story layer. Existing simulation is authoritative; no new network or paid assets.
export function attachStory(store){
 const $=s=>document.querySelector(s), stage=$('#stage'), film=$('#motion-sequence');
 const monitor=document.createElement('div');monitor.id='story-monitor';monitor.hidden=true;monitor.setAttribute('aria-label','Simulated sales workstation');stage.append(monitor);
 const laptop=document.createElement('div');laptop.id='story-laptop';laptop.hidden=true;laptop.setAttribute('aria-label','Maya renewal workstation');stage.append(laptop);
 const prop=document.createElement('div');prop.id='story-artifacts';prop.hidden=true;stage.append(prop);
 const door=document.createElement('div');door.id='door-status';door.hidden=true;door.setAttribute('aria-live','polite');stage.append(door);
 const dialog=document.createElement('dialog');dialog.id='story-inspector';dialog.innerHTML='<header class="inspect-head"><div><small>CONTEXTUAL TECHNICAL EVIDENCE · SIMULATION</small><h2>Inspect this moment</h2></div><button type="button" aria-label="Close technical inspection">Close ×</button></header><div class="inspect-body"></div>';
 document.body.append(dialog);const body=dialog.querySelector('.inspect-body');const moment=document.createElement('div');moment.className='moment-explainer';moment.setAttribute('aria-live','polite');body.append(moment);let origin=null;
 dialog.querySelector('button').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{document.body.classList.remove('inspecting');if(origin){origin.textContent='Expand technical details';origin.setAttribute('aria-expanded','false');origin.focus({preventScroll:true});}});
 const compact=['workspace','discover','receipt','register','second-receipt','secure','cross-app','govern'];
 for(const id of compact){
  const panel=document.querySelector('#'+id+' .copy');if(!panel)continue;
  const nodes=[...panel.children].filter(e=>e.matches('details.context-inspect,details.expert-controls'));
  if(id==='register'){const inv=panel.querySelector('#review-inventory');if(inv){const d=document.createElement('details');d.className='context-inspect';d.innerHTML='<summary>Full discovered inventory</summary>';d.append(inv);nodes.push(d);const small=document.createElement('p');small.id='inventory-summary';panel.querySelector('.guided').before(small);}}
  if(!nodes.length)continue;
  const wrapper=document.createElement('div');wrapper.className='inspect-bank';wrapper.dataset.chapter=id;wrapper.hidden=true;
  nodes.forEach(n=>{if(['secure','cross-app','govern'].includes(id)&&n.classList.contains('expert-controls')){
    n.querySelectorAll('button').forEach(button=>button.hidden=true);
   }if(n.classList.contains('expert-controls'))n.querySelector('summary').textContent='Advanced controls and raw evidence';wrapper.append(n);});body.append(wrapper);wrapper.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',()=>dialog.close()));
  const b=document.createElement('button');b.className='story-inspect';b.type='button';b.textContent='Expand technical details';b.setAttribute('aria-expanded','false');b.setAttribute('aria-controls','story-inspector');
  panel.append(b);b.onclick=()=>{if(dialog.open&&origin===b){dialog.close();return;}if(origin&&origin!==b){origin.textContent='Expand technical details';origin.setAttribute('aria-expanded','false');}origin=b;body.querySelectorAll('.inspect-bank').forEach(x=>x.hidden=x!==wrapper);if(!dialog.open)dialog.show();b.textContent='Collapse technical details';b.setAttribute('aria-expanded','true');document.body.classList.add('inspecting');};
 }
 // The same workplace continues, with the explanation beside the footage.
 for(const id of ['secure','cross-app']){
   const panel=$('#'+id+' .copy');panel.classList.add('story-dock','story-side');
   const lead=document.createElement('div');lead.className='story-lead';lead.append(panel.querySelector('.eyebrow'),panel.querySelector('h2'));
   const context=document.createElement('p');context.className='story-context';context.textContent=id==='secure'?'Maya prepares a renewal briefing for one customer. Watch Aria request sales data in the same workplace.':'Across the glass wall, Marcus works on the same renewal. He asks Aria for approved pricing from another application.';
   const story=document.createElement('div');story.className='story-line';story.setAttribute('aria-live','polite');
   const controls=document.createElement('div');controls.className='story-controls';controls.append(panel.querySelector('.guided'),panel.querySelector('.story-inspect'));
   // Preserve the existing technical controls inside the inspector.
   for(const e of [...panel.children]){e.hidden=true;}
   panel.append(lead,context,story,controls);
 }
 let state=store.snapshot(),last='';
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const has=(a,scope,outcome)=>state.audit.some(e=>e.action===a&&e.scope===scope&&e.outcome===outcome);
 function update(){
   if(dialog.open&&origin&&!origin.closest('section')?.classList.contains('active'))dialog.close();
   const invSummary=$('#inventory-summary');if(invSummary){const label=state.findings.length+' evidence records · Aria selected for registration';if(invSummary.textContent!==label)invSummary.textContent=label;}
   const scene=stage.dataset.scene,frame=film.dataset.frame||'',isGateway=scene==='secure',isXaa=scene==='cross-app';
   const gatewayRoom=isGateway&&frame.startsWith('gateway:')&&Number(frame.split(':')[1])>=68;
   const crossRoom=isXaa&&frame.startsWith('xaa:')&&Number(frame.split(':')[1])>=86;
   stage.dataset.gatewayRoom=String(gatewayRoom);
   stage.dataset.crossRoom=String(crossRoom);
   // The authorization evidence belongs in the side dock; floating signage
   // obscures the actual glass-room journey.
   door.hidden=true;
   if(isXaa){const authorized=state.xaa.step===3;door.classList.toggle('allowed',authorized);door.innerHTML='<small>PRICING ROOM · SIMULATED POLICY</small><strong>'+(authorized?'ACCESS GRANTED':state.xaa.step>=2?'SCOPED GRANT ISSUED':'NOT AUTHORIZED')+'</strong><span>'+(authorized?'Marcus and Aria may enter for the approved pricing read.':state.xaa.step>=2?'Complete the approved read to open this boundary.':'Human delegation and resource authorization are required here.')+'</span>';}
   const directEvent=state.audit.some(a=>a.action==='Direct request (fictional baseline)'&&a.outcome==='ALLOW');
   const approvedEvent=state.audit.some(a=>a.action==='Gateway request'&&a.scope==='opportunities.read'&&a.outcome==='ALLOW');
   const exportBlocked=state.audit.some(a=>a.action==='Gateway request'&&a.scope==='bulk.export'&&a.outcome==='DENY');
   const guide={
    discover:['Find the evidence',`Browser grants, endpoint activity and managed app metadata are distinct observations. ${state.findings.length} evidence records are collected.`,`Next: ${['browser','endpoint','managed'].find(k=>!state.sources.includes(k))||'print the discovery record'}. Evidence never grants access.`],
    register:['Give Aria a unique identity',state.identity?`Aria is ${state.identity.status.toLowerCase()}. Owner, agent authentication and resource permissions are reviewed separately.`:'The managed app connector identified Aria; registration creates a staged identity.','Observed permissions are not automatically approved.'],
    secure:['One renewal, two access paths',!directEvent?'Without Gateway, this fictional agent holds a broad downstream credential. Test the unnecessary export.':!approvedEvent?'That broad credential allowed a customer export in the baseline. Configure Gateway for read-only access.':!exportBlocked?'Gateway allowed the sales opportunity read. Test the excessive export against the same policy.':'The sales read continued; the bulk export was blocked at Gateway.','Gateway authenticates the agent, checks the configured tool policy and brokers supported downstream credentials.'],
    'cross-app':['Same agent, different human authority',!state.xaaBaseline?'Marcus needs pricing in another application. A service credential does not establish his delegation.':state.xaa.step===0?'Marcus is signed in. The pricing application still needs a delegated grant.':state.xaa.step===1?'Okta issued an ID-JAG for Aria acting for Marcus; the resource must still authorize it.':state.xaa.step===2?'The resource authorization server evaluated policy and issued a separate scoped pricing token.':'Approved pricing was read with attribution to Marcus and Aria.','The resource decides access for the human, agent, scope and application. Maya and Marcus can receive different outcomes.'],
    govern:['Stop the agent, keep the employee',!state.flagged?'Flagging records a risk signal; it does not stop access.':!state.revoked?'Aria is flagged. Press Kill Switch to deactivate the agent.':'Aria is deactivated; repeat the previously allowed read to prove Gateway enforcement.','The human employees remain active. The simulated block applies to supported Gateway-mediated requests.']
   }[scene];
   if(!guide)moment.replaceChildren();
   if(guide){const html=`<small>THIS MOMENT · ILLUSTRATIVE</small><h3>${esc(guide[0])}</h3><p>${esc(guide[1])}</p><div><b>Why it matters</b><span>${esc(guide[2])}</span></div>`;if(moment.innerHTML!==html)moment.innerHTML=html;}
   const direct=has('Direct request (fictional baseline)','bulk.export','ALLOW'),read=has('Gateway request','opportunities.read','ALLOW'),blocked=has('Gateway request','bulk.export','DENY');
   const x=state.xaa.step,cmp=state.delegatedComparison;
   const mayaDenied=state.audit.some(a=>a.scope==='margin.read'&&a.human==='Maya'&&a.outcome==='DENY'),marcusAllowed=state.audit.some(a=>a.scope==='margin.read'&&a.human==='Marcus Vance'&&a.outcome==='ALLOW');
   const phase=!direct?0:!state.gateway?1:!read||!blocked?2:3;
   const gatewayTitles=['One customer. One renewal.','Too much access.','Route the same request through Okta.','The briefing continues.'];
   const gatewayStory=['Maya has a customer renewal meeting today. She asks Aria for the open opportunity so she can prepare her briefing.','Maya asked about one account. The sales system also accepted an export of the customer list because Aria’s direct credential allowed it.','Maya repeats her request. This time the sales tool is reached through Gateway, which checks each operation before it reaches customer data.','Maya has the opportunity details. The customer list stayed in the sales system. She asks Marcus in pricing to confirm the renewal price.'];
   const xTitle=!state.xaaBaseline?'Another room. The same renewal.':['The employee matters.','A grant, not a shared key.','The pricing app decides.','The briefing is ready.'][x];
   const xText=!state.xaaBaseline?'The Okta courier reaches Marcus’s desk. He opens the same renewal and asks Aria for approved pricing. The pricing app first needs to know who sent the request.':['Aria presents Marcus’s authenticated context. The agent does not borrow his password.','Okta issues an ID-JAG describing Aria acting for Marcus. It is presented to the pricing resource authorization server.','That server evaluates the human, agent, resource and requested scope, then issues a separate scoped access token.',mayaDenied&&marcusAllowed?'Pricing succeeds. Confidential margin is denied for Maya but permitted for Marcus under this example policy: same agent, different human authority.':'Approved pricing is read for Marcus. Aria can continue into the next room; the read is attributed to both identities.'][x];
   const key=JSON.stringify([scene,phase,x,state.xaaBaseline,cmp,state.gateway,mayaDenied,marcusAllowed,read,blocked]);
   if(key!==last){
    last=key;
    const gatewayEvidence=!direct?'Awaiting direct-path comparison':!state.gateway?'Broad credential · export allowed in fictional baseline':!read?'Gateway configured · approved read pending':!blocked?'Opportunity read ALLOWED · export test pending':'Opportunity read ALLOWED · bulk export DENIED';
    const xaaEvidence=!state.xaaBaseline?'Human delegation not established':[
     'Marcus authenticated · ID-JAG not yet issued',
     'ID-JAG issued · resource authorization pending',
     'Resource policy evaluated · scoped pricing token issued',
     mayaDenied&&marcusAllowed?'Pricing ALLOWED · Maya margin DENIED · Marcus margin ALLOWED':'Pricing read ALLOWED · Marcus and Aria attributed'
    ][x];
    $('#secure .story-line').innerHTML='<strong>'+gatewayTitles[phase]+'</strong><span>'+gatewayStory[phase]+'</span><small class="story-evidence">'+gatewayEvidence+'</small>';
    $('#cross-app .story-line').innerHTML='<strong>'+xTitle+'</strong><span>'+xText+'</span><small class="story-evidence">'+xaaEvidence+'</small>';
    monitor.innerHTML='<div class="wall-request"><small>MAYA · ONE CUSTOMER RENEWAL</small><strong>Aria prepares the briefing</strong><div><span>Opportunity</span><b>'+ (read?'READ ALLOWED':'REQUESTED') +'</b></div><div><span>Excessive export</span><b class="'+(blocked?'ok':direct?'risk':'')+'">'+(blocked?'BLOCKED':direct?'ALLOWED · BASELINE':'NOT REQUESTED')+'</b></div><em>'+ (phase>=2?'OKTA AGENT GATEWAY':'FICTIONAL DIRECT PATH') +'</em></div>';
   laptop.innerHTML='<small>RENEWAL WORKSPACE</small><strong>One customer briefing</strong><span>Opportunity · '+(read?'Read allowed':'Requested')+'</span><span>Export · '+(blocked?'Blocked':direct?'Broad key allowed':'Not requested')+'</span>';
   if(isXaa){monitor.innerHTML='<div class="wall-request"><small>PRICING RESOURCE · SAME RENEWAL</small><strong>Cross App Access</strong><div><span>Human</span><b>Marcus Vance</b></div><div><span>ID-JAG</span><b>'+(x>=1?'ISSUED':'PENDING')+'</b></div><div><span>Scoped token</span><b>'+(x>=2?'ISSUED':'PENDING')+'</b></div><em>'+(x===3?'PRICING READ · ALLOWED':'RESOURCE AUTHORIZATION')+'</em></div>';laptop.innerHTML='<small>PRICING APPLICATION</small><strong>Renewal request</strong><span>Human · Marcus</span><span>Scope · '+(x>=2?'pricing.read':'pending')+'</span>';}
    prop.innerHTML=mayaDenied&&marcusAllowed?'<div class="artifact compare-denied"><small>SAME AGENT · MARGIN.READ</small><b>Maya</b><span>Account Manager</span><em>Access denied by resource policy</em></div><div class="artifact compare-allowed"><small>SAME AGENT · MARGIN.READ</small><b>Marcus Vance</b><span>VP of Sales</span><em>Access permitted by resource policy</em></div>':'<div class="artifact '+(x>=1?'issued':'')+'"><small>01 · AUTHORIZATION GRANT</small><b>ID-JAG</b><span>'+(x>=1?'Marcus · Aria':'Not issued')+'</span><em>For resource authorization server</em></div><div class="artifact resource '+(x>=2?'issued':'')+'"><small>02 · RESOURCE TOKEN</small><b>Pricing access</b><span>'+(x>=2?'pricing.read':'Awaiting exchange')+'</span><em>'+(x===3?'Approved pricing retrieved':'Separate scoped credential')+'</em></div>';
   }
   // The composited HTML rectangles cannot follow every perspective change in
   // the photographed dolly. Keep the filmed screens clean; the persistent side
   // dock carries the live request and authorization outcomes.
   monitor.hidden=true;
   laptop.hidden=true;
   // Keep the Okta courier's physical path unobstructed. The same authorization states
   // are shown in the editorial dock and technical inspector.
   prop.hidden=true;
   if(!monitor.hidden)placeMonitor(+frame.split(':')[1]);
 }
 function placeMonitor(f){
  // The Cross App camera travels across the room. Match both real screen
  // rectangles at each part of the shot instead of pinning text to the stage.
  const w=stage.clientWidth,h=stage.clientHeight,rw=Math.min(w,h*1890/1080),rh=rw*1080/1890;
  const dx=(w-rw)/2,dy=(h-rh)/2;
  const tracks=[
   [149,[750,211,380,225],[688,374,195,143]],
   [196,[715,210,380,226],[657,374,196,144]],
   [244,[665,218,400,234],[614,382,235,166]],
   [268,[643,230,410,244],[595,410,250,178]],
   [292,[708,305,448,260],[525,535,294,235]],
   [316,[694,343,492,296],[366,755,415,300]],
   [340,[675,443,526,336],[0,1080,0,0]]
  ];
  let wall=[740,201,400,236],desk=[673,377,198,139];
  if(stage.dataset.scene==='cross-app'){
   let i=0;while(i<tracks.length-2&&f>tracks[i+1][0])i++;
   const a=tracks[i],b=tracks[i+1],p=Math.max(0,Math.min(1,(f-a[0])/(b[0]-a[0])));
   wall=a[1].map((n,j)=>n+(b[1][j]-n)*p);
   desk=a[2].map((n,j)=>n+(b[2][j]-n)*p);
  }
  monitor.style.transform=`translate(${dx+rw*wall[0]/1890}px,${dy+rh*wall[1]/1080}px) scale(${rw*wall[2]/1890/740},${rh*wall[3]/1080/416})`;
  laptop.style.transform=`translate(${dx+rw*desk[0]/1890}px,${dy+rh*desk[1]/1080}px) scale(${rw*desk[2]/1890/400},${rh*desk[3]/1080/280})`;
 }
 // Frame changes affect only room membership. Rebuilding the inspector,
 // hidden monitors and evidence cards belongs to scene and state updates.
 new MutationObserver(()=>{
   const frame=film.dataset.frame||'',scene=stage.dataset.scene;
   const gateway=String(scene==='secure'&&frame.startsWith('gateway:')&&Number(frame.split(':')[1])>=68);
   const cross=String(scene==='cross-app'&&frame.startsWith('xaa:')&&Number(frame.split(':')[1])>=86);
   if(stage.dataset.gatewayRoom!==gateway)stage.dataset.gatewayRoom=gateway;
   if(stage.dataset.crossRoom!==cross)stage.dataset.crossRoom=cross;
 }).observe(film,{attributes:true,attributeFilter:['data-frame']});
 new MutationObserver(update).observe(stage,{attributes:true,attributeFilter:['data-scene']});
 new ResizeObserver(()=>{if(!monitor.hidden)placeMonitor(+film.dataset.frame.split(':')[1]);}).observe(stage);
 store.subscribe(s=>{state=s;update();});
}
