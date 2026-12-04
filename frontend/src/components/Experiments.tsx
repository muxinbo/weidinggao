import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, Calendar, CheckCircle2, Circle, FlaskConical, Sparkles, Target } from 'lucide-react'
import type { Decision, Experiment } from '../types'
import { assumptionById, cn, formatDate, optionById, pct, resultLabel } from '../lib'
import { ConfidenceBar, Stamp } from './ui'

export default function Experiments({
  decision,
  optionId,
  onBack,
  onComplete,
  busy,
}: {
  decision: Decision
  optionId?: string
  onBack: () => void
  onComplete: (expId: string, result: string, note: string) => Promise<void>
  busy: boolean
}) {
  const [activeOption, setActiveOption] = useState<string>(optionId || decision.scenario.options[0].id)
  const [openResult, setOpenResult] = useState<string | null>(null)
  const [notes, setNotes] = useState<Record<string, string>>({})

  const option = optionById(decision, activeOption)
  const experiments = useMemo(() => {
    if (!option) return decision.scenario.experiments
    const allowed = new Set(option.experiment_ids)
    return decision.scenario.experiments.filter((e) => allowed.has(e.id))
  }, [decision, option])

  const done = experiments.filter((e) => decision.state.experiments.find((s) => s.id === e.id)?.status === 'done').length

  const complete = async (exp: Experiment, result: string) => {
    await onComplete(exp.id, result, notes[exp.id] || '')
    setOpenResult(null)
  }

  return (
    <div className="relative mx-auto max-w-7xl px-5 py-8 sm:px-8">
      <div className="stage-light pointer-events-none absolute inset-x-0 top-0 h-[380px]" />
      <button onClick={onBack} className="btn-ghost-dark mb-6 -ml-2">
        <ArrowLeft className="h-4 w-4" />
        回到驾驶舱
      </button>

      <div className="grid gap-6 lg:grid-cols-[1.35fr_.65fr] lg:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Stamp tone="moss">实验场</Stamp>
            <span className="chip">最小成本 · 最大信息</span>
            <span className="chip">{done}/{experiments.length} 已完成</span>
          </div>
          <h1 className="mt-4 text-balance font-serif text-3xl leading-tight text-paper sm:text-5xl">
            不要现在赌四年，
            <br />
            先花两周验证一个假设。
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-paper/55">
            每个实验都对应一条假设。完成它，决策稿会更新置信度，并留下一条可回看的日志。
          </p>
          <p className="mt-2 max-w-2xl text-xs leading-6 text-red-soft/75">
            实验不是收藏，是这周要做的一件事。选一个，先给它一个具体时间，再去约人、查岗位或算成本。
          </p>
        </div>
        <div className="sheet p-4">
          <div className="label-xs">实验进度</div>
          <div className="mt-2 flex items-end justify-between">
            <span className="font-serif text-4xl">{done}</span>
            <span className="pb-1 text-sm text-ink-faint">/ {experiments.length}</span>
          </div>
          <div className="mt-2 h-2 w-full bg-ink/10">
            <div className="h-full bg-moss transition-all duration-500" style={{ width: `${experiments.length ? (done / experiments.length) * 100 : 0}%` }} />
          </div>
          <div className="mt-2 text-[11px] text-ink-faint">每完成一个，决策稿版本 +0.1</div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-1.5 border-b border-paper/10 pb-3">
        {decision.scenario.options.map((o) => (
          <button
            key={o.id}
            onClick={() => setActiveOption(o.id)}
            className={cn(
              'border px-3 py-1.5 text-xs transition',
              activeOption === o.id
                ? 'border-red/60 bg-red/10 text-red-soft'
                : 'border-paper/15 text-paper/55 hover:border-paper/30 hover:text-paper/80',
            )}
          >
            {o.short}
            <span className="ml-2 font-mono text-[10px] text-paper/35">
              {o.experiment_ids.length}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_.5fr]">
        <div className="space-y-3">
          {experiments.map((exp, index) => {
            const st = decision.state.experiments.find((s) => s.id === exp.id)
            const isDone = st?.status === 'done'
            const tests = exp.tests
              .map((id) => assumptionById(decision, id))
              .filter(Boolean)
            const conf = (id: string) => decision.state.assumptions.find((a) => a.id === id)?.confidence ?? 0
            return (
              <motion.div
                key={exp.id}
                initial={false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.04 }}
                className={cn('sheet p-5', isDone && 'opacity-80')}
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-ink/15 bg-paper/60 text-lg">
                    {exp.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg leading-snug">{exp.title}</h3>
                      {isDone ? (
                        <span className="stamp-moss text-[9px]">已完成</span>
                      ) : (
                        <span className="chip text-[10px]">待验证</span>
                      )}
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-ink-soft">{exp.action}</p>
                  </div>
                </div>

                <div className="mt-3 grid gap-2 text-xs sm:grid-cols-3">
                  <div className="flex items-center gap-1.5 text-ink-soft">
                    <Target className="h-3.5 w-3.5 text-red" />
                    成本 · {exp.cost}
                  </div>
                  <div className="flex items-center gap-1.5 text-ink-soft">
                    <Calendar className="h-3.5 w-3.5 text-blue" />
                    截止 · {exp.deadline}
                  </div>
                  <div className="flex items-center gap-1.5 text-ink-soft">
                    <Sparkles className="h-3.5 w-3.5 text-gold" />
                    信号 · {exp.signal}
                  </div>
                </div>

                <div className="mt-3 border-t border-ink/10 pt-3">
                  <div className="label-xs mb-2">它验证的假设</div>
                  <div className="space-y-1.5">
                    {tests.map((a) => (
                      <div key={a!.id} className="flex items-center gap-2">
                        <span className="flex-1 text-[11px] leading-relaxed text-ink-soft">{a!.text}</span>
                        <div className="w-16">
                          <ConfidenceBar value={conf(a!.id)} />
                        </div>
                        <span className="w-8 text-right font-mono text-[10px] text-ink-faint">{pct(conf(a!.id))}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {isDone ? (
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-ink/10 pt-3 text-[11px] text-ink-soft">
                    <CheckCircle2 className="h-3.5 w-3.5 text-moss" />
                    <span>结果：{resultLabel(st?.result)}</span>
                    {st?.note && <span className="text-ink-faint">· {st.note}</span>}
                    {st?.completed_at && <span className="text-ink-faint">· {formatDate(st.completed_at)}</span>}
                  </div>
                ) : openResult === exp.id ? (
                  <div className="mt-3 border-t border-ink/10 pt-3">
                    <textarea
                      value={notes[exp.id] || ''}
                      onChange={(e) => setNotes((n) => ({ ...n, [exp.id]: e.target.value }))}
                      rows={2}
                      placeholder="记录你观察到的事实（可选）"
                      className="w-full resize-none border border-ink/20 bg-paper/50 px-2.5 py-2 text-xs leading-relaxed outline-none focus:border-red"
                    />
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <button disabled={busy} onClick={() => complete(exp, 'confirmed')} className="btn-ghost text-[11px]">
                        支持了假设
                      </button>
                      <button disabled={busy} onClick={() => complete(exp, 'refuted')} className="btn-ghost text-[11px]">
                        推翻了假设
                      </button>
                      <button disabled={busy} onClick={() => complete(exp, 'partial')} className="btn-ghost text-[11px]">
                        部分修正
                      </button>
                      <button onClick={() => setOpenResult(null)} className="btn-quiet text-[11px]">
                        取消
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 border-t border-ink/10 pt-3">
                    <button onClick={() => setOpenResult(exp.id)} className="btn-ink text-[11px]">
                      <Circle className="h-3 w-3" />
                      我完成了这个实验
                    </button>
                  </div>
                )}
              </motion.div>
            )
          })}
        </div>

        <aside className="space-y-4">
          <div className="sheet p-4">
            <div className="flex items-center gap-2">
              <FlaskConical className="h-4 w-4 text-moss" />
              <span className="label-xs">实验会改变什么</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-ink-soft">
              完成实验后，相关假设的置信度会上升或下降，决策稿版本 +0.1，并写入决策日志。你可以在驾驶舱里看到变化。
            </p>
          </div>

          <div className="sheet p-4">
            <div className="label-xs mb-2">当前假设</div>
            <div className="space-y-2.5">
              {decision.scenario.assumptions.map((a) => {
                const c = decision.state.assumptions.find((x) => x.id === a.id)?.confidence ?? a.confidence
                return (
                  <div key={a.id}>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] leading-relaxed text-ink">{a.text}</span>
                      <span className="shrink-0 font-mono text-[10px] text-ink-faint">{pct(c)}</span>
                    </div>
                    <ConfidenceBar value={c} className="mt-1" />
                  </div>
                )
              })}
            </div>
          </div>

          <div className="sheet p-4 text-xs leading-relaxed text-ink/65">
            <span className="font-semibold text-red">原则 · </span>
            实验不是“证明我是对的”，而是“花最少的钱，知道自己错在哪”。
          </div>
        </aside>
      </div>
    </div>
  )
}
