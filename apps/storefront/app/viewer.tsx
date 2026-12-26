import { Component, Suspense, useEffect, useRef, type ReactNode } from 'react'
import { Canvas, useLoader, useThree } from '@react-three/fiber'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { Box3, Vector3 } from 'three'
import { useShop } from './shop'
class Boundary extends Component<{ children: ReactNode; fallback: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.fallback()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}
function ObjectView({
  url,
  controller,
}: {
  url: string
  controller: React.RefObject<OrbitControls | null>
}) {
  const { scene } = useLoader(GLTFLoader, url)
  const { gl, camera, invalidate } = useThree()
  useEffect(() => {
    const controls = new OrbitControls(camera, gl.domElement)
    controller.current = controls
    const box = new Box3().setFromObject(scene)
    controls.target.copy(box.getCenter(new Vector3()))
    const scale = box.getSize(new Vector3()).length() || 1
    camera.position.copy(controls.target).add(new Vector3(0, 0, 1.6 * scale))
    camera.near = scale / 100
    camera.far = scale * 100
    camera.updateProjectionMatrix()
    controls.enablePan = false
    controls.enableZoom = false
    const refresh = () => invalidate()
    controls.addEventListener('change', refresh)
    controls.update()
    controls.saveState()
    invalidate()
    return () => {
      controller.current = null
      controls.removeEventListener('change', refresh)
      controls.dispose()
    }
  }, [gl, camera, invalidate, scene, controller])
  return <primitive object={scene} />
}
export default function Viewer({ url, fallback }: { url: string; fallback: () => void }) {
  const { tr } = useShop()
  const ref = useRef<OrbitControls | null>(null)
  return (
    <Boundary fallback={fallback}>
      <div className="model">
        <Canvas
          frameloop="demand"
          dpr={[1, 1.5]}
          fallback={<button onClick={fallback}>{tr('ارجع للصور', 'Back to images')}</button>}
          onCreated={({ gl }) =>
            gl.domElement.addEventListener('webglcontextlost', fallback, { once: true })
          }
        >
          <ambientLight intensity={2} />
          <directionalLight position={[2, 5, 4]} intensity={3} />
          <Suspense fallback={null}>
            <ObjectView url={url} controller={ref} />
          </Suspense>
        </Canvas>
      </div>
      <div className="tools">
        {[-1, 1].map((n) => (
          <button
            key={n}
            onClick={() => {
              ref.current?.rotateLeft(n * 0.4)
              ref.current?.update()
            }}
          >
            {n === 1 ? tr('يمين', 'Right') : tr('شمال', 'Left')}
          </button>
        ))}
        <button onClick={() => ref.current?.reset()}>{tr('إعادة', 'Reset')}</button>
      </div>
    </Boundary>
  )
}
