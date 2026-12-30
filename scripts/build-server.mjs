import { build } from 'esbuild';
import { rmSync } from 'node:fs';

rmSync('dist-server', { recursive: true, force: true });

await build({
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'cjs',
  entryPoints: ['server/index.ts'],
  outfile: 'dist-server/index.js',
  sourcemap: false,
  logLevel: 'info',
});
