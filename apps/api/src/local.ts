export function listenAddress(production: boolean, explicit?: '127.0.0.1' | '0.0.0.0') {
  return explicit ?? (production ? '0.0.0.0' : '127.0.0.1')
}

export const dockerDemoUrl =
  'mongodb://mongo:27017/youssef_docker_demo?replicaSet=rs0&directConnection=true'

export function demoAction(url: string, enabled: boolean, populated: boolean, demoHome: boolean) {
  if (!enabled || url !== dockerDemoUrl) throw Error('Expected the isolated Docker demo')
  if (demoHome) return 'reuse'
  if (populated) throw Error('Existing Docker data without a demo home. Refusing to seed.')
  return 'seed'
}
