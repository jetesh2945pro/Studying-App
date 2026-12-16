'use strict';
const assert=require('node:assert/strict'), core=require('../dist/memory-lab.js');
const result=core.lines('Door | Sensation | Bell\nKitchen | Adaptation\nkitchen | duplicate\nBroken line');
assert.deepEqual(result.errors,[3,4]);assert.deepEqual(result.parsed.map(r=>r.cue),['Door','Kitchen']);assert.equal(result.parsed[0].image,'Bell');
assert.equal(core.lines('Recall | First; second; third').parsed[0].answer,'First; second; third');
assert.equal(core.lines('A | B | C | D').errors[0],1);
console.log('Memory Lab assertions passed: route order, optional images, groups, and invalid cue detection.');
