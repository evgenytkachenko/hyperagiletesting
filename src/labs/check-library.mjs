import { PRESET } from './engine.mjs'

export const libraryVersion='haq.calendar-checks/v1'
const catalog=[
  ['shape','Readable response','The scheduling fields exist and have valid types.','Format'],
  ['meaning','Intent matches the request','The supplied interpretation agrees with the reference, without extra conditions.','Interpretation'],
  ['collection','Number of suggestions','A required suggestion exists; an expected empty result stays empty.','Outcome'],
  ['day','Correct calendar day','Every suggested slot uses the requested date.','Outcome'],
  ['duration','Requested duration','Every suggested slot lasts the requested number of minutes.','Outcome'],
  ['start','Earliest start','Every suggestion starts at or after the requested boundary.','Outcome'],
  ['finish','Latest finish','Every suggestion ends at or before the deadline.','Outcome'],
  ['clear','Free time only','No suggested slot overlaps an occupied interval.','Outcome'],
]
export const checkLibrary=Object.freeze(catalog.map(([id,label,description,layer])=>Object.freeze({id,label,description,layer})))
export const fullCheckIds=Object.freeze(PRESET.map(c=>c.kind))
export const outcomeCheckIds=Object.freeze(fullCheckIds.filter(id=>id!=='meaning'))

export function normalizeSuite(suite) {
  if(suite?.version!==libraryVersion || !Array.isArray(suite.checks) ||
      suite.checks.length<1 || suite.checks.length>fullCheckIds.length) {
    throw new Error('Use a check suite from the current library version.')
  }
  const selected=new Set(suite.checks)
  if(selected.size!==suite.checks.length || suite.checks.some(x=>!fullCheckIds.includes(x))) {
    throw new Error('Check IDs must be unique and come from the library.')
  }
  if(!selected.has('shape')) throw new Error('The readable-response check is required.')
  return {version:libraryVersion,checks:fullCheckIds.filter(id=>selected.has(id))}
}

export function suiteFor(profile,suite) {
  if(profile==='custom') return normalizeSuite(suite)
  if(profile==='outcome' || profile==='interpretation-and-outcome') {
    return normalizeSuite({version:libraryVersion,checks:profile==='outcome'?outcomeCheckIds:fullCheckIds})
  }
  throw new Error('Unknown check profile.')
}
