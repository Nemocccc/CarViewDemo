import { Component, Suspense, useMemo, useRef, useState, type Dispatch, type ErrorInfo, type ReactNode } from 'react'
import { Canvas, useFrame, type ThreeEvent } from '@react-three/fiber'
import { ContactShadows, Html, OrbitControls, useCursor, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import type { VehicleAction, VehicleState, WindowTarget } from '../types/vehicle'

type SceneProps = {
  state: VehicleState
  dispatch: Dispatch<VehicleAction>
  onSelect: (part: string) => void
  resetKey: number
}

type PartProps = { state: VehicleState; onSelect: (part: string) => void }

// CC BY 4.0 model by toivo, distributed through the author's public GitHub mirror.
const OPEN_SOURCE_MODEL_URL = 'https://cdn.jsdelivr.net/gh/Swastyy/gltf-car@main/scene.gltf'

function getModelPart(name: string) {
  const value = name.toLowerCase()
  if (value.includes('light') || value.includes('lamp') || value.includes('head')) return 'lights'
  if (value.includes('trunk') || value.includes('hatch') || value.includes('boot')) return 'trunk'
  if (value.includes('window') || value.includes('glass')) return 'windows'
  if (value.includes('door')) return value.includes('left') ? 'frontLeft' : 'frontRight'
  return 'windows'
}

function OpenSourceCarModel({ onSelect }: PartProps) {
  const { scene } = useGLTF(OPEN_SOURCE_MODEL_URL)
  const model = useMemo(() => {
    const clone = scene.clone(true)
    const bounds = new THREE.Box3().setFromObject(clone)
    const size = bounds.getSize(new THREE.Vector3())
    const center = bounds.getCenter(new THREE.Vector3())
    const horizontalSize = Math.max(size.x, size.z) || 1
    const scale = 3.9 / horizontalSize

    clone.scale.setScalar(scale)
    clone.position.set(-center.x * scale, -bounds.min.y * scale + 0.08, -center.z * scale)
    clone.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return
      object.castShadow = true
      object.receiveShadow = true
    })
    return clone
  }, [scene])


  return <primitive object={model} onClick={(event: ThreeEvent<MouseEvent>) => { event.stopPropagation(); onSelect(getModelPart(event.object.name)) }} />
}

class ModelErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { hasError: boolean }> {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.warn('开源车模加载失败，已切换到程序化车模。', error, info)
  }

  render() {
    return this.state.hasError ? this.props.fallback : this.props.children
  }
}


function Window({ target, position, state, onSelect }: { target: WindowTarget; position: [number, number, number]; state: VehicleState; onSelect: (part: string) => void }) {
  const ref = useRef<THREE.Group>(null)
  const value = state.windows[target]
  useFrame(() => {
    if (ref.current) ref.current.position.y = THREE.MathUtils.lerp(ref.current.position.y, -value * 0.23, 0.12)
  })
  return (
    <group ref={ref} position={position} onClick={(event) => { event.stopPropagation(); onSelect(target) }}>
      <mesh castShadow>
        <boxGeometry args={[0.82, 0.04, 0.48]} />
        <meshPhysicalMaterial color="#152b42" metalness={0.25} roughness={0.08} transmission={0.18} transparent opacity={0.82} />
      </mesh>
      <mesh position={[0, 0.025, 0]}>
        <boxGeometry args={[0.72, 0.012, 0.38]} />
        <meshStandardMaterial color="#a9efff" emissive="#36cfff" emissiveIntensity={value > 0 ? 0.15 : 0.04} transparent opacity={0.25} />
      </mesh>
    </group>
  )
}

function Door({ target, position, side, state, onSelect }: { target: 'frontLeft' | 'frontRight'; position: [number, number, number]; side: 1 | -1; state: VehicleState; onSelect: (part: string) => void }) {
  const ref = useRef<THREE.Group>(null)
  const open = state.doors[target]
  useFrame(() => {
    if (ref.current) ref.current.rotation.y = THREE.MathUtils.lerp(ref.current.rotation.y, (open ? -0.62 : 0) * side, 0.1)
  })
  return (
    <group ref={ref} position={position} onClick={(event) => { event.stopPropagation(); onSelect(target) }}>
      <mesh position={[-side * 0.38, 0, 0]} castShadow>
        <boxGeometry args={[0.78, 0.82, 0.055]} />
        <meshStandardMaterial color="#15263c" metalness={0.78} roughness={0.2} />
      </mesh>
      <mesh position={[-side * 0.38, 0.23, 0.04]}>
        <boxGeometry args={[0.58, 0.035, 0.02]} />
        <meshStandardMaterial color="#70e6ff" emissive="#70e6ff" emissiveIntensity={0.8} />
      </mesh>
    </group>
  )
}

function RearHatch({ state, onSelect }: PartProps) {
  const ref = useRef<THREE.Group>(null)
  useFrame(() => {
    if (ref.current) ref.current.rotation.x = THREE.MathUtils.lerp(ref.current.rotation.x, state.trunk ? -0.75 : 0, 0.08)
  })
  return (
    <group ref={ref} position={[0, 0.75, -1.55]} onClick={(event) => { event.stopPropagation(); onSelect('trunk') }}>
      <mesh position={[0, 0.18, 0.03]} castShadow>
        <boxGeometry args={[1.55, 0.62, 0.07]} />
        <meshStandardMaterial color="#1b3651" metalness={0.8} roughness={0.16} />
      </mesh>
      <mesh position={[0, 0.25, 0.08]}>
        <boxGeometry args={[1.1, 0.035, 0.025]} />
        <meshStandardMaterial color="#6ee7ff" emissive="#6ee7ff" emissiveIntensity={0.7} />
      </mesh>
    </group>
  )
}

function LightStrip({ state, onSelect }: PartProps) {
  const ref = useRef<THREE.MeshStandardMaterial>(null)
  useFrame(({ clock }) => {
    if (!ref.current) return
    const blink = state.lights.hazard ? (Math.sin(clock.getElapsedTime() * 7) > 0 ? 4 : 0.15) : state.lights.lowBeam ? 2.4 : 0.18
    ref.current.emissiveIntensity = THREE.MathUtils.lerp(ref.current.emissiveIntensity, blink, 0.2)
  })
  return (
    <group onClick={(event) => { event.stopPropagation(); onSelect('lights') }}>
      <mesh position={[-0.68, 0.54, 1.72]} rotation={[0, 0.08, 0]}>
        <boxGeometry args={[0.48, 0.08, 0.04]} />
        <meshStandardMaterial ref={ref} color="#cffaff" emissive="#47dfff" emissiveIntensity={2.4} toneMapped={false} />
      </mesh>
      <mesh position={[0.68, 0.54, 1.72]} rotation={[0, -0.08, 0]}>
        <boxGeometry args={[0.48, 0.08, 0.04]} />
        <meshStandardMaterial color="#cffaff" emissive="#47dfff" emissiveIntensity={state.lights.lowBeam ? 2.4 : 0.18} toneMapped={false} />
      </mesh>
    </group>
  )
}

function Wheel({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} rotation={[Math.PI / 2, 0, 0]}>
      <mesh castShadow>
        <torusGeometry args={[0.34, 0.13, 16, 32]} />
        <meshStandardMaterial color="#080d14" roughness={0.8} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0, 0.02]}>
        <cylinderGeometry args={[0.21, 0.21, 0.14, 24]} />
        <meshStandardMaterial color="#9db7cc" metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0, 0.1]}>
        <cylinderGeometry args={[0.07, 0.07, 0.16, 16]} />
        <meshStandardMaterial color="#132338" metalness={0.7} roughness={0.25} />
      </mesh>
    </group>
  )
}

function CarModel({ state, onSelect }: PartProps) {
  return (
    <group rotation={[0, -0.24, 0]} position={[0, 0.18, 0]}>
      <mesh castShadow receiveShadow position={[0, 0.5, 0]}>
        <boxGeometry args={[3.18, 0.72, 4.2]} />
        <meshStandardMaterial color="#183653" metalness={0.88} roughness={0.2} />
      </mesh>
      <mesh castShadow position={[0, 0.91, -0.22]} scale={[1, 0.72, 0.73]}>
        <sphereGeometry args={[1.47, 32, 18]} />
        <meshStandardMaterial color="#1f4d70" metalness={0.82} roughness={0.16} />
      </mesh>
      <mesh position={[0, 0.98, 0.16]} scale={[1, 0.68, 0.72]}>
        <boxGeometry args={[2.35, 0.7, 1.62]} />
        <meshStandardMaterial color="#0b1b2e" metalness={0.45} roughness={0.1} transparent opacity={0.88} />
      </mesh>
      <mesh position={[0, 0.59, 1.67]}>
        <boxGeometry args={[2.46, 0.035, 0.08]} />
        <meshStandardMaterial color="#64e5ff" emissive="#64e5ff" emissiveIntensity={1.2} />
      </mesh>
      <mesh position={[0, 0.36, -1.77]}>
        <boxGeometry args={[2.28, 0.05, 0.06]} />
        <meshStandardMaterial color="#ff375f" emissive="#ff174d" emissiveIntensity={state.lights.hazard ? 3 : 0.7} />
      </mesh>

      <Window target="frontLeft" position={[-1.09, 0.92, 0.46]} state={state} onSelect={onSelect} />
      <Window target="frontRight" position={[1.09, 0.92, 0.46]} state={state} onSelect={onSelect} />
      <Window target="rearLeft" position={[-1.09, 0.92, -0.64]} state={state} onSelect={onSelect} />
      <Window target="rearRight" position={[1.09, 0.92, -0.64]} state={state} onSelect={onSelect} />
      <Door target="frontLeft" position={[-1.57, 0.58, 0.46]} side={1} state={state} onSelect={onSelect} />
      <Door target="frontRight" position={[1.57, 0.58, 0.46]} side={-1} state={state} onSelect={onSelect} />
      <RearHatch state={state} onSelect={onSelect} />
      <LightStrip state={state} onSelect={onSelect} />
      <Wheel position={[-1.52, 0.35, 1.18]} />
      <Wheel position={[1.52, 0.35, 1.18]} />
      <Wheel position={[-1.52, 0.35, -1.18]} />
      <Wheel position={[1.52, 0.35, -1.18]} />
    </group>
  )
}

function Hotspot({ label, hint, position, active, onClick }: { label: string; hint: string; position: [number, number, number]; active?: boolean; onClick: () => void }) {
  const [hovered, setHovered] = useState(false)
  useCursor(hovered)
  return (
    <Html position={position} center distanceFactor={5.5} zIndexRange={[10, 0]}>
      <button className={`hotspot ${active ? 'is-active' : ''} ${hovered ? 'is-hovered' : ''}`} onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)} onClick={onClick}>
        <span className="hotspot-dot" />
        <span><strong>{label}</strong><small>{hint}</small></span>
      </button>
    </Html>
  )
}

function SceneContents({ state, onSelect }: { state: VehicleState; onSelect: (part: string) => void }) {
  return (
    <>
      <ambientLight intensity={1.25} color="#b8d7ff" />
      <directionalLight position={[4, 6, 5]} intensity={3.2} color="#c9f3ff" castShadow shadow-mapSize={[1024, 1024]} />
      <directionalLight position={[-5, 2, -3]} intensity={1.8} color="#3856ff" />
      <pointLight position={[0, 1.5, 2]} intensity={12} distance={6} color="#55dfff" />
      <ModelErrorBoundary fallback={<CarModel state={state} onSelect={onSelect} />}>
        <OpenSourceCarModel state={state} onSelect={onSelect} />
      </ModelErrorBoundary>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} receiveShadow>
        <circleGeometry args={[5.5, 64]} />
        <meshStandardMaterial color="#071522" metalness={0.6} roughness={0.42} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
        <ringGeometry args={[2.35, 2.42, 64]} />
        <meshBasicMaterial color="#31c9f4" transparent opacity={0.5} />
      </mesh>
      <ContactShadows position={[0, 0, 0]} opacity={0.6} scale={5.8} blur={2.5} far={3} color="#020710" />
      <Hotspot label="车窗" hint="点按查看控制" position={[-2.02, 1.16, 0.5]} active={Object.values(state.windows).some(Boolean)} onClick={() => onSelect('windows')} />
      <Hotspot label="灯光" hint={state.lights.lowBeam ? '近光灯已开' : '灯光已关'} position={[1.94, 0.72, 1.6]} active={state.lights.lowBeam || state.lights.hazard} onClick={() => onSelect('lights')} />
      <Hotspot label="后备箱" hint={state.trunk ? '已打开' : '已关闭'} position={[1.9, 1.22, -1.45]} active={state.trunk} onClick={() => onSelect('trunk')} />
    </>
  )
}

export default function VehicleScene({ state, dispatch, onSelect, resetKey }: SceneProps) {
  void dispatch
  return (
    <div className="vehicle-canvas">
      <Canvas key={resetKey} shadows dpr={[1, 1.75]} camera={{ position: [4.7, 2.45, 5.9], fov: 35 }} gl={{ antialias: true }}>
        <color attach="background" args={["#07111e"]} />
        <fog attach="fog" args={["#07111e", 8, 15]} />
        <Suspense fallback={null}>
          <SceneContents state={state} onSelect={onSelect} />
        </Suspense>
        <OrbitControls makeDefault enablePan={false} minDistance={3.6} maxDistance={8.5} minPolarAngle={0.55} maxPolarAngle={1.42} target={[0, 0.78, 0]} />
      </Canvas>
      <div className="scene-legend"><span className="legend-dot" />拖动旋转 <span className="legend-separator" />滚轮缩放 <span className="legend-separator" />点按热点控车</div>
      <div className="scene-badge"><span className="pulse-dot" />实时 3D 仿真</div>
      <a className="model-credit" href="https://github.com/Swastyy/gltf-car" target="_blank" rel="noreferrer">开源车模 · CC BY 4.0</a>
    </div>
  )
}
