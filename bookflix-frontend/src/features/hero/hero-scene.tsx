import { useEffect, useMemo, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useReducedMotion } from '../../lib/motion'
import type { Book } from '../../types/api'
import { bookMaterials, displayFont } from './book-textures'
import { marbleFragment, marbleVertex } from './marble'

function Marble({ reduced }: { reduced: boolean }) {
  const { size, pointer } = useThree()
  const uniforms = useMemo(() => ({
    uTime: { value: 12 }, uResolution: { value: new THREE.Vector2(1, 1) }, uPointer: { value: new THREE.Vector2() },
  }), [])
  useEffect(() => { uniforms.uResolution.value.set(size.width, size.height) }, [size, uniforms])
  useFrame((_, delta) => {
    if (reduced) return
    uniforms.uTime.value += delta
    uniforms.uPointer.value.lerp(pointer, Math.min(1, delta * 1.5))
  })
  return <mesh renderOrder={-1} frustumCulled={false}>
    <planeGeometry args={[2, 2]} />
    <shaderMaterial vertexShader={marbleVertex} fragmentShader={marbleFragment} uniforms={uniforms} depthWrite={false} depthTest={false} />
  </mesh>
}

function useFontReady() {
  const font = '400 48px ' + displayFont
  const [ready, setReady] = useState(() => document.fonts.check(font))
  useEffect(() => {
    if (ready) return
    let live = true
    document.fonts.load(font).then(() => { if (live) setReady(true) }, () => {})
    return () => { live = false }
  }, [font, ready])
  return ready
}

function FloatingBook({ book, reduced }: { book?: Book; reduced: boolean }) {
  const group = useRef<THREE.Group>(null)
  const { viewport, pointer, size, invalidate } = useThree()
  const fontReady = useFontReady()
  // Rebuild the cloth and gilt textures when the featured book changes or the display face finishes loading.
  const textures = useMemo(() => bookMaterials(book), [book, fontReady]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    invalidate()
    return () => textures.dispose()
  }, [textures, invalidate])

  useFrame((state, delta) => {
    const item = group.current
    if (!item || reduced) return
    item.rotation.y = THREE.MathUtils.damp(item.rotation.y, 0.42 + pointer.x * 0.3, 2.5, delta)
    item.rotation.x = THREE.MathUtils.damp(item.rotation.x, 0.06 - pointer.y * 0.14, 2.5, delta)
    item.position.y = Math.sin(state.clock.elapsedTime * 0.7) * 0.07
  })

  if (size.width < 768) return null
  const scale = Math.min(1, viewport.height / 3.9) * 0.92
  return <group ref={group} position={[viewport.width * 0.24, 0, 0]} rotation={[0.06, 0.42, 0.03]} scale={scale}>
    <mesh material={textures.materials} castShadow>
      <boxGeometry args={[2, 3, 0.42]} />
    </mesh>
  </group>
}

export default function HeroScene({ book, eventSource }: { book?: Book; eventSource: RefObject<HTMLElement | null> }) {
  const reduced = useReducedMotion()
  const host = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(true)
  useEffect(() => {
    const element = host.current
    if (!element) return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return <div ref={host} className="hero-canvas">
    <Canvas flat dpr={[1, 1.75]} frameloop={visible && !reduced ? 'always' : 'demand'} camera={{ position: [0, 0, 6], fov: 35 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }} eventSource={eventSource as RefObject<HTMLElement>} eventPrefix="client">
      <Marble reduced={reduced} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[3, 4, 5]} intensity={1.7} color="#ffe9cf" />
      <pointLight position={[-3, -2, 3]} intensity={10} color="#e59aa8" />
      <FloatingBook book={book} reduced={reduced} />
    </Canvas>
  </div>
}
