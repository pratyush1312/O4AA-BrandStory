// Source seconds. Continuous, non-overlapping ranges in the original Mike recording.
export const lines={
  "welcome": {
    "start": 0.0,
    "text": "“If we renew today, what’s it going to cost us?” Maya promised her customer a price before the meeting."
  },
  "create": {
    "start": 6.225,
    "text": "She needs one customer record and a price. Her manager, Marcus, has an idea."
  },
  "discover": {
    "start": 11.809,
    "text": "He builds Aria, an AI agent in Salesforce. Now Edwin, the security admin, needs to know who owns Aria and what it can do."
  },
  "robot": {
    "start": 20.951,
    "text": "Edwin starts with a wider question. Where is AI already at work?"
  },
  "browser": {
    "start": 25.551,
    "text": "Some AI slips outside IT’s view. Okta can spot permissions people grant in their browser."
  },
  "endpoint": {
    "start": 31.782,
    "text": "That research app can read files. What AI tools are running on Marcus’s computer?"
  },
  "apps": {
    "start": 37.009,
    "text": "Claude Code, Cursor and a remote MCP connection show up here. Aria lives in Salesforce. Let’s look at the agents there."
  },
  "print": {
    "start": 45.325,
    "text": "There’s Aria. Okta’s connection to Salesforce confirms Marcus owns it."
  },
  "receipt": {
    "start": 50.136,
    "text": "That first receipt is Edwin’s inventory. What he found, and where. Discovery grants no access."
  },
  "review": {
    "start": 56.937,
    "text": "The courier brings it all together in Okta ISPM. A browser permission. Tools on a laptop. And Aria, the agent Marcus built in Salesforce."
  },
  "register": {
    "start": 66.558,
    "text": "Imagine Aria borrows Marcus’s login. How would we ever tell their work apart?"
  },
  "owner": {
    "start": 71.512,
    "text": "So Edwin gives Aria an identity of its own in Okta Universal Directory. Marcus is its accountable owner."
  },
  "activate": {
    "start": 78.722,
    "text": "Edwin approves read-only access. Let’s activate Aria."
  },
  "badge": {
    "start": 82.866,
    "text": "Now Aria can get to work. And this time, what comes out of the printer looks a little different."
  },
  "walk": {
    "start": 88.474,
    "text": "That first receipt showed what Edwin found. Think of this one as a badge. It gets you inside the building. But which doors will it open?"
  },
  "maya": {
    "start": 96.669,
    "text": "Maya needs one customer record. Imagine Aria had a master key to Salesforce."
  },
  "gateway": {
    "start": 102.187,
    "text": "Every drawer opens. One request could expose the whole customer list. What changes when Okta Agent Gateway stands at the door?"
  },
  "secure": {
    "start": 110.134,
    "text": "Same request. But now, the gateway checks Aria’s identity and which tools it can call."
  },
  "lookup": {
    "start": 115.657,
    "text": "A customer lookup? Allowed."
  },
  "export": {
    "start": 117.747,
    "text": "Export the entire list? Blocked. And logged."
  },
  "folder": {
    "start": 121.353,
    "text": "Maya gets just her folder."
  },
  "price": {
    "start": 123.421,
    "text": "There’s one thing missing from that folder. The price. Only Marcus can approve the discount."
  },
  "discount": {
    "start": 128.944,
    "text": "He approves it, then asks Aria for the price."
  },
  "door": {
    "start": 132.042,
    "text": "But the pricing door stays shut. Aria’s identity alone can’t tell the pricing app which employee is asking."
  },
  "authorise": {
    "start": 138.601,
    "text": "Marcus is signed in, though. With Okta Cross App Access, Aria can request the price on his behalf, under rules IT already set. No extra consent prompt."
  },
  "grant": {
    "start": 148.65,
    "text": "Okta provides proof that Marcus is signed in. The pricing app checks its own rules and allows the lookup."
  },
  "handoff": {
    "start": 154.584,
    "text": "And there’s the quote. By the time Maya walks into that room, she knows exactly what to tell her customer."
  },
  "audit": {
    "start": 160.506,
    "text": "The meeting went well. But back in security, one thing’s still bothering the team."
  },
  "case": {
    "start": 165.554,
    "text": "Remember those drawers? Aria tried to take the whole list. And now, thanks to that badge, the audit trail ties both requests back to Aria."
  },
  "inspect": {
    "start": 174.501,
    "text": "Aria got Maya’s file. The gateway caught the second request before the list could leave."
  },
  "kill": {
    "start": 179.878,
    "text": "But Aria is still active. Can security stop the agent without halting the whole sales team?"
  },
  "stop": {
    "start": 185.77,
    "text": "Edwin activates the kill switch and switches off Aria’s identity."
  },
  "people": {
    "start": 189.749,
    "text": "Maya’s still signed in. So is Marcus. Their day carries on."
  },
  "token": {
    "start": 194.239,
    "text": "Agent Gateway checks Aria’s status on every call, so even an unexpired token can’t get through."
  },
  "retest": {
    "start": 200.176,
    "text": "But did it work? Let’s ask Aria for that very first file again."
  },
  "denied": {
    "start": 204.577,
    "text": "This time, the door stays shut. Even that one record is out of reach."
  },
  "end": {
    "start": 209.365,
    "text": "Maya kept her promise. With an identity for Aria, security could limit its access, trace the blocked export and stop the agent while sales kept working."
  }
};
