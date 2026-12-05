import { useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, CheckCircle2, Download, FileText, FlaskConical, History, PenLine, TrendingDown, TrendingUp } from 'lucide-react'
import { api } from '../api'
import type { Decision, JournalEntry, LetterResponse, Quality } from '../types'
import { assumptionById, cn, formatDate, optionById, pct } from '../lib'
import { ConfidenceBar, Stamp } from './ui'
import ReportCard from './ReportCard'
import VersionReplay from './VersionReplay'

const QUALITY_DIMS: { key: keyof Omit<Quality, 'overall' | 'advice'>; label: string }[] = [
  { key: 'framing', label: '问题框定' },
  { key: 'evidence', label: '证据支撑' },
  { key: 'assumptions', label: '假设校准' },
  { key: 'experiments', label: '实验验证' },
  { key: 'alternatives', label: '选项探索' },
  { key: 'failure', label: '退路准备' },
]

function qualityTone(value: number) {
  return value >= 70 ? 'bg-moss' : value >= 50 ? 'bg-gold' : 'bg-red'
}

export default function Journal({
  decision,
  onBack,
  onExport,
  onExperiments,
}: {
  decision: Decision
  onBack: () => void
  onExport: () => void
  onExperiments: () => void
}) {
  const chosen = optionById(decision, decision.state.chosen_option)
  const done = decision.state.experiments.filter((e) => e.status === 'done').length
  const total = decision.state.experiments.length
  const quality = decision.state.quality
  const [letter, setLetter] = useState<LetterResponse | null>(null)
  const [letterBusy, setLetterBusy] = useState(false)
  const [letterError, setLetterError] = useState<string | null>(null)
  const [reportOpen, setReportOpen] = useState(false)
  const [replayOpen, setReplayOpen] = useState(false)

  const writeLetter = async () => {
    setLetterBusy(true)
    setLetterError(null)
    try {
      setLetter(await api.explain(decision.id))
    } catch (e) {
      setLetterError(e instanceof Error ? e.message : '写信失败')
    } finally {
      setLetterBusy(false)
    }
  }

  return (
    <div className="relative mx-auto max-w-7xl px-5 py-8 sm:px-8">
      <div className="stage-light pointer-events-none absolute inset-x-0 top-0 h-[380px]" />
      <button onClick={onBack} className="btn-ghost-dark mb-6 -ml-2">
        <ArrowLeft className="h-4 w-4" />
        回到驾驶舱
      </button>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Stamp tone="blue">决策日志</Stamp>
            <span className="chip">{decision.version}</span>
            <span className="chip">{decision.state.journal.length} 条修订</span>
          </div>
          <h1 className="mt-4 text-balance font-serif text-3xl leading-tight text-paper sm:text-5xl">
            一份稿子的修订记录。
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-paper/55">
            每一次实验、每一次选择，都会留下痕迹。几个月后回看，你会知道是哪条证据改变了你的想法。
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setReportOpen(true)} className="btn-ghost-dark shrink-0 text-xs">
            <FileText className="h-3.5 w-3.5" />
            决策体检报告
          </button>
          <button onClick={() => setReplayOpen(true)} className="btn-ghost-dark shrink-0 text-xs">
            <History className="h-3.5 w-3.5" />
            版本回放
          </button>
          <button onClick={onExport} className="btn-ghost-dark shrink-0 text-xs">
            <Download className="h-3.5 w-3.5" />
            导出 Markdown
          </button>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.4fr_.6fr]">
        <div>
          <div className="sheet p-5 sm:p-6">
            <div className="label-xs mb-3">修订时间线</div>
            <div className="relative space-y-0 border-l border-ink/20 pl-5">
              {decision.state.journal.map((entry, i) => (
                <JournalRow key={entry.id} entry={entry} index={i} decision={decision} />
              ))}
            </div>
            {decision.state.journal.length === 0 && (
              <p className="mt-3 text-sm text-ink/50">还没有修订。去完成一个实验，让稿子开始变化。</p>
            )}
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            <button onClick={onExperiments} className="btn-seal text-xs">
              <FlaskConical className="h-3.5 w-3.5" />
              去实验场
            </button>
            <button onClick={onBack} className="btn-ghost-dark text-xs">
              回到驾驶舱
            </button>
          </div>

          <div className="mt-6 border border-dashed border-paper/15 bg-paper/[0.02] p-5">
            <div className="flex items-center justify-between">
              <span className="label text-paper/40">NEXT REVISION</span>
              <span className="font-mono text-[10px] text-paper/25">待写</span>
            </div>
            <p className="mt-3 font-serif text-2xl leading-snug text-paper/75">
              下一次修订，等你带着实验结果回来。
            </p>
            <ul className="mt-4 space-y-1.5 text-xs leading-6 text-paper/35">
              <li>· 完成一个最便宜的实验</li>
              <li>· 校准一条假设的置信度</li>
              <li>· 回到剧场，听完另一种立场</li>
            </ul>
          </div>
        </div>

        <aside className="space-y-4">
          {quality && (
            <div className="sheet p-4">
              <div className="flex items-center justify-between">
                <span className="label-xs">决策质量 · 6 维</span>
                <Stamp tone="blue">纸面评分</Stamp>
              </div>
              <div className="mt-2 flex items-end gap-2">
                <span className="font-serif text-5xl leading-none">{quality.overall}</span>
                <span className="pb-1 font-mono text-[10px] text-ink-faint">/ 100</span>
              </div>
              <p className="mt-2 text-[10px] leading-relaxed text-ink-faint">
                这不是对你人的评分，是这份稿子的证据密度。
              </p>
              <div className="mt-4 space-y-2.5">
                {QUALITY_DIMS.map((d) => {
                  const value = quality[d.key]
                  return (
                    <div key={d.key}>
                      <div className="flex items-baseline justify-between">
                        <span className="text-[11px] text-ink-soft">{d.label}</span>
                        <span className="font-mono text-[10px] text-ink-faint">{value}</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full bg-ink/10">
                        <div
                          className={cn('h-full transition-all duration-500', qualityTone(value))}
                          style={{ width: `${value}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
              <p className="mt-3 border-t border-ink/15 pt-2 text-[11px] leading-relaxed text-ink-soft">
                <span className="font-semibold text-red">建议 · </span>
                {quality.advice}
              </p>
            </div>
          )}

          <div className="sheet p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="label-xs">给未来的信</span>
              <Stamp tone="red">未寄出</Stamp>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-ink/50">
              不预测结果，只把此刻的假设和一个两周实验写下来。
            </p>
            {!letter && (
              <button
                onClick={() => void writeLetter()}
                disabled={letterBusy}
                className="btn-ink mt-3 inline-flex w-full items-center justify-center gap-2 text-xs disabled:opacity-40"
              >
                <PenLine className="h-3.5 w-3.5" />
                {letterBusy ? '正在写…' : '写一封给未来的信'}
              </button>
            )}
            {letterError && <p className="mt-2 text-[11px] leading-relaxed text-red">{letterError}</p>}
            {letter && (
              <div className="mt-3">
                <p className="whitespace-pre-line border-l-2 border-red/40 pl-3 font-serif text-[13px] leading-7 text-ink/80">
                  {letter.letter}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="chip text-[10px]">{letter.source === 'glm' ? 'GLM 生成' : '本地模板'}</span>
                  {letter.note && <span className="text-[10px] text-ink/40">{letter.note}</span>}
                </div>
                <button
                  onClick={() => void writeLetter()}
                  disabled={letterBusy}
                  className="mt-2 text-[10px] text-red underline underline-offset-2 disabled:opacity-40"
                >
                  重写
                </button>
              </div>
            )}
          </div>

          <div className="sheet p-4">
            <div className="flex items-center justify-between">
              <span className="label-xs">当前状态</span>
              <span className="font-mono text-[10px] text-ink-faint">{decision.version}</span>
            </div>
            <div className="mt-3 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-ink-soft">已完成实验</span>
                <span className="font-mono">{done}/{total}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-soft">当前选择</span>
                <span className="max-w-[55%] text-right text-xs">{chosen ? chosen.short : '尚未落笔'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-soft">决策稿版本</span>
                <span className="font-mono">{decision.version}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-soft">决策清晰度</span>
                <span className="font-mono">{decision.state.clarity?.score ?? 0}/100</span>
              </div>
            </div>
          </div>

          <div className="sheet p-4">
            <div className="label-xs mb-3">假设校准</div>
            <div className="space-y-3">
              {decision.scenario.assumptions.map((a) => {
                const st = decision.state.assumptions.find((x) => x.id === a.id)
                const now = st?.confidence ?? a.confidence
                const delta = Math.round((now - a.confidence) * 100)
                return (
                  <div key={a.id}>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] leading-relaxed text-ink">{a.text}</span>
                      <span
                        className={cn(
                          'shrink-0 font-mono text-[10px]',
                          delta > 0 ? 'text-moss' : delta < 0 ? 'text-red' : 'text-ink-faint',
                        )}
                      >
                        {delta !== 0 ? `${delta > 0 ? '+' : ''}${delta}` : ''}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <ConfidenceBar value={now} />
                      <span className="w-8 text-right font-mono text-[10px] text-ink-faint">{pct(now)}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="sheet p-4 text-xs leading-relaxed text-ink/65">
            <span className="font-semibold text-red">下一步 · </span>
            {chosen
              ? '带着一个实验回来，看看这条选择是否还站得住。'
              : '先别落笔。去实验场，用两周换一个更真实的判断。'}
          </div>
        </aside>
      </div>
      <ReportCard open={reportOpen} onClose={() => setReportOpen(false)} decision={decision} />
      <VersionReplay open={replayOpen} onClose={() => setReplayOpen(false)} decision={decision} />
    </div>
  )
}

function JournalRow({ entry, index, decision }: { entry: JournalEntry; index: number; decision: Decision }) {
  const Icon = entry.kind === 'experiment' ? FlaskConical : entry.kind === 'choose' ? CheckCircle2 : PenLine
  const iconColor = entry.kind === 'experiment' ? 'text-moss' : entry.kind === 'choose' ? 'text-red' : 'text-blue'
  const payload = entry.payload as { changes?: { id: string; before: number; after: number }[] }

  return (
    <motion.div
      initial={false}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3, delay: index * 0.04 }}
      className="relative pb-6"
    >
      <span className="absolute -left-[26px] top-1 flex h-4 w-4 items-center justify-center rounded-full border border-ink/20 bg-paper">
        <Icon className={cn('h-2.5 w-2.5', iconColor)} />
      </span>
      <div className="flex flex-wrap items-baseline gap-2">
        <span className="font-mono text-[10px] text-ink-faint">{formatDate(entry.created_at)}</span>
        <span className="text-sm font-semibold">{entry.title}</span>
      </div>
      <p className="mt-1 text-sm leading-relaxed text-ink-soft">{entry.body}</p>

      {payload.changes && payload.changes.length > 0 && (
        <div className="mt-2 space-y-1">
          {payload.changes.map((c) => {
            const a = assumptionById(decision, c.id)
            if (!a) return null
            const up = c.after > c.before
            return (
              <div key={c.id} className="flex items-start gap-2 text-[11px] text-ink-soft">
                {up ? <TrendingUp className="mt-0.5 h-3 w-3 shrink-0 text-moss" /> : <TrendingDown className="mt-0.5 h-3 w-3 shrink-0 text-red" />}
                <span className="flex-1">{a.text}</span>
                <span className="font-mono text-[10px] text-ink-faint">
                  {pct(c.before)} → {pct(c.after)}
                </span>
              </div>
            )
          })}
        </div>
      )}
    </motion.div>
  )
}
