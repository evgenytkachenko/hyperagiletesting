export const schema = "haq-dispatch-v1";
export const builds = Object.freeze(["candidate", "fixed"]);
export const statuses = Object.freeze(["Out for delivery", "Delivered"]);
export const actions = Object.freeze({
  offline: "Take handheld offline",
  deliver: "Mark delivered",
  reconnect: "Reconnect handheld",
  refresh: "Wait for next refresh",
});
const columns = {board:"Dispatch board", handheld:"Driver handheld"};
export const surfaces = Object.freeze(columns);

export function start(build = "candidate") {
  if (!builds.includes(build)) throw new Error("Unknown build.");
  return {
    build, online:true, pending:false, revision:1, boardRevision:1, handheld:statuses[0], board:statuses[0],
    tick:0, queue:[], steps:[], trace:[],
  };
}

export function can(state, action) {
  switch (action) {
    case "offline": return state.online;
    case "deliver": return state.handheld === statuses[0];
    case "reconnect": return !state.online;
    case "refresh": return true;
    default: return false;
  }
}

function event(state, from, title, detail) {
  state.trace.push({
    id:state.trace.length + 1, tick:state.tick, step:state.steps.length, from, title, detail,
    board:state.board, handheld:state.handheld, pending:state.pending, boardRevision:state.boardRevision,
  });
}

function sync(state) {
  state.revision += 1;
  state.pending = false;
  state.boardRevision = state.revision;
  state.board = statuses[1];
  event(state,"Sync","Board applied delivery","The server accepted the delivery and the board showed revision " + state.revision + ".");
}

export function act(previous, action) {
  if (!can(previous, action)) throw new Error("Action not available: " + action);
  if (previous.steps.length >= 64) throw new Error("Reset after 64 actions.");
  const s = {...previous, steps:[...previous.steps, action], trace:[...previous.trace], queue:[...previous.queue], tick:previous.tick+1};
  // Cached replies already in flight can arrive during any later step.
  const arriving = s.queue.filter(message=>message.tick<=s.tick);
  s.queue = s.queue.filter(message=>message.tick>s.tick);
  for (const message of arriving) {
    if (s.build === "fixed" && message.revision < s.boardRevision) {
      event(s,"Dispatch","Ignored older snapshot",`Snapshot revision ${message.revision} was older than the board’s revision ${s.boardRevision}.`);
    } else {
      s.board = message.status;
      s.boardRevision = message.revision;
      event(s,"Dispatch","Applied cached snapshot",`The board used cached revision ${message.revision}: ${message.status}.`);
    }
  }
  switch (action) {
    case "offline":
      s.online = false;
      event(s,"Handheld","Connection lost","The handheld can still record a delivery.");
      break;
    case "deliver":
      s.handheld = statuses[1];
      s.pending = !s.online;
      event(s,"Handheld","Driver marked parcel delivered",s.pending ? "Saved on the handheld. Waiting for a connection to sync." : "Online. Sending the delivery to dispatch.");
      if (s.online) sync(s);
      break;
    case "reconnect":
      s.online = true;
      event(s,"Handheld","Handheld reconnected",s.pending ? "Sending the queued delivery." : "No delivery waiting to sync.");
      if (s.pending) {
        // The refresh began before the queued write. It arrives one step after the write.
        s.queue.push({tick:s.tick + 1, revision:s.boardRevision, status:s.board});
        event(s,"Sync","Refresh requested","A cached copy of revision " + s.boardRevision + " is already on its way to the board.");
        sync(s);
      }
      break;
    case "refresh":
      event(s,"System","Advanced the simulation","One step of simulated time elapsed. No live network or real parcels are involved.");
      break;
  }
  return s;
}

export function replay(steps, build) {
  if (!Array.isArray(steps) || steps.length > 64) throw new Error("Invalid recorded steps.");
  return steps.reduce(act, start(build));
}

export function check(test, build) {
  if (!test || test.schema!==schema || !Object.hasOwn(columns,test.surface) || !statuses.includes(test.expected) || !Array.isArray(test.steps) || !test.steps.length) throw new Error("Invalid dispatch check.");
  const state = replay(test.steps,build);
  const actual = state[test.surface];
  return {build, pass:actual===test.expected, actual, expected:test.expected};
}

export function testSource(t) {
  // Check shape and valid replay before emitting executable local code.
  check(t,"candidate");
  return `import test from "node:test";\nimport assert from "node:assert/strict";\nimport { check } from "./engine.mjs";\n\nconst replay = ${JSON.stringify(t,null,2)};\nconst build = process.env.DISPATCH_BUILD || "fixed";\n\ntest("Replay dispatch actions and check the final status", () => {\n  const result = check(replay, build);\n  assert.equal(result.actual, result.expected);\n});\n`;
}

export function report(state, pinned, test, results) {
  const trace=state.trace.find(x=>x.id===pinned);
  if (!trace) throw new Error("Pin a recorded event first.");
  const steps=state.steps.slice(0,trace.step);
  const summary=trace.step===state.steps.length ? state : replay(steps,state.build);
  return [
    "# The Vanishing Delivery · Investigation notes", "",
    "Fictional parcel D-314. Browser-only simulation, not a production incident.", "",
    `Build observed: ${state.build}`, "",
    "## Recorded actions through the pinned event's step", "",
    ...steps.map((step,i)=>`${i+1}. ${actions[step]}`), "",
    "## Pinned evidence", "",
    `Event ${trace.id}, tick ${trace.tick}: ${trace.title}`,
    trace.detail, `At that event: board = ${trace.board}; handheld = ${trace.handheld}.`,
    `At the end of that step: board = ${summary.board}; handheld = ${summary.handheld}.`, "",
    ...(results?.length ? [
      "## Last executed regression check", "",
      `Expected ${columns[test.surface]} to show "${test.expected}" after ${test.steps.length} recorded actions.`,
      ...results.map(r=>`- ${r.build}: ${r.pass?"PASS":"FAIL"} (observed "${r.actual}")`), "",
    ] : []),
  ].join("\n");
}
