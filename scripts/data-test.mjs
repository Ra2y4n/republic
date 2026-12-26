import assert from 'node:assert/strict';
import events from '../dist/src/data/events.js';
import policies from '../dist/src/data/policies.js';
import parties from '../dist/src/data/parties.js';
import characters from '../dist/src/data/characters.js';
import ledger from '../dist/src/data/ledger.js';
const unique=items=>assert.equal(new Set(items.map(x=>x.id)).size,items.length);
for(const items of [events,policies,parties,characters,ledger])unique(items);
assert.equal(parties.reduce((n,p)=>n+p.seats,0),120);
for(const e of events){assert(e.when.from>=1&&e.when.from<=12);assert(e.choices.length>=2);assert(e.choices.some(c=>(c.treasury??0)>=0));}
for(const p of policies){assert(p.pc>=1&&p.pc<=12);assert(p.delay>=0);assert(Object.keys(p.effects).every(k=>['economy','unemployment','trust','stability','capacity'].includes(k)));}
console.log('PASS: campaign data consistency');
