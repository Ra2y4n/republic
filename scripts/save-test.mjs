import assert from 'node:assert/strict';
import { parseSave } from '../dist/save.js';
import { newGame } from '../dist/src/engine/newGame.js';
const valid={version:1,state:newGame('save-test'),result:null};
assert.deepEqual(parseSave(JSON.stringify(valid)),valid);
for(const value of [null,{}, {...valid,version:2}, {...valid,state:{...valid.state,month:0}}, {...valid,state:{...valid.state,stats:{}}}, {...valid,result:999}])assert.throws(()=>parseSave(JSON.stringify(value)));
assert.throws(()=>parseSave('not json'));
console.log('PASS: save validation');

assert.throws(()=>parseSave(JSON.stringify({...valid,state:{...valid.state,parties:[{}]}})));
assert.throws(()=>parseSave(JSON.stringify({...valid,state:{...valid.state,ledger:[null]}})));
