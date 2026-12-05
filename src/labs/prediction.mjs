export const L01_GUESSES = Object.freeze({
  both: 'Both pass',
  time: 'Only the suggested times pass',
  model: 'Only the model’s interpretation passes',
  neither: 'Neither passes',
});

export function validL01Guess(value) {
  // Existing saved sessions and exports do not have this optional field.
  return value == null || (typeof value === 'string' && Object.hasOwn(L01_GUESSES,value));
}

export function actualL01Guess(interpretation, times) {
  if (![interpretation,times].every(x=>x==='PASS'||x==='FAIL'))return null;
  return times==='PASS'?(interpretation==='PASS'?'both':'time'):(interpretation==='PASS'?'model':'neither');
}

export function l01ResultExplanation(actual, raw, applied) {
  if (actual === 'both') {
    return raw?.after_last===true&&applied?.after_last===true
      ? 'The model kept the after-last-meeting rule you asked for, and the suggested times fit.'
      : 'The model understood the request, and the suggested times fit.';
  }
  if (actual === 'time') {
    if (raw?.not_before==='15:00'&&applied?.finish_by==='15:00'&&raw.finish_by!==applied.finish_by) {
      return 'The model read 15:00 as a start time. The calendar used it as a deadline, and the suggested times met it.';
    }
    if (raw?.after_last===true&&applied?.after_last===false) {
      return 'The model added an after-last-meeting rule you didn’t ask for. The calendar removed it, and the suggested times fit.';
    }
    return 'The suggested times fit, but the model’s interpretation missed part of the request.';
  }
  if (actual === 'model') return 'The model understood the request, but the suggested times did not meet it.';
  if (actual === 'neither') return 'Neither the model’s interpretation nor the suggested times met the request.';
  return 'There isn’t enough evidence to compare both checks.';
}
