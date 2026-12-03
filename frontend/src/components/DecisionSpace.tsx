import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Html, Line, MeshReflectorMaterial, OrbitControls, Sparkles, SpotLight } from '@react-three/drei'
import { Bloom, ChromaticAberration, EffectComposer, Noise, Vignette } from '@react-three/postprocessing'
import { BlendFunction } from 'postprocessing'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowUpRight, ChevronRight, Volume2, VolumeX, X } from 'lucide-react'
import * as THREE from 'three'
import type { Decision, Option } from '../types'
import { playClick, startAmbient, stopAmbient } from '../lib/sound'

const COLORS = ['#FF6B5A', '#5FB6E8', '#9BD08A', '#E8C27A']

type Branch = {
  option: Option
  fit: number
  color: string
  curve: THREE.CatmullRomCurve3
  points: THREE.Vector3[]
}

type Props = {
  decision: Decision
  selected: string | null
  onSelect: (id: string) => void
  onTheater: (id: string) => void
  onExperiments: (id: string) => void
  onBack: () => void
  onCustom: () => void
  busy?: boolean
}

function makeBranch(option: Option, index: number, total: number, fit: number): Branch {
  const angle = (index - (total - 1) / 2) * 0.52
  const points = [new THREE.Vector3(0, 0, 0)]
  for (let i = 0; i < 4; i++) {
    const r = 1.35 + i * 1.15
    points.push(new THREE.Vector3(Math.sin(angle) * r, 0.08 + i * 0.08, -Math.cos(angle) * r))
  }
  return {
    option,
    fit,
    color: option.id.startsWith('custom_') ? '#B08D57' : COLORS[index % COLORS.length],
    points,
    curve: new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.5),
  }
}

function NowNode() {
  const ring = useRef<THREE.Group>(null)
  useFrame((_, d) => {
    if (ring.current) ring.current.rotation.y += d * 0.18
  })

  return (
    <group>
      <mesh>
        <icosahedronGeometry args={[0.24, 1]} />
        <meshBasicMaterial color="#E9DFC7" wireframe transparent opacity={0.45} />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.085, 20, 20]} />
        <meshBasicMaterial color="#FF6B5A" toneMapped={false} />
      </mesh>
      <group ref={ring}>
        <mesh rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.42, 0.006, 8, 64]} />
          <meshBasicMaterial color="#C1272D" transparent opacity={0.7} />
        </mesh>
        <mesh rotation-y={Math.PI / 2}>
          <torusGeometry args={[0.56, 0.004, 8, 64]} />
          <meshBasicMaterial color="#C1272D" transparent opacity={0.35} />
        </mesh>
      </group>
      <pointLight color="#FF6B5A" intensity={1.4} distance={5} />
      <Html position={[0, -0.52, 0]} center distanceFactor={10} style={{ pointerEvents: 'none' }}>
        <div className="whitespace-nowrap font-mono text-[10px] tracking-[0.2em] text-paper/60">现在</div>
      </Html>
    </group>
  )
}

function BranchPath({
  branch,
  active,
  dim,
  onPick,
}: {
  branch: Branch
  active: boolean
  dim: boolean
  onPick: () => void
}) {
  const core = useMemo(() => new THREE.TubeGeometry(branch.curve, 96, 0.03, 8, false), [branch.curve])
  const glow = useMemo(() => new THREE.TubeGeometry(branch.curve, 96, 0.09, 8, false), [branch.curve])
  const mat = useRef<THREE.ShaderMaterial>(null)
  const uniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(branch.color) },
      uTime: { value: 0 },
      uActive: { value: 0.7 },
    }),
    [branch.color],
  )

  useFrame((_, d) => {
    if (!mat.current) return
    mat.current.uniforms.uTime.value += d
    const target = dim ? 0.12 : active ? 1 : 0.62
    mat.current.uniforms.uActive.value += (target - mat.current.uniforms.uActive.value) * 0.08
  })

  const end = branch.points[branch.points.length - 1]
  // stagger the two right-hand endpoint labels so they never sit on top of each other
  const labelLift = branch.option.id === 'dual_minor' ? 0.82 : 0.42

  return (
    <group>
      <mesh geometry={glow}>
        <shaderMaterial
          ref={mat}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
          vertexShader="varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }"
          fragmentShader="uniform vec3 uColor; uniform float uTime; uniform float uActive; varying vec2 vUv;
            void main(){
              float flow = 0.5 + 0.5 * sin(vUv.x * 22.0 - uTime * 2.2);
              float pulse = smoothstep(0.35, 1.0, flow);
              vec3 col = mix(uColor * 0.5, uColor * 1.9, pulse);
              gl_FragColor = vec4(col, uActive * (0.16 + 0.84 * pulse));
            }"
        />
      </mesh>

      <mesh
        geometry={core}
        onClick={(e) => {
          e.stopPropagation()
          onPick()
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto'
        }}
      >
        <meshBasicMaterial
          color="#FFF6E6"
          transparent
          opacity={active ? 0.95 : dim ? 0.12 : 0.5}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {branch.points.slice(1).map((p, i) => (
        <group key={i} position={p}>
          <mesh
            onClick={(e) => {
              e.stopPropagation()
              onPick()
            }}
          >
            <sphereGeometry args={[active ? 0.075 : 0.055, 16, 16]} />
            <meshStandardMaterial
              color={branch.color}
              emissive={branch.color}
              emissiveIntensity={active ? 2.6 : 1.4}
              toneMapped={false}
            />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.14, 16, 16]} />
            <meshBasicMaterial
              color={branch.color}
              transparent
              opacity={dim ? 0.02 : 0.1}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
          {branch.option.timeline[i]?.evidence?.slice(0, 2).map((ev, j) => (
            <mesh key={ev} position={[0.16 * Math.cos(j * 2.1), 0.1, 0.16 * Math.sin(j * 2.1)]}>
              <sphereGeometry args={[0.012, 8, 8]} />
              <meshBasicMaterial color="#E9DFC7" transparent opacity={dim ? 0.15 : 0.7} />
            </mesh>
          ))}
        </group>
      ))}

      <Html
        position={[end.x, end.y + labelLift, end.z]}
        center
        distanceFactor={9}
        zIndexRange={[30, 0]}
        style={{ pointerEvents: 'none' }}
      >
        <div className="whitespace-nowrap text-center">
          <div className="font-mono text-[11px] text-paper/90">
            {branch.option.short} · {branch.option.id.startsWith('custom_') ? '待验证' : `${branch.fit}%`}
          </div>
        </div>
      </Html>

      {/* period labels live in the dossier panel */}
    </group>
  )
}

function CameraRig({ onDone }: { onDone: () => void }) {
  const { camera, size } = useThree()
  const start = useRef(performance.now())
  const done = useRef(false)
  const reduced =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  useFrame(() => {
    if (done.current) return
    const narrow = size.width / Math.max(size.height, 1) < 0.9
    if (reduced) {
      camera.position.set(0, 0.9, narrow ? 14.2 : 9.2)
      camera.lookAt(0, 0.3, -1.2)
      done.current = true
      onDone()
      return
    }
    const t = Math.min(1, (performance.now() - start.current) / 2600)
    const e = 1 - Math.pow(1 - t, 3)
    const endZ = narrow ? 14.2 : 9.2
    camera.position.set(0, 0.9 + (narrow ? 4.5 : 2.5) * e, 17 - (17 - endZ) * e)
    camera.lookAt(0, 0.3, -1.2)
    if (t >= 1) {
      done.current = true
      onDone()
    }
  })

  return null
}

function PostFX() {
  const { size } = useThree()
  const narrow = size.width / Math.max(size.height, 1) < 0.9

  if (narrow) {
    return (
      <EffectComposer multisampling={0}>
        <Bloom intensity={1.05} luminanceThreshold={0.18} luminanceSmoothing={0.4} mipmapBlur />
        <Vignette offset={0.18} darkness={0.9} />
      </EffectComposer>
    )
  }

  return (
    <EffectComposer multisampling={0}>
      <Bloom intensity={1.05} luminanceThreshold={0.18} luminanceSmoothing={0.4} mipmapBlur />
      <ChromaticAberration offset={new THREE.Vector2(0.0006, 0.0006)} radialModulation={false} modulationOffset={0} />
      <Noise opacity={0.025} blendFunction={BlendFunction.OVERLAY} />
      <Vignette offset={0.18} darkness={0.9} />
    </EffectComposer>
  )
}

function GhostPath({ index, number, total, onCustom }: { index: number; number: number; total: number; onCustom: () => void }) {
  const { curve, end } = useMemo(() => {
    const angle = (index - (total - 1) / 2) * 0.52
    const points = [new THREE.Vector3(0, 0, 0)]
    for (let i = 0; i < 4; i++) {
      const r = 1.35 + i * 1.15
      points.push(new THREE.Vector3(Math.sin(angle) * r, 0.08 + i * 0.08, -Math.cos(angle) * r))
    }
    return {
      curve: new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.5),
      end: points[points.length - 1],
    }
  }, [index, total])

  return (
    <group>
      <Line
        points={curve.getPoints(50)}
        color="#B08D57"
        lineWidth={1}
        dashed
        dashSize={0.12}
        gapSize={0.1}
        transparent
        opacity={0.5}
      />
      <mesh position={[end.x, end.y, end.z]}>
        <sphereGeometry args={[0.1, 16, 16]} />
        <meshBasicMaterial color="#B08D57" wireframe transparent opacity={0.75} />
      </mesh>
      <Html position={[end.x, end.y + 0.38, end.z]} center distanceFactor={10} zIndexRange={[30, 0]}>
        <button
          onClick={onCustom}
          className="pointer-events-auto whitespace-nowrap border border-dashed border-brass/60 bg-stage/85 px-2.5 py-1.5 font-mono text-[9px] leading-4 text-brass backdrop-blur transition hover:bg-brass/15"
        >
          <span className="block text-[8px] text-brass/55">第 {String(number).padStart(2, '0')} 条</span>
          写你的走法 →
        </button>
      </Html>
    </group>
  )
}

function SpaceScene({
  branches,
  picked,
  onPick,
  ready,
  onReady,
  canCustom,
  onCustom,
}: {
  branches: Branch[]
  picked: string | null
  onPick: (id: string) => void
  ready: boolean
  onReady: () => void
  canCustom: boolean
  onCustom: () => void
}) {
  return (
    <>
      <color attach="background" args={['#05070A']} />
      <fog attach="fog" args={['#05070A', 10, 30]} />

      <ambientLight intensity={0.45} />
      <directionalLight position={[4, 8, 3]} intensity={0.8} color="#FFE8C9" />
      <SpotLight
        position={[0, 7, 1]}
        angle={0.5}
        penumbra={0.9}
        intensity={2.6}
        color="#FFD9A0"
        distance={20}
        attenuation={6}
        anglePower={4}
        volumetric
      />
      <pointLight position={[3, 1.2, -3]} intensity={1.2} color="#5FB6E8" distance={9} />
      <pointLight position={[-3, 0.8, -2]} intensity={0.8} color="#C1272D" distance={9} />

      <mesh rotation-x={-Math.PI / 2} position={[0, -0.03, 0]}>
        <planeGeometry args={[40, 40]} />
        <MeshReflectorMaterial
          blur={[400, 120]}
          resolution={512}
          mixBlur={1}
          mixStrength={32}
          roughness={0.95}
          depthScale={1.2}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.4}
          color="#06080C"
          metalness={0.6}
          mirror={0.35}
        />
      </mesh>
      <gridHelper args={[30, 30, '#2A1A16', '#120F0C']} position={[0, -0.02, 0]} />
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 0]}>
        <ringGeometry args={[3.2, 3.24, 96]} />
        <meshBasicMaterial color="#C1272D" transparent opacity={0.35} />
      </mesh>

      <NowNode />
      {branches.map((b) => (
        <BranchPath
          key={b.option.id}
          branch={b}
          active={picked === b.option.id}
          dim={!!picked && picked !== b.option.id}
          onPick={() => onPick(b.option.id)}
        />
      ))}
      {canCustom && (
        <GhostPath
          index={branches.some((b) => b.option.id.startsWith('custom_')) ? branches.length : -1}
          number={branches.length + 1}
          total={branches.length + 1}
          onCustom={onCustom}
        />
      )}

      <Sparkles count={80} scale={[10, 4, 8]} size={1.4} speed={0.2} color="#D6B77E" opacity={0.5} />

      <OrbitControls
        enabled={ready}
        target={[0, 0.2, -1.2]}
        enablePan={false}
        minDistance={6}
        maxDistance={18}
        autoRotate={ready && !picked}
        autoRotateSpeed={0.22}
        enableDamping
        dampingFactor={0.06}
      />
      <CameraRig onDone={onReady} />
      <PostFX />
    </>
  )
}

function EmptyPanel({
  branches,
  onPick,
  onCustom,
  canCustom,
}: {
  branches: Branch[]
  onPick: (id: string) => void
  onCustom: () => void
  canCustom: boolean
}) {
  return (
    <div className="sheet p-5 text-ink sm:p-6">
      <div className="font-mono text-[9px] uppercase tracking-[0.24em] text-ink/45">SELECT A BRANCH</div>
      <h2 className="mt-2 font-serif text-2xl leading-snug">先点一条路，<br />再翻开它。</h2>
      <p className="mt-3 text-[12.5px] leading-6 text-ink/65">
        {branches.length} 条分支在同一个空间里；{canCustom ? `第 ${branches.length + 1} 条，由你写。` : '六条路都已写进档案。'} 点击任意一条发光的线，或点击下方图例。
      </p>
      <div className="mt-5 space-y-1.5">
        {branches.map((b) => (
          <button
            key={b.option.id}
            onClick={() => onPick(b.option.id)}
            className="flex w-full items-center gap-3 border-b border-ink/10 px-1 py-2 text-left transition hover:bg-ink/[0.04]"
          >
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: b.color }} />
            <span className="min-w-0 flex-1 truncate font-serif text-[14px]">{b.option.short}</span>
            <span className="font-mono text-[10px] text-ink/45">{b.option.id.startsWith('custom_') ? '待验证' : `${b.fit}%`}</span>
            <ChevronRight className="h-3.5 w-3.5 text-ink/30" />
          </button>
        ))}
        {canCustom && (
          <button
            onClick={onCustom}
            className="mt-2 flex w-full items-center gap-3 border border-dashed border-brass/40 px-2 py-2 text-left text-brass/80 transition hover:bg-brass/10"
          >
            <span className="w-2 text-center font-serif text-lg leading-none">＋</span>
            <span className="flex-1 font-serif text-[13px]">写第 {branches.length + 1} 条路</span>
            <span className="font-mono text-[9px] text-ink/35">OPEN</span>
          </button>
        )}
      </div>
      <div className="mt-5 border-t border-ink/10 pt-4">
        <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-ink/40">HOW TO READ</div>
        <ul className="mt-2 space-y-1 text-[11.5px] leading-5 text-ink/60">
          <li>线的颜色 = 一条未来</li>
          <li>节点 = 一个可以提前验证的假设</li>
          <li>白点 = 证据；点击分支查看完整档案</li>
        </ul>
      </div>
      <div className="mt-4 border-l-2 border-red/60 pl-3 text-[11.5px] italic leading-5 text-ink/55">
        结构性事实：你不需要一次选对。模型给你四条主路，空白的那条由你写；每一条都可以先用两周的低成本实验，验证其中一段。
      </div>
    </div>
  )
}

function SelectedPanel({
  branch,
  busy,
  onClose,
  onTheater,
  onExperiments,
}: {
  branch: Branch
  busy?: boolean
  onClose: () => void
  onTheater: () => void
  onExperiments: () => void
}) {
  return (
    <div className="sheet p-5 text-ink sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="font-mono text-[9px] uppercase tracking-[0.24em] text-ink/45">SELECTED BRANCH</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="h-2 w-2 rounded-full" style={{ background: branch.color }} />
            <h2 className="font-serif text-xl leading-tight">{branch.option.short}</h2>
          </div>
          <div className="mt-1 font-mono text-[10px] text-ink/45">
            {branch.option.id.startsWith('custom_') ? '待验证' : `匹配 ${branch.fit}%`} · {branch.option.label}
          </div>
          {!branch.option.id.startsWith('custom_') && (
            <div className="mt-1 text-[10px] leading-relaxed text-ink/40">
              匹配度按你在排练前设定的价值观权重计算，不是成功率。
            </div>
          )}
        </div>
        <button onClick={onClose} className="text-ink/40 transition hover:text-ink" aria-label="关闭">
          <X className="h-4 w-4" />
        </button>
      </div>

      <p className="mt-4 border-l-2 border-red/50 pl-3 font-serif text-[13px] leading-6 text-ink/80">
        {branch.option.thesis}
      </p>

      <div className="mt-5">
        <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-ink/40">四年时间线</div>
        <div className="mt-3 space-y-3">
          {branch.option.timeline.map((n) => (
            <div key={n.period} className="flex gap-3">
              <div className="w-12 shrink-0 pt-0.5 font-mono text-[9px] text-ink/40">{n.period}</div>
              <div className="min-w-0 border-l border-ink/15 pl-3">
                <div className="font-serif text-[13px] leading-snug">{n.title}</div>
                <div className="mt-0.5 text-[11px] leading-5 text-ink/55">{n.detail}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        <button onClick={onTheater} disabled={busy} className="btn-seal inline-flex items-center gap-2 !px-3 !py-2 !text-[12px]">
          开庭 <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
        <button onClick={onExperiments} disabled={busy} className="btn-ink inline-flex items-center gap-2 !px-3 !py-2 !text-[12px]">
          实验 <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
        <button onClick={onClose} className="btn-ghost inline-flex items-center gap-2 !px-3 !py-2 !text-[12px]">
          回到全景
        </button>
      </div>
    </div>
  )
}

export default function DecisionSpace({ decision, onSelect, onTheater, onExperiments, onBack, onCustom, busy }: Props) {
  const branches = useMemo(() => {
    const base = decision.scenario.options
    const custom = base.filter((option) => option.id.startsWith('custom_'))
    const options = custom.length ? [...custom, ...base.filter((option) => !option.id.startsWith('custom_'))] : base
    return options.map((option, index) =>
      makeBranch(option, index, options.length, Math.round(decision.state.fit_scores?.[option.id] ?? 0)),
    )
  }, [decision])

  const customCount = decision.scenario.options.filter((o) => o.id.startsWith('custom_')).length
  const canCustom = customCount < 2
  const total = branches.length + (canCustom ? 1 : 0)
  const CN = ['零', '一', '二', '三', '四', '五', '六']

  const [picked, setPicked] = useState<string | null>(null)
  const [ready, setReady] = useState(false)
  const [sound, setSound] = useState(false)

  useEffect(() => () => stopAmbient(), [])

  const pick = (id: string) => {
    setPicked(id)
    onSelect(id)
    if (sound) playClick()
  }

  const toggleSound = () => {
    if (sound) {
      stopAmbient()
      setSound(false)
    } else {
      startAmbient()
      setSound(true)
    }
  }

  const current = branches.find((b) => b.option.id === picked) ?? null

  return (
    <div
      className="fixed inset-0 z-40 overflow-hidden bg-[#05070A] text-paper md:top-14"
      role="region"
      aria-label="3D 决策空间：拖拽旋转，点击任意分支查看时间线、证据与代价"
    >
      <Canvas
        className="!absolute inset-y-0 left-0 right-0 lg:right-[396px] lg:!w-[calc(100%-396px)]"
        dpr={[1, 1.7]}
        gl={{
          antialias: false,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.12,
          powerPreference: 'high-performance',
        }}
        camera={{ position: [0, 0.9, 17], fov: 42 }}
      >
        <SpaceScene
          branches={branches}
          picked={picked}
          onPick={pick}
          ready={ready}
          onReady={() => setReady(true)}
          canCustom={canCustom}
          onCustom={onCustom}
        />
      </Canvas>

      <div className="pointer-events-none absolute inset-0 z-10">
        <div className="pointer-events-auto absolute left-4 top-4 flex items-center gap-3 sm:left-6 sm:top-6">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 border border-paper/15 bg-stage/50 px-2.5 py-1.5 font-mono text-[10px] text-paper/70 backdrop-blur transition hover:border-paper/35 hover:text-paper"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> 返回档案板
          </button>
          <div className="hidden sm:block">
            <div className="label text-brass/70">DECISION SPACE</div>
            <div className="font-mono text-[10px] tracking-[0.2em] text-paper/45">决策推演空间</div>
          </div>
        </div>

        <div className="pointer-events-auto absolute right-4 top-4 flex items-center gap-2 sm:right-6 sm:top-6">
          <div className="hidden text-right font-mono text-[9px] leading-4 text-paper/40 sm:block">
            SIM ENGINE v0.1
            <br />
            BRANCHES {String(total).padStart(2, '0')} / NODES {branches.length * 4}
          </div>
          <button
            onClick={toggleSound}
            className="grid h-8 w-8 place-items-center border border-paper/15 bg-stage/50 text-paper/60 backdrop-blur transition hover:border-paper/35 hover:text-paper"
            aria-label={sound ? '关闭声音' : '开启声音'}
          >
            {sound ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>
        </div>

        <div className="absolute left-4 top-16 max-w-[70%] sm:left-6 sm:top-24">
          <div className="label text-red-soft/80">ACT 02 · 推演</div>
          <h1 className="headline mt-3 text-[34px] leading-[1.05] text-paper sm:text-5xl lg:text-6xl">
            把{CN[total]}条路，
            <br />
            <span className="text-brass">放进同一个空间。</span>
          </h1>
        </div>

        <div className="pointer-events-auto absolute inset-x-0 bottom-0 max-h-[48vh] overflow-y-auto p-3 sm:inset-x-auto sm:right-6 sm:top-24 sm:bottom-6 sm:max-h-none sm:w-[360px] sm:p-0">
          {current ? (
            <SelectedPanel
              branch={current}
              busy={busy}
              onClose={() => setPicked(null)}
              onTheater={() => onTheater(current.option.id)}
              onExperiments={() => onExperiments(current.option.id)}
            />
          ) : (
            <EmptyPanel branches={branches} onPick={pick} onCustom={onCustom} canCustom={canCustom} />
          )}
        </div>

        <div className="absolute bottom-6 left-6 hidden max-w-[60%] flex-wrap gap-x-2.5 gap-y-1.5 lg:flex">
          {branches.map((b) => (
            <button
              key={b.option.id}
              onClick={() => pick(b.option.id)}
              className={`flex items-center gap-1.5 border px-2 py-1 font-mono text-[9px] backdrop-blur transition ${
                picked === b.option.id
                  ? 'border-paper/40 bg-paper/10 text-paper'
                  : 'border-paper/10 bg-stage/40 text-paper/45 hover:text-paper/80'
              }`}
            >
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: b.color }} />
              {b.option.short}
            </button>
          ))}
          {canCustom && (
            <button
              onClick={onCustom}
              className="flex items-center gap-1.5 border border-dashed border-brass/40 px-2 py-1 font-mono text-[9px] text-brass/70 backdrop-blur transition hover:text-brass"
            >
              ＋ 第 {branches.length + 1} 条
            </button>
          )}
        </div>

        <div className="absolute bottom-16 left-1/2 hidden -translate-x-1/2 items-center gap-3 font-mono text-[9px] text-paper/35 lg:flex">
          <span className="h-px w-8 bg-paper/20" />
          {current
            ? `你正在看：${current.option.short}。节点是可以提前验证的假设。`
            : canCustom
              ? `主路由模型给，第 ${branches.length + 1} 条由你写。`
              : '六条路都已写进档案。'}
          <span className="h-px w-8 bg-paper/20" />
        </div>

        <div className="absolute bottom-6 right-6 hidden items-center gap-3 font-mono text-[9px] text-paper/30 lg:flex">
          <span>拖拽旋转</span>
          <span className="text-paper/15">/</span>
          <span>滚轮缩放</span>
        </div>
      </div>
    </div>
  )
}
