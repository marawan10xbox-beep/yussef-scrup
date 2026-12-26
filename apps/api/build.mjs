import { build } from 'esbuild'
import { readFileSync } from 'node:fs'
const deps = JSON.parse(readFileSync('package.json', 'utf8')).dependencies
await build({
  platform: 'node',
  bundle: true,
  format: 'cjs',
  target: 'node24',
  entryPoints: ['src/main.ts', 'src/cli.ts'],
  outdir: 'dist',
  outExtension: { '.js': '.cjs' },
  external: Object.keys(deps).filter((x) => !x.startsWith('@ye/')),
})
