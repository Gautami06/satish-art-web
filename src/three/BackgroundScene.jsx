import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, Float, Sparkles, PerformanceMonitor, useTexture } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import { Cap, Badge, TShirt, Saree, Muffler } from './models'
import Logo3D from './Logo3D'
import { asset } from '../lib/asset'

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

// Premium palette for the floating products: onyx · ivory · maroon · navy · gold
const PALETTE = {
  cap: ['#F4EEE2', '#7A1F30', '#22355E', '#C9A24A'],
  tshirt: ['#F4EEE2', '#EDE4D3'],
  saree: ['#7A1F30', '#22355E', '#F4EEE2'],
  muffler: ['#F4EEE2', '#7A1F30', '#22355E'],
  badge: ['#D9B866', '#C0C0C4'],
}

function Floaters({ count }) {
  // The real Satish Art logo is printed on every floating product.
  const logoTex = useTexture(asset('/img/logo-1024.webp'))
  const brand = useMemo(() => ({ key: 'brand', logo: logoTex.image, text: 'SATISH ART', textColor: '#D9B866' }), [logoTex])
  const items = useMemo(() => {
    const kinds = ['cap', 'badge', 'saree', 'muffler', 'tshirt', 'badge', 'cap', 'muffler', 'saree', 'badge', 'tshirt', 'cap']
    return Array.from({ length: count }, (_, i) => {
      const kind = kinds[i % kinds.length]
      const a = i * 2.39996 // golden angle
      const r = 3.2 + (i % 3) * 1.1
      const pal = PALETTE[kind]
      return {
        kind,
        pos: [Math.cos(a) * (r + 1.2), ((i * 1.7) % 6) - 3, -3.5 - (i % 5) * 1.6 + Math.sin(a) * 1.2],
        rot: [((i * 37) % 10) / 20, a, ((i * 53) % 10) / 25],
        color: pal[i % pal.length],
        s: (kind === 'saree' || kind === 'muffler' ? 0.42 : kind === 'badge' ? 0.4 : 0.5) + ((i * 7) % 5) * 0.04,
      }
    })
  }, [count])

  return items.map((it, i) => {
    const C = { cap: Cap, badge: Badge, saree: Saree, muffler: Muffler, tshirt: TShirt }[it.kind]
    return (
      <Float key={i} speed={0.8 + (i % 4) * 0.3} rotationIntensity={0.9} floatIntensity={1.4}>
        <C position={it.pos} rotation={it.rot} scale={it.s} color={it.color} design={brand} />
      </Float>
    )
  })
}

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

function Rig({ reduced, showLogo }) {
  const world = useRef()
  const hero = useRef()
  const ready = useRef(false)
  const { camera, size } = useThree()
  const mobile = size.width < 768
  useFrame((state, dt) => {
    if (!ready.current) { ready.current = true; window.dispatchEvent(new Event('sa:scene-ready')) }
    const p = input.scroll
    const k = reduced ? 1 : 1 - Math.pow(0.002, dt) // frame-rate independent damping
    const tx = Math.sin(p * Math.PI * 2) * 1.2 + input.mx * 0.4
    const ty = 0.2 - p * 1.5 - input.my * 0.25
    const tz = (mobile ? 9.5 : 8) - p * 1.2
    camera.position.x += (tx - camera.position.x) * k
    camera.position.y += (ty - camera.position.y) * k
    camera.position.z += (tz - camera.position.z) * k
    camera.lookAt(0, -p * 1.5, -4)
    if (world.current) world.current.rotation.y += ((p * Math.PI * 1.2) - world.current.rotation.y) * k
    if (hero.current) {
      // the 3D logo drifts back and up as you leave the top of the page
      const hp = Math.min(1, p * 4)
      hero.current.position.set(mobile ? 0 : 3.2 + hp * 3, (mobile ? 2.05 : 0.1) + hp * 7, -hp * 10)
      hero.current.visible = showLogo && hp < 0.999
    }
  })
  return (
    <>
      <group ref={hero}>
        <Logo3D mouse={input} scale={mobile ? 0.44 : 0.78} />
      </group>
      <group ref={world}>
        <Floaters count={mobile ? 8 : 14} />
      </group>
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
        <fog attach="fog" args={['#0b0c0f', 9, 22]} />
        <ambientLight intensity={0.55} />
        <directionalLight position={[5, 6, 4]} intensity={2.2} color="#fff2e0" />
        <pointLight position={[-6, -2, 2]} intensity={30} color="#E8C27A" distance={18} />
        <pointLight position={[6, 3, -4]} intensity={22} color="#FFF1D6" distance={16} />
        <Suspense fallback={null}>
          <Rig reduced={reduced} showLogo={dim !== 'strong'} />
          <Sparkles count={90} scale={[16, 12, 10]} position={[0, -1, 0]} size={2} speed={0.25} color="#E9CF85" opacity={0.6} />
          <Environment resolution={128}>
            <Lightformer form="rect" intensity={3} position={[0, 5, -6]} scale={[10, 2, 1]} color="#ffffff" />
            <Lightformer form="ring" intensity={4} position={[-5, 1, 2]} scale={3} color="#E8C27A" />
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
