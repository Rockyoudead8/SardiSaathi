import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
const resolve = createRequire(import.meta.url).resolve;
const start = (entry, args, cwd, env = {}) =>
  spawn(process.execPath, [resolve(entry), ...args], {
    cwd,
    stdio: 'inherit',
    env: { ...process.env, ...env },
  });
const api = start('tsx/cli', ['watch', 'src/dev-server.ts'], 'services/backend', { PORT: '4000' });
const web = start('next/dist/bin/next', ['dev', '-H', '127.0.0.1', '-p', '3000'], 'apps/web', {
  NEXT_PUBLIC_API_BASE_URL: 'http://127.0.0.1:4000',
  NEXT_PUBLIC_AUTH_MODE: 'local-dev',
  NEXT_PUBLIC_API_MODE: 'api',
});
function stop() {
  for (const child of [api, web]) if (!child.killed) child.kill();
}
api.on('exit', stop);
web.on('exit', stop);
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
