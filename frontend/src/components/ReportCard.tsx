import { useMemo } from 'react'
import { Download, X } from 'lucide-react'
import type { Decision, Quality } from '../types'
import { Stamp } from './ui'

type Dim = { key: keyof Omit<Quality, 'overall' | 'advice'>; label: string }

const DIMS: Dim[] = [
  { key: 'framing', label: '问题框定' },
  { key: 'evidence', label: '证据支撑' },
  { key: 'assumptions', label: '假设校准' },
  { key: 'experiments', label: '实验验证' },
  { key: 'alternatives', label: '选项探索' },
  { key: 'failure', label: '退路准备' },
]

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const lines: string[] = []
  let line = ''
  for (const char of text) {
    const next = line + char
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line)
      line = char
    } else {
      line = next
    }
  }
  if (line) lines.push(line)
  return lines
}

function radarPoint(index: number, ratio: number, cx: number, cy: number, radius: number) {
  const angle = -Math.PI / 2 + (Math.PI * 2 * index) / DIMS.length
  return [cx + Math.cos(angle) * radius * ratio, cy + Math.sin(angle) * radius * ratio] as const
}

function polygon(values: number[], cx: number, cy: number, radius: number) {
  return values.map((v, i) => radarPoint(i, Math.max(0, Math.min(100, v)) / 100, cx, cy, radius).join(',')).join(' ')
}

export default function ReportCard({
  open,
  onClose,
  decision,
}: {
  open: boolean
  onClose: () => void
  decision: Decision
}) {
  const quality = decision.state.quality
  const values = DIMS.map((d) => (quality ? quality[d.key] : 0))
  const clarity = decision.state.clarity?.score ?? 0
  const tested = decision.state.assumptions.filter((a) => a.status && a.status !== 'open').length
  const totalAssumptions = decision.state.assumptions.length
  const done = decision.state.experiments.filter((e) => e.status === 'done').length
  const totalExperiments = decision.state.experiments.length
  const evidence = decision.scenario.evidence.length
  const options = decision.scenario.options.length
  const cheapest = useMemo(() => {
    const finished = new Set(decision.state.experiments.filter((e) => e.status === 'done').map((e) => e.id))
    return decision.scenario.experiments.find((e) => !finished.has(e.id)) ?? decision.scenario.experiments[0]
  }, [decision])

  if (!open) return null

  const download = () => {
    const canvas = document.createElement('canvas')
    canvas.width = 1200
    canvas.height = 1600
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#E9DFC7'
    ctx.fillRect(0, 0, 1200, 1600)
    ctx.fillStyle = 'rgba(23,19,16,0.06)'
    for (let y = 0; y < 1600; y += 6) ctx.fillRect(0, y, 1200, 1)

    ctx.fillStyle = '#C1272D'
    ctx.fillRect(80, 90, 8, 92)
    ctx.fillStyle = '#171310'
    ctx.font = '600 22px "Songti SC","STSong","Noto Serif SC",serif'
    ctx.fillText('未定稿 · DECISION CHECKUP', 120, 122)
    ctx.fillStyle = 'rgba(23,19,16,0.55)'
    ctx.font = '16px "Songti SC","STSong","Noto Serif SC",serif'
    ctx.fillText('决策体检报告 / 一页纸，带走你现在的判断状态', 120, 158)

    ctx.fillStyle = '#171310'
    ctx.font = '600 48px "Songti SC","STSong","Noto Serif SC",serif'
    const titleLines = wrap(ctx, decision.scenario.title, 980).slice(0, 3)
    titleLines.forEach((line, i) => ctx.fillText(line, 80, 290 + i * 62))

    ctx.fillStyle = '#C1272D'
    ctx.font = '600 20px "Songti SC","STSong","Noto Serif SC",serif'
    ctx.fillText(`决策清晰度 ${clarity}/100`, 80, 510)
    ctx.fillStyle = 'rgba(23,19,16,0.5)'
    ctx.font = '16px "Songti SC","STSong","Noto Serif SC",serif'
    ctx.fillText(`版本 ${decision.version} · ${new Date().toLocaleDateString('zh-CN')}`, 80, 540)

    const stats = [
      ['证据', `${evidence} 条`],
      ['已验证假设', `${tested}/${totalAssumptions}`],
      ['已完成实验', `${done}/${totalExperiments}`],
      ['已探索分支', `${options} 条`],
    ]
    stats.forEach(([label, value], i) => {
      const x = 80 + (i % 4) * 270
      const y = 620
      ctx.fillStyle = 'rgba(23,19,16,0.48)'
      ctx.font = '15px "Songti SC","STSong","Noto Serif SC",serif'
      ctx.fillText(label, x, y)
      ctx.fillStyle = '#171310'
      ctx.font = '600 34px "Songti SC","STSong","Noto Serif SC",serif'
      ctx.fillText(value, x, y + 46)
    })

    const cx = 600
    const cy = 980
    const radius = 220
    ctx.strokeStyle = 'rgba(23,19,16,0.16)'
    ctx.lineWidth = 1
    for (const ring of [0.25, 0.5, 0.75, 1]) {
      ctx.beginPath()
      DIMS.forEach((_, i) => {
        const [x, y] = radarPoint(i, ring, cx, cy, radius)
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      ctx.closePath()
      ctx.stroke()
    }
    DIMS.forEach((_, i) => {
      const [x, y] = radarPoint(i, 1, cx, cy, radius)
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.lineTo(x, y)
      ctx.stroke()
    })
    const points = values.map((v, i) => radarPoint(i, v / 100, cx, cy, radius))
    ctx.beginPath()
    points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)))
    ctx.closePath()
    ctx.fillStyle = 'rgba(193,39,45,0.18)'
    ctx.fill()
    ctx.strokeStyle = '#C1272D'
    ctx.lineWidth = 3
    ctx.stroke()
    DIMS.forEach((d, i) => {
      const [x, y] = radarPoint(i, 1.16, cx, cy, radius)
      ctx.fillStyle = '#171310'
      ctx.font = '15px "Songti SC","STSong","Noto Serif SC",serif'
      ctx.textAlign = x < cx - 10 ? 'right' : x > cx + 10 ? 'left' : 'center'
      ctx.fillText(d.label, x, y)
      ctx.fillStyle = 'rgba(23,19,16,0.45)'
      ctx.font = '12px "Songti SC","STSong","Noto Serif SC",serif'
      ctx.fillText(`${values[i]}`, x, y + 20)
    })
    ctx.textAlign = 'left'

    ctx.fillStyle = '#171310'
    ctx.font = '600 20px "Songti SC","STSong","Noto Serif SC",serif'
    ctx.fillText('最便宜的下一步', 80, 1320)
    ctx.fillStyle = 'rgba(23,19,16,0.72)'
    ctx.font = '17px "Songti SC","STSong","Noto Serif SC",serif'
    const expLines = wrap(ctx, cheapest ? `${cheapest.title}：${cheapest.action}` : '所有实验都已完成，回到驾驶舱选择下一步。', 980).slice(0, 3)
    expLines.forEach((line, i) => ctx.fillText(line, 80, 1358 + i * 28))

    ctx.fillStyle = '#C1272D'
    ctx.font = '600 18px "Songti SC","STSong","Noto Serif SC",serif'
    ctx.fillText('你的人生尚未定稿。', 80, 1480)
    ctx.fillStyle = 'rgba(23,19,16,0.5)'
    ctx.font = '14px "Songti SC","STSong","Noto Serif SC",serif'
    ctx.fillText('本报告仅代表当前稿子的状态，不代表你这个人。', 80, 1512)

    ctx.save()
    ctx.translate(1000, 1420)
    ctx.rotate(-0.16)
    ctx.strokeStyle = 'rgba(193,39,45,0.75)'
    ctx.lineWidth = 4
    ctx.strokeRect(-105, -42, 210, 84)
    ctx.fillStyle = 'rgba(193,39,45,0.75)'
    ctx.font = '600 24px "Songti SC","STSong","Noto Serif SC",serif'
    ctx.textAlign = 'center'
    ctx.fillText('未定稿', 0, 10)
    ctx.restore()

    canvas.toBlob((blob) => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = '未定稿_决策体检报告.png'
      a.click()
      URL.revokeObjectURL(url)
    }, 'image/png')
  }

  return (
    <div
      className="fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="决策体检报告"
    >
      <div
        className="sheet relative my-8 w-full max-w-4xl p-6 text-ink sm:p-9"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="关闭"
          className="absolute right-4 top-4 grid h-8 w-8 place-items-center border border-ink/15 text-ink/45 transition hover:border-ink/35 hover:text-ink"
        >
          <X className="h-4 w-4" />
        </button>
        <div className="flex items-center gap-2">
          <Stamp tone="red">体检报告</Stamp>
          <span className="font-mono text-[10px] tracking-[0.16em] text-ink/40">DECISION CHECKUP · 一页纸</span>
        </div>
        <h2 className="mt-4 text-balance font-serif text-3xl leading-tight sm:text-[40px]">
          把一次纠结，变成一张可以带走的体检单。
        </h2>
        <p className="mt-2 text-[12.5px] leading-6 text-ink/55">{decision.scenario.title}</p>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ['决策清晰度', `${clarity}/100`],
            ['证据', `${evidence} 条`],
            ['已验证假设', `${tested}/${totalAssumptions}`],
            ['已完成实验', `${done}/${totalExperiments}`],
          ].map(([label, value]) => (
            <div key={label} className="border border-ink/12 bg-paper-2/40 p-4">
              <div className="label-xs text-ink/40">{label}</div>
              <div className="mt-1 font-serif text-3xl leading-none">{value}</div>
            </div>
          ))}
        </div>

        <div className="mt-5 grid items-center gap-5 sm:grid-cols-[1fr_1fr]">
          <svg viewBox="0 0 300 300" className="mx-auto w-full max-w-[340px]" role="img" aria-label="决策质量雷达图">
            {[0.25, 0.5, 0.75, 1].map((ring) => (
              <polygon
                key={ring}
                points={DIMS.map((_, i) => radarPoint(i, ring, 150, 150, 105).join(',')).join(' ')}
                fill="none"
                stroke="rgba(23,19,16,0.15)"
                strokeWidth="1"
              />
            ))}
            {DIMS.map((_, i) => {
              const [x, y] = radarPoint(i, 1, 150, 150, 105)
              return <line key={i} x1="150" y1="150" x2={x} y2={y} stroke="rgba(23,19,16,0.15)" strokeWidth="1" />
            })}
            <polygon points={polygon(values, 150, 150, 105)} fill="rgba(193,39,45,0.16)" stroke="#C1272D" strokeWidth="2" />
            {DIMS.map((d, i) => {
              const [x, y] = radarPoint(i, 1.17, 150, 150, 105)
              return (
                <text
                  key={d.key}
                  x={x}
                  y={y}
                  textAnchor={x < 140 ? 'end' : x > 160 ? 'start' : 'middle'}
                  fontSize="8"
                  fill="rgba(23,19,16,0.62)"
                >
                  {d.label}
                </text>
              )
            })}
          </svg>
          <div>
            <div className="label-xs text-ink/40">最便宜的下一步</div>
            <p className="mt-2 font-serif text-2xl leading-snug">{cheapest?.title ?? '回到驾驶舱，选择下一步。'}</p>
            <p className="mt-2 text-[13px] leading-6 text-ink/55">{cheapest?.action}</p>
            <p className="mt-4 border-l-2 border-red/60 pl-3 text-[11px] leading-6 text-ink/45">
              你的人生尚未定稿。本报告仅代表当前稿子的状态，不代表你这个人。
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 border-t border-ink/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <span className="font-mono text-[10px] text-ink/35">证据 {evidence} 条 · 分支 {options} 条 · {decision.version}</span>
          <div className="flex gap-2">
            <button onClick={onClose} className="btn-ghost text-xs">
              关闭
            </button>
            <button onClick={download} className="btn-red text-xs">
              <Download className="h-3.5 w-3.5" />
              下载 PNG
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
