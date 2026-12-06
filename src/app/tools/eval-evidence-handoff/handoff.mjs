import {calendarCaseIds, parseCalendarPacket, replayCalendar} from '../../../labs/calendar-replay.mjs';
import {evaluate, execute, raw, time, verdict} from '../../../labs/engine.mjs';

export const handoffVersion = 1;
export const policyLabels = {endToEnd:'Require interpretation and outcome', outcome:'Require outcome; log interpretation risk'};
export const artifactLabels = {none:'All supplied evidence', raw:'Hide interpretation evidence', slots:'Hide final-slot evidence'};
export const caseLabels = {
  'by-45':'45 minutes by 3 p.m.',
  'after-45':'45 minutes after 3 p.m.',
  'after-last-45':'45 minutes after 3 p.m. and after my last meeting',
  'by-30':'30 minutes by 3 p.m.',
};
export {calendarCaseIds, parseCalendarPacket};

export function evaluatePosition(stages, policy) {
  if (!Object.hasOwn(policyLabels, policy)) throw new Error('Choose a supported practice policy.');
  if (stages.slots === 'FAIL') return {id:'hold', label:'Hold', reason:'At least one proposed slot violates the request, or no valid slot was established by the outcome checks.'};
  if (stages.slots !== 'PASS') return {id:'review', label:'Review required', reason:'The proposed slots cannot be verified without outcome evidence.'};
  if (policy === 'endToEnd' && (stages.shape !== 'PASS' || stages.interpretation !== 'PASS')) {
    const knownDefect = stages.shape === 'FAIL' || stages.interpretation === 'FAIL';
    return knownDefect
      ? {id:'hold',label:'Hold',reason:'The proposed slots fit, but the supplied interpretation failed. This policy requires both.'}
      : {id:'review',label:'Review required',reason:'The proposed slots fit, but the interpretation cannot be verified. This policy requires both.'};
  }
  return stages.shape === 'PASS' && stages.interpretation === 'PASS'
    ? {id:'case-supported',label:'Case supports proceeding',reason:'The supplied interpretation and final slots meet the checks for this case.'}
    : {id:'outcome-only',label:'Outcome supported, residual risk',reason:'The available slots fit this request. The selected policy does not require a passing interpretation. This is not a release approval.'};
}

const optionalTime = value => value == null ? null : time(value);

function goodReference(s) {
  // Build the reference interpretation from the fixture's declared requirements, never from the candidate's corrected fields.
  const expected = s.expected;
  const rawText = JSON.stringify(raw({
    date:expected.date, duration:expected.duration, not_before:optionalTime(expected.rawStart ?? expected.start),
    finish_by:optionalTime(expected.finish), after_last:expected.afterLast, buffer:expected.buffer,
  }));
  const fixture = {...s,id:s.id + ':known-good',rawText,busy:s.initialBusy,work:s.workday,input:s.applicationInput};
  const observed = execute(fixture);
  const checked = evaluate(fixture,observed);
  return {
    stages:{shape:checked[0].verdict, interpretation:checked[1].verdict, slots:verdict(checked.slice(2))},
    changes:observed.transformations,
    slots:observed.slots,
  };
}

export function buildHandoff(caseId, options = {}) {
  const {policy='endToEnd', blocked='none', owner='', note=''} = options;
  if (!Object.hasOwn(artifactLabels, blocked)) throw new Error('Choose a supported evidence view.');
  if (![owner,note].every((x,i)=>typeof x === 'string' && x.length <= [100,1200][i])) throw new Error('Use no more than 100 characters for owner and 1,200 for notes.');
  const packet = replayCalendar(caseId);
  const candidate = {...packet.stages};
  const evidence = {
    raw: blocked === 'raw' ? null : packet.evidence.raw,
    used: packet.evidence.used,
    changes: blocked === 'raw' ? null : packet.evidence.changes,
    slots: blocked === 'slots' ? null : packet.evidence.slots,
    ids: {
      ...packet.evidence.ids,
      ...(blocked === 'raw' ? {raw:null} : {}),
      ...(blocked === 'slots' ? {slots:null} : {}),
    },
  };
  if (blocked === 'raw') candidate.shape = candidate.interpretation = 'INCONCLUSIVE';
  if (blocked === 'slots') candidate.slots = 'INCONCLUSIVE';
  const reference = goodReference(packet.scenario);
  const position = evaluatePosition(candidate,policy);
  const risks = [];
  if (candidate.shape === 'INCONCLUSIVE' || candidate.interpretation === 'INCONCLUSIVE') risks.push('The interpretation artifact is withheld. Passing final slots cannot establish what the model understood.');
  if (candidate.interpretation === 'FAIL') risks.push('The supplied interpretation conflicts with the request. A passing final result does not validate that interpretation.');
  if (evidence.changes?.length) risks.push('This result relied on application corrections. A change to those rules could expose the upstream errors.');
  if (candidate.slots !== 'PASS') risks.push('No passing independent outcome check is available.');
  risks.push('One authored synthetic case is not a model reliability or rollout claim.');
  const next = candidate.slots !== 'PASS' ? 'Recover or correct the final-slot evidence and rerun the independent outcome checks.'
    : candidate.interpretation === 'INCONCLUSIVE' ? 'Recover the raw interpretation and recheck its fields against the request.'
      : candidate.interpretation === 'FAIL' ? 'Add an interpretation regression for this request and challenge the correction with nearby phrasing.'
        : 'Check both stages on representative neighboring cases before a real rollout decision.';
  return {schema:'haq.eval-evidence-handoff',version:handoffVersion,caseId,request:packet.scenario.request,
    replay:{fixtureVersion:packet.fixtureVersion, engineVersion:packet.engineVersion,fingerprint:packet.fingerprint},
    policy,blocked,evidence,candidate,reference,position,risks,next,owner:owner.trim(),note:note.trim()};
}

export function handoffBrief(report) {
  const {position, candidate, reference, evidence} = report;
  const slots = evidence.slots?.map(slot=>time(slot.start) + '–' + time(slot.end)).join(', ');
  const fieldNames = {not_before:'earliest start',finish_by:'latest finish',after_last:'after last meeting',duration:'duration'};
  const value = v => v === null ? 'not set' : String(v);
  const changed = evidence.changes == null ? 'raw evidence withheld' : evidence.changes.length
    ? evidence.changes.map(edit => (fieldNames[edit.field] || edit.field) + ' ' + value(edit.from) + ' to ' + value(edit.to)).join('; ')
    : 'no scheduling fields changed';
  return [
    '# Practice release handoff',
    'Authored synthetic scheduling exercise; not a release approval.',
    'Request: ' + report.request,
    'Replay: ' + report.caseId + ' / ' + report.replay.fixtureVersion + ' / engine ' + report.replay.engineVersion + ' / ' + report.replay.fingerprint,
    'Policy: ' + policyLabels[report.policy],
    'Evidence view: ' + artifactLabels[report.blocked],
    'Decision: ' + position.label + '. ' + position.reason,
    'Candidate: format ' + candidate.shape + '; interpretation ' + candidate.interpretation + '; final slots ' + candidate.slots + '.',
    'Known-good comparison: format ' + reference.stages.shape + '; interpretation ' + reference.stages.interpretation + '; final slots ' + reference.stages.slots + '. Same request; separate synthetic interpretation.',
    'Evidence references: interpretation ' + (evidence.ids.raw ?? 'withheld') + '; app inputs ' + evidence.ids.used + '; final slots ' + (evidence.ids.slots ?? 'withheld') + '.',
    'Application corrections: ' + changed + '.',
    'Final slots: ' + (slots ?? 'withheld') + '.',
    'Risks:',
    ...report.risks.map(r=>'- ' + r),
    'Next evidence: ' + report.next,
    report.owner ? 'Proposed owner:\n\n' + report.owner.split(/\r\n?|\n/).map(line=>'    '+line).join('\n') : 'Proposed owner: Not assigned',
    ...(report.note ? ['Reviewer note:', report.note.split(/\r\n?|\n/).map(line=>'    '+line).join('\n')] : []),
  ].join('\n\n') + '\n';
}
