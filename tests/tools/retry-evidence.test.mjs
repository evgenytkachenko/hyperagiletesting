import test from "node:test";
import assert from "node:assert/strict";
import {analyze,example} from "../../src/app/tools/retry-evidence/model.mjs";
test("retains first-attempt failures despite successful retries",()=>{const [r]=analyze(example);assert.equal(r.total,100);assert.equal(r.firstFailureRate,.1);assert.equal(r.retryCoverage,.9);assert.equal(r.recoveryAmongRetried,8/9);assert.equal(r.observedRecoveredRate,.08);assert.equal(r.unresolvedFailures,2);});
test("empty and no-failure denominators are unknown, not zero",()=>{const rows=analyze([{test:"a",passed:0,recovered:0,repeated:0,unretried:0},{test:"b",passed:3,recovered:0,repeated:0,unretried:0}]);assert.equal(rows[0].firstFailureRate,null);assert.equal(rows[1].firstFailureRate,0);assert.equal(rows[1].retryCoverage,null);assert.equal(rows[1].recoveryAmongRetried,null);});
test("rejects malformed, duplicate and negative counts",()=>{for(const rows of [[],[{test:"a",passed:1}], [{...example[0],passed:-1}], [{...example[0],recovered:1.5}], [example[0],example[0]], [null]])assert.throws(()=>analyze(rows));});
test("unretried failures remain visible without inferring recovery",()=>{const [r]=analyze([{test:"a",passed:8,recovered:0,repeated:0,unretried:2}]);assert.equal(r.retryCoverage,0);assert.equal(r.recoveryAmongRetried,null);assert.equal(r.unresolvedFailures,2);});
