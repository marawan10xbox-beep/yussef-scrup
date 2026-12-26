import * as T from 'three'
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js'

// Sculpt in portrait coordinates. Z is depth towards the viewer.
type Point = [number, number, number]
type Joint = [number, number, number, number]
const pos = ([x, y, z]: Point) => new T.Vector3(x, -y, z)
const mix = T.MathUtils.lerp
const clamp = (n: number) => Math.max(0, Math.min(1, n))
const smooth = (v: number) => {
  const u = clamp(v)
  return u * u * (3 - 2 * u)
}

// Solve in the torso coordinate system. At contact, both fingertips follow
// the same rigid transform as the frame, including gaze and the final lift.
const upperLength = 174,
  forearmLength = 228
const wristBind = pos([92, 362, 172])
const neckPivot = pos([280, 282, 0])
export function solveArm(reach: number, lookX: number, lookY: number) {
  const approach = smooth(reach / 0.91)
  const remaining = 1 - approach
  const drop = 8 * (1 - smooth((reach - 0.91) / 0.09))
  const head = new T.Quaternion().setFromEuler(
    new T.Euler(lookY * 0.018, lookX * 0.025, -0.046 * approach + 0.009 * lookX),
  )
  const rotation = head
    .clone()
    .multiply(
      new T.Quaternion().setFromEuler(
        new T.Euler(
          -0.19 * remaining,
          0.25 * remaining,
          -0.2 * remaining + 0.4 * Math.sin(Math.PI * approach),
        ),
      ),
    )
  const wrist = wristBind.clone().sub(neckPivot)
  wrist.y -= drop
  wrist.applyQuaternion(head).add(neckPivot)
  // Swing from the upper chest out past the cheek, then settle in depth.
  wrist.x += remaining * (38 - 69 * approach) + 16 * Math.sin(Math.PI * approach)
  wrist.y -= 333 * remaining
  wrist.z += remaining * (9 + 206 * approach)
  const shoulder = pos([165, 537, 12])
  const axis = wrist.clone().sub(shoulder)
  const span = axis.length()
  axis.normalize()

  const along = (upperLength ** 2 - forearmLength ** 2 + span * span) / (2 * span)
  const bend = new T.Vector3(-0.23 + 0.35 * approach, -1, 0.66)
  bend.addScaledVector(axis, -bend.dot(axis)).normalize()
  const elbow = shoulder
    .clone()
    .addScaledVector(axis, along)
    .addScaledVector(bend, Math.sqrt(Math.max(0, upperLength ** 2 - along * along)))
  return { head, rotation, wrist, elbow, shoulder, drop }
}

function rimPoint(side: number, u: number, y: number): Point {
  return [280 + side * (94 + u), 279 + y, 182 - (10 * (u + 76)) / 152]
}

export function contactPads(thickness: number) {
  // The pads give slightly against the acetate. Use the actual rim radius
  // and the same curve knots as the render geometry for all frame styles.
  function pad(center: Point, direction: Point, radius: number) {
    const p = new T.Vector3(...direction)
      .normalize()
      .multiplyScalar(thickness / 2 + radius - 0.6)
      .add(new T.Vector3(...center))
    const tip: Joint = [p.x, p.y, p.z, radius]
    return { center, tip }
  }
  return [pad(rimPoint(-1, 61, -51), [-3, -10, 12], 9), pad(rimPoint(-1, 73, 9), [-9, 4, 15], 10.5)]
}

// Smooth unions of tapered capsules, restricted to each bone's local bounds.
function sculptHand(material: T.Material, thickness: number) {
  const [index, thumb] = contactPads(thickness)
  const n = 96,
    step = 2.2,
    center = [79, 293, 171]
  const hand = new MarchingCubes(n, material, false, false, 35000)
  hand.field.fill(-100)
  hand.isolation = 0
  const bones: Joint[][] = []
  function digit(blend: number, ...path: Joint[]) {
    bones.push(path)
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i],
        pad = Math.max(a[3], b[3]) + blend + 5
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        dz = b[2] - a[2],
        dd = dx * dx + dy * dy + dz * dz
      const min = [0, 1, 2].map((j) =>
        Math.max(1, Math.floor(n / 2 + (Math.min(a[j], b[j]) - pad - center[j]) / step)),
      )
      const max = [0, 1, 2].map((j) =>
        Math.min(n - 2, Math.ceil(n / 2 + (Math.max(a[j], b[j]) + pad - center[j]) / step)),
      )
      for (let z = min[2]; z <= max[2]; z++)
        for (let y = min[1]; y <= max[1]; y++)
          for (let x = min[0]; x <= max[0]; x++) {
            const vx = (x - n / 2) * step + center[0] - a[0],
              vy = (y - n / 2) * step + center[1] - a[1],
              vz = (z - n / 2) * step + center[2] - a[2]
            const t = clamp((vx * dx + vy * dy + vz * dz) / dd)
            const d =
              mix(a[3], b[3], t) -
              Math.sqrt((vx - t * dx) ** 2 + (vy - t * dy) ** 2 + (vz - t * dz) ** 2)
            const k = x + (n - y) * n + z * n * n
            const prev = hand.field[k],
              h = Math.max(0, blend - Math.abs(prev - d))
            hand.field[k] = Math.max(prev, d) + (h * h) / (4 * blend)
          }
    }
  }
  // His right palm faces in toward the temple. The index and thumb are
  // closest to the viewer, with the little finger furthest back.
  digit(10, [92, 362, 172, 25], [77, 325, 171, 26], [61, 290, 172, 24])
  digit(8, [64, 316, 166, 21], [52, 295, 156, 18], [55, 278, 168, 16], [64, 277, 187, 14])
  digit(8, [77, 328, 180, 19], [74, 302, 187, 17], [68, 281, 193, 14])
  // Opposing pads meet the upper outside corner and the lower outside edge.
  digit(
    5,
    [65, 281, 192, 13],
    [67, 257, 198, 11.8],
    [77, 235, 199, 11],
    [86, 225, 197, 10.6],
    [103, 219, 194, 9.7],
    index.tip,
  )
  digit(7, [76, 328, 185, 16], [90, 317, 201, 13], [97, 303, 199, 11.6], thumb.tip)
  digit(
    4,
    [50, 282, 172, 12],
    [43, 260, 178, 11.3],
    [47, 240, 172, 10.3],
    [63, 232, 162, 9.5],
    [77, 245, 153, 8.4],
  )
  digit(
    4,
    [44, 292, 156, 11],
    [30, 274, 160, 10],
    [31, 256, 151, 9.5],
    [45, 250, 143, 9],
    [60, 263, 136, 8],
  )
  digit(
    4,
    [46, 308, 146, 11],
    [34, 303, 146, 10],
    [26, 290, 144, 8.5],
    [29, 280, 138, 8],
    [43, 275, 132, 7.3],
    [54, 281, 127, 7],
  )
  hand.update()
  // Bake five independent poses around the knuckles. Only the fingertips move
  // through the full arc. The palm and the wrist remain continuous at each joint.
  const scale = (n / 2) * step
  const geometry = new T.BufferGeometry()
  const vertices = hand.positionArray.slice(0, hand.count * 3)
  const normals = hand.normalArray.slice(0, hand.count * 3)
  geometry.setAttribute('position', new T.BufferAttribute(vertices, 3))
  geometry.setAttribute('normal', new T.BufferAttribute(normals, 3))
  hand.geometry.dispose()
  const turns = [
    new T.Euler(0.05, 0, 0.16),
    new T.Euler(0.1, 0, -0.2),
    new T.Euler(0.36, 0, 0.045),
    new T.Euler(0.44, 0, 0.08),
    new T.Euler(0.52, 0, 0.13),
  ]
  const fingers = bones.slice(3)
  const origins = fingers.map(([[x, y, z]]) => pos([x, y, z]))
  const offsets = fingers.map(() => new T.BufferAttribute(new Float32Array(vertices.length), 3))
  const directions = fingers.map(() => new T.BufferAttribute(new Float32Array(vertices.length), 3))
  const anchor = pos([79, 293, 171])
  const point = new T.Vector3(),
    normal = new T.Vector3(),
    delta = new T.Vector3()
  for (let i = 0; i < hand.count; i++) {
    point
      .fromArray(vertices, i * 3)
      .multiplyScalar(scale)
      .add(anchor)
    if (point.y < -331) continue
    // Weight by distance from each finger centerline to avoid skinning a neighbour.
    let closest = Infinity,
      which = 0
    for (let f = 0; f < fingers.length; f++) {
      const path = fingers[f]
      for (let j = 1; j < path.length; j++) {
        const a = path[j - 1],
          b = path[j]
        const x = point.x - a[0],
          y = -point.y - a[1],
          z = point.z - a[2]
        const dx = b[0] - a[0],
          dy = b[1] - a[1],
          dz = b[2] - a[2]
        const t = clamp((x * dx + y * dy + z * dz) / (dx * dx + dy * dy + dz * dz))
        const d = ((x - dx * t) ** 2 + (y - dy * t) ** 2 + (z - dz * t) ** 2) / mix(a[3], b[3], t) ** 2
        if (d < closest) {
          which = f
          closest = d
        }
      }
    }
    const base = origins[which]
    const influence = smooth((point.y - base.y) / 28)
    if (!influence) continue
    delta
      .copy(point)
      .sub(base)
      .applyEuler(turns[which])
      .add(base)
      .sub(point)
      .multiplyScalar(influence / scale)
    offsets[which].setXYZ(i, delta.x, delta.y, delta.z)
    normal.fromArray(normals, i * 3)
    delta.copy(normal).applyEuler(turns[which]).sub(normal).multiplyScalar(influence)
    directions[which].setXYZ(i, delta.x, delta.y, delta.z)
  }
  geometry.morphTargetsRelative = true
  geometry.morphAttributes.position = offsets
  geometry.morphAttributes.normal = directions
  const mesh = new T.Mesh(geometry, material)
  mesh.position.copy(anchor)
  mesh.scale.setScalar(scale)
  const nailCenter: Point = [index.tip[0] - 11, index.tip[1] - 2, 196 + (index.tip[2] - 185) * 0.36]
  const fingernail = pos(nailCenter)
  const travel = fingernail.clone().sub(origins[0]).applyEuler(turns[0]).add(origins[0]).sub(fingernail)
  return { mesh, travel, nailCenter }
}

export type Pose = {
  rise: number
  frame: number
  reach: number
  wink: number
  blink: number
  lookX: number
  lookY: number
  breath: number
  smile: number
  shine: number
}
export const rest = (): Pose => ({
  rise: 1,
  frame: 1,
  reach: 1,
  wink: 0,
  blink: 0,
  lookX: 0,
  lookY: 0,
  breath: 0,
  smile: 1,
  shine: 0,
})
export function createPortrait(
  canvas: HTMLCanvasElement,
  width: number,
  color = '#24202a',
  thickness = 15,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  })
  renderer.setSize(width, Math.round((width * 546) / 560), false)
  const camera = new T.OrthographicCamera(0, 560, 0, -546, 1, 1600)
  camera.position.z = 900
  const scene = new T.Scene()
  const body = new T.Group()
  scene.add(body)
  const group = (parent: T.Group) => {
    const g = new T.Group()
    parent.add(g)
    return g
  }
  const head = group(body),
    arm = group(body),
    frames = group(head),
    grin = group(head)
  const pigment = (color: string, roughness = 0.58) => new T.MeshStandardMaterial({ color, roughness })
  const light = (color: string, intensity: number, x: number, y: number, z: number) => {
    const lamp = new T.DirectionalLight(color, intensity)
    lamp.position.set(x, y, z)
    scene.add(lamp)
  }
  scene.add(new T.HemisphereLight('#fff5ef', '#f3c2b7', 1.46))
  light('#fff1d8', 2.25, -4, 6, 5)
  light('#deeaff', 0.83, 5, 2, 4)
  light('#ffd4a0', 3.2, 1, 3, -3)
  const skin = pigment('#de8b52', 0.59),
    ear = pigment('#c2623b'),
    cloth = pigment('#fff1cc', 0.87),
    seam = pigment('#e9cfa6')
  const curls = pigment('#301b1a', 0.53),
    tips = pigment('#432521', 0.51),
    dark = pigment('#201119'),
    lip = pigment('#6d2327')
  const ink = pigment(color, 0.26),
    gold = pigment('#ffc275', 0.28),
    white = pigment('#fffcf2'),
    shine = new T.MeshBasicMaterial({ color: '#fffffa' })
  const unit = new T.SphereGeometry(1, 32, 22)
  function add(parent: T.Group, shape: T.BufferGeometry, mat: T.Material) {
    const mesh = new T.Mesh(shape, mat)
    parent.add(mesh)
    return mesh
  }
  function oval(parent: T.Group, mat: T.Material, at: Point, r: Point, angle = 0) {
    const m = add(parent, unit, mat)
    m.position.copy(pos(at))
    m.scale.set(...r)
    m.rotation.z = angle
    return m
  }
  function tube(
    parent: T.Group,
    mat: T.Material,
    pts: Point[],
    r: number | number[],
    closed = false,
    segments = 30,
  ) {
    const curve = new T.CatmullRomCurve3(pts.map(pos), closed)
    const g = new T.TubeGeometry(curve, segments, typeof r === 'number' ? r : 1, 12, closed)
    if (Array.isArray(r)) {
      const v = g.attributes.position,
        offset = new T.Vector3()
      for (let i = 0; i <= segments; i++) {
        const c = curve.getPointAt(i / segments),
          t = ((r.length - 1) * i) / segments,
          k = Math.floor(t)
        const radius = mix(r[k], r[Math.min(k + 1, r.length - 1)], t - k)
        for (let j = 0; j <= 12; j++) {
          const id = i * 13 + j
          offset.fromBufferAttribute(v, id).sub(c).multiplyScalar(radius).add(c)
          v.setXYZ(id, offset.x, offset.y, offset.z)
        }
      }
      g.computeVertexNormals()
    }
    return add(parent, g, mat)
  }
  function patch(parent: T.Group, mat: T.Material, pts: Point[], radius = 1) {
    const line = new T.CatmullRomCurve3(pts.map(pos), true)
    const shape = new T.Shape(line.getPoints(60).map((p) => new T.Vector2(p.x, p.y)))
    const geo = new T.ExtrudeGeometry(shape, {
      depth: 1,
      bevelSize: radius,
      bevelThickness: radius,
      bevelSegments: 3,
    })
    const mesh = add(parent, geo, mat)
    mesh.position.z = pts[0][2]
    return mesh
  }

  light('#fff4e4', 0.46, 0, -1, 4)
  // Sweater, ribbed collar, neck and the raised sleeve.
  oval(body, cloth, [280, 600, -35], [199, 153, 115])
  tube(
    body,
    pigment('#ac5734'),
    [
      [280, 401, -14],
      [280, 484, -14],
    ],
    59,
  )
  oval(body, pigment('#b2603a'), [280, 462, -13], [59, 15, 55])
  tube(
    body,
    seam,
    [
      [181, 456, 21],
      [226, 484, 63],
      [280, 494, 78],
      [334, 484, 63],
      [379, 456, 21],
    ],
    19,
  )
  for (let i = -14; i <= 14; i++) {
    const a = i / 14
    tube(
      body,
      cloth,
      [
        [280 + a * 93, 475 - 33 * a * a, 88 - 55 * a * a],
        [280 + a * 104, 492 - 39 * a * a, 99 - 55 * a * a],
        [280 + a * 115, 508 - 45 * a * a, 89 - 55 * a * a],
      ],
      [2, 3.6, 1.7],
      false,
      7,
    )
  }
  patch(
    body,
    pigment('#ff552d'),
    [
      [356, 514, 86],
      [346, 509, 86],
      [339, 518, 86],
      [355, 534, 86],
      [372, 518, 86],
      [367, 509, 86],
    ],
    1,
  )
  // Local +Y runs up the sleeve from elbow to wrist. The cuff and the
  // forearm share an axis but the hand can rotate at the wrist.
  const upperSleeve = group(body)
  const forearm = group(body)
  // The knitted sleeve mesh spans 208 units from elbow to cuff.
  forearm.scale.y = forearmLength / 208
  const sleeveUp = new T.Vector3(0, 1, 0)
  const upperMesh = add(upperSleeve, new T.CylinderGeometry(48, 48, upperLength, 32), cloth)
  upperMesh.position.y = upperLength / 2
  oval(upperSleeve, cloth, [0, 0, 0], [48, 48, 48])
  oval(upperSleeve, cloth, [0, -upperLength, 0], [54, 54, 54])
  tube(
    forearm,
    cloth,
    [
      [0, 58, 0],
      [0, 32, 0],
      [0, 0, 0],
      [0, -70, 0],
      [0, -121, 0],
      [0, -166, 0],
    ],
    [1, 51, 63, 56, 48, 41],
  )
  const knitBand = add(forearm, new T.CylinderGeometry(37, 43, 44, 48), seam)
  knitBand.position.y = 181
  for (let i = 0; i < 34; i++) {
    const a = (i * Math.PI) / 17
    const rib = (r: number, y: number): Point => [r * Math.sin(a), -y, r * Math.cos(a)]
    tube(forearm, cloth, [rib(42, 160), rib(40, 181), rib(36, 202)], [3.4, 3.6, 3], false, 6)
  }
  for (const [y, r] of [
    [160, 43],
    [202, 37],
  ]) {
    const edge = add(forearm, new T.TorusGeometry(r, 3.3, 8, 48), seam)
    edge.rotation.x = Math.PI / 2
    edge.position.y = y
  }
  const hand = sculptHand(skin, thickness)
  arm.add(hand.mesh)
  const nail = pigment('#ecab7a')
  const indexNail = oval(arm, nail, hand.nailCenter, [6.6, 4.5, 2.5], 0.08)
  const faceGeo = new T.SphereGeometry(1, 96, 72)
  const skinFace = pigment('#ffffff', 0.72)
  skinFace.vertexColors = true
  const v = faceGeo.attributes.position
  const tint = []
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      y = v.getY(i),
      z = v.getZ(i)
    const cheek = Math.exp(-(((y + 0.38) * 4.3) ** 2))
    v.setXYZ(i, 280 + x * (181 + cheek * 15), -268 + y * 181, z * 144 + cheek * 3)
    const color = new T.Color('#dc925d')
    const blush = Math.exp(-((Math.abs(x) - 0.62) ** 2 * 22 + (y + 0.39) ** 2 * 55))
    color.lerp(new T.Color('#df6142'), blush * 0.85)
    const shadow = Math.exp(-((Math.abs(x) - 0.44) ** 2 * 11 + (y + 0.08) ** 2 * 27))
    color.lerp(new T.Color('#a24632'), shadow * 0.64)
    color.multiplyScalar(1.04 - 0.56 * smooth((y - 0.4) * 5))
    tint.push(color.r, color.g, color.b)
  }
  faceGeo.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  faceGeo.computeVertexNormals()
  add(head, faceGeo, skinFace)
  const pupils: T.Group[] = [],
    eyes: T.Group[] = [],
    closed: T.Mesh[] = []
  const iris = pigment('#91461c', 0.29),
    black = pigment('#170f16', 0.49)
  const freckle = pigment('#aa4d2d')
  const lenses = new T.MeshPhongMaterial({
    color: '#aadaff',
    transparent: true,
    opacity: 0.09,
    shininess: 45,
    depthWrite: false,
  })
  const gleam = new T.MeshBasicMaterial({ color: '#fff8eb', transparent: true, opacity: 0.69 })
  const rims: T.Mesh[] = [],
    glassParts: T.Mesh[] = [],
    arms: T.Mesh[] = []
  for (const s of [-1, 1]) {
    const x = 280 + s * 84
    oval(head, skin, [280 + s * 175, 300, 0], [42, 53, 28], s * -0.3)
    oval(head, ear, [280 + s * 188, 302, 18], [22, 30, 13], s * -0.1)
    oval(head, skin, [280 + s * 176, 312, 31], [15, 19, 8])
    const eye = group(head),
      pupil = group(eye)
    eyes.push(eye)
    pupils.push(pupil)
    oval(eye, ear, [x, 284, 114], [51, 47, 31])
    oval(eye, white, [x, 281, 123], [51, 48, 35])
    oval(pupil, dark, [x - s * 6, 280, 151], [35, 37, 11])
    oval(pupil, iris, [x - s * 6, 281, 155], [32, 34, 10])
    oval(pupil, black, [x - s * 6, 277, 162], [24, 27, 7])
    oval(pupil, shine, [x - s * 6 - 12, 262, 170], [9.6, 10.1, 2])
    oval(pupil, shine, [x - s * 6 + 12, 289, 169], [3.6, 3.6, 1])
    tube(
      eye,
      dark,
      [
        [x - 52, 284, 134],
        [x - 35, 247, 145],
        [x, 234, 144],
        [x + 34, 246, 145],
        [x + 51, 283, 134],
      ],
      [0.5, 3, 4, 3, 0.5],
    )
    closed.push(
      tube(
        head,
        dark,
        [
          [x - 40, 285, 153],
          [x, 272, 151],
          [x + 42, 284, 144],
        ],
        [0.5, 6, 0.5],
      ),
    )
    tube(
      head,
      curls,
      [
        [x - s * 38, 209, 141],
        [x - s * 9, 198 + (s === 1 ? -4 : 0), 131],
        [x + s * 25, 195, 114],
        [x + s * 47, 207, 99],
      ],
      [2, 10, 8, 0.7],
    )
    for (const [dx, dy] of [
      [0, 0],
      [15, 6],
      [27, -2],
      [-11, 9],
    ]) {
      const px = x + s * (dx + 12),
        py = 354 + dy
      oval(
        head,
        freckle,
        [px, py, 144 * Math.sqrt(1 - ((px - 280) / 196) ** 2 - ((py - 268) / 181) ** 2) + 3],
        [2.2, 1.9, 1.7],
      )
    }
    // Acetate rims with a slightly flattened brow and curved lower edge.
    const ring: Point[] = [
      [-76, -39],
      [-58, -52],
      [0, -56],
      [61, -51],
      [76, -37],
      [73, 9],
      [54, 49],
      [10, 65],
      [-37, 59],
      [-66, 31],
    ].map(([u, y]) => rimPoint(s, u, y))
    rims.push(tube(frames, ink, ring, thickness / 2, true, 84))
    glassParts.push(
      patch(
        frames,
        lenses,
        ring.map(([x, y]) => [x, y, 171]),
        0,
      ),
    )
    glassParts.push(
      tube(
        frames,
        gleam,
        [
          [280 + s * 109, 236, 183],
          [280 + s * 133, 238, 184],
          [280 + s * 155, 244, 182],
        ],
        [0.15, 2.3, 0.12],
      ),
    )
    glassParts.push(
      tube(
        frames,
        gleam,
        [
          [280 + s * 121, 243, 183],
          [280 + s * 132, 244, 183],
          [280 + s * 143, 248, 183],
        ],
        [0.15, 1.25, 0.12],
      ),
    )
    arms.push(
      tube(
        frames,
        ink,
        [
          [280 + s * 166, 252, 171],
          [280 + s * 179, 251, 155],
          [280 + s * 187, 258, 35],
          [280 + s * 190, 274, 9],
        ],
        8,
      ),
    )
    arms.push(oval(frames, gold, [280 + s * 171, 253, 181], [3.3, 3.3, 2.1]))
  }
  const bridge = tube(
    frames,
    ink,
    [
      [258, 263, 181],
      [265, 257, 184],
      [280, 254, 186],
      [295, 257, 184],
      [302, 263, 181],
    ],
    7,
  )
  oval(head, pigment('#d87344'), [280, 319, 143], [21, 15, 16])
  oval(head, skin, [280, 315, 147], [19, 14, 15])
  patch(
    grin,
    lip,
    [
      [228, 361, 133],
      [279, 371, 133],
      [335, 353, 133],
      [319, 390, 133],
      [285, 402, 133],
      [251, 392, 133],
    ],
    2,
  )
  patch(
    grin,
    white,
    [
      [232, 363, 137],
      [279, 372, 137],
      [331, 357, 137],
      [316, 374, 137],
      [279, 382, 137],
      [245, 376, 137],
    ],
    0.7,
  )
  patch(
    grin,
    pigment('#f47969'),
    [
      [258, 394, 137],
      [278, 387, 137],
      [308, 395, 137],
      [283, 401, 137],
    ],
    0.4,
  )

  // Tapered ringlets with overlapping locks, kept clear of his eyebrows.
  oval(head, curls, [280, 163, -27], [190, 137, 152])
  for (const sign of [-1, 1]) {
    tube(
      head,
      curls,
      [
        [280 + sign * 145, 129, 27],
        [280 + sign * 171, 171, 38],
        [280 + sign * 178, 213, 32],
        [280 + sign * 179, 251, 16],
      ],
      [34, 24, 14, 2],
    )
  }
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const w = i / 6
      tube(
        head,
        curls,
        [
          [280 + sign * (164 + w * 15), 169, 69],
          [280 + sign * (171 + w * 12), 187, 62],
          [280 + sign * (176 + w * 7), 219 + w * 31, 43],
        ],
        [3, 6.3, 0.3],
      )
    }
  }
  const locks = [
    [112, 161, 32, 29],
    [126, 123, 40, 51],
    [144, 88, 39, 50],
    [188, 71, 45, 63],
    [246, 63, 47, 72],
    [306, 59, 46, 73],
    [343, 68, 52, 66],
    [393, 92, 44, 52],
    [428, 126, 38, 43],
    [445, 167, 29, 29],
    [145, 156, 36, 75],
    [174, 120, 44, 96],
    [211, 101, 40, 130],
    [260, 91, 48, 129],
    [324, 93, 49, 120],
    [377, 112, 41, 109],
    [412, 144, 36, 79],
    [181, 134, 33, 118],
    [230, 139, 41, 146],
    [283, 127, 38, 155],
    [334, 114, 37, 150],
    [375, 134, 29, 128],
    [150, 173, 18, 88],
    [208, 154, 20, 149],
    [297, 154, 25, 171],
    [359, 140, 27, 153],
    [418, 172, 19, 83],
  ]
  locks.forEach(([x, y, r, z], i) => {
    const main = i % 6 === 1 ? tips : curls
    oval(head, main, [x, y, z], [r * 1.05, r * 0.92, r * 0.91], i * 0.76)
    for (let j = 0; j < 3; j++) {
      const start = i * 3.87 + j * 2.22
      const curl: Point[] = Array.from({ length: 9 }, (_, k) => {
        const a = start + k * (0.27 + 0.055 * Math.sin(i)),
          d = r * (1 - 0.07 * k)
        return [x + Math.cos(a) * d, y + Math.sin(a) * d, z + r * (0.29 + 0.059 * k)]
      })
      tube(head, main, curl, [0.01 * r, 0.32 * r, 0.37 * r, 0.33 * r, 0.028 * r], false, 16)
    }
  })
  function pivot(obj: T.Group, x: number, y: number, z: number) {
    obj.position.copy(pos([x, y, z]))
    for (const child of obj.children) child.position.sub(obj.position)
  }
  eyes.forEach((obj, i) => pivot(obj, 196 + i * 168, 281, 130))
  pivot(arm, wristBind.x, -wristBind.y, wristBind.z)
  pivot(frames, 280, 275, 170)
  pivot(grin, 280, 367, 134)
  pivot(head, 280, 282, 0)
  const nailRest = indexNail.position.clone()
  const neutral = frames.position.clone()
  const eyeCenters = pupils.map((obj) => obj.position.clone())
  function render(p: Pose) {
    body.position.y = p.breath - 240 * (1 - p.rise)
    const rig = solveArm(p.reach, p.lookX, p.lookY)
    head.quaternion.copy(rig.head)
    arm.position.copy(rig.wrist)
    arm.quaternion.copy(rig.rotation)
    upperSleeve.position.copy(rig.shoulder)
    upperSleeve.quaternion.setFromUnitVectors(sleeveUp, rig.elbow.clone().sub(rig.shoulder).normalize())
    forearm.position.copy(rig.elbow)
    forearm.quaternion.setFromUnitVectors(sleeveUp, rig.wrist.clone().sub(rig.elbow).normalize())
    eyes.forEach((e, i) => {
      const close = Math.max(i === 1 ? p.wink : 0, p.blink)
      e.scale.y = Math.max(0.01, 1 - close)
      e.visible = close < 0.88
      closed[i].visible = !e.visible
      pupils[i].position.copy(eyeCenters[i])
      pupils[i].position.x += p.lookX * 5
      pupils[i].position.y += p.lookY * 4
    })
    grin.scale.set(0.77 + p.smile * 0.23, 0.08 + p.smile * 0.92, 1)
    const finger = hand.mesh.morphTargetInfluences!
    // A small lead from the index, then the thumb closes the pincer.
    finger[0] = 1 - smooth((p.reach - 0.71) / 0.19)
    finger[1] = 1 - smooth((p.reach - 0.76) / 0.15)
    finger[2] = 0.65 * (1 - smooth((p.reach - 0.49) / 0.37))
    finger[3] = 0.58 * (1 - smooth((p.reach - 0.41) / 0.42))
    finger[4] = 0.49 * (1 - smooth((p.reach - 0.34) / 0.45))
    indexNail.position.copy(nailRest).addScaledVector(hand.travel, finger[0])
    indexNail.rotation.z = 0.08 + 0.16 * finger[0]
    frames.position.y = neutral.y - rig.drop
    const draw = smooth(p.frame * 1.65)
    for (const ring of rims) ring.geometry.setDrawRange(0, Math.floor(draw * 84) * 72)
    frames.visible = p.frame > 0
    bridge.visible = p.frame > 0.41
    arms.forEach((m) => (m.visible = p.frame > 0.55))
    glassParts.forEach((m) => (m.visible = p.frame > 0.63))
    lenses.opacity = 0.09 * smooth((p.frame - 0.63) / 0.37)
    gleam.opacity = (0.54 + 0.38 * p.shine) * smooth((p.frame - 0.68) / 0.32)
    renderer.render(scene, camera)
  }
  function dispose() {
    const materials = new Set<T.Material>(),
      shapes = new Set<T.BufferGeometry>()
    scene.traverse((obj) => {
      if (obj instanceof T.Mesh) {
        shapes.add(obj.geometry)
        materials.add(obj.material)
      }
    })
    for (const m of materials) m.dispose()
    for (const g of shapes) g.dispose()
    renderer.dispose()
  }
  return { render, dispose }
}
