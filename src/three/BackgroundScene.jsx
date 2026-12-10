import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, Float, Sparkles, PerformanceMonitor } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import { Flag, Cap, Badge, Sticker, TShirt } from './models'
import Rally from './Rally'

// Shared, cheap scroll + pointer state (no React re-renders).
const input = { scroll: 0, mx: 0, my: 0 }
if (typeof window !== 'undefined') {
  const upd = () => {
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight)
    input.scroll = Math.min(1, scrollY / max)
  }
  addEventListener('scroll', upd, { passive: true })
  addEventListener('resize', upd)
  addEventListener('pointermove', (e) => {
    input.mx = (e.clientX / innerWidth) * 2 - 1
    input.my = (e.clientY / innerHeight) * 2 - 1
  }, { passive: true })
}

const COLORS = ['#FF6B00', '#138808', '#FFFFFF', '#F2BF3C', '#1E40AF']

function Floaters({ count }) {
  // Deterministic layout on a loose helix around the camera path.
  const items = useMemo(() => {
    const kinds = ['cap', 'badge', 'sticker', 'flag', 'tshirt', 'badge', 'cap', 'sticker']
    return Array.from({ length: count }, (_, i) => {
      const a = i * 2.39996 // golden angle
      const r = 3.2 + (i % 3) * 1.1
      return {
        kind: kinds[i % kinds.length],
        pos: [Math.cos(a) * (r + 1.2), ((i * 1.7) % 6) - 3, -3.5 - (i % 5) * 1.6 + Math.sin(a) * 1.2],
        rot: [Math.random() * 0.6, a, Math.random() * 0.4],
        color: COLORS[i % COLORS.length],
        s: 0.32 + ((i * 7) % 5) * 0.05,
      }
    })
  }, [count])

  return items.map((it, i) => {
    const C = { cap: Cap, badge: Badge, sticker: Sticker, flag: Flag, tshirt: TShirt }[it.kind]
    const color = it.kind === 'badge' ? (i % 2 ? '#F2BF3C' : '#D1D5DB') : it.color
    return (
      <Float key={i} speed={1 + (i % 4) * 0.4} rotationIntensity={1.2} floatIntensity={1.6}>
        <C position={it.pos} rotation={it.rot} scale={it.kind === 'flag' ? it.s * 0.8 : it.s} color={color} />
      </Float>
    )
  })
}

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

function Rig({ reduced }) {
  const world = useRef()
  const hero = useRef()
  const ready = useRef(false)
  const { camera, size, scene } = useThree()
  const mobile = size.width < 768
  useFrame((state, dt) => {
    if (!ready.current) { ready.current = true; window.dispatchEvent(new Event('sa:scene-ready')) }
    const p = input.scroll
    const end = smooth(0.72, 1, p) // last part of the page: dive down to the rally
    const k = reduced ? 1 : 1 - Math.pow(0.002, dt) // frame-rate independent damping
    const tx = Math.sin(p * Math.PI * 2) * 1.2 * (1 - end) + input.mx * 0.4
    const ty = 0.2 - p * 1.5 - end * 1.2 - input.my * 0.25
    const tz = (mobile ? 9.5 : 8) - p * 1.2
    camera.position.x += (tx - camera.position.x) * k
    camera.position.y += (ty - camera.position.y) * k
    camera.position.z += (tz - camera.position.z) * k
    camera.lookAt(0, -p * 1.5 - end * 2.6, -4)
    if (scene.fog) scene.fog.far = 22 + end * 14
    if (world.current) {
      world.current.rotation.y += ((p * Math.PI * 1.2) - world.current.rotation.y) * k
      world.current.position.y = end * 4 // floaters drift up out of the way
    }
    if (hero.current) {
      const hp = Math.min(1, p * 4)
      hero.current.position.set(mobile ? 0.5 : 3.1 + hp * 3, (mobile ? 2.7 : 0.6) + hp * 7, -hp * 10)
      hero.current.visible = hp < 0.999
    }
  })
  return (
    <>
      <group ref={hero}>
        <Flag scale={mobile ? 0.5 : 1.25} rotation={[0, -0.35, 0]} color="#FF6B00" />
      </group>
      <group ref={world}>
        <Floaters count={mobile ? 8 : 16} />
      </group>
      <Rally count={mobile ? 90 : 240} position={[0, -7.2, -3]} />
    </>
  )
}

export default function BackgroundScene({ dim = '' }) {
  const [dpr, setDpr] = useState(1.5)
  const [fx, setFx] = useState(() => typeof matchMedia !== 'undefined' && matchMedia('(min-width: 900px) and (pointer: fine)').matches)
  const reduced = useMemo(() => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  const [visible, setVisible] = useState(true)
  useEffect(() => {
    const on = () => setVisible(!document.hidden)
    document.addEventListener('visibilitychange', on)
    return () => document.removeEventListener('visibilitychange', on)
  }, [])

  return (
    <div className={`bg3d ${dim ? `bg3d--${dim}` : ''}`} aria-hidden="true">
      <Canvas
        dpr={dpr}
        frameloop={reduced || !visible ? 'demand' : 'always'}
        camera={{ position: [0, 0.2, 8], fov: 45 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05 }}
      >
        <PerformanceMonitor onDecline={() => { setDpr(1); setFx(false) }} onIncline={() => setDpr(1.5)} />
        <fog attach="fog" args={['#07140b', 9, 22]} />
        <ambientLight intensity={0.35} />
        <directionalLight position={[5, 6, 4]} intensity={2.2} color="#fff2e0" />
        <pointLight position={[-6, -2, 2]} intensity={40} color="#FF6B00" distance={18} />
        <pointLight position={[6, 3, -4]} intensity={25} color="#F2BF3C" distance={16} />
        <Suspense fallback={null}>
          <Rig reduced={reduced} />
          <Sparkles count={140} scale={[16, 14, 12]} position={[0, -2, 0]} size={2.4} speed={0.35} color="#FFD36B" opacity={0.8} />
          <Environment resolution={128}>
            <Lightformer form="rect" intensity={3} position={[0, 5, -6]} scale={[10, 2, 1]} color="#ffffff" />
            <Lightformer form="ring" intensity={4} position={[-5, 1, 2]} scale={3} color="#FF6B00" />
            <Lightformer form="rect" intensity={2} position={[5, -1, 3]} scale={[4, 4, 1]} color="#F2BF3C" />
          </Environment>
        </Suspense>
        {fx && (
          <EffectComposer multisampling={0}>
            <Bloom mipmapBlur intensity={0.55} luminanceThreshold={0.82} luminanceSmoothing={0.2} />
            <Vignette offset={0.25} darkness={0.55} />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  )
}
