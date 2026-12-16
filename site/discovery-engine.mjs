// Deterministic offline demonstration data. No live Okta integration or customer data.
export const metrics = Object.freeze({
  label: 'Illustrative scenario — not industry research',
  totalAgents: 10000, unknownAgents: 6500, monthlyUntrackedTokens: 1200000000,
  estimatedMonthlyUntrackedSpendUSD: 60000, estimatedAnnualUntrackedSpendUSD: 720000,
  source: null, asOf: null
});
export const records = Object.freeze([
  {id:'aria',kind:'agent',name:'Aria',platform:'Salesforce Agentforce',owner:'Marcus Vance',source:'managed',signal:'Agent metadata from configured ISPM connector',scope:'Opportunity read',status:'Discovered — review required'},
  {id:'copilot',kind:'agent',name:'Case assistant',platform:'Microsoft Copilot Studio',owner:'Marcus Vance',source:'managed',signal:'Configured Entra ID / Dataverse integration',scope:'Case read',status:'Discovered — review required'},
  {id:'grant',kind:'oauth_grant',name:'AI research client',platform:'Browser OAuth',owner:'Marcus Vance',source:'browser',signal:'OAuth consent event: client, user, resource and scopes',scope:'files.read',status:'AI-related grant — review required'},
  {id:'claude',kind:'endpoint_app',name:'Claude Code',platform:'Local workstation',owner:'Marcus Vance',source:'endpoint',signal:'CrowdStrike Falcon EDR activity',scope:'Not established by endpoint detection',status:'Detected app — review required'},
  {id:'cursor',kind:'endpoint_app',name:'Cursor',platform:'Local workstation',owner:'Marcus Vance',source:'endpoint',signal:'CrowdStrike Falcon EDR activity',scope:'Not established by endpoint detection',status:'Detected app — review required'},
  {id:'mcp',kind:'remote_mcp',name:'Remote tools server',platform:'Remote MCP',owner:'Marcus Vance (observed user)',source:'endpoint',signal:'Remote MCP activity linked to endpoint',scope:'Not established by endpoint detection',status:'Observed connection — review required'},
  {id:'bedrock',kind:'agent',name:'Forecast assistant',platform:'Amazon Bedrock AgentCore',owner:'Marcus Vance',source:'import',signal:'Configured provider import via AWS IAM Identity Center',scope:'Review after import',status:'Imported — configure before governance'}
]);
export const routes = Object.freeze({
 browser:{label:'Browser discovery',integration:'Secure Access Monitor (SAM) + ISPM',steps:['Observe simulated OAuth consent','Capture client, user, resource and scopes','Classify AI-related grant','Add evidence to inventory']},
 endpoint:{label:'Endpoint discovery',integration:'CrowdStrike Falcon EDR + ISPM',steps:['Read simulated endpoint activity','Identify supported local AI applications','Correlate remote MCP activity and human ownership','Add evidence to inventory']},
 managed:{label:'Managed application discovery',integration:'ISPM direct connectors',steps:['Query configured connected apps','Collect agent metadata and ownership','Review permissions','Add discovered agent identities to inventory']},
 import:{label:'Provider import',integration:'Okta AI agent provider integration',steps:['Query configured provider','Import supported agent record','Review ownership and configuration','Stage for subsequent governance']}
});
export function createDiscovery(){
 const found=new Map();const completed=new Set();
 const snapshot=()=>({simulated:true,completed:[...completed],records:[...found.values()].map(r=>({...r})),counts:{records:found.size,agents:[...found.values()].filter(r=>r.kind==='agent').length,oauthGrants:[...found.values()].filter(r=>r.kind==='oauth_grant').length,endpointApps:[...found.values()].filter(r=>r.kind==='endpoint_app').length,remoteMCP:[...found.values()].filter(r=>r.kind==='remote_mcp').length}});
 return {run(route){if(!Object.hasOwn(routes,route))throw Error('Unsupported route');const fresh=records.filter(r=>r.source===route&&!found.has(r.id));fresh.forEach(r=>found.set(r.id,r));completed.add(route);return {steps:routes[route].steps,newRecords:fresh.map(r=>({...r})),...snapshot()};},snapshot,reset(){found.clear();completed.clear();return snapshot();}};
}
