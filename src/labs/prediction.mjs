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
