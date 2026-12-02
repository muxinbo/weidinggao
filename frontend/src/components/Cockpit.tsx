import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Download,
  FileText,
  FlaskConical,
  Gavel,
  GitBranch,
  ScrollText,
} from 'lucide-react'
import type { Decision, Dimension, Option } from '../types'
import { assumptionById, assumptionState, cn, evidenceById, optionById, pct } from '../lib'
import { ConfidenceBar, CostBars, EvidenceItem, InkRule, QuoteBlock, SectionTitle, Stamp, Stat, Timeline } from './ui'

export default function Cockpit({
  decision,
  selected,
  onSelect,
  onTheater,
  onFailure,
  onExperiments,
  onJournal,
  onChoose,
  onExport,
  busy,
}: {
  decision: Decision
  selected: string | null
  onSelect: (id: string) => void
  onTheater: (id: string) => void
  onFailure: (id: string) => void
  onExperiments: (id?: string) => void
  onJournal: () => void
  onChoose: (id: string) => void
  onExport: () => void
  busy?: boolean
}) {
  const scenario = decision.scenario
  const current = optionById(decision, selected) ?? scenario.options[0]
  const currentFit = decision.state.fit_scores?.[current.id]
  const cl = decision.state.clarity
  const done = decision.state.experiments.filter((e) => e.status === 'done').length
  const total = decision.state.experiments.length
  const chosen = optionById(decision, decision.state.chosen_option)
  const [showAllEvidence, setShowAllEvidence] = useState(false)

  const branchEvidence = useMemo(() => {
    const ids = new Set<string>()
    current.timeline.forEach((t) => t.evidence.forEach((id) => ids.add(id)))
    return Array.from(ids).map((id) => evidenceById(decision, id)).filter(Boolean)
  }, [current, decision])

  return (
    <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
      <motion.header
        initial={false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="grid gap-6 lg:grid-cols-[1.35fr_.65fr] lg:items-end"
      >
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Stamp tone="red">决策稿 · {decision.version}</Stamp>
            <span className="chip">排练中</span>
            <span className="chip">{scenario.deadline_label} · {scenario.deadline}</span>
            <span className="chip">{scenario.reversibility_label.split('：')[0]}</span>
          </div>
          <h1 className="mt-4 text-balance text-3xl leading-tight sm:text-5xl">{scenario.title}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-ink-soft">
            {scenario.subtitle} · {decision.profile.school} · {decision.profile.major} · {decision.profile.year}
          </p>
          <div className="mt-4">
            <QuoteBlock cite="你在排练开始前写下的话">{scenario.opening}</QuoteBlock>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">
          <Stat label="分支" value={scenario.options.length} hint="条未来路径" />
          <Stat label="证据" value={scenario.evidence.length} hint="条可追溯来源" />
          <Stat label="实验" value={`${done}/${total}`} hint="已完成" />
          <Stat label="假设" value={`${cl?.tested ?? 0}/${scenario.assumptions.length}`} hint="已验证 / 总数" />
        </div>
      </motion.header>

      <InkRule className="my-7" />

      <div className="grid gap-8 lg:grid-cols-[1.55fr_.85fr]">
        <div>
          <SectionTitle
            eyebrow="第一幕 · 四条未来"
            title="先不选，先把每条路看清楚。"
            desc="点击任意分支展开完整时间线。每个判断都带着证据脚注，每个角色都标注了“模拟视角”。"
            right={
              <span className="label-xs hidden sm:block">点击卡片 · 展开推演</span>
            }
          />

          <div className="grid gap-3 sm:grid-cols-2">
            {scenario.options.map((option, index) => (
              <BranchCard
                key={option.id}
                option={option}
                index={index}
                dimensions={scenario.dimensions}
                active={option.id === current.id}
                fit={decision.state.fit_scores?.[option.id]}
                onSelect={() => onSelect(option.id)}
                onTheater={() => onTheater(option.id)}
                onFailure={() => onFailure(option.id)}
                onExperiments={() => onExperiments(option.id)}
              />
            ))}
          </div>

          <div id="branch-detail" className="mt-8">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="label-xs">正在展开 · {current.short}</div>
                <h3 className="mt-1 text-2xl leading-tight">{current.label}</h3>
                {typeof currentFit === 'number' && (
                  <div className="mt-1.5">
                    <span className="chip text-[10px]">与你价值观匹配 {currentFit}%</span>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => onTheater(current.id)} className="btn-ghost text-xs">
                  <Gavel className="h-3.5 w-3.5" />
                  开庭
                </button>
                <button onClick={() => onFailure(current.id)} className="btn-ghost text-xs">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  如果失败
                </button>
                <button onClick={() => onChoose(current.id)} disabled={busy} className="btn-red text-xs">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  选择这条
                </button>
              </div>
            </div>

            <div className="mt-4 card-paper p-5 sm:p-6">
              <p className="text-[15px] leading-8 text-ink">{current.thesis}</p>

              {typeof currentFit === 'number' && (
                <details className="mt-4 border border-ink/10 bg-paper/40 p-3">
                  <summary className="cursor-pointer text-xs text-ink-soft">
                    为什么是 {currentFit}%？展开匹配度拆解
                  </summary>
                  <div className="mt-2 space-y-1.5">
                    {scenario.values.map((v) => {
                      const weight = decision.profile.values?.[v.key] ?? v.weight
                      const fitValue = current.value_fit?.[v.key] ?? 0.5
                      return (
                        <div key={v.key} className="flex items-center gap-2 text-[11px] text-ink-soft">
                          <span className="w-12">{v.label}</span>
                          <span className="w-16 font-mono text-[10px] text-ink-faint">权重 {pct(weight)}</span>
                          <div className="h-1.5 flex-1 bg-ink/10">
                            <div className="h-full bg-blue/70" style={{ width: `${Math.round(fitValue * 100)}%` }} />
                          </div>
                          <span className="w-16 text-right font-mono text-[10px] text-ink-faint">契合 {pct(fitValue)}</span>
                        </div>
                      )
                    })}
                  </div>
                  <p className="mt-2 text-[10px] leading-relaxed text-ink-faint">
                    匹配度 = 各价值观权重 × 该路径契合度 的加权平均。它不是“正确答案”，只反映这条路径有多像你。
                  </p>
                </details>
              )}

              <div className="mt-6 grid gap-8 lg:grid-cols-[1.2fr_.8fr]">
                <div>
                  <div className="label-xs mb-3">四年时间线</div>
                  <Timeline
                    nodes={current.timeline}
                    color={current.color}
                    evidenceLookup={(id) => evidenceById(decision, id)}
                  />
                </div>

                <div className="space-y-6">
                  <div>
                    <div className="label-xs mb-2">代价与收益</div>
                    <CostBars option={current} dimensions={scenario.dimensions} />
                  </div>

                  <div>
                    <div className="label-xs mb-2 text-moss">你可能得到</div>
                    <ul className="space-y-1.5 text-sm text-ink-soft">
                      {current.gains.map((g) => (
                        <li key={g} className="flex gap-2">
                          <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-moss" />
                          {g}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <div className="label-xs mb-2 text-red">你需要接受</div>
                    <ul className="space-y-1.5 text-sm text-ink-soft">
                      {current.tradeoffs.map((t) => (
                        <li key={t} className="flex gap-2">
                          <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-red" />
                          {t}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              <div className="mt-6 border-t border-ink/15 pt-4">
                <div className="label-xs mb-2">本条分支的证据脚注</div>
                <div className="grid gap-x-8 sm:grid-cols-2">
                  {branchEvidence.map((ev, i) => ev && <EvidenceItem key={ev.id} evidence={ev} index={i} />)}
                </div>
              </div>
            </div>
          </div>
        </div>

        <aside className="space-y-6">
          {chosen && (
            <div className="card-paper-sm border-red/40 p-4">
              <div className="flex items-center justify-between">
                <span className="label-xs">当前选择</span>
                <Stamp tone="red">已落笔</Stamp>
              </div>
              <div className="mt-2 text-sm font-semibold">{chosen.label}</div>
              <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                这不是终稿。去做一个实验，再回来修改它。
              </p>
            </div>
          )}

          <div className="card-paper-sm p-4">
            <div className="flex items-center justify-between">
              <span className="label-xs">决策清晰度</span>
              <span className="font-mono text-[10px] text-ink-faint">不是正确率</span>
            </div>
            <div className="mt-1 flex items-end gap-2">
              <span className="font-serif text-4xl leading-none">{cl?.score ?? 0}</span>
              <span className="pb-1 text-[10px] text-ink-faint">/ 100</span>
            </div>
            <div className="mt-2 h-1.5 w-full bg-ink/10">
              <div className="h-full bg-red transition-all duration-500" style={{ width: `${cl?.score ?? 0}%` }} />
            </div>
            <div className="mt-3 space-y-1.5 text-[11px] text-ink-soft">
              {[
                ['假设验证', `${cl?.tested ?? 0}/${cl?.total_assumptions ?? scenario.assumptions.length}`],
                ['实验完成', `${cl?.done ?? 0}/${cl?.total_experiments ?? scenario.experiments.length}`],
                ['证据覆盖', `${scenario.evidence.length} 条`],
                ['退路准备', `${scenario.options.filter((o) => o.failure_modes.length).length}/${scenario.options.length}`],
                ['选择清晰', chosen ? '已落笔' : '未落笔'],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-2">
                  <span>{label}</span>
                  <span className="font-mono text-[10px] text-ink-faint">{value}</span>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[10px] leading-relaxed text-ink-faint">
              清晰度不是“正确率”，而是“你还有多少没验证”。
            </p>
          </div>

          <div className="card-paper-sm p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GitBranch className="h-4 w-4 text-red" />
                <span className="label-xs">假设面板</span>
              </div>
              <span className="font-mono text-[10px] text-ink-faint">{scenario.assumptions.length} 条</span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-ink-faint">
              每条假设都有置信度和推翻条件。实验会改变它们。
            </p>
            <div className="mt-3 divide-y divide-ink/10">
              {scenario.assumptions.map((a) => (
                <AssumptionRow key={a.id} decision={decision} assumptionId={a.id} />
              ))}
            </div>
          </div>

          <div className="card-paper-sm p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ScrollText className="h-4 w-4 text-blue" />
                <span className="label-xs">证据账本</span>
              </div>
              <span className="font-mono text-[10px] text-ink-faint">{scenario.evidence.length} 条</span>
            </div>
            <div className="mt-2">
              {(showAllEvidence ? scenario.evidence : scenario.evidence.slice(0, 3)).map((ev, i) => (
                <EvidenceItem key={ev.id} evidence={ev} index={i} />
              ))}
            </div>
            <button onClick={() => setShowAllEvidence((v) => !v)} className="mt-2 text-[11px] text-blue underline underline-offset-4">
              {showAllEvidence ? '收起' : `查看全部 ${scenario.evidence.length} 条`}
            </button>
          </div>

          <div className="card-paper-sm p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FlaskConical className="h-4 w-4 text-moss" />
                <span className="label-xs">实验场</span>
              </div>
              <span className="font-mono text-[10px] text-ink-faint">{done}/{total}</span>
            </div>
            <div className="mt-2 h-1.5 w-full bg-ink/10">
              <div className="h-full bg-moss transition-all duration-500" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
            </div>
            <div className="mt-3 space-y-2">
              {scenario.experiments.slice(0, 3).map((e) => {
                const st = decision.state.experiments.find((x) => x.id === e.id)
                return (
                  <div key={e.id} className="flex items-start gap-2 text-xs">
                    <span>{e.icon}</span>
                    <div className="min-w-0 flex-1">
                      <div className={cn('truncate', st?.status === 'done' ? 'text-ink-faint line-through' : 'text-ink')}>
                        {e.title}
                      </div>
                      <div className="text-[10px] text-ink-faint">{e.cost} · {e.deadline}</div>
                    </div>
                    {st?.status === 'done' && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-moss" />}
                  </div>
                )
              })}
            </div>
            <button onClick={() => onExperiments(current.id)} className="mt-3 text-[11px] text-blue underline underline-offset-4">
              去实验场 →
            </button>
          </div>

          <div className="space-y-2">
            <button onClick={onJournal} className="btn-ghost w-full text-xs">
              <FileText className="h-3.5 w-3.5" />
              查看决策日志
            </button>
            <button onClick={onExport} className="btn-ghost w-full text-xs">
              <Download className="h-3.5 w-3.5" />
              导出决策稿（Markdown）
            </button>
          </div>
        </aside>
      </div>

      <div className="mt-12 border-t border-ink/15 pt-6 text-center">
        <p className="font-serif text-xl text-ink-soft">这不是终稿。下一版，等你带着实验结果回来。</p>
        <p className="mt-2 text-xs text-ink-faint">未定稿 · {decision.version}</p>
      </div>
    </div>
  )
}

function BranchCard({
  option,
  index,
  dimensions,
  active,
  fit,
  onSelect,
  onTheater,
  onFailure,
  onExperiments,
}: {
  option: Option
  index: number
  dimensions: Dimension[]
  active: boolean
  fit?: number
  onSelect: () => void
  onTheater: () => void
  onFailure: () => void
  onExperiments: () => void
}) {
  return (
    <div
      onClick={onSelect}
      className={cn(
        'group relative cursor-pointer border bg-[#F8F4EA] p-4 transition duration-200',
        active ? 'border-red shadow-paper' : 'border-ink/15 shadow-paper-sm hover:-translate-y-0.5 hover:border-ink/30',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] text-ink-faint">0{index + 1}</span>
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: option.color }} />
          <span className="text-sm font-semibold">{option.short}</span>
        </div>
        <div className="flex flex-col items-end gap-1">
          {active && <span className="text-[9px] uppercase tracking-[0.16em] text-red">正在推演</span>}
          {typeof fit === 'number' && <span className="chip text-[9px]">匹配 {fit}%</span>}
        </div>
      </div>

      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-ink-soft">{option.tagline}</p>

      <div className="mt-3 flex items-center gap-1">
        {option.timeline.map((t, i) => (
          <div key={t.period} className="flex flex-1 items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: i === 0 ? option.color : '#17151233' }} />
            {i < option.timeline.length - 1 && <span className="h-px flex-1 bg-ink/15" />}
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[9px] text-ink-faint">
        {option.timeline.map((t) => (
          <span key={t.period}>{t.period}</span>
        ))}
      </div>

      <div className="mt-3">
        <CostBars option={option} dimensions={dimensions} compact />
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5 border-t border-ink/10 pt-3">
        <button
          onClick={(e) => {
            e.stopPropagation()
            onTheater()
          }}
          className="btn-quiet text-[11px]"
        >
          <Gavel className="h-3 w-3" />
          开庭
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation()
            onFailure()
          }}
          className="btn-quiet text-[11px]"
        >
          <AlertTriangle className="h-3 w-3" />
          如果失败
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation()
            onExperiments()
          }}
          className="btn-quiet text-[11px]"
        >
          <FlaskConical className="h-3 w-3" />
          实验
        </button>
      </div>
    </div>
  )
}

function AssumptionRow({ decision, assumptionId }: { decision: Decision; assumptionId: string }) {
  const [open, setOpen] = useState(false)
  const a = assumptionById(decision, assumptionId)
  const st = assumptionState(decision, assumptionId)
  if (!a) return null
  const conf = st?.confidence ?? a.confidence
  return (
    <div className="py-2.5">
      <button onClick={() => setOpen((v) => !v)} className="w-full text-left">
        <div className="flex items-start justify-between gap-2">
          <span className="text-[11px] leading-relaxed text-ink">{a.text}</span>
          <ChevronDown className={cn('mt-0.5 h-3 w-3 shrink-0 text-ink-faint transition', open && 'rotate-180')} />
        </div>
        <div className="mt-1.5 flex items-center gap-2">
          <ConfidenceBar value={conf} />
          <span className="w-8 text-right font-mono text-[10px] text-ink-faint">{pct(conf)}</span>
        </div>
      </button>
      {open && (
        <div className="mt-2 text-[10px] leading-relaxed text-ink-faint">
          <span className="text-red">推翻条件 · </span>
          {a.falsifier}
        </div>
      )}
    </div>
  )
}
