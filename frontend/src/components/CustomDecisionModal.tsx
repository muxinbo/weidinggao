import { useEffect, useState } from 'react'
import { ArrowRight, PenLine, Sparkles, X } from 'lucide-react'
import { api } from '../api'
import type { Scenario } from '../types'
import { InkRule, Stamp } from './ui'

type Props = {
  open: boolean
  onClose: () => void
  onCreated: (scenario: Scenario, values: Record<string, number>) => void | Promise<void>
}

const EMPTY = {
  title: '',
  context: '',
  deadline: '',
  reversibility: 'medium' as 'low' | 'medium' | 'high',
  options: '',
  values: { interest: 90, stability: 50, income: 60, freedom: 70, impact: 50 },
}

export default function CustomDecisionModal({ open, onClose, onCreated }: Props) {
  const [form, setForm] = useState(EMPTY)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setForm(EMPTY)
      setError(null)
      setBusy(false)
    }
  }, [open])

  const set = (key: Exclude<keyof typeof EMPTY, 'reversibility'>, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }))

  const ready = form.title.trim().length >= 2 && form.context.trim().length >= 6

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!ready || busy) return
    setBusy(true)
    setError(null)
    try {
      const options = form.options
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .slice(0, 4)
      const values = {
        interest: form.values.interest / 100,
        stability: form.values.stability / 100,
        income: form.values.income / 100,
        freedom: form.values.freedom / 100,
        impact: form.values.impact / 100,
      }
      const result = await api.createCustomScenario({
        title: form.title.trim(),
        context: form.context.trim(),
        deadline: form.deadline.trim() || undefined,
        reversibility: form.reversibility,
        options: options.length ? options : undefined,
        values,
      })
      await onCreated(result.scenario, values)
    } catch (e) {
      setError(e instanceof Error ? e.message : '生成失败，请重试')
    } finally {
      setBusy(false)
    }
  }

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm"
      onClick={() => {
        if (!busy) onClose()
      }}
      role="dialog"
      aria-modal="true"
      aria-label="写我自己的决策"
    >
      <form
        onSubmit={submit}
        onClick={(event) => event.stopPropagation()}
        className="sheet relative my-8 w-full max-w-2xl p-6 text-ink sm:p-8"
      >
        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          aria-label="关闭"
          className="absolute right-4 top-4 grid h-8 w-8 place-items-center border border-ink/15 text-ink/45 transition hover:border-ink/35 hover:text-ink"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="label-xs text-ink/45">CASE 003 · 未命名档案</div>
        <div className="mt-4 flex items-center gap-3">
          <Stamp tone="blue">自定义</Stamp>
          <span className="font-mono text-[10px] tracking-[0.16em] text-ink/35">你定问题 · AI 起路</span>
        </div>
        <h2 className="mt-4 text-balance font-serif text-3xl leading-[1.12] text-ink sm:text-4xl">
          你定问题，
          <span className="text-red">AI 起四条路。</span>
        </h2>
        <p className="mt-3 max-w-lg text-[12.5px] leading-6 text-ink/55">
          你写下的背景只用于这份稿子。四条路是待验证的假设，不是答案；你可以随时回到驾驶舱改它。
        </p>

        <InkRule className="my-5" />

        <div className="space-y-4">
          <label className="block">
            <span className="label-xs text-ink/50">你要决定什么？</span>
            <input
              value={form.title}
              onChange={(e) => set('title', e.target.value)}
              placeholder="例：要不要休学一年做独立开发？"
              maxLength={80}
              className="mt-1.5 w-full border border-ink/15 bg-paper-2/40 px-3 py-2.5 text-sm text-ink outline-none transition placeholder:text-ink/30 focus:border-red/60"
            />
          </label>

          <label className="block">
            <span className="label-xs text-ink/50">背景与约束</span>
            <textarea
              value={form.context}
              onChange={(e) => set('context', e.target.value)}
              placeholder="你现在在哪、手里有什么、怕什么、谁会影响你。越具体，四条路越像你。"
              maxLength={600}
              rows={4}
              className="mt-1.5 w-full resize-none border border-ink/15 bg-paper-2/40 px-3 py-2.5 text-sm leading-6 text-ink outline-none transition placeholder:text-ink/30 focus:border-red/60"
            />
            <span className="mt-1 block text-right font-mono text-[9px] text-ink/30">{form.context.length}/600</span>
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="label-xs text-ink/50">截止时间（可选）</span>
              <input
                value={form.deadline}
                onChange={(e) => set('deadline', e.target.value)}
                placeholder="2027-03-01"
                maxLength={40}
                className="mt-1.5 w-full border border-ink/15 bg-paper-2/40 px-3 py-2.5 text-sm text-ink outline-none transition placeholder:text-ink/30 focus:border-red/60"
              />
            </label>
            <label className="block">
              <span className="label-xs text-ink/50">可逆性</span>
              <select
                value={form.reversibility}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, reversibility: e.target.value as 'low' | 'medium' | 'high' }))
                }
                className="mt-1.5 w-full border border-ink/15 bg-paper-2/40 px-3 py-2.5 text-sm text-ink outline-none transition focus:border-red/60"
              >
                <option value="low">低 · 回退成本高</option>
                <option value="medium">中 · 可以调整方向</option>
                <option value="high">高 · 随时可以停</option>
              </select>
            </label>
          </div>

          <label className="block">
            <span className="label-xs text-ink/50">你已经有几条路？（可选，每行一条）</span>
            <textarea
              value={form.options}
              onChange={(e) => set('options', e.target.value)}
              placeholder="留空：AI 起 4 条路。也可以自己写，最多 4 行。"
              rows={3}
              className="mt-1.5 w-full resize-none border border-ink/15 bg-paper-2/40 px-3 py-2.5 text-sm leading-6 text-ink outline-none transition placeholder:text-ink/30 focus:border-red/60"
            />
          </label>

          <div className="mt-1">
            <div className="label-xs text-ink/50">你更看重什么？（决定四条路的匹配度）</div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {[
                ['interest', '兴趣'],
                ['stability', '稳定'],
                ['income', '收入'],
                ['freedom', '自由度'],
                ['impact', '影响力'],
              ].map(([key, label]) => (
                <label key={key} className="flex items-center gap-3">
                  <span className="w-12 text-xs text-ink-soft">{label}</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={form.values[key as keyof typeof form.values]}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        values: { ...prev.values, [key]: Number(e.target.value) },
                      }))
                    }
                    className="h-1 flex-1 cursor-pointer appearance-none bg-ink/15 accent-red"
                  />
                  <span className="w-8 text-right font-mono text-[10px] text-ink-faint">
                    {form.values[key as keyof typeof form.values]}
                  </span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-start gap-2 border border-ink/10 bg-paper-2/35 p-3">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-red" />
          <p className="text-[11px] leading-5 text-ink/50">
            没有配置大模型时，会用本地结构模板起 4 条通用路径；配置后由模型按你的背景起草。两种都会明确标注来源。
          </p>
        </div>

        {error && (
          <div className="mt-4 border border-red/30 bg-red/10 px-3 py-2 text-[12px] text-red-deep">{error}</div>
        )}

        <div className="mt-6 flex flex-col gap-3 border-t border-ink/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 font-mono text-[10px] text-ink/35">
            <PenLine className="h-3.5 w-3.5" />
            生成后仍可修改假设与选择
          </div>
          <button type="submit" disabled={!ready || busy} className="btn-seal justify-center disabled:opacity-40">
            {busy ? '正在起 4 条路…' : '生成决策稿'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  )
}
