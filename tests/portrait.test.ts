import { expect, it } from 'vitest'
import { solveArm, contactPads } from '../apps/storefront/app/portrait-model'
it('keeps the elbow attached to the shoulder and the wrist within reach', () => {
  for (let i = 0; i <= 100; i++) {
    const { shoulder, elbow, wrist } = solveArm(i / 100, 0, 0)
    expect(elbow.distanceTo(shoulder)).toBeCloseTo(174, 4)
    expect(elbow.distanceTo(wrist)).toBeCloseTo(228, 4)
    expect(elbow.y).toBeLessThan(shoulder.y)
    if (i >= 91) expect(wrist.y).toBeGreaterThan(elbow.y)
  }
})
it.each([9, 15, 21])(
  'maintains contact with a %i unit rim during lift and gaze changes',
  (thickness) => {
    for (const x of [-1, 0, 1])
      for (const y of [-1, 0, 1])
        for (const reach of [0.91, 0.96, 1]) {
          const { wrist, rotation, head, drop } = solveArm(reach, x, y)
          for (const {
            tip: [fx, fy, fz, radius],
            center: [rx, ry, rz],
          } of contactPads(thickness)) {
            const tip = wrist
              .clone()
              .set(fx - 92, 362 - fy, fz - 172)
              .applyQuaternion(rotation)
              .add(wrist)
            const rim = wrist
              .clone()
              .set(rx - 280, 282 - ry - drop, rz)
              .applyQuaternion(head)
              .add(wrist.clone().set(280, -282, 0))
            const compression = radius + thickness / 2 - tip.distanceTo(rim)
            expect(compression).toBeGreaterThanOrEqual(0)
            expect(compression).toBeLessThan(1)
            expect(tip.x).toBeLessThan(139)
          }
        }
  },
)
