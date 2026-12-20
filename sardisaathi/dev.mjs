import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const resolve = createRequire(import.meta.url).resolve;
const start = (entry, args, cwd, env = {}) =>
  spawn(process.execPath, [resolve(entry), ...args], {
    cwd,
    stdio: 'inherit',
    env: { ...process.env, ...env },
  });
const demo = process.argv.includes('--demo');
const expanded = process.argv.includes('--expanded');
const webEnv = {
  ...(demo ? { SARDI_LOCAL_DEMO: '1' } : {}),
  NEXT_PUBLIC_API_BASE_URL: 'http://127.0.0.1:4000',
  NEXT_PUBLIC_AUTH_MODE: 'local-dev',
  NEXT_PUBLIC_API_MODE: 'api',
};
if (demo) {
  const buildId = 'apps/web/.next/BUILD_ID';
  const demoId = 'apps/web/.next/local-demo-build-id';
  if (process.argv.includes('--reuse-build')) {
    const previous = await readFile(demoId, 'utf8').catch(() => null);
    if (!previous || previous !== await readFile(buildId, 'utf8').catch(() => null)) {
      console.error('Build the local demo once with npm run demo before using demo:start.');
      process.exit(1);
    }
  } else {
    const build = start('next/dist/bin/next', ['build'], 'apps/web', webEnv);
    const code = await new Promise(resolve => build.once('exit', resolve));
    if (code !== 0) process.exit(code ?? 1);
    await writeFile(demoId, await readFile(buildId));
  }
}
const api = start('tsx/cli', demo ? ['src/dev-server.ts'] : ['watch', 'src/dev-server.ts'], 'services/backend', {
  PORT: '4000',
  ...(expanded && !process.env.RAAHAT_LOCAL_SEED_FILE
    ? { RAAHAT_LOCAL_SEED_FILE: fileURLToPath(new URL('./demo/raahat-neighbourhood-seed.json', import.meta.url)) }
    : {}),
});
const web = start('next/dist/bin/next', [...(demo ? ['start'] : ['dev', '--turbopack']), '-H', '127.0.0.1', '-p', '3000'], 'apps/web', webEnv);
function stop() {
  for (const child of [api, web]) if (!child.killed) child.kill();
}
api.on('exit', stop);
web.on('exit', stop);
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
