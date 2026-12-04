import { useEffect, useState } from 'react'
import { ArrowRight, MessageCircleQuestion, Sparkles, X } from 'lucide-react'
import { api } from '../api'
import type { Scenario } from '../types'
import { InkRule, Stamp } from './ui'

type Props = {
  open: boolean
  onClose: () => void
  onCreated: (scenario: Scenario) => void | Promise<void>
}

const EMPTY = {
  stuck: '',
  optionA: '',
  optionB: '',
  fear: '',
}

export default function GuidedDecisionModal({ open, onClose, onCreated }: Props) {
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

  const set = (key: keyof typeof EMPTY, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }))

  const ready = form.stuck.trim().length >= 4

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!ready || busy) return
    setBusy(true)
    setError(null)
    try {
      const options = [form.optionA, form.optionB].map((s) => s.trim()).filter(Boolean)
      const context = [
        `我卡在：${form.stuck.trim()}`,
        options.length ? `我脑子里的选项：${options.join(' / ')}` : '',
        form.fear.trim() ? `我最怕失去：${form.fear.trim()}` : '',
      ]
        .filter(Boolean)
        .join('\n')
        .slice(0, 600)
      const result = await api.createCustomScenario({
        title: '一个还没想清楚的决定',
        context,
        deadline: '待定',
        reversibility: 'medium',
        options: options.length ? options : undefined,
      })
      await onCreated(result.scenario)
    } catch (e) {
      setError(e instanceof Error ? e.message : '整理失败，请重试')
    } finally {
      setBusy(false)
    }
  }

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[65] grid place-items-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm"
      onClick={() => {
        if (!busy) onClose()
      }}
      role="presentation"
    >
      <div
        className="sheet sheet-lg relative my-6 w-full max-w-2xl p-6 text-ink sm:p-8"
        role="dialog"
        aria-modal="true"
        aria-label="我还没想清楚：回答三个问题"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          aria-label="关闭"
          className="absolute right-4 top-4 rounded-full p-1.5 text-ink/45 transition hover:bg-ink/5 hover:text-ink disabled:opacity-40"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2">
          <Stamp tone="red">CASE 003 · 先不用想清楚</Stamp>
          <span className="font-mono text-[9px] tracking-[0.18em] text-ink/40">GUIDED INTAKE</span>
        </div>

        <h2 className="mt-5 text-balance font-serif text-3xl leading-tight sm:text-4xl">
          你不需要先有答案。
        </h2>
        <p className="mt-3 max-w-xl text-[13px] leading-6 text-ink/60">
          先把卡住的地方说出来。AI 会把它整理成一张可以排练的稿子；你可以随时改，也可以只写一半。
        </p>

        <InkRule className="my-5" />

        <form onSubmit={submit} className="space-y-5">
          <div>
            <label className="flex items-baseline gap-2 font-mono text-[10px] tracking-[0.16em] text-ink/45">
              <span className="text-red">01</span> 你现在卡在哪？
            </label>
            <textarea
              value={form.stuck}
              onChange={(e) => set('stuck', e.target.value)}
              rows={3}
              maxLength={400}
              placeholder="比如：转专业申请 4 月 15 号截止，表在教务系统里，我点进去三次，每次到「拟转入专业」就退出来。"
              className="mt-2 w-full resize-none border border-ink/20 bg-paper-2/60 px-3 py-2.5 text-[13px] leading-6 text-ink outline-none transition placeholder:text-ink/30 focus:border-red/60"
            />
          </div>

          <div>
            <div className="flex items-baseline gap-2 font-mono text-[10px] tracking-[0.16em] text-ink/45">
              <span className="text-red">02</span> 你脑子里有哪两个选项？
              <span className="text-[9px] text-ink/30">可以空着</span>
            </div>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <input
                value={form.optionA}
                onChange={(e) => set('optionA', e.target.value)}
                maxLength={80}
                placeholder="留临床，五年加规培"
                aria-label="选项 A"
                className="w-full border border-ink/20 bg-paper-2/60 px-3 py-2.5 text-[13px] text-ink outline-none transition placeholder:text-ink/30 focus:border-red/60"
              />
              <input
                value={form.optionB}
                onChange={(e) => set('optionB', e.target.value)}
                maxLength={80}
                placeholder="转医学检验技术，四年"
                aria-label="选项 B"
                className="w-full border border-ink/20 bg-paper-2/60 px-3 py-2.5 text-[13px] text-ink outline-none transition placeholder:text-ink/30 focus:border-red/60"
              />
            </div>
          </div>

          <div>
            <label className="flex items-baseline gap-2 font-mono text-[10px] tracking-[0.16em] text-ink/45">
              <span className="text-red">03</span> 你最怕失去什么？
              <span className="text-[9px] text-ink/30">钱、时间、身份、别人怎么看你，都算</span>
            </label>
            <textarea
              value={form.fear}
              onChange={(e) => set('fear', e.target.value)}
              rows={2}
              maxLength={240}
              placeholder="比如：怕我妈失望；怕别人不再说我是学医的；怕自己停下来。"
              className="mt-2 w-full resize-none border border-ink/20 bg-paper-2/60 px-3 py-2.5 text-[13px] leading-6 text-ink outline-none transition placeholder:text-ink/30 focus:border-red/60"
            />
          </div>

          <div className="flex flex-col gap-3 border-t border-ink/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2 text-[11px] leading-5 text-ink/45">
              <MessageCircleQuestion className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red/70" />
              <span>写一半也可以。不是每个人一开始就知道自己在选什么。</span>
            </div>
            <button
              type="submit"
              disabled={!ready || busy}
              className="btn-red inline-flex shrink-0 items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {busy ? '正在整理…' : '把它放到桌面上'}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {error && <div className="border border-red/30 bg-red/5 px-3 py-2 text-[12px] text-red">{error}</div>}
          <p className="font-mono text-[9px] leading-4 tracking-[0.12em] text-ink/35">
            AI 起稿，你来定稿。所有路径、证据与角色都会标注来源；这不是心理治疗，也不替你作决定。
          </p>
        </form>
      </div>
    </div>
  )
}
