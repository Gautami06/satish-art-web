import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { flagTexture } from './textures'

// A field of hundreds of waving flags (one draw call per colour) — revealed at the end of the page.
const COLORS = ['#FF6B00', '#138808', '#FFFFFF']

function useWavingMaterial(map) {
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), [])
  const mat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: 0.85 })
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = uniforms.uTime
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           float u = (position.x + 0.5);                       // 0 at pole → 1 at free edge
           float ph = instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 0.45;
           transformed.z += sin(u * 6.0 - uTime * 3.2 + ph) * 0.09 * u;
           transformed.y -= u * u * 0.04;`,
        )
    }
    return m
  }, [map, uniforms])
  return [mat, uniforms]
}

function FlagSet({ color, transforms }) {
  const map = useMemo(() => flagTexture(color), [color])
  const [mat, uniforms] = useWavingMaterial(map)
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 0.64, 12, 4), [])
  const ref = useRef()
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    transforms.forEach((t, i) => {
      m.compose(t.pos, t.q, t.s)
      ref.current.setMatrixAt(i, m)
    })
    ref.current.instanceMatrix.needsUpdate = true
  }, [transforms])
  useFrame(({ clock }) => { uniforms.uTime.value = clock.elapsedTime })
  return <instancedMesh ref={ref} args={[geo, mat, transforms.length]} frustumCulled={false} />
}

export default function Rally({ count = 240, position = [0, -6, -10] }) {
  const sets = useMemo(() => {
    const per = COLORS.map(() => [])
    const poles = []
    let seed = 7
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    for (let i = 0; i < count; i++) {
      const x = (rnd() - 0.5) * 26
      const z = -rnd() * 16
      const y = rnd() * 0.6 + Math.abs(x) * 0.04
      const s = 0.7 + rnd() * 0.5
      const tilt = (rnd() - 0.5) * 0.35
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -0.25 + (rnd() - 0.5) * 0.5, tilt))
      // flag centre is offset to the right of the pole top
      const off = new THREE.Vector3(0.5 * s, 0.2 * s, 0).applyQuaternion(q)
      const top = new THREE.Vector3(x, y + 1.6 * s, z)
      per[i % COLORS.length].push({ pos: top.clone().add(off), q, s: new THREE.Vector3(s, s, s) })
      poles.push({ pos: new THREE.Vector3(x, y + 0.85 * s, z), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, tilt)), s: new THREE.Vector3(1, s, 1) })
    }
    return { per, poles }
  }, [count])

  const poleRef = useRef()
  const poleGeo = useMemo(() => new THREE.CylinderGeometry(0.015, 0.02, 1.7, 5), [])
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    sets.poles.forEach((t, i) => { m.compose(t.pos, t.q, t.s); poleRef.current.setMatrixAt(i, m) })
    poleRef.current.instanceMatrix.needsUpdate = true
  }, [sets])

  // warm horizon glow behind the crowd
  const glow = useMemo(() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256
    const ctx = cv.getContext('2d')
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
    g.addColorStop(0, 'rgba(255,140,56,0.9)'); g.addColorStop(0.4, 'rgba(255,107,0,0.35)'); g.addColorStop(1, 'rgba(255,107,0,0)')
    ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256)
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])

  return (
    <group position={position}>
      <mesh position={[0, 2, -20]} scale={[60, 22, 1]}>
        <planeGeometry />
        <meshBasicMaterial map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      {COLORS.map((c, i) => <FlagSet key={c} color={c} transforms={sets.per[i]} />)}
      <instancedMesh ref={poleRef} args={[poleGeo, undefined, sets.poles.length]} frustumCulled={false}>
        <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.35} />
      </instancedMesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, -8]}>
        <planeGeometry args={[60, 30]} />
        <meshStandardMaterial color="#0a1a0f" roughness={1} />
      </mesh>
    </group>
  )
}
