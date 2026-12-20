/**
 * Single-process, linear Next.js build for small-memory hosts.
 *
 * Sets LOW_MEMORY_BUILD=1 (which disables Next's parallel build workers in
 * next.config.ts) and caps the V8 heap. Slower than `npm run build`, but it
 * avoids the ~4 GB peak of the default parallel build.
 *
 *   npm run build:lowmem
 *   BUILD_HEAP_MB=2048 npm run build:lowmem   # raise the cap if 1 GB OOMs
 */
import { spawnSync } from 'node:child_process';

const heapMb = process.env.BUILD_HEAP_MB ?? '1024';
if (!/^\d+$/.test(heapMb) || Number(heapMb) < 512) {
  console.error(`BUILD_HEAP_MB must be an integer >= 512, got ${JSON.stringify(heapMb)}`);
  process.exit(1);
}

process.env.LOW_MEMORY_BUILD = '1';
const existingOptions = (process.env.NODE_OPTIONS ?? '')
  .split(/\s+/)
  .filter((part) => part && !part.startsWith('--max-old-space-size='));
process.env.NODE_OPTIONS = [...existingOptions, `--max-old-space-size=${heapMb}`].join(' ');

console.log(`[build:lowmem] linear build, heap cap ${heapMb} MB`);
const result = spawnSync(process.execPath, ['node_modules/next/dist/bin/next', 'build'], {
  cwd: process.cwd(),
  env: process.env,
  stdio: 'inherit',
});
if (result.error) {
  console.error('[build:lowmem] failed to start the build:', result.error);
  process.exit(1);
}
process.exit(result.status ?? 1);
