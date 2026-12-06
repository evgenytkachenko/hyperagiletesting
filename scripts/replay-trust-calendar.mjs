import { createReadStream } from 'node:fs'
import { calendarCaseIds, maxReplayBytes, parseCalendarPacket, replayCalendar } from '../src/labs/calendar-replay.mjs'

async function readBounded(path) {
  let bytes = 0
  const chunks = []
  for await (const chunk of createReadStream(path, { highWaterMark: 16384 })) {
    bytes += chunk.length
    if (bytes > maxReplayBytes) throw new Error('Replay input exceeds 128 KiB.')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}

const args = process.argv.slice(2)
try {
  if (args.length === 1 && ['--help', '-h'].includes(args[0])) {
    console.log('Usage: node scripts/replay-trust-calendar.mjs [CASE_ID | --from replay.json]\nCases: ' + calendarCaseIds.join(', '))
  } else {
    const packet = args[0] === '--from' && args.length === 2
      ? parseCalendarPacket(await readBounded(args[1]))
      : args.length <= 1 ? replayCalendar(args[0] ?? 'after-45') : null
    if (!packet) throw new Error('Use --help for replay options.')
    console.log(JSON.stringify(packet, null, 2))
  }
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
