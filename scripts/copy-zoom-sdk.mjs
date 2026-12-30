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
const bundles = readdirSync(source).filter((name) => /^zoom-meeting-.*\.min\.js$/.test(name));
if (bundles.length === 0) {
  console.error('[zoom-sdk] no zoom-meeting-*.min.js bundle found.');
  process.exit(1);
}
for (const bundle of bundles) cpSync(join(source, bundle), join(target, bundle));
console.log(`[zoom-sdk] copied lib/ and ${bundles.join(', ')} to ${target}`);
