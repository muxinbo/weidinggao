import { useEffect, useState } from 'react'
import { ArrowRight, PenLine, Sparkles, X } from 'lucide-react'
import { api } from '../api'
import { InkRule, Stamp } from './ui'
import type { CustomOptionPayload } from '../types'

type Props = {
  open: boolean
  onClose: () => void
  onSubmit: (payload: CustomOptionPayload) => void | Promise<void>
  busy?: boolean
  error?: string | null
  nextIndex?: number
  evidence?: { id: string; claim: string }[]
}

const EMPTY: CustomOptionPayload = {
  label: '',
  thesis: '',
  failure: '',
  experiment: '',
}

export default function CustomPathModal({ open, onClose, onSubmit, busy, error, nextIndex, evidence }: Props) {
  const [form, setForm] = useState<CustomOptionPayload>(EMPTY)
  const [idea, setIdea] = useState('')
  const [draftBusy, setDraftBusy] = useState(false)
  const [draftNote, setDraftNote] = useState('')
  const [draftError, setDraftError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setForm(EMPTY)
      setIdea('')
      setDraftNote('')
      setDraftError(null)
    }
  }, [open])

  const set = (key: keyof CustomOptionPayload, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }))

  const draft = async () => {
    setDraftBusy(true)
    setDraftError(null)
    try {
      const result = await api.assistPath(idea.trim() || form.label.trim() || '先工作一年，再决定', evidence)
      setForm({
        label: result.label,
        thesis: result.thesis,
        failure: result.failure,
        experiment: result.experiment,
      })
      setDraftNote(result.note)
    } catch (e) {
      setDraftError(e instanceof Error ? e.message : '起草失败')
    } finally {
      setDraftBusy(false)
    }
  }

  const ready =
    form.label.trim().length >= 2 &&
    form.thesis.trim().length >= 6 &&
    form.failure.trim().length >= 4 &&
    form.experiment.trim().length >= 4

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!ready || busy) return
    onSubmit({
      label: form.label.trim(),
      thesis: form.thesis.trim(),
      failure: form.failure.trim(),
      experiment: form.experiment.trim(),
    })
  }

  if (!open) return null

  const ordinal = ['零', '一', '二', '三', '四', '五', '六', '七', '八'][nextIndex ?? 5] ?? String(nextIndex ?? 5)

  return (
    <div
      className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm"
      onClick={() => {
        if (!busy) onClose()
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`写第 ${nextIndex ?? 5} 条路`}
    >
      <form
        onSubmit={submit}
        onClick={(event) => event.stopPropagation()}
        className="sheet relative my-8 w-full max-w-2xl p-6 text-ink sm:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="label-xs text-ink/45">
              CASE {String(nextIndex ?? 5).padStart(3, '0')} · 未命名档案
            </div>
            <div className="mt-4 flex items-center gap-3">
              <Stamp tone="red">假设</Stamp>
              <span className="font-mono text-[10px] tracking-[0.16em] text-ink/35">
                第 {String(nextIndex ?? 5).padStart(2, '0')} 条
              </span>
            </div>
            <h2 className="mt-4 text-balance font-serif text-3xl leading-[1.12] text-ink sm:text-4xl">
              第{ordinal}条，<span className="text-red">由你写。</span>
            </h2>
            <p className="mt-3 max-w-lg text-[12.5px] leading-6 text-ink/55">
              它会以一条假设进入推演：有证据位置、有失败条件、有一个两周实验。不是承诺，是待验证的一页。
            </p>
            <div className="mt-4 border border-ink/15 bg-paper-2/35 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <Sparkles className="h-4 w-4 text-red" />
                <span className="label-xs text-ink/55">AI 起稿</span>
                <span className="text-[10px] text-ink/40">一句话，先整理成一条可编辑的假设</span>
              </div>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <input
                  value={idea}
                  onChange={(event) => setIdea(event.target.value)}
                  maxLength={200}
                  placeholder="例：先工作一年，再决定要不要考研"
                  className="min-w-0 flex-1 border-b border-ink/20 bg-transparent py-2 text-[12.5px] text-ink outline-none transition placeholder:text-ink/25 focus:border-red/60"
                />
                <button
                  type="button"
                  onClick={draft}
                  disabled={draftBusy}
                  className="btn-ink w-full shrink-0 justify-center whitespace-nowrap px-5 py-2.5 text-xs disabled:opacity-50 sm:w-auto"
                >
                  {draftBusy ? '起草中…' : '起稿'}
                </button>
              </div>
              {draftNote && <p className="mt-2 text-[10px] leading-5 text-ink/45">{draftNote}</p>}
              {draftError && <p className="mt-2 text-[10px] text-red">{draftError}</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="grid h-8 w-8 shrink-0 place-items-center border border-ink/15 text-ink/45 transition hover:border-ink/35 hover:text-ink disabled:opacity-40"
            aria-label="关闭"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <InkRule className="my-5" />

        <div className="space-y-4">
          <label className="block">
            <span className="flex items-baseline gap-2">
              <span className="font-mono text-[10px] text-red">01</span>
              <span className="label-xs text-ink/50">给这条路起个名字</span>
            </span>
            <input
              value={form.label}
              onChange={(event) => set('label', event.target.value)}
              maxLength={40}
              placeholder="先工作一年，再决定"
              className="mt-2 w-full border-b border-ink/20 bg-transparent py-2 font-serif text-lg text-ink outline-none transition placeholder:text-ink/25 focus:border-red/60"
            />
          </label>

          <label className="block">
            <span className="flex items-baseline gap-2">
              <span className="font-mono text-[10px] text-red">02</span>
              <span className="label-xs text-ink/50">一句话说清它</span>
            </span>
            <textarea
              value={form.thesis}
              onChange={(event) => set('thesis', event.target.value)}
              maxLength={240}
              rows={2}
              placeholder="先去制造业做一年真实项目，再决定考研还是转码。"
              className="mt-2 w-full resize-none border-b border-ink/20 bg-transparent py-2 text-[13.5px] leading-6 text-ink outline-none transition placeholder:text-ink/25 focus:border-red/60"
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="flex items-baseline gap-2">
                <span className="font-mono text-[10px] text-red">03</span>
                <span className="label-xs text-ink/50">你最担心它哪里失败</span>
              </span>
              <textarea
                value={form.failure}
                onChange={(event) => set('failure', event.target.value)}
                maxLength={240}
                rows={3}
                placeholder="被日常事务困住，一年后既没攒下钱，也没想清楚。"
                className="mt-2 w-full resize-none border-b border-ink/20 bg-transparent py-2 text-[12.5px] leading-5 text-ink outline-none transition placeholder:text-ink/25 focus:border-red/60"
              />
            </label>

            <label className="block">
              <span className="flex items-baseline gap-2">
                <span className="font-mono text-[10px] text-red">04</span>
                <span className="label-xs text-ink/50">两周内，你能做的第一个实验</span>
              </span>
              <textarea
                value={form.experiment}
                onChange={(event) => set('experiment', event.target.value)}
                maxLength={240}
                rows={3}
                placeholder="跟一位在职校友做一天影子实习，并投 5 个岗位看回应。"
                className="mt-2 w-full resize-none border-b border-ink/20 bg-transparent py-2 text-[12.5px] leading-5 text-ink outline-none transition placeholder:text-ink/25 focus:border-red/60"
              />
            </label>
          </div>
        </div>

        {error && (
          <div className="mt-4 border-l-2 border-red/60 bg-red/5 px-3 py-2 text-[12px] text-red">
            {error}
          </div>
        )}

        <div className="mt-6 flex flex-col gap-3 border-t border-ink/15 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-xs text-[11px] leading-5 text-ink/45">
            这不是承诺，是一个待验证的假设。
            <br />
            写进来后，你可以随时改。
          </p>
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" onClick={onClose} disabled={busy} className="btn-quiet">
              取消
            </button>
            <button
              type="submit"
              disabled={!ready || busy}
              className="btn-red inline-flex items-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-40"
            >
              {busy ? '写入中…' : '写进档案'}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.2em] text-ink/30">
          <PenLine className="h-3 w-3" />
          DRAFT {String(nextIndex ?? 5).padStart(3, '0')} · YOUR OWN PATH
        </div>
      </form>
    </div>
  )
}
