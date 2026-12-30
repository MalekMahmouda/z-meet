import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Copies the parts of Zoom's Web Meeting SDK the meeting page actually loads
 * into resources/zoom-sdk, which electron-builder ships as extraResources.
 *
 * The package is a development dependency of the build, not of the app: the
 * packaged app never reads node_modules.
 */
const source = join('node_modules', '@zoom', 'meetingsdk', 'dist');
const target = join('resources', 'zoom-sdk');

if (!existsSync(source)) {
  console.error(`[zoom-sdk] ${source} is missing. Run npm install first.`);
  process.exit(1);
}

rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });

cpSync(join(source, 'lib'), join(target, 'lib'), { recursive: true });

// Component view ships its own static UI bundle next to the SDK.
if (existsSync(join(source, 'ui'))) {
  cpSync(join(source, 'ui'), join(target, 'ui'), { recursive: true });
}
const bundles = readdirSync(source).filter((name) => /^zoom-meeting-.*\.min\.js$/.test(name));
if (bundles.length === 0) {
  console.error('[zoom-sdk] no zoom-meeting-*.min.js bundle found.');
  process.exit(1);
}
for (const bundle of bundles) cpSync(join(source, bundle), join(target, bundle));

// Component view is a UMD bundle that takes React 18 from globals; Z-Meet's own
// renderer runs React 19, so the meeting page gets its own React 18 build.
const reactDir = join(target, 'react');
mkdirSync(reactDir, { recursive: true });
const reactFiles = [
  ['node_modules/react18/umd/react.production.min.js', 'react.production.min.js'],
  ['node_modules/react-dom18/umd/react-dom.production.min.js', 'react-dom.production.min.js'],
];
for (const [from, to] of reactFiles) {
  if (!existsSync(from)) {
    console.error(`[zoom-sdk] ${from} is missing. Run npm install first.`);
    process.exit(1);
  }
  cpSync(from, join(reactDir, to));
}
console.log(`[zoom-sdk] copied lib/, ui/, react 18 and ${bundles.join(', ')} to ${target}`);
