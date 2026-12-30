import { build } from 'esbuild';
import { cpSync, rmSync } from 'node:fs';

const shared = {
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'cjs',
  external: ['electron'],
  sourcemap: false,
  minify: false,
  logLevel: 'info',
};

rmSync('dist-electron', { recursive: true, force: true });

await build({
  ...shared,
  entryPoints: ['electron/main.ts'],
  outfile: 'dist-electron/main.js',
});

await build({
  ...shared,
  entryPoints: ['electron/preload.ts'],
  outfile: 'dist-electron/preload.js',
});

// The meeting page and its preload: served by the loopback host, never bundled
// into the renderer.
await build({
  ...shared,
  entryPoints: ['electron/meeting-preload.ts'],
  outfile: 'dist-electron/meeting-preload.js',
});

cpSync('electron/meeting-view', 'dist-electron/meeting-view', { recursive: true });
