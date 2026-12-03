import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { MeshReflectorMaterial, Sparkles, SpotLight } from '@react-three/drei'
import { EffectComposer, Bloom, Noise, Vignette } from '@react-three/postprocessing'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'

function usePaperTexture() {
  return useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 1024
    c.height = 1400
    const g = c.getContext('2d')!

    g.fillStyle = '#E9DFC7'
    g.fillRect(0, 0, 1024, 1400)

    for (let i = 0; i < 1500; i++) {
      g.fillStyle = `rgba(23,19,16,${Math.random() * 0.03})`
      g.fillRect(Math.random() * 1024, Math.random() * 1400, 2, 2)
    }

    g.strokeStyle = 'rgba(193,39,45,0.45)'
    g.lineWidth = 3
    g.beginPath()
    g.moveTo(86, 0)
    g.lineTo(86, 1400)
    g.stroke()

    g.strokeStyle = 'rgba(23,19,16,0.10)'
    g.lineWidth = 2
    for (let y = 200; y < 1320; y += 56) {
      g.beginPath()
      g.moveTo(130, y)
      g.lineTo(940, y)
      g.stroke()
    }

    g.fillStyle = '#171310'
    g.font = '700 64px "Songti SC", "STSong", serif'
    g.fillText('排练档案', 130, 130)
    g.font = '500 34px "Songti SC", serif'
    g.fillStyle = 'rgba(23,19,16,0.62)'
    g.fillText('CASE 001 / 决策稿 v0.1', 132, 182)

    g.save()
    g.translate(820, 1180)
    g.rotate(-0.2)
    g.strokeStyle = '#C1272D'
    g.lineWidth = 8
    g.strokeRect(-120, -58, 240, 116)
    g.fillStyle = '#C1272D'
    g.font = '700 54px "Songti SC", serif'
    g.fillText('未定稿', -92, 20)
    g.restore()

    const t = new THREE.CanvasTexture(c)
    t.anisotropy = 4
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])
}

function Paper() {
  const tex = usePaperTexture()
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.004, 0.18]}>
        <planeGeometry args={[2.22, 3.02]} />
        <meshStandardMaterial color="#DCCDB0" roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.012, 0.15]}>
        <planeGeometry args={[2.15, 2.95]} />
        <meshStandardMaterial map={tex} roughness={0.92} metalness={0} />
      </mesh>
      <mesh position={[0.72, 0.055, 1.02]} rotation={[Math.PI / 2, 0, 0.5]}>
        <cylinderGeometry args={[0.012, 0.012, 0.9, 8]} />
        <meshStandardMaterial color="#1D1812" metalness={0.9} roughness={0.25} />
      </mesh>
      <mesh position={[-0.72, 0.06, 0.85]}>
        <cylinderGeometry args={[0.09, 0.09, 0.07, 24]} />
        <meshStandardMaterial color="#8E1B20" metalness={0.3} roughness={0.6} />
      </mesh>
    </group>
  )
}

function Strings() {
  const curves = useMemo(
    () =>
      [0, 1, 2, 3].map((i) => {
        const a = (i - 1.5) * 0.28
        return new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0.02, 0.35),
          new THREE.Vector3(Math.sin(a) * 0.85, 0.55, 0),
          new THREE.Vector3(Math.sin(a) * 1.35, 1.15, -0.35),
          new THREE.Vector3(Math.sin(a) * 1.75, 1.55, -0.6),
        ])
      }),
    [],
  )

  return (
    <group>
      {curves.map((c, i) => (
        <group key={i}>
          <mesh>
            <tubeGeometry args={[c, 48, 0.006, 6, false]} />
            <meshBasicMaterial color="#C1272D" transparent opacity={0.5} />
          </mesh>
          <mesh position={c.getPoint(1)}>
            <sphereGeometry args={[0.028, 12, 12]} />
            <meshBasicMaterial color="#FF6B5A" />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function Rig() {
  const { camera, size } = useThree()
  const pointer = useRef({ x: 0, y: 0 })

  useEffect(() => {
    const h = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', h)
    return () => window.removeEventListener('pointermove', h)
  }, [])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    const narrow = size.width / Math.max(size.height, 1) < 0.9
    const z = narrow ? 9.2 : 6.2

    camera.position.x += (Math.sin(t * 0.08) * 0.18 + pointer.current.x * 0.12 - camera.position.x) * 0.02
    camera.position.y += (1.32 + Math.sin(t * 0.11) * 0.04 - pointer.current.y * 0.06 - camera.position.y) * 0.02
    camera.position.z += (z + Math.cos(t * 0.08) * 0.12 - camera.position.z) * 0.02
    camera.lookAt(0, 0.42, -0.25)
  })

  return null
}

export default function DeskScene() {
  return (
    <div className="pointer-events-none absolute inset-0">
      <Canvas
        dpr={[1, 1.6]}
        gl={{ antialias: false, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.1 }}
        camera={{ position: [0, 1.32, 6.2], fov: 38 }}
      >
        <color attach="background" args={['#070605']} />
        <fog attach="fog" args={['#070605', 6, 16]} />

        <ambientLight intensity={0.3} />
        <directionalLight position={[2, 6, 3]} intensity={0.5} color="#FFE8C9" />
        <SpotLight
          position={[-1.4, 3.4, 0.6]}
          angle={0.55}
          penumbra={1}
          intensity={3.2}
          color="#FFD9A0"
          distance={14}
          attenuation={5}
          anglePower={4}
          volumetric
        />
        <pointLight position={[2.2, 1.0, -1.4]} intensity={0.8} color="#C1272D" distance={7} />
        <pointLight position={[-2.2, 0.8, -1.8]} intensity={0.5} color="#2F4F63" distance={7} />

        <Paper />
        <Strings />
        <Sparkles count={70} scale={[8, 4, 6]} size={1.6} speed={0.2} color="#D6B77E" opacity={0.45} />

        <mesh rotation-x={-Math.PI / 2} position={[0, -0.02, 0]}>
          <planeGeometry args={[40, 40]} />
          <MeshReflectorMaterial
            blur={[300, 100]}
            resolution={512}
            mixBlur={1}
            mixStrength={28}
            roughness={0.95}
            depthScale={1.2}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.4}
            color="#06080C"
            metalness={0.6}
            mirror={0.35}
          />
        </mesh>

        <Rig />

        <EffectComposer multisampling={0}>
          <Bloom intensity={0.75} luminanceThreshold={0.3} luminanceSmoothing={0.5} mipmapBlur />
          <Noise opacity={0.03} />
          <Vignette offset={0.2} darkness={0.85} />
        </EffectComposer>
      </Canvas>
    </div>
  )
}
