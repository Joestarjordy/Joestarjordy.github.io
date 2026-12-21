import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { AdaptiveDpr, Float, MeshDistortMaterial } from '@react-three/drei'
import * as THREE from 'three'

type Theme = 'dark' | 'light'
type Props = { scroll: React.MutableRefObject<number>; theme: Theme }

// Foreground accent stars with gentle float + twinkle across the full scroll height.
function Particles({ count = 750, isLight }: { count?: number; isLight: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null!)
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const data = useRef(
    Array.from({ length: count }, () => ({
      pos: new THREE.Vector3(
        (Math.random() - 0.5) * 46,
        Math.random() * 66 - 52, // spans from Hero (0) past Contact (-42)
        Math.random() * 24 - 20,
      ),
      s: Math.random() * 0.055 + 0.016,
      speed: Math.random() * 0.45 + 0.12,
      twinkle: Math.random() * 2.2 + 0.8,
    })),
  )

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const arr = data.current
    const mesh = ref.current
    for (let i = 0; i < arr.length; i++) {
      const p = arr[i]
      dummy.position.set(p.pos.x, p.pos.y + Math.sin(t * p.speed + i) * 0.35, p.pos.z)
      dummy.scale.setScalar(p.s * (0.82 + Math.sin(t * p.twinkle + i) * 0.22))
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} frustumCulled={false}>
      <octahedronGeometry args={[1, 0]} />
      <meshBasicMaterial color={isLight ? '#4d7c0f' : '#c6ff3d'} transparent opacity={isLight ? 0.62 : 0.78} />
    </instancedMesh>
  )
}

// Deeper multi-toned starfield: static instance matrices + GPU-cheap drift for 60-144fps.
function Starfield({ count = 1100, isLight }: { count?: number; isLight: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null!)
  const stars = useMemo(
    () =>
      Array.from({ length: count }, () => ({
        x: (Math.random() - 0.5) * 56,
        y: Math.random() * 72 - 54,
        z: Math.random() * 26 - 26,
        s: Math.random() * 0.045 + 0.014,
        rot: Math.random() * Math.PI,
        tone: Math.floor(Math.random() * 4),
      })),
    [count],
  )

  useEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const dummy = new THREE.Object3D()
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i]
      dummy.position.set(s.x, s.y, s.z)
      dummy.rotation.set(s.rot, s.rot * 0.7, 0)
      dummy.scale.setScalar(s.s)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  }, [stars])

  useEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const palette = isLight
      ? ['#334155', '#0284c7', '#4d7c0f', '#be123c']
      : ['#ecece4', '#5ee7ff', '#c6ff3d', '#ff6b9d']
    const color = new THREE.Color()
    for (let i = 0; i < stars.length; i++) {
      color.set(palette[stars[i].tone])
      mesh.setColorAt(i, color)
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [stars, isLight])

  useFrame(({ clock }) => {
    if (!ref.current) return
    const t = clock.elapsedTime
    ref.current.rotation.y = Math.sin(t * 0.04) * 0.06
    ref.current.position.y = Math.sin(t * 0.12) * 0.25
  })

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} frustumCulled={false}>
      <octahedronGeometry args={[1, 0]} />
      <meshBasicMaterial transparent opacity={isLight ? 0.55 : 0.85} toneMapped={false} />
    </instancedMesh>
  )
}

function Hero({ isLight }: { isLight: boolean }) {
  const core = useRef<THREE.Mesh>(null!)
  const shell = useRef<THREE.Mesh>(null!)
  const { size } = useThree()
  const compact = size.width < 768
  useFrame(({ clock, pointer }, dt) => {
    const safeDt = Math.min(dt, 0.1)
    const t = clock.elapsedTime
    const targetX = t * 0.15 + pointer.y * 0.4
    const targetY = t * 0.2 + pointer.x * 0.6
    core.current.rotation.x = THREE.MathUtils.damp(core.current.rotation.x, targetX, 6, safeDt)
    core.current.rotation.y = THREE.MathUtils.damp(core.current.rotation.y, targetY, 6, safeDt)
    shell.current.rotation.x -= safeDt * 0.1
    shell.current.rotation.y += safeDt * 0.15
  })
  return (
    <group position={compact ? [0.4, 0.3, -1.6] : [2.2, 0, 0]} scale={compact ? 0.78 : 1}>
      <mesh ref={core}>
        <icosahedronGeometry args={[1.6, 10]} />
        <MeshDistortMaterial
          color={isLight ? '#dde3ec' : '#12161f'}
          emissive={isLight ? '#1e293b' : '#070a0e'}
          emissiveIntensity={isLight ? 0.08 : 1}
          metalness={isLight ? 0.5 : 0.85}
          roughness={isLight ? 0.22 : 0.2}
          distort={0.35}
          speed={1.8}
        />
      </mesh>
      <mesh ref={shell}>
        <icosahedronGeometry args={[2.3, 1]} />
        <meshBasicMaterial color={isLight ? '#4d7c0f' : '#c6ff3d'} wireframe transparent opacity={isLight ? 0.45 : 0.35} />
      </mesh>
    </group>
  )
}

function Satellites({ isLight }: { isLight: boolean }) {
  const { size } = useThree()
  const compact = size.width < 768
  const scale = compact ? 0.68 : 1
  return (
    <>
      <Float speed={2} rotationIntensity={1.5} floatIntensity={2}>
        <mesh position={compact ? [-1.5, -11, -2.5] : [-4, -11, -2]} scale={scale}>
          <torusKnotGeometry args={[1, 0.3, 80, 14]} />
          <meshStandardMaterial color={isLight ? '#0284c7' : '#5ee7ff'} metalness={isLight ? 0.45 : 0.75} roughness={0.25} />
        </mesh>
      </Float>
      <Float speed={1.5} rotationIntensity={2} floatIntensity={2}>
        <mesh position={compact ? [1.6, -24, -3] : [4.5, -24, -3]} scale={scale}>
          <boxGeometry args={[2, 2, 2]} />
          <meshStandardMaterial color={isLight ? '#e11d48' : '#ff6b9d'} metalness={isLight ? 0.4 : 0.7} roughness={0.3} />
        </mesh>
      </Float>
      <Float speed={2.5} rotationIntensity={1} floatIntensity={3}>
        <mesh position={compact ? [-1.5, -38, -2.5] : [-4, -38, -2]} scale={scale}>
          <torusGeometry args={[1.4, 0.45, 18, 40]} />
          <meshStandardMaterial color={isLight ? '#65a30d' : '#c6ff3d'} metalness={isLight ? 0.45 : 0.75} roughness={0.25} />
        </mesh>
      </Float>
    </>
  )
}

// Camera travels down the world as the page scrolls.
function Rig({ scroll }: { scroll: React.MutableRefObject<number> }) {
  useFrame(({ camera, pointer }, dt) => {
    const safeDt = Math.min(dt, 0.1)
    const targetY = -scroll.current * 42
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetY, 5, safeDt)
    camera.position.x = THREE.MathUtils.damp(camera.position.x, pointer.x * 0.6, 4, safeDt)
    camera.lookAt(0, camera.position.y, 0)
  })
  return null
}

export default function Scene({ scroll, theme }: Props) {
  const isLight = theme === 'light'
  const bg = isLight ? '#f4f5f0' : '#07080a'

  return (
    <div className="pointer-events-none fixed inset-0 z-0 h-dvh w-full">
      <Canvas
        dpr={[1, 1.25]}
        camera={{ position: [0, 0, 9], fov: 50 }}
        gl={{ antialias: true, powerPreference: 'high-performance', alpha: false, stencil: false }}
        eventSource={document.documentElement}
        eventPrefix="client"
      >
        <color attach="background" args={[bg]} />
        <AdaptiveDpr pixelated={false} />
        <fog attach="fog" args={[bg, 12, 38]} />
        <hemisphereLight args={isLight ? ['#ffffff', '#cfd6c7', 1.8] : ['#5ee7ff', '#07080a', 1.2]} />
        <directionalLight position={[5, 6, 5]} intensity={isLight ? 2.2 : 2.6} color="#ffffff" />
        <directionalLight position={[-6, -4, -3]} intensity={isLight ? 1.0 : 1.1} color={isLight ? '#4d7c0f' : '#c6ff3d'} />
        <pointLight position={[-6, 0, 4]} intensity={isLight ? 22 : 35} color={isLight ? '#0284c7' : '#5ee7ff'} />
        <Hero isLight={isLight} />
        <Satellites isLight={isLight} />
        <Particles isLight={isLight} />
        <Starfield isLight={isLight} />
        <Rig scroll={scroll} />
      </Canvas>
    </div>
  )
}
