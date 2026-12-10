import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { asset } from '../lib/asset'
import {
  flagTexture, luxeFlagTexture, sareeTexture, mufflerTexture, bannerTexture, stickerTexture, printTexture, badgeTexture,
} from './textures'

/* ───────────── Cloth: a plane whose vertices wave in the wind ─────────────
   pin = 'left' (flag), 'top' (saree / banner / muffler) */
export function Cloth({ width = 3, height = 2, seg = [48, 32], map, color = '#fff', pin = 'left', amp = 0.18, speed = 2.2, freq = 2.4, ...props }) {
  const geo = useMemo(() => new THREE.PlaneGeometry(width, height, seg[0], seg[1]), [width, height, seg])
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array), [geo])
  const mesh = useRef()
  const phase = useMemo(() => Math.random() * 10, [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * speed + phase
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3], y = base[i * 3 + 1]
      let w
      if (pin === 'left') {
        const u = (x + width / 2) / width // 0 at pole → 1 at free edge
        w = (Math.sin(u * freq * Math.PI - t) * 0.8 + Math.sin(u * 5.1 - t * 1.7 + y * 1.3) * 0.25) * amp * u
        pos.setZ(i, w)
        pos.setY(i, y - u * u * 0.06 * height)
      } else {
        const v = (height / 2 - y) / height // 0 at top → 1 at bottom
        w = (Math.sin(v * freq * Math.PI - t + x * 0.8) * 0.7 + Math.sin(x * 2.3 + t * 0.9) * 0.3) * amp * v
        pos.setZ(i, w)
      }
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
  })
  return (
    <mesh ref={mesh} geometry={geo} castShadow {...props}>
      <meshStandardMaterial map={map} color={map ? '#ffffff' : color} side={THREE.DoubleSide} roughness={0.85} />
    </mesh>
  )
}

/** color may also be a premium variant: 'ivory' | 'onyx' | 'champagne' (used by the site's 3D scene). */
export function Flag({ color = '#FF6B00', design, scale = 1, ...props }) {
  const luxe = ['ivory', 'onyx', 'champagne'].includes(color)
  const map = useMemo(() => (luxe ? luxeFlagTexture(color) : flagTexture(color, design)), [color, design, luxe])
  return (
    <group scale={scale} {...props}>
      <mesh position={[-1.55, -0.55, 0]} castShadow>
        <cylinderGeometry args={[0.035, 0.045, 3.4, 16]} />
        <meshStandardMaterial color={luxe ? '#C9A24A' : '#d9d9d9'} metalness={0.95} roughness={0.22} />
      </mesh>
      <mesh position={[-1.55, 1.2, 0]}>
        <sphereGeometry args={[0.08, 16, 16]} />
        <meshStandardMaterial color="#F2BF3C" metalness={1} roughness={0.2} />
      </mesh>
      <Cloth width={3} height={1.9} map={map} pin="left" position={[0, 0.2, 0]} />
    </group>
  )
}

export function Saree({ color = '#FF6B00', design, scale = 1, ...props }) {
  const map = useMemo(() => sareeTexture(color, design), [color, design])
  return (
    <group scale={scale} {...props}>
      <mesh position={[0, 1.55, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.04, 0.04, 1.9, 12]} />
        <meshStandardMaterial color="#8B5A2B" roughness={0.6} />
      </mesh>
      <Cloth width={1.6} height={3} map={map} pin="top" amp={0.12} speed={1.4} freq={1.6} />
    </group>
  )
}

export function Muffler({ color = '#FF6B00', design, scale = 1, ...props }) {
  const map = useMemo(() => mufflerTexture(color, design), [color, design])
  return (
    <group scale={scale} {...props}>
      <Cloth width={0.6} height={3.2} map={map} pin="top" amp={0.22} speed={1.8} freq={1.2} rotation={[0, 0, 0.12]} />
    </group>
  )
}

export function Banner({ color = '#FF6B00', design, scale = 1, ...props }) {
  const map = useMemo(() => bannerTexture(color, design), [color, design])
  return (
    <group scale={scale} {...props}>
      {[-1.7, 1.7].map((x) => (
        <mesh key={x} position={[x, -0.2, -0.05]}>
          <boxGeometry args={[0.07, 2.4, 0.07]} />
          <meshStandardMaterial color="#9ca3af" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
      <Cloth width={3.3} height={1.65} map={map} pin="top" amp={0.07} speed={1.2} freq={1} position={[0, 0.2, 0]} />
    </group>
  )
}

export function Cap({ color = '#FF6B00', design, scale = 1, ...props }) {
  const print = useMemo(() => printTexture(color, design), [color, design])
  const brim = useMemo(() => {
    const s = new THREE.Shape()
    s.absellipse(0, 0, 0.95, 0.75, 0, Math.PI, false)
    s.lineTo(-0.95, 0)
    return new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 32 })
  }, [])
  const mat = <meshStandardMaterial color={color} roughness={0.75} />
  return (
    <group scale={scale} {...props}>
      <mesh castShadow scale={[1, 0.82, 1.05]}>
        <sphereGeometry args={[1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
        {mat}
      </mesh>
      {/* panel seams */}
      {[0, 1, 2].map((i) => (
        <mesh key={i} rotation={[0, (i * Math.PI) / 3, 0]} scale={[1.003, 0.823, 1.053]}>
          <torusGeometry args={[1, 0.008, 6, 64, Math.PI]} />
          <meshStandardMaterial color={new THREE.Color(color).multiplyScalar(0.7)} />
        </mesh>
      ))}
      <mesh position={[0, 0.82, 0]}>
        <sphereGeometry args={[0.07, 16, 16]} />
        {mat}
      </mesh>
      <mesh geometry={brim} rotation={[Math.PI / 2 - 0.12, 0, 0]} position={[0, 0.02, 0.35]} castShadow>
        {mat}
      </mesh>
      {/* front print: a patch of the same dome, slightly larger */}
      <mesh scale={[1.012, 0.832, 1.062]}>
        <sphereGeometry args={[1, 24, 12, Math.PI / 2 - 0.6, 1.2, 0.5, 0.8]} />
        <meshStandardMaterial map={print} transparent side={THREE.FrontSide} roughness={0.7} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
    </group>
  )
}

export function Badge({ color = '#F2BF3C', design, scale = 1, ...props }) {
  const logo = useTexture(asset('/img/logo.webp'))
  logo.colorSpace = THREE.SRGBColorSpace
  const custom = useMemo(() => (design && (design.logo || design.photo || design.text) ? badgeTexture(design) : null), [design])
  return (
    <group scale={scale} {...props}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[1, 1, 0.14, 64]} />
        <meshStandardMaterial attach="material-0" color={color} metalness={1} roughness={0.22} />
        <meshStandardMaterial attach="material-1" color={color} metalness={1} roughness={0.22} />
        <meshStandardMaterial attach="material-2" color={color} metalness={1} roughness={0.22} />
      </mesh>
      <mesh position={[0, 0, 0.075]}>
        <circleGeometry args={[0.86, 64]} />
        <meshStandardMaterial map={custom || logo} roughness={0.25} metalness={0.1} />
      </mesh>
      <mesh position={[0, 0, 0.074]}>
        <ringGeometry args={[0.86, 0.92, 64]} />
        <meshStandardMaterial color="#FF6B00" roughness={0.3} />
      </mesh>
    </group>
  )
}

function roundedRect(w, h, r) {
  const s = new THREE.Shape()
  const x = -w / 2, y = -h / 2
  s.moveTo(x + r, y)
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r)
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r)
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y)
  return s
}
function normalizeUV(geo, w, h) {
  const uv = geo.attributes.uv, p = geo.attributes.position
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5)
  uv.needsUpdate = true
  return geo
}

export function Sticker({ color = '#FF6B00', design, scale = 1, ...props }) {
  const map = useMemo(() => stickerTexture(color, design), [color, design])
  const geo = useMemo(() => normalizeUV(new THREE.ShapeGeometry(roundedRect(1.6, 1.6, 0.25), 12), 1.6, 1.6), [])
  const back = useMemo(() => new THREE.ShapeGeometry(roundedRect(1.66, 1.66, 0.28), 12), [])
  return (
    <group scale={scale} {...props}>
      <mesh geometry={geo} position={[0, 0, 0.006]}>
        <meshPhysicalMaterial map={map} roughness={0.15} clearcoat={1} clearcoatRoughness={0.1} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={back}>
        <meshStandardMaterial color="#ffffff" side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}

export function TShirt({ color = '#FFFFFF', design, scale = 1, ...props }) {
  const print = useMemo(() => printTexture(color, design), [color, design])
  const geo = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-0.32, 1.05)                       // neck left
    s.quadraticCurveTo(0, 0.82, 0.32, 1.05)     // neckline
    s.lineTo(0.78, 0.95)                        // shoulder
    s.lineTo(1.35, 0.45)                        // sleeve top
    s.lineTo(1.08, 0.12)                        // sleeve end
    s.lineTo(0.78, 0.38)                        // armpit
    s.lineTo(0.8, -1.05)                        // hem right
    s.quadraticCurveTo(0, -1.12, -0.8, -1.05)   // hem
    s.lineTo(-0.78, 0.38)
    s.lineTo(-1.08, 0.12)
    s.lineTo(-1.35, 0.45)
    s.lineTo(-0.78, 0.95)
    s.lineTo(-0.32, 1.05)
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.08, bevelSegments: 6, curveSegments: 24 })
    g.translate(0, 0, -0.11)
    return g
  }, [])
  return (
    <group scale={scale} {...props}>
      <mesh geometry={geo} castShadow>
        <meshStandardMaterial color={color} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.15, 0.2]}>
        <planeGeometry args={[0.95, 0.95]} />
        <meshStandardMaterial map={print} transparent roughness={0.8} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
    </group>
  )
}

const MODELS = { cap: Cap, flag: Flag, saree: Saree, muffler: Muffler, banner: Banner, sticker: Sticker, badge: Badge, tshirt: TShirt }

/** Renders the 3D model for a product type ("cap", "flag", …). */
export function ProductModel({ model, color, design, ...props }) {
  const C = MODELS[model] || Cap
  return <C color={color} design={design} {...props} />
}
