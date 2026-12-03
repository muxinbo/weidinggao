import { ArrowRight, Boxes, GitBranch, ScrollText, ShieldQuestion, Sparkles, X } from 'lucide-react'
import { Stamp } from './ui'

type Props = {
  open: boolean
  onClose: () => void
  onDemo: () => void
  onMethod: () => void
}

const INNOVATIONS = [
  ['01', '决策对象', '不是聊天记录，是一份可版本化、可推演、可校准的决策稿。'],
  ['02', '平行剧场', '导师 / 招聘官 / 父母 / 未来的你，四种立场都要先拿证据再说话。'],
  ['03', '退路 + 实验', '先问“如果失败”，再把最便宜的两周实验放进日程。'],
  ['04', '3D 决策空间', '四条主路 + 你写的一条，节点是假设，白点是证据。'],
  ['05', '第五条，由你写', '模型给四条主路，空白的那条由你写；AI 只负责起稿，不替你决定。'],
]

export default function JudgeBrief({ open, onClose, onDemo, onMethod }: Props) {
  if (!open) return null

  return (
    <div
      className="no-print fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-ink/55 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="评审速览"
    >
      <div
        className="card-paper relative my-6 w-full max-w-4xl p-6 sm:p-8"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute right-4 top-4 grid h-8 w-8 place-items-center border border-ink/15 text-ink-soft transition hover:border-red hover:text-red"
          aria-label="关闭"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex flex-wrap items-center gap-3">
          <Stamp tone="red">评审速览</Stamp>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink/35">JUDGE BRIEF · 90 SEC</span>
        </div>
        <h2 className="mt-4 max-w-2xl text-balance font-serif text-3xl leading-tight text-ink sm:text-4xl">
          90 秒，看懂这不是一个 AI 助手。
        </h2>
        <p className="mt-3 max-w-2xl text-[12.5px] leading-6 text-ink/60">
          它不预测未来，也不替学生做决定。它把一次重大选择做成一份可排练的稿子：四条主路、一条你写下的路，
          以及每条路的证据、角色、退路和两周实验。
        </p>

        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            ['5', '条路径', '4 条主路 + 1 条由你写'],
            ['12', '张证据', '带来源 / 日期 / 置信度'],
            ['6', '维决策质量', '不是对人的评分'],
            ['3', '个 TRAE Session', '可核验的开发记录'],
          ].map(([value, label, hint]) => (
            <div key={label} className="border border-ink/15 bg-paper-2/40 p-3">
              <div className="font-serif text-2xl leading-none">{value}</div>
              <div className="mt-1 font-mono text-[9px] uppercase tracking-[0.14em] text-ink/45">{label}</div>
              <div className="mt-1 text-[10px] leading-4 text-ink/40">{hint}</div>
            </div>
          ))}
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <section className="border-t border-ink/15 pt-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-red" />
              <h3 className="font-serif text-lg">五个创新点</h3>
            </div>
            <ul className="mt-2 space-y-2">
              {INNOVATIONS.map(([no, title, desc]) => (
                <li key={no} className="flex gap-2 text-[11px] leading-5 text-ink/60">
                  <span className="font-mono text-[9px] text-red">{no}</span>
                  <span>
                    <b className="font-medium text-ink/80">{title}</b> · {desc}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="border-t border-ink/15 pt-3">
            <div className="flex items-center gap-2">
              <ShieldQuestion className="h-4 w-4 text-blue" />
              <h3 className="font-serif text-lg">为什么不是 AI 算命</h3>
            </div>
            <ul className="mt-2 space-y-1.5 text-[11px] leading-5 text-ink/60">
              <li>· 确定性情景引擎负责结构与判断；大模型（可选）只负责解释与起稿，不编造证据。</li>
              <li>· 每条判断都能追溯到证据；没有证据的，必须标注“模拟”。</li>
              <li>· 不给答案，只给假设、后果、退路和最便宜的实验。</li>
              <li>· 决策质量分只评价这份稿子，不评价你这个人。</li>
            </ul>
          </section>

          <section className="border-t border-ink/15 pt-3">
            <div className="flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-moss" />
              <h3 className="font-serif text-lg">评委可验证</h3>
            </div>
            <ol className="mt-2 space-y-1.5 text-[11px] leading-5 text-ink/60">
              <li>1. 打开 <span className="font-mono text-[10px]">?demo=1</span>，看五条路径与第 06 空白卡。</li>
              <li>2. 点「3D 推演」，旋转并点开一条路。</li>
              <li>3. 点「开庭」，听四种角色；再问「如果失败」。</li>
              <li>4. 完成一个两周实验，看稿子从 v0.1 修订到 v0.2。</li>
            </ol>
          </section>

          <section className="border-t border-ink/15 pt-3">
            <div className="flex items-center gap-2">
              <Boxes className="h-4 w-4 text-brass" />
              <h3 className="font-serif text-lg">诚实边界</h3>
            </div>
            <ul className="mt-2 space-y-1.5 text-[11px] leading-5 text-ink/60">
              <li>· 目前是首个场景：材料 → 计算机转专业。</li>
              <li>· 证据为示例 / 公开政策，正式版会接入教务与招聘来源。</li>
              <li>· 证据与角色都标注来源、置信度与模拟属性。</li>
              <li>· 不替代专业咨询、心理支持或最终决策。</li>
            </ul>
          </section>
        </div>

        <div className="mt-5 border-l-2 border-red/50 pl-4">
          <p className="font-serif text-lg leading-relaxed text-ink">
            “大学没有彩排。但一份稿子，可以先演一遍。”
          </p>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-ink/15 pt-4">
          <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.16em] text-ink/35">
            <ScrollText className="h-3.5 w-3.5" />
            TRAE AI 创造力大赛 · 校园生活 · 未定稿
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={onMethod} className="btn-quiet">
              方法与边界
            </button>
            <button onClick={onClose} className="btn-ghost">
              关闭
            </button>
            <button onClick={onDemo} className="btn-red inline-flex items-center gap-2 whitespace-nowrap">
              进入示例
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
