import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');
rmSync(dist, { recursive: true, force: true });
mkdirSync(resolve(dist, 'nodes/BuddyGeo'), { recursive: true });

const localTsc = resolve(root, 'node_modules/.bin/tsc');
const monorepoTsc = resolve(root, '../../node_modules/.bin/tsc');
const tscBin = existsSync(localTsc)
  ? localTsc
  : existsSync(monorepoTsc)
    ? monorepoTsc
    : 'tsc';

execFileSync(tscBin, ['-p', resolve(root, 'tsconfig.json')], { stdio: 'inherit' });
copyFileSync(
  resolve(root, 'src/nodes/BuddyGeo/buddygeo.svg'),
  resolve(dist, 'nodes/BuddyGeo/buddygeo.svg'),
);

console.log('Built n8n-nodes-buddygeo -> dist/');
