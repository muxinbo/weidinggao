import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { X, Play, Pause, History, FlaskConical, CheckCircle2, PenLine, TrendingUp, TrendingDown, ShieldCheck, ShieldAlert } from 'lucide-react'
import type { Decision, JournalEntry, VerifyResponse } from '../types'
import { api } from '../api'
import { assumptionById, cn, formatDate, optionById, pct } from '../lib'
import { ConfidenceBar, InkRule, SectionTitle, Stamp } from './ui'

interface Props {
  open: boolean
  onClose: () => void
  decision: Decision
}

// 推导版本号：created = v0.1，之后每个 entry +0.1
function versionForIndex(i: number) {
  return `v0.${i + 1}`
}

// 解析 payload 中的 changes
function getChanges(entry: JournalEntry): { id: string; before: number; after: number }[] {
  const p = entry.payload as { changes?: { id: string; before: number; after: number }[] }
  return p?.changes ?? []
}

function getResult(entry: JournalEntry): string | null {
  const p = entry.payload as { result?: string | null }
  return p?.result ?? null
}

function getOptionId(entry: JournalEntry): string | null {
  const p = entry.payload as { option_id?: string | null }
  return p?.option_id ?? null
}

const RESULT_LABEL: Record<string, string> = {
  confirmed: '支持',
  refuted: '推翻',
  partial: '部分修正',
}

const RESULT_TONE: Record<string, 'moss' | 'red' | 'blue'> = {
  confirmed: 'moss',
  refuted: 'red',
  partial: 'blue',
}

const KIND_ICON: Record<string, typeof PenLine> = {
  created: PenLine,
  experiment: FlaskConical,
  choose: CheckCircle2,
  custom: History,
}

const KIND_LABEL: Record<string, string> = {
  created: '起稿',
  experiment: '实验',
  choose: '落笔',
  custom: '修订',
}

export default function VersionReplay({ open, onClose, decision }: Props) {
  const journal = decision.state.journal
  const [selectedIdx, setSelectedIdx] = useState(0)
  const [aIdx, setAIdx] = useState(0)
  const [bIdx, setBIdx] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [verify, setVerify] = useState<VerifyResponse | null>(null)
  const intervalRef = useRef<number | null>(null)

  // 当 open 变化时重置
  useEffect(() => {
    if (open) {
      setSelectedIdx(0)
      setAIdx(0)
      setBIdx(journal.length - 1 >= 0 ? journal.length - 1 : 0)
      setPlaying(false)
    }
  }, [open, journal.length])

  // Verify the tamper-evident revision chain when the modal opens.
  useEffect(() => {
    if (!open) return
    let alive = true
    setVerify(null)
    api
      .verifyDecision(decision.id)
      .then((r) => {
        if (alive) setVerify(r)
      })
      .catch(() => {
        if (alive) setVerify(null)
      })
    return () => {
      alive = false
    }
  }, [open, decision.id])

  // Esc 关闭
  useEffect(() => {
    if (!open) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [open, onClose])

  // 播放逻辑
  const stopPlay = useCallback(() => {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
    setPlaying(false)
  }, [])

  const togglePlay = useCallback(() => {
    if (journal.length === 0) return
    if (playing) {
      stopPlay()
    } else {
      if (selectedIdx >= journal.length - 1) setSelectedIdx(0)
      setPlaying(true)
      intervalRef.current = window.setInterval(() => {
        setSelectedIdx((prev) => {
          const next = prev + 1
          if (next >= journal.length) {
            stopPlay()
            return prev
          }
          return next
        })
      }, 1200)
    }
  }, [playing, journal.length, stopPlay])

  // 卸载/关闭时清理
  useEffect(() => {
    return () => stopPlay()
  }, [stopPlay])

  useEffect(() => {
    if (!open) stopPlay()
  }, [open, stopPlay])

  // 点击遮罩关闭
  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) onClose()
  }

  const hasJournal = journal.length > 0
  const selectedEntry = hasJournal ? journal[selectedIdx] : null
  const aEntry = hasJournal ? journal[aIdx] : null
  const bEntry = hasJournal ? journal[bIdx] : null

  // ---- A/B 对照计算 ----
  const diff = useMemo(() => {
    if (!hasJournal) return null
    const from = Math.min(aIdx, bIdx)
    const to = Math.max(aIdx, bIdx)
    const asc = aIdx <= bIdx

    // 假设变化：收集 (from, to] 之间所有 changes
    const assumptionDeltas: { id: string; before: number; after: number; fromText: string; toText: string }[] = []
    const seenIds = new Set<string>()
    for (let i = from + 1; i <= to; i++) {
      if (!journal[i]) continue
      const changes = getChanges(journal[i])
      for (const c of changes) {
        if (!seenIds.has(c.id)) {
          seenIds.add(c.id)
          assumptionDeltas.push({
            id: c.id,
            before: c.before,
            after: c.after,
            fromText: assumptionById(decision, c.id)?.text ?? c.id,
            toText: assumptionById(decision, c.id)?.text ?? c.id,
          })
        }
      }
    }

    // 实验完成：from 之后的 experiment entries
    const newExperiments: JournalEntry[] = []
    for (let i = from + 1; i <= to; i++) {
      if (journal[i]?.kind === 'experiment') newExperiments.push(journal[i])
    }

    // 选择变化
    let optionChange: { from?: string | null; to?: string | null; fromLabel?: string; toLabel?: string } | null = null
    // from 版本的选择：从 from 之前的 choose entry 推导
    let fromOptionId: string | null | undefined
    for (let i = from; i >= 0; i--) {
      if (journal[i]?.kind === 'choose') {
        fromOptionId = getOptionId(journal[i])
        break
      }
    }
    if (fromOptionId === undefined) fromOptionId = null

    // to 版本的选择：从 to 之前（含 to）的 choose entry 推导；如果 to 是最后一个，也看当前 state
    let toOptionId: string | null | undefined
    for (let i = to; i >= 0; i--) {
      if (journal[i]?.kind === 'choose') {
        toOptionId = getOptionId(journal[i])
        break
      }
    }
    if (toOptionId === undefined) {
      // to 是最后一个，用当前 state
      if (to === journal.length - 1) {
        toOptionId = decision.state.chosen_option
      } else {
        toOptionId = null
      }
    }

    const fromOpt = optionById(decision, fromOptionId)
    const toOpt = optionById(decision, toOptionId)
    optionChange = {
      from: fromOptionId,
      to: toOptionId,
      fromLabel: fromOpt?.label ?? (fromOptionId ? fromOptionId : undefined),
      toLabel: toOpt?.label ?? (toOptionId ? toOptionId : undefined),
    }

    return { assumptionDeltas, newExperiments, optionChange, asc }
  }, [hasJournal, aIdx, bIdx, journal, decision])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 pt-10 sm:pt-16"
      role="dialog"
      aria-modal="true"
      aria-label="版本回放"
      onClick={handleBackdropClick}
    >
      <div className="sheet sheet-lg relative w-full max-w-5xl overflow-hidden">
        {/* 顶部标题 */}
        <div className="border-b border-ink/15 bg-[#F8F4EA] px-5 py-4 sm:px-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Stamp tone="blue">版本回放</Stamp>
                <span className="font-mono text-[10px] text-ink-faint">{decision.version}</span>
              </div>
              <h2 className="mt-3 font-serif text-2xl leading-tight text-ink sm:text-3xl">
                把这份决策稿，倒回去看。
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                不是日志列表，是每一次修订的前后对照。
              </p>
              {verify && (
                <div className="mt-3">
                  {verify.reason === 'no chain' ? (
                    <span className="chip text-ink-faint">旧版稿子 · 无哈希链</span>
                  ) : (
                    <span className={`chip ${verify.valid ? 'text-moss' : 'text-red'}`}>
                      {verify.valid ? (
                        <ShieldCheck className="h-3 w-3" />
                      ) : (
                        <ShieldAlert className="h-3 w-3" />
                      )}
                      {verify.valid
                        ? `完整性已验证 · ${verify.revisions} 次修订`
                        : `完整性异常${verify.reason ? ' · ' + verify.reason : ''}`}
                    </span>
                  )}
                </div>
              )}
            </div>
            <button
              onClick={onClose}
              className="btn-quiet -mr-1 -mt-1 p-1"
              aria-label="关闭"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {!hasJournal ? (
          // 空状态
          <div className="px-5 py-16 text-center sm:px-7">
            <History className="mx-auto h-10 w-10 text-ink/25" />
            <p className="mt-4 font-serif text-xl text-ink/55">这份稿子还没有修订。</p>
            <p className="mt-2 text-sm text-ink-faint">先去做一个实验，回放才会有内容。</p>
          </div>
        ) : (
          <>
            {/* A/B 对照区 */}
            <div className="border-b border-ink/15 px-5 py-4 sm:px-7">
              <div className="flex items-center gap-2">
                <span className="label-xs">A / B 对照</span>
                <span className="font-mono text-[10px] text-ink-faint">任选两版比一比</span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <VersionSelect
                  value={aIdx}
                  onChange={setAIdx}
                  journal={journal}
                  decisionVersion={decision.version}
                  label="A"
                  tone="blue"
                />
                <span className="text-ink-faint">→</span>
                <VersionSelect
                  value={bIdx}
                  onChange={setBIdx}
                  journal={journal}
                  decisionVersion={decision.version}
                  label="B"
                  tone="red"
                />
              </div>

              {diff && (
                <div className="mt-4 space-y-3">
                  {/* 假设变化 */}
                  {diff.assumptionDeltas.length > 0 ? (
                    <div className="rounded border border-ink/15 bg-[#F8F4EA]/60 px-3 py-2">
                      <span className="label-xs">假设变化</span>
                      <div className="mt-2 space-y-1.5">
                        {diff.assumptionDeltas.map((d) => {
                          const up = d.after > d.before
                          const Icon = up ? TrendingUp : TrendingDown
                          return (
                            <div key={d.id} className="flex items-start gap-2 text-[12px]">
                              <Icon className={cn('mt-0.5 h-3.5 w-3.5 shrink-0', up ? 'text-moss' : 'text-red')} />
                              <span className="flex-1 leading-relaxed text-ink">{d.fromText}</span>
                              <span className="font-mono text-[11px] text-ink-faint">
                                {pct(d.before)} → {pct(d.after)}
                              </span>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  ) : null}

                  {/* 实验完成 */}
                  {diff.newExperiments.length > 0 && (
                    <div className="rounded border border-ink/15 bg-[#F8F4EA]/60 px-3 py-2">
                      <span className="label-xs">新增实验</span>
                      <ul className="mt-1.5 space-y-1">
                        {diff.newExperiments.map((e) => (
                          <li key={e.id} className="flex items-center gap-2 text-[12px] text-ink">
                            <FlaskConical className="h-3 w-3 shrink-0 text-moss" />
                            <span>{e.title}</span>
                            <span className="font-mono text-[10px] text-ink-faint">{formatDate(e.created_at)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* 选择变化 */}
                  {diff.optionChange && (
                    <div className="rounded border border-ink/15 bg-[#F8F4EA]/60 px-3 py-2">
                      <span className="label-xs">选择变化</span>
                      <div className="mt-1.5 flex items-center gap-2 text-[12px] text-ink">
                        <span className="rounded bg-paper-3/50 px-2 py-0.5 font-mono text-[11px] text-ink-soft">
                          {diff.optionChange.fromLabel ?? '这一版还没有落笔'}
                        </span>
                        <span className="text-ink-faint">→</span>
                        <span className="rounded bg-paper-3/50 px-2 py-0.5 font-mono text-[11px] text-ink-soft">
                          {diff.optionChange.toLabel ?? '这一版还没有落笔'}
                        </span>
                      </div>
                    </div>
                  )}

                  {diff.assumptionDeltas.length === 0 && diff.newExperiments.length === 0 && (
                    diff.optionChange?.fromLabel === diff.optionChange?.toLabel && (
                      <p className="py-2 text-center text-xs text-ink-faint">两版之间，没有可对照的变化。</p>
                    )
                  )}
                </div>
              )}
            </div>

            {/* 播放控制 */}
            <div className="flex items-center justify-between border-b border-ink/15 bg-[#F8F4EA]/40 px-5 py-3 sm:px-7">
              <button
                onClick={togglePlay}
                className="btn-ghost inline-flex items-center gap-2 text-xs"
              >
                {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {playing ? '暂停' : '播放回放'}
              </button>
              <span className="font-mono text-[10px] text-ink-faint">
                {versionForIndex(selectedIdx)} / {decision.version}
              </span>
            </div>

            {/* 主体：左侧时间线 + 右侧详情 */}
            <div className="grid gap-0 sm:grid-cols-[280px_1fr]">
              {/* 左侧：时间线 */}
              <div className="border-b border-ink/15 bg-[#F8F4EA]/30 sm:border-b-0 sm:border-r">
                <div className="px-5 py-3 sm:px-5 sm:py-4">
                  <span className="label-xs">版本时间线</span>
                </div>
                <div className="max-h-[380px] overflow-y-auto px-2 pb-3 sm:max-h-[440px]">
                  {journal.map((entry, i) => {
                    const Icon = KIND_ICON[entry.kind] ?? PenLine
                    const isSel = i === selectedIdx
                    const changes = getChanges(entry)
                    return (
                      <button
                        key={entry.id}
                        onClick={() => setSelectedIdx(i)}
                        className={cn(
                          'group relative block w-full rounded px-3 py-2.5 text-left transition',
                          isSel ? 'bg-ink/8' : 'hover:bg-ink/4',
                        )}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              'inline-flex h-5 w-5 items-center justify-center rounded-full border',
                              isSel ? 'border-red bg-red text-paper' : 'border-ink/20 bg-paper',
                            )}
                          >
                            <Icon className="h-2.5 w-2.5" />
                          </span>
                          <span className="font-mono text-[10px] text-ink-faint">{versionForIndex(i)}</span>
                          <span className="text-[10px] text-ink-faint">· {formatDate(entry.created_at)}</span>
                        </div>
                        <div className="mt-1 pl-7 text-[12px] leading-relaxed text-ink">
                          {entry.title}
                        </div>
                        {changes.length > 0 && (
                          <span className="ml-7 mt-1 inline-block font-mono text-[10px] text-blue">
                            ±{changes.length}
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* 右侧：详情 */}
              <div className="px-5 py-5 sm:px-7 sm:py-6">
                {selectedEntry && <VersionDetail entry={selectedEntry} decision={decision} />}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

// ---- 子组件 ----

function VersionSelect({
  value,
  onChange,
  journal,
  decisionVersion,
  label,
  tone,
}: {
  value: number
  onChange: (v: number) => void
  journal: JournalEntry[]
  decisionVersion: string
  label: string
  tone: 'blue' | 'red'
}) {
  const toneCls = tone === 'red' ? 'border-red text-red' : 'border-blue text-blue'
  return (
    <div className="flex items-center gap-1.5">
      <span className={cn('inline-flex h-5 w-5 items-center justify-center rounded-full border font-mono text-[10px] font-bold', toneCls)}>
        {label}
      </span>
      <select
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="cursor-pointer rounded border border-ink/20 bg-paper px-2 py-1 text-xs text-ink focus:border-ink focus:outline-none"
      >
        {journal.map((_, i) => {
          const isLast = i === journal.length - 1
          return (
            <option key={i} value={i}>
              {versionForIndex(i)} {isLast && decisionVersion !== versionForIndex(i) ? `(→ ${decisionVersion})` : ''}
            </option>
          )
        })}
      </select>
    </div>
  )
}

function VersionDetail({ entry, decision }: { entry: JournalEntry; decision: Decision }) {
  const changes = getChanges(entry)
  const result = getResult(entry)
  const optionId = getOptionId(entry)
  const kindIcon = KIND_ICON[entry.kind] ?? PenLine
  const KindIcon = kindIcon

  const isCreated = entry.kind === 'created'

  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        <KindIcon className="h-4 w-4 text-ink-faint" />
        <span className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">
          {KIND_LABEL[entry.kind] ?? entry.kind}
        </span>
        <span className="font-mono text-[10px] text-ink-faint">· {formatDate(entry.created_at)}</span>
      </div>

      <h3 className="font-serif text-xl leading-tight text-ink">{entry.title}</h3>

      {entry.body && (
        <>
          <InkRule className="my-3" />
          <p className="text-sm leading-7 text-ink-soft">{entry.body}</p>
        </>
      )}

      {isCreated && (
        <div className="mt-4 border-l-2 border-blue/40 pl-3">
          <p className="text-xs leading-relaxed text-blue">
            这是第一版：只有问题、假设和四条路，还没有证据。
          </p>
        </div>
      )}

      {changes.length > 0 && (
        <div className="mt-5">
          <SectionTitle eyebrow="假设校准" title="这一版，哪些假设被重新加权了？" />
          <div className="space-y-3">
            {changes.map((c) => {
              const a = assumptionById(decision, c.id)
              if (!a) return null
              const up = c.after > c.before
              return (
                <div key={c.id} className="rounded border border-ink/15 bg-[#F8F4EA]/70 px-3 py-2">
                  <div className="flex items-start gap-2">
                    {up ? (
                      <TrendingUp className="mt-0.5 h-3.5 w-3.5 shrink-0 text-moss" />
                    ) : (
                      <TrendingDown className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red" />
                    )}
                    <span className="flex-1 text-[12px] leading-relaxed text-ink">{a.text}</span>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <ConfidenceBar value={c.before} className="flex-1" />
                    <span className="font-mono text-[11px] text-ink-faint">
                      {pct(c.before)}
                    </span>
                    <span className="text-ink-faint">→</span>
                    <ConfidenceBar value={c.after} className="flex-1" />
                    <span className="font-mono text-[11px] text-ink-faint">
                      {pct(c.after)}
                    </span>
                  </div>
                  <div className="mt-1 text-right">
                    <span className={cn('font-mono text-[10px]', up ? 'text-moss' : 'text-red')}>
                      {up ? '+' : ''}{Math.round((c.after - c.before) * 100)} pts
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {result && (
        <div className="mt-5">
          <SectionTitle eyebrow="实验结论" title="这条实验给出了什么信号？" />
          <Stamp tone={RESULT_TONE[result] ?? 'blue'}>{RESULT_LABEL[result] ?? result}</Stamp>
        </div>
      )}

      {optionId && (
        <div className="mt-5">
          <SectionTitle eyebrow="选择" title="落笔走向" />
          <OptionChosen optionId={optionId} decision={decision} />
        </div>
      )}

      {!isCreated && changes.length === 0 && !result && !optionId && (
        <p className="mt-4 text-xs text-ink-faint">这一版没有可展示的结构化变化。</p>
      )}
    </div>
  )
}

function OptionChosen({ optionId, decision }: { optionId: string; decision: Decision }) {
  const opt = optionById(decision, optionId)
  if (!opt) return <span className="text-xs text-ink-faint">选项不存在</span>
  return (
    <div className="rounded border border-ink/15 bg-[#F8F4EA]/70 px-3 py-2">
      <div className="flex items-center gap-2">
        <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: opt.color }} />
        <span className="font-semibold text-ink">{opt.label}</span>
        <span className="text-[11px] text-ink-faint">· {opt.short}</span>
      </div>
      <p className="mt-1 text-[12px] leading-relaxed text-ink-soft">{opt.thesis}</p>
    </div>
  )
}
