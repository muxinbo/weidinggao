import { motion } from 'framer-motion'
import { ArrowRight, FlaskConical, GitBranch, PenLine, ShieldCheck, Sparkles } from 'lucide-react'
import type { Meta } from '../types'
import { Stamp } from './ui'

export default function Landing({
  meta,
  onStart,
  onDemo,
}: {
  meta: Meta | null
  onStart: () => void
  onDemo: () => void
}) {
  const branches = meta?.options ?? [
    { id: 'stay', short: '材料 + 考研', label: '留在材料', color: '#2E5A7A' },
    { id: 'transfer', short: '转 CS + 就业', label: '转计算机', color: '#C7462D' },
    { id: 'dual', short: '材料 + CS 复合', label: '辅修/双学位', color: '#6B7A5A' },
    { id: 'gap', short: 'Gap + 项目', label: 'Gap 一年', color: '#8A6A4A' },
  ]

  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute -right-24 top-10 hidden h-[520px] w-[520px] rounded-full border border-ink/10 lg:block" />
      <div className="pointer-events-none absolute -right-10 top-24 hidden h-[380px] w-[380px] rounded-full border border-red/15 lg:block" />

      <section className="mx-auto grid max-w-7xl gap-10 px-5 pb-16 pt-10 sm:px-8 lg:grid-cols-[1.15fr_.85fr] lg:gap-14 lg:pt-16">
        <motion.div
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="relative z-10"
        >
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <Stamp tone="red">未定稿 · v0.1</Stamp>
            <span className="label-xs">AI 人生决策排练场</span>
          </div>

          <h1 className="text-balance text-[42px] leading-[1.12] sm:text-6xl lg:text-[68px]">
            大学没有彩排，
            <br />
            但人生可以<span className="ink-underline">预演</span>。
          </h1>

          <p className="mt-6 max-w-xl text-[15px] leading-8 text-ink-soft sm:text-base">
            转专业、考研、就业、出国、gap——真正昂贵的不是选错，而是在信息不足时，把几年押在一个
            <span className="font-semibold text-ink">没人替你验证过的假设</span>上。
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button onClick={onStart} className="btn-red group">
              开始排练
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
            </button>
            <button onClick={onDemo} className="btn-ghost">
              看一份示例决策稿
            </button>
          </div>

          <p className="mt-4 text-xs text-ink-faint">5 分钟 · 不需要登录 · 所有数据可删除</p>

          <div className="mt-10 grid gap-3 sm:grid-cols-3">
            {[
              { icon: GitBranch, title: '不是预测', desc: '把未来拆成可推演的分支' },
              { icon: ShieldCheck, title: '不是答案', desc: '每个判断都能点开证据' },
              { icon: FlaskConical, title: '不是空谈', desc: '用两周实验换真实反馈' },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="border-l-2 border-ink/15 pl-3">
                <Icon className="mb-2 h-4 w-4 text-red" />
                <div className="text-sm font-semibold">{title}</div>
                <div className="mt-1 text-xs leading-relaxed text-ink-soft">{desc}</div>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={false}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          transition={{ duration: 0.7, delay: 0.15, ease: 'easeOut' }}
          className="relative z-10"
        >
          <div className="relative mx-auto max-w-[460px]">
            <div className="absolute -left-3 top-4 h-full w-full border border-ink/15 bg-paper-2/70" />
            <div className="absolute -left-1.5 top-2 h-full w-full border border-ink/15 bg-paper-2/80" />
            <div className="relative card-paper p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="label-xs">决策稿 · v0.1</div>
                  <h2 className="mt-1 text-xl leading-snug">要不要从材料转到计算机？</h2>
                </div>
                <div className="stamp-red shrink-0">排练中</div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <span className="chip">截止 2027.04.15</span>
                <span className="chip">中等可逆</span>
                <span className="chip">4 条分支</span>
              </div>

              <div className="mt-5 space-y-2">
                {branches.map((b, i) => (
                  <div
                    key={b.id}
                    className="group flex items-center gap-3 border border-ink/10 bg-paper/50 px-3 py-2.5 transition hover:bg-paper"
                  >
                    <span className="font-mono text-[10px] text-ink-faint">0{i + 1}</span>
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: b.color }} />
                    <span className="flex-1 text-sm">{b.short}</span>
                    <span className="text-[10px] uppercase tracking-[0.14em] text-ink-faint">分支</span>
                  </div>
                ))}
              </div>

              <div className="mt-5 border-t border-ink/15 pt-4">
                <div className="label-xs mb-2">决策天平</div>
                <div className="grid grid-cols-5 gap-1.5">
                  {['学业', '技能', '成本', '压力', '选择'].map((label, i) => (
                    <div key={label}>
                      <div className="h-12 bg-ink/5">
                        <div
                          className="w-full bg-red/60"
                          style={{ height: `${[42, 78, 50, 82, 70][i]}%`, marginTop: `${100 - [42, 78, 50, 82, 70][i]}%` }}
                        />
                      </div>
                      <div className="mt-1 text-center text-[9px] text-ink-faint">{label}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 margin-note">
                <span className="text-red">批注 · </span>
                你不需要现在就选。先看清每一条路的代价，再用两周验证一个假设。
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      <section className="border-y border-ink/15 bg-paper-2/40">
        <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
          <div className="grid gap-6 lg:grid-cols-3">
            {[
              {
                icon: PenLine,
                kicker: '01 · 框定',
                title: '把模糊的焦虑，写成一份决策稿',
                desc: '选项、截止日期、可逆性、价值观与约束——先让问题变得可以被处理。',
              },
              {
                icon: GitBranch,
                kicker: '02 · 推演',
                title: '让四条未来同时发生',
                desc: '每条分支都有时间线、代价、证据与利益相关者声音，而不是一句“建议你”。',
              },
              {
                icon: FlaskConical,
                kicker: '03 · 验证',
                title: '用最便宜的实验，换最真实的信息',
                desc: '两周旁听、一次访谈、一个小项目——让现实替你修正假设。',
              },
            ].map(({ icon: Icon, kicker, title, desc }) => (
              <div key={kicker} className="relative border-t-2 border-ink pt-4">
                <div className="label-xs">{kicker}</div>
                <Icon className="mt-4 h-5 w-5 text-red" />
                <h3 className="mt-2 text-lg leading-snug">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
        <div className="grid gap-8 lg:grid-cols-[.9fr_1.1fr] lg:items-center">
          <div>
            <Stamp tone="blue">设计原则</Stamp>
            <h2 className="mt-4 text-3xl leading-tight sm:text-4xl">
              大多数产品给你一个答案。
              <br />
              我们给你一份<span className="text-red">可以修改</span>的稿子。
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              ['不给推荐', '只呈现 trade-off，选择权始终在你。'],
              ['证据约束', '每个判断都能点开来源与置信度。'],
              ['模拟标注', '角色声音明确标注“模拟视角”。'],
              ['实验闭环', '用真实反馈更新决策，而不是自圆其说。'],
            ].map(([title, desc]) => (
              <div key={title} className="card-paper-sm p-4">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Sparkles className="h-3.5 w-3.5 text-red" />
                  {title}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-ink-soft">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-ink/15">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-6 text-xs text-ink-faint sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <span>未定稿 · 一份正在被修改的人生手稿</span>
          <span>大学没有彩排，但你可以先演一遍。</span>
        </div>
      </footer>
    </div>
  )
}
