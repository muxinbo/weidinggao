import { motion } from 'framer-motion'
import { AlertTriangle, ArrowLeft, ArrowRight, CornerDownRight, FlaskConical } from 'lucide-react'
import type { FailureResponse } from '../types'
import { Stamp } from './ui'

export default function Failure({
  data,
  onBack,
  onExperiments,
}: {
  data: FailureResponse
  onBack: () => void
  onExperiments: () => void
}) {
  return (
    <div className="relative mx-auto max-w-5xl px-5 py-8 sm:px-8">
      <div className="stage-light pointer-events-none absolute inset-x-0 top-0 h-[360px]" />
      <button onClick={onBack} className="btn-ghost-dark mb-6 -ml-2">
        <ArrowLeft className="h-4 w-4" />
        回到驾驶舱
      </button>

      <div className="flex flex-wrap items-center gap-2">
        <Stamp tone="red">退路分支</Stamp>
        <span className="chip">{data.option.label}</span>
        <span className="chip">失败不是身份否定</span>
      </div>

      <h1 className="mt-4 text-balance font-serif text-3xl leading-tight text-paper sm:text-5xl">
        如果这条路失败了，
        <br />
        你还有哪里可以去？
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-7 text-paper/55">
        一条没有退路的分支，不是勇敢，是赌博。先看清失败长什么样，再决定要不要走。
      </p>

      <div className="mt-8 space-y-4">
        {data.failure_modes.map((f, i) => (
          <motion.div
            key={f.trigger}
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: i * 0.08 }}
            className="sheet relative p-5 transition duration-300 hover:-translate-y-0.5 hover:shadow-sheet-lg sm:p-6"
          >
            <span className="pin absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2" />
            <div className="absolute right-4 top-4 font-mono text-[10px] text-ink-faint">0{i + 1}</div>
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center border border-red/30 bg-red/5">
                <AlertTriangle className="h-4 w-4 text-red" />
              </div>
              <div className="min-w-0">
                <div className="label-xs text-red">如果发生</div>
                <h3 className="mt-1 text-xl leading-snug">{f.trigger}</h3>
              </div>
            </div>

            <div className="mt-4 flex items-start gap-3 border-l-2 border-ink/20 pl-4">
              <CornerDownRight className="mt-0.5 h-4 w-4 shrink-0 text-moss" />
              <div>
                <div className="label-xs text-moss">你可以退到</div>
                <p className="mt-1 text-[15px] leading-7 text-ink">{f.fallback}</p>
              </div>
            </div>

            {f.note && (
              <div className="mt-4 margin-note">
                <span className="text-red">批注 · </span>
                {f.note}
              </div>
            )}
          </motion.div>
        ))}
      </div>

      <div className="sheet mt-8 p-5">
        <div className="flex items-start gap-3">
          <FlaskConical className="mt-0.5 h-5 w-5 shrink-0 text-moss" />
          <div>
            <h3 className="font-serif text-lg text-ink">退路不是失败，是降低失败的代价。</h3>
            <p className="mt-1 text-sm leading-relaxed text-ink/65">
              你不需要现在就相信哪条路。你只需要先做一个两周的实验，让失败的概率变得更清楚。
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <button onClick={onExperiments} className="btn-seal text-xs">
            去实验场，降低失败概率
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <button onClick={onBack} className="btn-ghost text-xs">
            带着退路回到驾驶舱
          </button>
        </div>
      </div>

      <p className="mt-6 text-center text-xs text-paper/35">
        退路不会让你变得保守，它只会让你敢于往前走。
      </p>
    </div>
  )
}
