import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import test from "node:test";
const goals=JSON.parse(await readFile(new URL("../../src/app/tools/path-finder.json",import.meta.url),"utf8"));
const sitemap=await readFile(new URL("../../src/app/sitemap.ts",import.meta.url),"utf8");
test("every goal offers separate, actionable practice and team paths", () => {
  assert.equal(goals.length,4);
  assert.equal(new Set(goals.map(goal=>goal.id)).size,goals.length);
  for(const goal of goals){
    assert.match(goal.id,/^[a-z]+(?:-[a-z]+)*$/);
    const {practice,apply} = goal.plans;
    assert.notEqual(practice.start.href,apply.start.href);
    for(const {start,next,why,evidence} of [practice,apply]){
      assert.ok(why.length>35&&evidence.length>35);
      assert.notEqual(start.href,next.href);
      for(const task of [start,next]){
        assert.ok(task.name.length>9);
        assert.match(task.href,/^\/[a-z0-9\/-]+(?:#[A-Za-z0-9-]+)?$/);
        assert.ok(sitemap.includes(JSON.stringify(task.href.split("#")[0])), task.href);
      }
    }
  }
});
