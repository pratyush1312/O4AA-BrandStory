// Each interval uses the original camera frames. The same lookup serves both directions.
const edits = {
 gateway: [['gateway-story',48,98],['film-direct',1,96],['gateway-story',99,155],['film-gateway',1,96],['gateway-story',156,192],['film-handoff',1,60]],
 xaa: [['pricing-room',1,124],['film-delegate',1,125]],
 meeting: [['film-outcome',1,96]],
 return: [['film-review',1,60],['return',49,120]],
 kill: [['kill',1,1,3],['kill',2,94],['xaa-story',289,338]],
 outcome: [['campus-exit',1,58]]
};
export const filmLengths=Object.fromEntries(Object.entries(edits).map(([k,v])=>[k,v.reduce((n,[,a,b,hold])=>n+(hold??b-a+1),0)]));
export function filmSource(key,frame){
 for(const [source,first,last,hold] of edits[key]??[]){
  const count=hold??last-first+1;
  if(frame<=count)return {source,frame:hold?first:first+frame-1};
  frame-=count;
 }
 return {source:key,frame};
}
// The simulated audit advances with the shot, and rewinds to its preceding snapshot.
const marks=[
 ['gateway',1,[['gateway',false]]], ['gateway',122,[['request','bulk.export']]],
 ['gateway',148,[['gateway',true]]], ['gateway',223,[['request','opportunities.read']]], ['gateway',285,[['request','bulk.export']]],
 ['xaa',181,[['xaaBaseline']]], ['xaa',196,[['xaaStart']]], ['xaa',216,[['xaaExchange']]], ['xaa',234,[['xaaRead']]],
 ['xaa',241,[['xaaCompare',{human:'Maya',scope:'margin.read'}],['xaaCompare',{human:'Marcus Vance',scope:'margin.read'}]]],
 ['kill',2,[['flag']]], ['kill',96,[['revoke']]], ['kill',122,[['request','opportunities.read']]]
];
const rooms=Object.keys(edits);
export function makeReel(store){
 let applied=[];
 return {
  clear(){applied=[];},
  sync(room,frame){
   const chapter=rooms.indexOf(room);
   const count=marks.filter(([k,n])=>rooms.indexOf(k)<chapter||k===room&&n<=frame).length;
   while(applied.length>count)store.restore(applied.pop());
   while(applied.length<count){
    const actions=marks[applied.length][2];
    applied.push(store.snapshot());
    for(const [action,arg] of actions)store.dispatch(action,arg);
   }
  }
 };
}
const narration = {
 gateway: [
  [1,'Maya needs one customer file','Maya asks Aria for one customer’s renewal. First, watch what the agent can take without Okta Agent Gateway.'],
  [52,'Without Gateway, every drawer opens','Aria goes to the records room. Its old key opens every drawer, even though Maya asked for just one file.'],
  [122,'One request, a whole customer list','Maya asked for one renewal. The direct connection also allowed a bulk export.'],
  [148,'Give Aria a narrower route','Maya repeats the request through the configured Gateway.'],
  [205,'Same request. One permitted read.','At the glass door, Gateway checks what Aria came for. Reading this customer’s renewal is allowed.'],
  [285,'The rest of the archive stays shut','Aria tries to take the full list again. Gateway blocks the export. Maya can still get the file she needs.'],
  [338,'One folder reaches Maya','Maya takes the approved file from Aria. She has the sales record. To finish the quote, she still needs a price from Marcus.']
 ],
 xaa: [
  [1,'Take the renewal to pricing','Maya has the opportunity record. Marcus must decide the discount.'],
  [66,'Marcus reviews the discount','Marcus approves the discount. Reading the price requires a separate grant.'],
  [125,'The pricing door checks who sent Aria','The door represents the pricing app. An agent badge identifies Aria, but the app also needs the employee’s authority.'],
  [148,'Aria turns back','The door stays locked. Aria needs Marcus’s permission to read the price.'],
  [181,'Pricing needs Marcus’s authority','The request returns to Marcus. His discount decision alone cannot unlock Pricing.'],
  [196,'Marcus gives Aria a limited grant','Marcus authorizes a pricing read for this renewal.'],
  [210,'Pricing checks the badge','Pricing checks Marcus’s grant. The reader turns green for this renewal only.'],
  [234,'The door opens for this price','Marcus and Aria are both recorded on the read. Maya can now finish the renewal quote.'],
  [241,'Employee permissions still apply','This pricing policy lets Marcus see margin too. Sending Aria for Maya would leave that extra detail locked.']
 ],
 return: [
  [1,'After the meeting, a red flag','Security reviews the audit trail. Maya needed one record. Why did Aria also request the entire customer list?'],
  [24,'One read, one blocked export','Gateway allowed the renewal read and blocked the bulk export. The audit trail shows who made both requests.'],
  [49,'Both requests came from Aria','The identity on the blocked export matches the agent that helped Maya. Security can isolate Aria without interrupting either employee.'],
  [61,'Carry the finding to security','Follow the courier into the review room. The screen ahead is where security can inspect Aria’s export attempt.']
 ],
 kill: [
  [1,'Inspect the export attempt','Gateway stopped the export, but Aria can still read customer records. Inspect the event before deciding whether to suspend access.'],
  [2,'Aria is flagged. It still has access.','The evidence identifies Aria. Choose the kill switch to stop this agent’s supported access while employees keep working.'],
  [3,'Security moves to stop Aria','You authorized the kill switch. Follow the administrator to the console.'],
  [96,'Aria’s access is switched off','The switch deactivates Aria. Test the same customer read that Gateway allowed earlier.'],
  [122,'Even the approved read is blocked','Gateway now refuses Aria’s request. Maya and Marcus are still signed in.']
 ],
 meeting:[
  [1,'The quote is ready','Aria brings the approved price to Marcus. He meets Maya outside the conference room and hands her the quote.'],
  [52,'Maya presents the renewal','Maya walks the customer through the quote. It includes the approved price and only this customer’s information.'],
  [74,'A handshake seals the meeting','The customer has the quote. Maya and Marcus have finished the renewal briefing.']
 ],
 outcome:[
  [1,'The renewal stands','The customer keeps the quote. Maya and Marcus keep working. Security can now review Aria’s permissions before considering reactivation.'],
  [33,'The work goes on.','The customer has the quote. Maya and Marcus keep their access. Aria can no longer read customer records through Gateway.']
 ]
};
export const chapters = {
 gateway:[[147,'Enforce Agent Gateway']], xaa:[[195,'Authorize Aria for Marcus']],
 meeting:[], return:[], kill:[[1,'Inspect the export attempt'],[2,'Activate the kill switch'],[121,'Retest the customer read']], outcome:[]
};
export function storyBeat(key,frame){return narration[key]?.filter(([n])=>frame>=n).at(-1);}
