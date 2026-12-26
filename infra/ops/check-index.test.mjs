import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const guard = fileURLToPath(new URL('./check-index.mjs', import.meta.url))

test('inspect the Git index without logging values or reading untracked files', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'ye-index-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const git = (...args) => execFileSync('git', args, { cwd })
  const check = () => spawnSync(process.execPath, [guard], { cwd, encoding: 'utf8' })
  git('init', '--quiet')
  writeFileSync(join(cwd, '.env'), 'PRIVATE=fixture-only')
  writeFileSync(join(cwd, '.env.production.example'), 'MFA_KEY=\n')
  git('add', '.env.production.example')
  assert.equal(check().status, 0)
  writeFileSync(join(cwd, '.env.production.example'), 'MFA_KEY=fixture-only')
  git('add', '.env.production.example', '.env')
  writeFileSync(join(cwd, '.env.production.example'), 'MFA_KEY=\n')
  const blocked = check()
  assert.equal(blocked.status, 1)
  assert.match(blocked.stderr, /\.env\.production\.example/)
  assert.match(blocked.stderr, /\.env\b(?!\.)/)
  assert.doesNotMatch(blocked.stdout + blocked.stderr, /fixture-only/)
})
