import {records} from './discovery-engine.mjs';
export function createStore(){
 let s;const listeners=new Set();
 const initial=()=>({sources:[],findings:[],created:[],discoveryPrinted:false,identity:null,ownerReviewed:false,credentialConfigured:false,connections:[],gateway:true,revoked:false,humanActive:true,registrationPrinted:false,registrationSnapshot:null,flagged:false,xaaBaseline:false,xaa:{step:0,assertion:null,token:null,human:'Marcus Vance',scope:'pricing.read'},delegatedComparison:null,audit:[],outcome:null});
 s=initial();const copy=()=>structuredClone(s);const emit=()=>{for(const f of listeners)f(copy());return copy();};
 function event(key,action,outcome,scope='',human='Marcus Vance',resource='Salesforce opportunities'){if(key.startsWith('request:')||key.startsWith('xaa-compare:')||!s.audit.some(e=>e.key===key))s.audit.push({key,sequence:s.audit.length+1,agent:s.identity?.id||'unregistered:aria',human,resource,action,scope,outcome});}
 return {snapshot:copy,restore(snapshot){s=structuredClone(snapshot);return emit();},subscribe(f){listeners.add(f);f(copy());return()=>listeners.delete(f);},dispatch(type,value){
 switch(type){
 case 'create':if(!s.created.includes(value))s.created.push(value);break;
 case 'discover':if(!['browser','endpoint','managed','import'].includes(value))throw Error('Unknown evidence source');if(!s.sources.includes(value))s.sources.push(value);for(const r of records.filter(r=>r.source===value))if(!s.findings.some(x=>x.id===r.id))s.findings.push({...r});break;
 case 'printDiscovery':if(!s.findings.length)throw Error('Choose an evidence source first.');s.discoveryPrinted=true;break;
 case 'register':if(!s.findings.some(r=>r.id==='aria'&&r.kind==='agent'))throw Error('Discover and review Aria through managed apps first.');if(!s.identity){s.identity={id:'demo_agt_aria_001',name:'Aria',provider:'Salesforce Agentforce',owner:'Marcus Vance',status:'STAGED'};event('register','Register','STAGED');}break;
 case 'reviewOwner':if(!s.identity)throw Error('Register Aria first.');s.ownerReviewed=true;break;
 case 'credential':if(!s.identity)throw Error('Register Aria first.');s.credentialConfigured=true;break;
 case 'connect':if(!s.identity)throw Error('Register Aria first.');s.connections=['opportunities.read','forecast.read'];break;
 case 'activate':if(!s.identity||!s.ownerReviewed||!s.credentialConfigured||!s.connections.length)throw Error('Review owner, configure agent authentication and approve read-only resources first.');if(s.identity.status==='STAGED'){s.identity.status='ACTIVE';event('activate','Activate','ACTIVE');}break;
 case 'printRegistration':if(!s.identity)throw Error('Register Aria first.');s.registrationSnapshot=registrationBody(s);s.registrationPrinted=true;event('print-registration','Print identity receipt','Printed');break;
 case 'gateway':s.gateway=!!value;s.outcome=null;break;
 case 'request':{const direct=!s.gateway;const active=s.identity?.status==='ACTIVE'&&!s.revoked;const allowed=direct?!!s.identity&&['opportunities.read','forecast.read','bulk.export'].includes(value):!!active&&s.connections.includes(value);s.outcome={scope:value,allowed,path:direct?'direct':'gateway',reason:direct?(allowed?'Illustrative broad downstream credential':'No direct credential in this example'):s.revoked?'Agent deactivated':!active?'Agent is not active':allowed?'Approved read-only policy':'Export scope is not approved'};event('request:'+value+':'+s.gateway+':'+s.revoked+':'+s.identity?.status,direct?'Direct request (fictional baseline)':'Gateway request',allowed?'ALLOW':'DENY',value,'Maya');break;}
 case 'xaaBaseline':s.xaaBaseline=true;event('xaa-baseline','Compare missing delegated user context','Context not established','pricing.read','Marcus Vance','Pricing API');break;
 case 'xaaStart':if(!s.identity||s.identity.status!=='ACTIVE'||s.revoked)throw Error('Activate Aria first.');s.xaa={step:1,assertion:'MOCK ID-JAG: Aria + Marcus Vance + pricing.read',token:null,human:'Marcus Vance',scope:'pricing.read'};event('xaa-intent','Request delegated human context','ID-JAG issued','pricing.read','Marcus Vance','Pricing API');break;
 case 'xaaExchange':if(s.revoked||s.identity?.status!=='ACTIVE')throw Error('Aria is not active in this simulation.');if(s.xaa.step!==1)throw Error('Request the ID-JAG first.');s.xaa={...s.xaa,step:2,token:'MOCK scoped pricing resource token'};event('xaa-exchange','Exchange assertion at resource authorization server','Scoped token issued','pricing.read','Marcus Vance','Pricing API');break;
 case 'xaaRead':if(s.revoked||s.identity?.status!=='ACTIVE')throw Error('Aria is not active in this simulation.');if(s.xaa.step!==2)throw Error('Exchange the assertion first.');s.xaa.step=3;event('xaa-read','Read resource with delegated context','ALLOW','pricing.read','Marcus Vance','Pricing API');break;
 case 'xaaCompare':{const {human,scope}=value||{};if(!['Maya','Marcus Vance'].includes(human)||!['pricing.read','margin.read'].includes(scope))throw Error('Unknown fictional user or scope.');const active=s.identity?.status==='ACTIVE'&&!s.revoked;const granted=active&&(scope==='pricing.read'||human==='Marcus Vance');s.delegatedComparison={human,scope,active,granted,policy:human==='Marcus Vance'?['pricing.read','margin.read']:['pricing.read']};event('xaa-compare:'+human+':'+scope+':'+active,'Compare delegated resource authorization',granted?'ALLOW':'DENY',scope,human,'Pricing API');break;}
 case 'flag':if(!s.identity)throw Error('Register Aria first.');s.flagged=true;event('flag','Flag agent for investigation','Review required');break;
 case 'revoke':if(!s.identity)throw Error('Register Aria first.');s.revoked=true;s.identity.status='DEACTIVATED';event('revoke','Deactivate agent','Gateway-mediated access blocked');break;
 case 'reset':s=initial();break;
 default:throw Error('Unknown action');
 }return emit();}}
}
function registrationBody(s){return ['REGISTRATION RECEIPT','Illustrative narrative artifact',s.identity?.name||'Not registered',s.identity?.id||'No identity',`Status: ${s.identity?.status||'UNREGISTERED'}`,`Owner: ${s.identity?.owner||'Not reviewed'}`,`Owner reviewed: ${s.ownerReviewed?'Yes':'No'}`,`Agent authentication: ${s.credentialConfigured?'Configured in simulation':'Not configured'}`,'Observed: Opportunity read',`Approved connections: ${s.connections.join(', ')||'None'}`].join('\n');}
export function receipt(s,registration=false){
 if(registration)return s.registrationSnapshot||registrationBody(s);
 return ['DISCOVERY RECEIPT','Illustrative narrative artifact',`${s.findings.length} evidence records`,...s.findings.flatMap(r=>[`${r.name} | ${r.kind}`,`Source: ${r.source} | Owner: ${r.owner}`,r.status]),'Observed evidence does not grant access.'].join('\n');
}
