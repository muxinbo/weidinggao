import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Html, OrbitControls, Sparkles } from '@react-three/drei'
import * as THREE from 'three'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, FlaskConical, Gavel } from 'lucide-react'
import type { Decision } from '../types'
import { Stamp } from './ui'

type Milestone = { period: string; title: string; evidence: number }

export type SpaceBranch = {
  id: string
  label: string
  short: string
  color: string
  fit?: number
  thesis: string
  milestones: Milestone[]
}

type Props = {
  decision: Decision
  selected: string | null
  onSelect: (id: string) => void
  onTheater: (id: string) => void
  onExperiments: (id: string) => void
  onBack: () => void
  busy?: boolean
}

const SPACE_COLORS = ['#FF6B5A', '#5FB6E8', '#9BD08A', '#E8C27A']
const spaceColor = (i: number) => SPACE_COLORS[i % SPACE_COLORS.length]

function buildBranches(decision: Decision): SpaceBranch[] {
  return decision.scenario.options.map((o) => ({
    id: o.id,
    label: o.label,
    short: o.short,
    color: o.color || '#C1272D',
    fit: decision.state.fit_scores?.[o.id],
    thesis: o.thesis,
    milestones: o.timeline.map((t) => ({
      period: t.period,
      title: t.title,
      evidence: t.evidence?.length || 0,
    })),
  }))
}

function NowNode() {
  const ref = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (ref.current) ref.current.rotation.y = t * 0.35
  })
  return (
    <group>
      <mesh ref={ref}>
        <icosahedronGeometry args={[0.22, 1]} />
        <meshBasicMaterial color="#FF6B5A" wireframe toneMapped={false} />
      </mesh>
      <mesh scale={2.4}>
        <icosahedronGeometry args={[0.22, 1]} />
        <meshBasicMaterial
          color="#FF6B5A"
          wireframe
          transparent
          opacity={0.18}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.36, 0.012, 8, 64]} />
        <meshBasicMaterial color="#E8C27A" transparent opacity={0.7} toneMapped={false} />
      </mesh>
      <Html position={[0, -0.55, 0]} center distanceFactor={10} style={{ pointerEvents: 'none' }}>
        <div className="whitespace-nowrap font-mono text-[9px] tracking-[0.25em] text-paper/55">
          现在
        </div>
      </Html>
    </group>
  )
}

function BranchPath({
  branch,
  index,
  total,
  active,
  anySelected,
  onSelect,
}: {
  branch: SpaceBranch
  index: number
  total: number
  active: boolean
  anySelected: boolean
  onSelect: () => void
}) {
  const [hover, setHover] = useState(false)
  const [hoverNode, setHoverNode] = useState<{ pos: THREE.Vector3; period: string; title: string } | null>(null)
  const dim = anySelected && !active
  const color = spaceColor(index)
  const opacity = dim ? 0.1 : active ? 1 : hover ? 0.95 : 0.78

  const points = useMemo(() => {
    const angle = (index - (total - 1) / 2) * 0.56
    const arr: THREE.Vector3[] = [new THREE.Vector3(0, 0, 0)]
    branch.milestones.forEach((_, i) => {
      const r = 1.35 + i * 1.15
      arr.push(
        new THREE.Vector3(
          Math.sin(angle) * r,
          0.1 + i * 0.07,
          -Math.cos(angle) * r
        )
      )
    })
    return arr
  }, [branch.milestones, index, total])

  const curve = useMemo(
    () => new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.4),
    [points]
  )

  const end = points[points.length - 1]

  const flowRef = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    if (!flowRef.current) return
    const t = (clock.getElapsedTime() * 0.14 + index * 0.23) % 1
    flowRef.current.position.copy(curve.getPointAt(t))
  })

  return (
    <group>
      <group
        onPointerOver={(e) => {
          e.stopPropagation()
          setHover(true)
        }}
        onPointerOut={() => setHover(false)}
        onClick={(e) => {
          e.stopPropagation()
          onSelect()
        }}
      >
        <mesh>
          <tubeGeometry args={[curve, 80, active ? 0.045 : 0.032, 8, false]} />
          <meshBasicMaterial color={color} transparent opacity={opacity} toneMapped={false} />
        </mesh>
        <mesh>
          <tubeGeometry args={[curve, 80, active ? 0.11 : 0.075, 8, false]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={dim ? 0.02 : active ? 0.16 : 0.08}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        <mesh ref={flowRef}>
          <sphereGeometry args={[0.035, 8, 8]} />
          <meshBasicMaterial
            color="#FFF6E6"
            transparent
            opacity={dim ? 0.15 : 0.9}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </group>

      {points.slice(1).map((p, i) => {
        const m = branch.milestones[i]
        if (!m) return null
        return (
          <group key={`${branch.id}-${i}`} position={p}>
            <mesh
              onPointerOver={(e) => {
                e.stopPropagation()
                setHoverNode({ pos: p, period: m.period, title: m.title })
              }}
              onPointerOut={() => setHoverNode(null)}
              onClick={(e) => {
                e.stopPropagation()
                onSelect()
              }}
            >
              <sphereGeometry args={[active ? 0.075 : 0.055, 16, 16]} />
              <meshBasicMaterial
                color={color}
                transparent
                opacity={dim ? 0.2 : 1}
                toneMapped={false}
              />
            </mesh>
            <mesh scale={2.6}>
              <sphereGeometry args={[active ? 0.075 : 0.055, 16, 16]} />
              <meshBasicMaterial
                color={color}
                transparent
                opacity={dim ? 0.02 : 0.16}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>

            {Array.from({ length: Math.min(m.evidence, 3) }).map((_, k) => (
              <mesh key={k} position={[p.x + 0.07 + k * 0.06, p.y + 0.09, p.z + 0.07]}>
                <sphereGeometry args={[0.013, 6, 6]} />
                <meshBasicMaterial color="#E9DFC7" transparent opacity={dim ? 0.1 : 0.75} />
              </mesh>
            ))}

            {active && (
              <Html
                position={[0, -0.24, 0]}
                center
                distanceFactor={11}
                style={{ pointerEvents: 'none' }}
              >
                <div className="whitespace-nowrap font-mono text-[8px] text-paper/45">
                  {m.period}
                </div>
              </Html>
            )}
          </group>
        )
      })}

      <Html
        position={[end.x * 1.02, end.y + 0.42, end.z * 1.02]}
        center
        distanceFactor={10}
        style={{ pointerEvents: 'none' }}
      >
        <div
          className={`whitespace-nowrap rounded-sm border px-1.5 py-0.5 font-mono text-[9px] ${
            active
              ? 'border-paper/40 bg-paper text-ink'
              : 'border-paper/25 bg-[#0B0A08]/85 text-paper/75'
          }`}
        >
          {branch.short}
          {branch.fit != null ? ` · ${Math.round(branch.fit)}%` : ''}
        </div>
      </Html>

      {hoverNode && (
        <Html
          position={[hoverNode.pos.x, hoverNode.pos.y + 0.3, hoverNode.pos.z]}
          center
          distanceFactor={9}
          style={{ pointerEvents: 'none' }}
        >
          <div className="w-[170px] rounded-sm border border-paper/20 bg-[#0B0A08]/95 px-2 py-1.5 shadow-xl backdrop-blur">
            <div className="font-mono text-[8px] tracking-[0.15em] text-brass/80">
              {hoverNode.period}
            </div>
            <div className="mt-0.5 text-[10px] leading-4 text-paper/80">{hoverNode.title}</div>
          </div>
        </Html>
      )}
    </group>
  )
}

function SelectedCard({
  branch,
  onTheater,
  onExperiments,
  busy,
}: {
  branch: SpaceBranch
  onTheater: (id: string) => void
  onExperiments: (id: string) => void
  busy?: boolean
}) {
  return (
    <div className="sheet p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="label-xs text-ink/40">SELECTED BRANCH</div>
          <div className="mt-1 font-serif text-lg leading-tight text-ink">{branch.label}</div>
        </div>
        {branch.fit != null && <Stamp tone="red">{Math.round(branch.fit)}%</Stamp>}
      </div>

      <p className="mt-3 text-[12px] leading-6 text-ink/70">{branch.thesis}</p>

      <div className="mt-3 space-y-2 border-t border-ink/10 pt-3">
        {branch.milestones.map((m, i) => (
          <div key={i} className="flex gap-2 text-[11px] leading-5">
            <span className="w-9 shrink-0 font-mono text-[9px] text-ink/40">{m.period}</span>
            <span className="text-ink/75">{m.title}</span>
          </div>
        ))}
      </div>

      <div className="mt-4 flex gap-2">
        <button
          onClick={() => onTheater(branch.id)}
          disabled={busy}
          className="btn-ink inline-flex flex-1 items-center justify-center gap-1.5 !px-2 !py-2 text-[11px] disabled:opacity-50"
        >
          <Gavel className="h-3.5 w-3.5" />
          开庭
        </button>
        <button
          onClick={() => onExperiments(branch.id)}
          disabled={busy}
          className="btn-ghost inline-flex flex-1 items-center justify-center gap-1.5 !px-2 !py-2 text-[11px] disabled:opacity-50"
        >
          <FlaskConical className="h-3.5 w-3.5" />
          实验
        </button>
      </div>
    </div>
  )
}

function CameraRig() {
  const { camera, size } = useThree()

  useEffect(() => {
    const aspect = size.width / Math.max(size.height, 1)
    const narrow = aspect < 0.9
    const cam = camera as THREE.PerspectiveCamera
    cam.position.set(0, narrow ? 5.2 : 3.4, narrow ? 14.2 : 9.2)
    cam.fov = narrow ? 55 : 42
    cam.updateProjectionMatrix()
    cam.lookAt(0, 0.2, -1.2)
  }, [camera, size.width, size.height])

  return null
}

export default function DecisionSpace({
  decision,
  onSelect,
  onTheater,
  onExperiments,
  onBack,
  busy,
}: Props) {
  const [picked, setPicked] = useState<string | null>(null)
  const branches = useMemo(() => buildBranches(decision), [decision])
  const current = branches.find((b) => b.id === picked) || null
  const nodeCount = branches.reduce((n, b) => n + b.milestones.length, 0)

  const selectBranch = (id: string) => {
    setPicked(id)
    onSelect(id)
  }

  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-16 pt-6 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <div className="label text-brass">ACT 02 · 推演</div>
          <h1 className="headline mt-3 text-3xl leading-[1.15] text-paper sm:text-5xl">
            把四条未来，
            <br className="hidden sm:block" />
            放进同一个空间。
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-7 text-paper/50">
            拖拽旋转，点击任意一条分支——它的节点、证据与代价会在这里展开。
          </p>
        </div>
        <button
          onClick={onBack}
          className="btn-ghost-dark inline-flex items-center gap-2"
        >
          <ChevronLeft className="h-4 w-4" />
          返回档案板
        </button>
      </div>

      <div className="mt-7 grid gap-4 min-[1080px]:grid-cols-[minmax(0,1fr)_320px]">
        <div
          className="relative h-[60vh] min-h-[460px] overflow-hidden border border-paper/10 bg-[#05070A] min-[1080px]:h-[560px]"
          style={{
            background:
              'radial-gradient(ellipse at 50% 32%, #151C27 0%, #05070A 58%, #030405 100%)',
          }}
        >
          <Canvas
            dpr={[1, 1.8]}
            camera={{ position: [0, 3.4, 9.2], fov: 42 }}
            gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          >
            <fog attach="fog" args={['#05070A', 12, 26]} />
        <CameraRig />

            <ambientLight intensity={0.85} />
            <directionalLight position={[4, 6, 5]} intensity={1.5} color="#E9DFC7" />
            <pointLight position={[-3, 1.2, 0]} intensity={36} distance={8} color="#C1272D" />
            <pointLight position={[3, 2.4, -2]} intensity={28} distance={9} color="#2F4F63" />
            <pointLight position={[0, 1.6, 2]} intensity={22} distance={7} color="#B08D57" />

            <gridHelper args={[26, 26, '#3A2E22', '#1A1510']} position={[0, -0.75, 0]} />

            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.74, -1.2]}>
              <ringGeometry args={[3.2, 3.23, 96]} />
              <meshBasicMaterial
                color="#C1272D"
                transparent
                opacity={0.28}
                side={THREE.DoubleSide}
                toneMapped={false}
              />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.74, -1.2]}>
              <ringGeometry args={[4.6, 4.62, 96]} />
              <meshBasicMaterial
                color="#2F4F63"
                transparent
                opacity={0.2}
                side={THREE.DoubleSide}
                toneMapped={false}
              />
            </mesh>

            <Sparkles
              count={70}
              scale={[14, 4.5, 9]}
              size={1.8}
              speed={0.25}
              opacity={0.5}
              color="#D6B77E"
            />

            <NowNode />

            {branches.map((b, i) => (
              <BranchPath
                key={b.id}
                branch={b}
                index={i}
                total={branches.length}
                active={picked === b.id}
                anySelected={!!picked}
                onSelect={() => selectBranch(b.id)}
              />
            ))}

            <OrbitControls
              enableDamping
              dampingFactor={0.06}
              enablePan={false}
              minDistance={6}
              maxDistance={18}
              maxPolarAngle={Math.PI * 0.55}
              autoRotate={!picked}
              autoRotateSpeed={0.3}
              target={[0, 0.2, -1.2]}
            />
          </Canvas>

          <div className="pointer-events-none absolute inset-0 z-10">
            <div className="absolute left-3 top-3 h-5 w-5 border-l border-t border-brass/50" />
            <div className="absolute right-3 top-3 h-5 w-5 border-r border-t border-brass/50" />
            <div className="absolute bottom-3 left-3 h-5 w-5 border-b border-l border-brass/50" />
            <div className="absolute bottom-3 right-3 h-5 w-5 border-b border-r border-brass/50" />
            <div
              className="absolute inset-0 opacity-[0.05]"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(0deg, transparent 0, transparent 2px, #E9DFC7 2px, #E9DFC7 3px)',
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse at 50% 45%, transparent 42%, rgba(3,4,6,0.6) 100%)',
              }}
            />
          </div>

          <div className="pointer-events-none absolute left-5 top-4 z-20">
            <div className="font-mono text-[9px] uppercase tracking-[0.35em] text-brass/70">
              DECISION SPACE
            </div>
            <div className="mt-1 font-serif text-lg text-paper">决策推演空间</div>
          </div>

          <div className="pointer-events-none absolute right-5 top-4 z-20 hidden text-right font-mono text-[9px] text-paper/35 sm:block">
            <div>SIM ENGINE v0.1</div>
            <div className="mt-1">
              BRANCHES {String(branches.length).padStart(2, '0')} / NODES{' '}
              {String(nodeCount).padStart(2, '0')}
            </div>
          </div>

          <div className="absolute bottom-3 left-3 right-3 z-20 grid grid-cols-2 gap-1.5 sm:bottom-4 sm:left-5 sm:right-auto sm:flex sm:max-w-[72%] sm:flex-wrap sm:gap-x-2.5 sm:gap-y-1.5">
            {branches.map((b, i) => (
              <button
                key={b.id}
                onClick={() => selectBranch(b.id)}
                className={`flex items-center justify-center gap-1.5 rounded-sm border bg-stage/55 px-2 py-1 font-mono text-[10px] backdrop-blur-[2px] transition sm:text-[9px] ${
                  picked === b.id
                    ? 'border-paper/40 bg-paper/10 text-paper'
                    : 'border-paper/10 text-paper/40 hover:text-paper/75'
                }`}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: spaceColor(i) }}
                />
                {b.short}
              </button>
            ))}
          </div>

          <div className="pointer-events-none absolute bottom-4 right-5 z-20 hidden font-mono text-[9px] text-paper/30 sm:block">
            拖拽旋转 · 滚轮缩放 · 点击分支
          </div>
        </div>

        <aside className="space-y-3">
          {current ? (
            <SelectedCard
              branch={current}
              onTheater={onTheater}
              onExperiments={onExperiments}
              busy={busy}
            />
          ) : (
            <div className="sheet p-4">
              <div className="label-xs text-ink/40">SELECT A BRANCH</div>
              <div className="mt-2 font-serif text-lg leading-tight text-ink">
                先点一条路，再翻开它。
              </div>
              <p className="mt-2 text-[12px] leading-6 text-ink/60">
                四条分支都在同一个空间里。点击任意一条发光的线，或点击下方图例。
              </p>
              <div className="mt-3 space-y-1.5 border-t border-ink/10 pt-3">
                {branches.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => selectBranch(b.id)}
                    className="flex w-full items-center justify-between gap-2 text-left"
                  >
                    <span className="flex items-center gap-2 text-[12px] text-ink/75">
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: b.color }}
                      />
                      {b.short}
                    </span>
                    {b.fit != null && (
                      <span className="font-mono text-[10px] text-ink/40">
                        {Math.round(b.fit)}%
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="border border-paper/10 bg-stage-2/60 p-4">
            <div className="label-xs text-paper/35">HOW TO READ</div>
            <ul className="mt-2 space-y-1.5 text-[11px] leading-5 text-paper/45">
              <li>线的颜色 = 一条未来</li>
              <li>节点 = 一个可以提前验证的假设</li>
              <li>白点 = 证据；点击分支查看完整档案</li>
            </ul>
          </div>

          <div className="border border-paper/10 bg-stage-2/60 p-4">
            <div className="label-xs text-paper/35">STRUCTURAL FACT</div>
            <p className="mt-2 text-[11px] leading-5 text-paper/45">
              四条路都通向毕业。区别不是「哪条正确」，而是每条路要你付出的代价，以及你是否愿意先做一次便宜的实验。
            </p>
          </div>
        </aside>
      </div>

      <div className="mt-4 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.25em] text-paper/25">
        <span>DRAG TO ORBIT · SCROLL TO ZOOM · CLICK A BRANCH</span>
        <span className="hidden sm:inline">未定稿 · SIMULATION ENGINE</span>
      </div>
    </div>
  )
}
