import { it, expect } from 'vitest'
import { demoAction, listenAddress } from '../apps/api/src/local'

it('keeps local listeners private unless the container explicitly opts in', () => {
  expect(listenAddress(false)).toBe('127.0.0.1')
  expect(listenAddress(true)).toBe('0.0.0.0')
  expect(listenAddress(true, '127.0.0.1')).toBe('127.0.0.1')
  expect(listenAddress(false, '0.0.0.0')).toBe('0.0.0.0')
})

it('creates a Docker demo only on a completely empty isolated target', () => {
  const target = 'mongodb://mongo:27017/youssef_docker_demo?replicaSet=rs0&directConnection=true'
  expect(demoAction(target, true, false, false)).toBe('seed')
  expect(demoAction(target, true, true, true)).toBe('reuse')
  expect(() => demoAction(target, true, true, false)).toThrow()
  expect(() => demoAction(target, false, false, false)).toThrow()
  expect(() => demoAction('mongodb://localhost/shop', true, false, false)).toThrow()
})
