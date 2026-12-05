import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, MessageCircle, ShieldQuestion } from 'lucide-react'
import { api } from '../api'
import type { Decision, TheaterAnswer, TheaterResponse } from '../types'
import { cn, evidenceById, pct } from '../lib'
import { Stamp } from './ui'

function partialJsonText(raw: string): string {
  const match = raw.match(/"text"\s*:\s*"((?:\\.|[^"\\])*)"/)
  if (!match) return ''
  try {
    return JSON.parse(`"${match[1]}"`)
  } catch {
    return ''
  }
}

export default function Theater({
  decision,
  data,
  onBack,
  onExperiments,
  onFailure,
}: {
  decision: Decision
  data: TheaterResponse
  onBack: () => void
  onExperiments: (optionId: string) => void
  onFailure?: (optionId: string) => void
}) {
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState<TheaterAnswer | null>(null)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [streamText, setStreamText] = useState('')
  const [asked, setAsked] = useState('')

  const counterfactual = useMemo(() => {
    const others = decision.scenario.options.filter((o) => o.id !== data.option.id)
    const fits = decision.state.fit_scores ?? {}
    return [...others].sort((a, b) => (fits[b.id] ?? 0) - (fits[a.id] ?? 0))[0] ?? null
  }, [decision, data])

  const ask = async (q: string) => {
    const text = q.trim()
    if (!text || loading) return
    setLoading(true)
    setError(null)
    setStreamText('')
    setAsked(text)
    setAnswer(null)
    let raw = ''
    try {
      await api.theaterAskStream(
        decision.id,
        data.option.id,
        text,
        (delta) => {
          raw += delta
          setStreamText(partialJsonText(raw))
        },
        (final) => {
          setAnswer(final)
          setQuestion('')
          setStreamText('')
        },
      )
    } catch (streamError) {
      // SSE is the fast path; if the stream/network fails, fall back to the
      // existing synchronous endpoint so the user still gets an answer.
      try {
        const result = await api.theaterAsk(decision.id, data.option.id, text)
        setAnswer(result)
        setQuestion('')
      } catch (e) {
        const detail = e instanceof Error ? e.message : streamError instanceof Error ? streamError.message : '请求失败'
        setError(`生成失败：${detail}。可以点已有台词看证据，或稍后重试。`)
      }
    } finally {
      setLoading(false)
      setStreamText('')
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
            <Stamp tone="blue">平行剧场</Stamp>
            <span className="chip">模拟视角 · 不是事实</span>
            <span className="chip">{data.option.short}</span>
          </div>
          <h1 className="mt-4 text-balance font-serif text-3xl leading-tight text-paper sm:text-4xl">
            让不同的声音，在同一张桌子上说话。
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-paper/55">
            导师、招聘官、父母、未来的你，以及你写下的那条路——每个声音都带着自己的立场和证据。点击任意一句话，查看它背后的来源与置信度。
          </p>
        </div>
        <button onClick={() => onExperiments(data.option.id)} className="btn-seal shrink-0">
          去实验场验证
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-6 max-w-3xl border-l-2 border-red/50 pl-4 text-sm leading-relaxed text-paper/65">
        <span className="font-semibold text-red-soft">使用说明 · </span>
        {data.option.thesis}
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        {data.stakeholders.map((s, index) => (
          <motion.div
            key={s.id}
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: index * 0.06 }}
            className={cn(
              'sheet relative p-5 transition duration-300 hover:-translate-y-0.5 hover:shadow-sheet-lg',
              index % 2 ? 'sm:rotate-[.4deg]' : 'sm:-rotate-[.4deg]',
            )}
          >
            <span className="pin absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2" />
            <div className="absolute right-3 top-3">
              <span className="text-[9px] uppercase tracking-[0.18em] text-ink-faint">模拟视角</span>
            </div>
            <div className="flex items-start gap-3">
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center text-xl"
                style={{ backgroundColor: `${s.color}18`, border: `1px solid ${s.color}55` }}
              >
                {s.emoji}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="label-xs">{s.role}</span>
                  <span className="text-[10px] text-ink-faint">{s.name}</span>
                </div>
                <p className="mt-1 font-serif text-lg leading-snug" style={{ color: s.color }}>
                  「{s.stance}」
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              {s.statements.map((st, i) => {
                const key = `${s.id}-${i}`
                const open = expanded === key
                return (
                  <div key={key} className="border-t border-ink/10 pt-2">
                    <button
                      onClick={() => setExpanded(open ? null : key)}
                      className="w-full text-left"
                    >
                      <p className="text-sm leading-relaxed text-ink">{st.text}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <span className="chip text-[10px]">{st.label}</span>
                        <span className="font-mono text-[10px] text-ink-faint">置信度 {pct(st.confidence)}</span>
                        <span className="text-[10px] text-blue underline underline-offset-4">
                          {open ? '收起证据' : `证据 ${st.evidence_detail?.length ?? 0} 条`}
                        </span>
                      </div>
                    </button>
                    {open && (
                      <div className="mt-2 space-y-2 bg-paper/60 p-2.5">
                        {(st.evidence_detail ?? []).length === 0 && (
                          <p className="text-[11px] leading-relaxed text-ink-faint">
                            这条判断没有直接数据支撑，标注为“经验/叙事视角”，请不要当作事实。
                          </p>
                        )}
                        {(st.evidence_detail ?? []).map((ev) => (
                          <div key={ev.id} className="border-l border-ink/20 pl-2">
                            <p className="text-[11px] leading-relaxed text-ink">{ev.claim}</p>
                            <p className="mt-0.5 text-[10px] text-ink-faint">
                              {ev.source} · {ev.date} · 置信度 {pct(ev.confidence)}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </motion.div>
        ))}
      </div>

      {counterfactual && (
        <div className="sheet mt-8 border-l-4 border-blue/60 p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <Stamp tone="blue">反事实</Stamp>
            <span className="chip">不是事实 · 用来抵抗幸存者偏差</span>
          </div>
          <h2 className="mt-3 font-serif text-2xl text-ink">另一条路上的你</h2>
          <p className="mt-2 max-w-3xl text-sm leading-7 text-ink/65">
            如果你选了「{counterfactual.short}」，你可能会得到：{counterfactual.gains[0]}。但也要接受：
            {counterfactual.tradeoffs[0]}。
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button onClick={() => onExperiments(counterfactual.id)} className="btn-ghost text-xs">
              看看这条路的实验
            </button>
            {onFailure && (
              <button onClick={() => onFailure(counterfactual.id)} className="btn-quiet text-xs">
                如果这条路失败了呢？
              </button>
            )}
          </div>
        </div>
      )}

      <div className="sheet mt-8 p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <MessageCircle className="h-4 w-4 text-red" />
          <span className="label-xs">追问 · 让角色继续说话</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {['最难的是什么？', '你后悔吗？', '现在开始晚不晚？', '钱和家庭怎么办？'].map((q) => (
            <button
              key={q}
              onClick={() => void ask(q)}
              disabled={loading}
              className="chip transition hover:border-red hover:text-red disabled:opacity-40"
            >
              {q}
            </button>
          ))}
        </div>
        <div className="mt-3 flex gap-2">
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void ask(question)}
            placeholder="问一个具体的问题，例如：转专业最难的课是什么？"
            aria-label="向角色提问"
            className="flex-1 border border-ink/20 bg-paper/50 px-3 py-2 text-sm outline-none focus:border-red"
          />
          <button
            onClick={() => void ask(question)}
            disabled={loading}
            className="btn-ink text-xs disabled:opacity-40"
            aria-label="发送提问"
          >
            {loading ? '翻证据…' : '提问'}
          </button>
        </div>

        {loading && (
          <div className="mt-4 border-l-2 border-red/40 bg-paper/50 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="label-xs">
                {streamText && streamText.trim() !== asked.trim() ? '角色正在说话…' : '角色正在翻证据…'}
              </span>
              <span className="text-[9px] uppercase tracking-[0.16em] text-ink-faint">流式 · 模拟视角</span>
            </div>
            {streamText && streamText.trim() !== asked.trim() ? (
              <p className="mt-3 text-sm leading-relaxed text-ink">
                {streamText}
                <span className="ml-0.5 inline-block h-4 w-1 animate-pulse bg-red/70 align-middle" />
              </p>
            ) : (
              <>
                <div className="mt-3 h-2.5 w-3/4 animate-pulse bg-ink/10" />
                <div className="mt-2 h-2.5 w-1/2 animate-pulse bg-ink/10" />
              </>
            )}
          </div>
        )}

        {error && (
          <div className="mt-4 border-l-2 border-red/60 bg-red/5 p-3 text-[12px] leading-relaxed text-red">
            {error}
            <button onClick={() => void ask(question)} className="ml-2 underline underline-offset-2">
              重试
            </button>
          </div>
        )}

        {answer && !loading && (
          <div className="mt-4 border-l-2 border-red/50 bg-paper/60 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="label-xs">
                {answer.claims.length === 0 && answer.evidence_ids.length > 0
                  ? '证据已找到 · 未形成可核验主张'
                  : `${answer.role} · 回答`}
              </span>
              <span className="text-[9px] uppercase tracking-[0.16em] text-ink-faint">
                {answer.source === 'glm' ? '模型生成' : '离线降级'} · 模拟视角
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-ink">{answer.text}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="chip text-[10px]">
                {answer.source === 'glm' ? 'GLM 生成' : '离线模板'}
              </span>
              <span className="font-mono text-[10px] text-ink-faint">
                置信度 {pct(answer.confidence)}
              </span>
            </div>
            {answer.claims.length > 0 && (
              <ul className="mt-2 list-disc space-y-1 pl-4 text-[10px] leading-relaxed text-ink/55">
                {answer.claims.map((claim, index) => (
                  <li key={`${claim}-${index}`}>{claim}</li>
                ))}
              </ul>
            )}
            {answer.evidence_ids.length > 0 && (
              <div className="mt-2 space-y-1">
                {answer.evidence_ids.map((id) => {
                  const evidence = evidenceById(decision, id)
                  return (
                    <div key={id} className="text-[10px] leading-relaxed text-ink-faint">
                      [{id}] {evidence ? `${evidence.claim} · ${evidence.source}` : '证据未在档案中找到'}
                    </div>
                  )
                })}
              </div>
            )}
            {answer.evidence_ids.length === 0 && (
              <p className="mt-2 text-[10px] leading-relaxed text-ink-faint">
                这条回答没有证据支撑，已由服务端强制降级为「未定稿」视角、置信度 ≤ 30%。
              </p>
            )}
            {answer.evidence_ids.length > 0 && answer.claims.length === 0 && (
              <p className="mt-2 text-[10px] leading-relaxed text-ink-faint">
                证据已找到，但模型没有形成可核验主张。下面只展示证据原文，不替它补话；置信度因此被压到 30% 以下。
              </p>
            )}
            {answer.note && <p className="mt-2 text-[10px] leading-relaxed text-ink/40">{answer.note}</p>}
          </div>
        )}
      </div>

      <div className="mt-6 flex items-start gap-2 border border-paper/10 bg-paper/[0.03] p-3 text-[11px] leading-relaxed text-paper/45">
        <ShieldQuestion className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brass-soft" />
        <p>
          所有角色均为<strong>模拟视角</strong>，不是事实，也不代表任何真实个人。每句话要么可以追溯到证据，要么明确标注为经验/叙事判断。如果某句话让你不舒服，可以暂停、离开或换一个角色；这不是心理治疗。最终选择权在你。
        </p>
      </div>
    </div>
  )
}


