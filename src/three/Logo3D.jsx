import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useTexture, RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { asset } from '../lib/asset'

// The real Satish Art logo, built in 3D: the fanned CMYK print cards with the "S" swoosh,
// standing on a glossy plaque that carries the "SATISH ART · DESIGNER & PRINTER" wordmark.
const CARD_H = 2.2
const CARD_W = CARD_H * (242 / 518) // matches the logo's card proportions
const CARDS = [
  { color: '#111111', rot: 0.34, z: -0.18 },
  { color: '#FFE600', rot: 0.24, z: -0.12 },
  { color: '#E6007E', rot: 0.13, z: -0.06 },
]

function cardGeometry() {
  const r = 0.05, w = CARD_W, h = CARD_H
  const s = new THREE.Shape()
  s.moveTo(r, 0); s.lineTo(w - r, 0); s.quadraticCurveTo(w, 0, w, r)
  s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h)
  s.lineTo(r, h); s.quadraticCurveTo(0, h, 0, h - r)
  s.lineTo(0, r); s.quadraticCurveTo(0, 0, r, 0)
  // pivot at the bottom-right corner, like the logo's fan
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 6 })
  g.translate(-w, 0, 0)
  return g
}

export default function Logo3D({ mouse, ...props }) {
  const [cardTex, textTex] = useTexture([asset('/img/logo-card.webp'), asset('/img/logo-text.webp')])
  cardTex.colorSpace = THREE.SRGBColorSpace
  textTex.colorSpace = THREE.SRGBColorSpace
  cardTex.anisotropy = textTex.anisotropy = 8
  const geo = useMemo(cardGeometry, [])
  const group = useRef()
  const fan = useRef()

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (group.current) {
      const mx = mouse?.mx || 0, my = mouse?.my || 0
      group.current.rotation.y = Math.sin(t * 0.45) * 0.28 - 0.25 + mx * 0.25
      group.current.rotation.x = Math.sin(t * 0.35) * 0.05 + my * 0.08
      group.current.position.y = Math.sin(t * 0.8) * 0.08
    }
    if (fan.current) {
      // the cards breathe open and closed a little
      const k = 1 + Math.sin(t * 0.9) * 0.12
      fan.current.children.forEach((c, i) => { if (CARDS[i]) c.rotation.z = CARDS[i].rot * k })
    }
  })

  return (
    <group {...props}>
      <group ref={group}>
        {/* fanned cards, centred above the plaque */}
        <group ref={fan} position={[CARD_W / 2 - 0.05, -0.15, 0]}>
          {CARDS.map((c, i) => (
            <mesh key={i} geometry={geo} position={[0, 0, c.z]} rotation={[0, 0, c.rot]} castShadow>
              <meshPhysicalMaterial color={c.color} roughness={0.3} clearcoat={1} clearcoatRoughness={0.15} />
            </mesh>
          ))}
          <group>
            <mesh geometry={geo} castShadow>
              <meshPhysicalMaterial color="#00E8F0" roughness={0.3} clearcoat={1} clearcoatRoughness={0.15} />
            </mesh>
            <mesh position={[-CARD_W / 2, CARD_H / 2, 0.06]}>
              <planeGeometry args={[CARD_W - 0.02, CARD_H - 0.02]} />
              <meshPhysicalMaterial map={cardTex} roughness={0.25} clearcoat={1} clearcoatRoughness={0.1} />
            </mesh>
          </group>
        </group>

        {/* wordmark plaque */}
        <group position={[0, -0.75, 0.05]}>
          <RoundedBox args={[3.5, 1.2, 0.16]} radius={0.06} smoothness={4} castShadow>
            <meshPhysicalMaterial color="#ffffff" roughness={0.18} clearcoat={1} clearcoatRoughness={0.08} />
          </RoundedBox>
          <mesh position={[0, 0, 0.082]}>
            <planeGeometry args={[3.38, 3.38 * (335 / 1024)]} />
            <meshStandardMaterial map={textTex} roughness={0.3} />
          </mesh>
          {/* thin gold edge */}
          <mesh position={[0, 0, -0.02]} scale={[1.02, 1.06, 1]}>
            <planeGeometry args={[3.5, 1.2]} />
            <meshStandardMaterial color="#C9A24A" metalness={1} roughness={0.25} />
          </mesh>
        </group>
      </group>
    </group>
  )
}
