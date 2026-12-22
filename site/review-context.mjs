// Contextual evidence panels. No independent animation loop, network calls or live tenant changes.
export function attachReview(store){
 const $=id=>document.getElementById(id);
 const text=(id,value)=>{$(id).textContent=value;};
 const json=value=>JSON.stringify(value,null,2);
 const node=(tag,content,cls)=>{const e=document.createElement(tag);e.textContent=content;if(cls)e.className=cls;return e;};
 const kind={agent:'Agent identity',oauth_grant:'OAuth grant',endpoint_app:'AI application',remote_mcp:'Remote MCP evidence'};
 let key='',lastSnapshot=store.snapshot();
 function show(s){
  lastSnapshot=s;
  const evidenceKey=json(s.findings);
  if(key!==evidenceKey){
   key=evidenceKey;const ev=$('receipt-evidence');ev.replaceChildren();
   for(const item of s.findings){
    const row=document.createElement('details');row.className='evidence-record';
    row.append(node('summary',item.name+' · '+(kind[item.kind]||item.kind)));
    row.append(node('pre',json({simulated:true,source:item.source,type:item.kind,platform:item.platform,observedOwner:item.owner,evidence:item.signal,observedScope:item.scope,status:item.status})));
    ev.append(row);
   }
   if(!s.findings.length)ev.append(node('p','No evidence collected yet. Run Browser, Endpoint, or Managed apps discovery to inspect source-specific records.'));
  }
  const inv=$('review-inventory');inv.replaceChildren();
  if(s.findings.length){
   inv.append(node('b',`${s.findings.length} findings · ${s.findings.filter(r=>r.kind==='agent').length} agent identities`));
   for(const item of s.findings)inv.append(node('small',item.name+' · '+(kind[item.kind]||item.kind)+(item.id==='aria'?' · selected':'')));
   inv.append(node('p','Aria is the eligible managed identity selected for this scenario. Other evidence does not automatically become a registered agent.'));
  }else inv.append(node('p','No discovered inventory yet. Managed application discovery identifies Aria for registration; browser and endpoint scans contribute distinct evidence.'));
  const r=s.outcome;
  text('request-trace',json({simulated:true,agent:s.identity?.id||null,owner:s.identity?.owner||null,requestingHuman:'Maya',businessScenario:'Customer renewal briefing',route:s.gateway?'Configured Gateway endpoint':'Fictional broad-credential direct access',directBypassAssumedRemoved:s.gateway,approvedConnections:s.connections,request:r?{jsonrpc:'2.0',method:'tools/call',params:{name:({'bulk.export':'export_customers','opportunities.read':'read_opportunity','forecast.read':'read_forecast'})[r.scope]||r.scope,arguments:{synthetic:true}}}:null,decision:r?{allowed:r.allowed,reason:r.reason,downstreamInvocation:r.allowed}:null,audit:s.audit.filter(a=>a.action.includes('request')).at(-1)||null}));
  text('grant-trace',json({simulated:true,assumptions:'Compatible requesting app, signed-in Marcus, IT-configured XAA connection and a pricing service supporting ID-JAG. Illustrative scenario only.',requestingClient:s.identity?.id||null,human:s.xaa.human,grant:s.xaa.step>=1?{type:'ID-JAG (mock)',subject:s.xaa.human,audience:'Configured pricing resource authorization server',requestingClient:s.identity?.id,requestedScope:s.xaa.scope}:null,resourceAccessToken:s.xaa.step>=2?{type:'Mock scoped resource access token',audience:'Pricing API',scope:s.xaa.scope}:null,resourceRead:s.xaa.step===3?'Allowed in configured scenario':null}));
  text('containment-trace',json({simulated:true,agentStatus:s.identity?.status||'UNREGISTERED',humanActive:s.humanActive,gatewayRevocation:s.revoked,audit:s.audit.filter(a=>['Flag agent for investigation','Deactivate agent','Gateway request'].includes(a.action))}));
  if(!s.identity||s.identity.status!=='ACTIVE')$('delegate-result').textContent='';
  const opportunity=s.audit.some(a=>a.action==='Gateway request'&&a.scope==='opportunities.read'&&a.outcome==='ALLOW');
  const exportBlocked=s.audit.some(a=>a.action==='Gateway request'&&a.scope==='bulk.export'&&a.outcome==='DENY');
  for(const el of document.querySelectorAll('[data-renewal-progress]')){
   el.replaceChildren(node('strong','Maya and Marcus · one renewal briefing'));
   for(const [name,ready,wait] of [['Opportunity details',opportunity,'Awaiting approved read'],['Excessive export',exportBlocked,'Not yet tested'],['Approved pricing',s.xaa.step===3,'Delegated access needed']]){
    const line=node('div','');line.append(node('span',name),node('b',ready?(name==='Excessive export'?'Blocked':'Retrieved'):wait,ready?'good-ink':''));el.append(line);
   }
  }
 }
 function evaluate(){
  const s=lastSnapshot, human=$('delegate-human').value,scope=$('delegate-scope').value;
  const active=s.identity?.status==='ACTIVE'&&!s.revoked;
  const comparison=store.dispatch('xaaCompare',{human,scope}).delegatedComparison;
  const granted=comparison.granted;
  const result=$('delegate-result');result.replaceChildren();
  result.append(node('strong',!active?'Register and activate Aria first':granted?'Permitted by fictional resource policy':'Denied by fictional resource policy',granted?'good-ink':'risk-ink'));
  result.append(node('pre',json({simulated:true,experiment:'Same XAA-enabled pricing application',agent:s.identity?.id||null,human,requestedScope:scope,resourcePolicy:comparison.policy,idJag:active?'Illustrative human-context grant':null,resourceAccessToken:granted?{scope,audience:'Pricing API'}:null,decision:granted?'ALLOW':'DENY'})));
 }
 $('delegate-test').addEventListener('click',evaluate);
 $('delegate-human').addEventListener('change',()=>{$('delegate-result').textContent='';});
 $('delegate-scope').addEventListener('change',()=>{$('delegate-result').textContent='';});
 store.subscribe(show);

}
