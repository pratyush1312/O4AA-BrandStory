// Shared silent and narrated presentation copy. The simulation and its real buttons own every outcome.
export const decisions = {
 create: ['Marcus’s workstation','A quote is due today.','Maya needs one customer record. Marcus can build an AI agent to fetch it while he reviews the price.'],
 discover: ["Marcus’s workstation", "Who owns Aria?", "Marcus built Aria in Salesforce. Edwin, the security admin, reviews AI use across the company."],
 browser: ["Discover · Shadow AI", "What did people allow?", "A browser grant can reveal AI use outside IT’s view. Check which app got permission to read files."],
 endpoint: ["Discover · Device activity", "What’s running locally?", "A research app has file access. Separately, check Marcus’s computer for AI tools."],
 apps: ["Discover · Managed apps", "Back to Salesforce", "Claude Code and Cursor ran locally. Check the connected Salesforce inventory for Aria and its owner."],
 print: ["Discover · Okta ISPM", "Aria belongs to Marcus.", "The Salesforce connection confirms ownership. Print the findings for Edwin to review."],
 register: ["Register · Universal Directory", "Give Aria an identity.", "Register Aria in Okta so Edwin can trace its actions separately from Marcus’s."],
 owner: ["Register · Access review", "Who’s accountable?", "Aria is registered but inactive. Confirm Marcus as owner and approve the renewal lookup."],
 activate: ["Register · Activation", "Ready to help Maya.", "Edwin approved read-only access. Activate Aria so it can request the customer record."],
 badge: ['Register · Identity record','Aria is active.','Print a record of who owns Aria and exactly what it can read.'],
 gateway: ["Secure · Agent Gateway", "One file or every file?", "The master key opened every drawer. Try the same request with only the lookup tool allowed."],
 authorise: ["Delegate · Cross App Access", "Can Aria get the price?", "Marcus is signed in. Okta checks the rules IT set. The pricing app decides if Aria can read the price for him."],
 inspect: ["Govern · Activity log", "What did Aria try?", "Compare the allowed lookup with the blocked export. Flag the agent behind both requests."],
 kill: ["Govern · Runtime Kill Switch", "Aria is still active.", "Flagging leaves read access in place. Deactivate Aria to stop its gateway requests while sales keeps working."],
 retest: ["Govern · Verify access", "Did it work?", "Aria is off. Try the same lookup Agent Gateway allowed before."]
};
// A result is displayed only after the corresponding simulator state has been observed.
export function evidence(id,s){
 switch(id){
 case 'create':return s.created.length && 'Aria created in Salesforce';
 case 'discover':return 'Review three distinct sources of AI activity';
 case 'browser':return s.findings.some(x=>x.id==='grant') && 'The research app has permission to read files';
 case 'endpoint':return s.sources.includes('endpoint') && 'Claude Code, Cursor and a remote tool connection found';
 case 'apps':return s.findings.some(x=>x.id==='aria') && 'Salesforce lists Marcus Vance as Aria’s owner';
 case 'print':return s.discoveryPrinted && 'Discovery evidence recorded';
 case 'register':return s.identity?.status==='STAGED' && 'Identity staged with no access';
 case 'owner':return s.ownerReviewed && s.credentialConfigured && s.connections.length && 'Marcus confirmed · Read-only access approved';
 case 'activate':return s.identity?.status==='ACTIVE' && 'Aria’s identity is active';
 case 'badge':return s.registrationPrinted && 'Identity record sent to the printer';
 case 'gateway':return s.gateway && 'Gateway policy applied';
 case 'authorise':return s.xaa.step>=1 && 'Request sent on Marcus’s behalf';
 case 'inspect':return s.flagged && 'Aria flagged for investigation';
 case 'kill':return s.revoked && 'Aria deactivated';
 case 'retest':return s.revoked && s.outcome?.scope==='opportunities.read' && s.outcome.path==='gateway' && !s.outcome.allowed && 'Previously allowed read denied';
 }
}
export function introduceStory(){
 const hero=document.querySelector('#overview .hero');
 hero.querySelector('h1').textContent='Give every AI agent an identity.';
 hero.querySelector('h1+p').textContent='Maya needs a renewal quote today. How much access should her AI agent have?';
 const parts={
  campus:['Sales · Customer renewal','A promise to keep','Maya promised her customer a price before their meeting. Her manager Marcus approves discounts.'],
  workspace:decisions.create,
  discover:decisions.browser,
  receipt:['Discover · Evidence','Edwin’s inventory','Salesforce identifies Aria and Marcus. The other entries show separate AI activity. Discovery grants no access.'],
  transport:['Discover · Okta ISPM','The trail leads to security','The courier brings Edwin’s inventory to life. Okta Identity Security Posture Management (ISPM) shows all three sources.'],
  admin:['Register · Security review','Can Maya use Aria?','Edwin needs to know who owns Aria and what it needs to do for Maya.'],
  register:decisions.register
 };
 for(const [key,[label,title,copy]] of Object.entries(parts)){
  const panel=document.querySelector('#'+key+' .copy');
  panel.querySelector('.eyebrow').firstChild.nodeValue=label;
  panel.querySelector('h2').textContent=title;
  panel.querySelector('h2 + p').textContent=copy;
 }
}
// Keys use the original camera cuts. Keep each thought on screen across short cuts.
const captions={
 gateway:[
 [1,'What if Aria had a master key?','Maya asks for one file. The records room is Salesforce. Each folder represents a customer.'],
 [52,'Without Agent Gateway','Imagine Aria still had a key to every drawer. One request could expose the entire customer list.'],
 [148,'Same request, new rules','Okta Agent Gateway checks Aria’s identity and which tools it can call.'],
 [223,'Lookup allowed','The lookup tool returns the renewal. Can Aria also call the export tool?'],
 [285,'Bulk export blocked','The export tool is off limits. Agent Gateway blocks the call and logs Aria’s attempt.'],
 [338,'Maya has the file','Only the approved folder reaches Maya. She still needs the price.']
 ],
 xaa:[
 [1,'Who sets the price?','Maya can prepare the quote. Marcus must approve the discount.'],
 [66,'Marcus approves the discount','Signed in, Marcus asks Aria to look up the price. Approving the discount gives Aria no extra access.'],
 [125,'The pricing door stays shut','This door is the pricing app. Aria’s own identity can’t tell it which employee is asking.'],
 [181,'A separate access decision','IT set up Cross App Access between the apps. Okta checks that connection for Marcus’s request.'],
 [196,'Aria acts for Marcus','Okta provides proof of the signed-in user. The pricing app checks its own rules.'],
 [234,'Pricing allows the read','The pricing app authorizes the lookup on Marcus’s behalf.']
 ],
 meeting:[
 [1,'The quote is ready','Marcus hands Maya the approved price. She can finally answer her customer’s question.'],
 [52,'Maya keeps her promise','The customer gets a quote. The rest of the customer list stays protected.']
 ],
 return:[
 [1,'The meeting is over.','One question remains. Why did Aria try to export the whole customer list?'],
 [49,'The audit trail points to Aria','The case represents Okta’s audit trail. Aria’s identity links the approved read to the blocked export.']
 ],
 kill:[
 [1,'Who tried to export the list?','Review the gateway log to see what happened.'],
 [2,'Aria is flagged','The export was blocked. Aria’s approved reads still work.'],
 [3,'Stop Aria. Keep sales working.','Edwin switches off Aria’s identity. Maya and Marcus stay signed in.'],
 [96,'Aria is deactivated','Agent Gateway checks Aria’s status on each call. A token that hasn’t expired can’t bypass this check.'],
 [122,'Same read. Access denied.','Agent Gateway rejects Aria’s request. Maya and Marcus can still work.']
 ],
 outcome:[
 [1,'The quote stands','Security contained Aria without interrupting the sales team.'],
 [33,'Maya kept her promise.','The customer got a quote. With an identity for Aria, security could limit its access, trace the blocked export and stop the agent while sales kept working.']
 ]
};
export function guidedBeat(key,frame){
 return captions[key]?.findLast(([at])=>frame>=at);
}
