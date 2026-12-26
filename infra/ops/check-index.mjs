// Run before committing and on the checked-out CI index. Never print file contents.
import { execFileSync } from 'node:child_process'

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' })
const paths = git('ls-files', '-z').split('\0').filter(Boolean)
const examples = new Set(['.env.example', '.env.staging.example', '.env.production.example'])
const privatePath =
  /(^|\/)(?:\.env(?:\.|$)|\.secrets\/|\.local\/|backups\/|\.npmrc$|\.netrc$|id_(?:rsa|ed25519)$)|\.(?:pem|pfx|p12|key|age|bak|dump|bundle|kdbx|sqlite)$/i
const runtime =
  /(^|\/)(?:node_modules|\.next|\.turbo|test-results|playwright-report|__pycache__)\/|\.(?:log|pyc|tsbuildinfo)$/i
const filled =
  /^\s*(?:export\s+)?(?:\w+_)?(?:PASSWORD|TOKEN|SECRET|API_KEY|MFA_KEY)[ \t]*=[ \t]*[^\s#]/im
let blocked = 0
for (const path of paths) {
  const disallowed = examples.has(path)
    ? filled.test(git('show', ':' + path))
    : privatePath.test(path) || runtime.test(path)
  if (disallowed) {
    console.error('Review staged file:', JSON.stringify(path))
    blocked++
  }
}
console.log('Git index checked:', paths.length, 'files,', blocked, 'blocked')
if (blocked) process.exitCode = 1
