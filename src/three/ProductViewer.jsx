import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, ContactShadows, Environment, Lightformer, Float, Center } from '@react-three/drei'
import * as THREE from 'three'
import { ProductModel } from './models'

const FRAMING = {
  cap: { scale: 1.25, y: -0.3, rot: -0.5 }, badge: { scale: 1.15, y: 0, rot: 0 }, sticker: { scale: 1.2, y: 0, rot: 0 },
  flag: { scale: 0.85, y: 0.1, rot: 0 }, saree: { scale: 0.7, y: 0.1, rot: 0 }, muffler: { scale: 0.75, y: 0.1, rot: 0 },
  banner: { scale: 0.78, y: 0.2, rot: 0 }, tshirt: { scale: 1.05, y: 0, rot: 0 },
}

/**
 * Interactive 3D product preview.
 * `captureRef.current()` returns a small JPEG data URL of the current view (used as the order mockup).
 */
export default function ProductViewer({ model, color, design, captureRef, autoRotate = true }) {
  const f = FRAMING[model] || { scale: 1, y: 0, rot: 0 }
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 0.6, 4.2], fov: 40 }}
      gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
      onCreated={({ gl, scene, camera }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        if (captureRef) {
          captureRef.current = (size = 420) => {
            gl.render(scene, camera)
            const src = gl.domElement
            const s = size / Math.max(src.width, src.height)
            const cv = document.createElement('canvas')
            cv.width = Math.round(src.width * s)
            cv.height = Math.round(src.height * s)
            const ctx = cv.getContext('2d')
            ctx.fillStyle = '#0c2214'
            ctx.fillRect(0, 0, cv.width, cv.height)
            ctx.drawImage(src, 0, 0, cv.width, cv.height)
            return cv.toDataURL('image/jpeg', 0.82)
          }
        }
      }}
    >
      <ambientLight intensity={0.5} />
      <directionalLight position={[3, 5, 4]} intensity={2.4} />
      <pointLight position={[-4, 1, 2]} intensity={20} color="#FF6B00" />
      <Suspense fallback={null}>
        <Float speed={1.4} rotationIntensity={0.25} floatIntensity={0.5}>
          <Center position={[0, f.y, 0]}>
            <ProductModel model={model} color={color} design={design} scale={f.scale} rotation={[0, f.rot, 0]} />
          </Center>
        </Float>
        <ContactShadows position={[0, -1.45, 0]} opacity={0.45} scale={8} blur={2.6} far={3} />
        <Environment resolution={128}>
          <Lightformer form="rect" intensity={3} position={[0, 4, -4]} scale={[8, 2, 1]} />
          <Lightformer form="ring" intensity={3} position={[-4, 1, 2]} scale={2} color="#FF6B00" />
          <Lightformer form="rect" intensity={2} position={[4, 0, 3]} scale={[3, 3, 1]} color="#F2BF3C" />
        </Environment>
      </Suspense>
      <OrbitControls enablePan={false} enableZoom={false} autoRotate={autoRotate} autoRotateSpeed={1.6} minPolarAngle={Math.PI / 4} maxPolarAngle={Math.PI / 1.7} />
    </Canvas>
  )
}
