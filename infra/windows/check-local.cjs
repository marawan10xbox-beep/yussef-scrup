const { parseEnv } = require('node:util')
const { readFileSync } = require('node:fs')
const [major, minor] = process.versions.node.split('.').map(Number)
if (major !== 24 || minor < 19) throw Error('Expected Node 24.19+ within 24 LTS')
const settings = { ...parseEnv(readFileSync('.env', 'utf8')), ...process.env }
const defaults = parseEnv(readFileSync('.env.example', 'utf8'))
if (
  Object.entries(defaults).some(([name, value]) => settings[name] !== value) ||
  ['MEDIA_BUCKET', 'METRICS_URL', 'DELIVERY_URL', 'BIND_HOST'].some((key) => settings[key])
) {
  throw Error('Native launcher requires local demo settings and disabled external providers.')
}
