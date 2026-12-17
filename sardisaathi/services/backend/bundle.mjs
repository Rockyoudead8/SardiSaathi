import { build } from 'esbuild';
import { readdir } from 'node:fs/promises';

const handlers = (await readdir('src/handlers')).filter(
  (file) => file.endsWith('.ts') && file !== 'runtime.ts',
);
await build({
  entryPoints: handlers.map((file) => 'src/handlers/' + file),
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'cjs',
  minify: true,
  outdir: 'bundles',
  entryNames: '[name]/[name]',
  logLevel: 'info',
});
