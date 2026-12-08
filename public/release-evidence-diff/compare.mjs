#!/usr/bin/env node
import { readFile, stat } from 'node:fs/promises';
import { MAX_BYTES, comparePacket, readPacket } from './engine.mjs';
try {
  if (process.argv.length !== 3) throw new Error('Usage: node compare.mjs comparison.json');
  const file = process.argv[2];
  const info = await stat(file);
  if (!info.isFile() || info.size > MAX_BYTES) throw new Error('Expected a local file no larger than 256 KiB.');
  const diff = comparePacket(readPacket(await readFile(file, 'utf8')));
  process.stdout.write(JSON.stringify(diff, null, 2) + '\n');
  process.exitCode = diff.disposition === 'required-checks-covered' ? 0 : 1;
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Could not read comparison file.');
  process.exitCode = 2;
}
