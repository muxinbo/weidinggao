import type { ComponentType } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  ArrowUpRight,
  FileSearch,
  FlaskConical,
  GitBranch,
  PenLine,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import type { Meta } from '../types'
import { Stamp } from './ui'
import DeskScene from './DeskScene'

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
    { id: 'stay', short: '材料 + 考研', label: '留在材料', color: '#2F4F63' },
    { id: 'transfer', short: '转 CS + 就业', label: '转计算机', color: '#C1272D' },
    { id: 'dual', short: '材料 + CS 复合', label: '辅修/双学位', color: '#5A6B4F' },
    { id: 'gap', short: 'Gap + 项目', label: 'Gap 一年', color: '#8A6A4A' },
  ]

  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 stage-light" />
      <div className="pointer-events-none absolute inset-0 grain opacity-40" />

      <div className="pointer-events-none fixed inset-0 z-0 opacity-70">
        <DeskScene />
      </div>

      {/* HERO */}
      <section className="relative mx-auto grid max-w-7xl gap-14 px-5 pb-20 pt-12 sm:px-8 lg:grid-cols-[1.02fr_.98fr] lg:items-center lg:gap-10 lg:pt-20">
        <motion.div initial={false} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <div className="flex flex-wrap items-center gap-3">
            <span className="stamp-red">CASE 001</span>
            <span className="label text-paper/45">一份尚未定稿的人生剧本</span>
          </div>

          <h1 className="headline mt-8 text-[44px] text-paper sm:text-[64px] lg:text-[76px] xl:text-[88px]">
            <span className="block whitespace-nowrap">大学没有彩排，</span>
            <span className="block">
              <span className="text-brass-soft">但你可以</span>
              <span className="relative ml-1 inline-block text-paper">
                先演一遍
                <svg
                  className="absolute -bottom-2 left-0 w-full"
                  height="16"
                  viewBox="0 0 300 16"
                  preserveAspectRatio="none"
                  aria-hidden
                >
                  <path
                    d="M3 11 C 70 3, 150 3, 297 8"
                    fill="none"
                    stroke="#C1272D"
                    strokeWidth="5"
                    strokeLinecap="round"
                    opacity="0.85"
                  />
                </svg>
              </span>
              <span className="text-red">。</span>
            </span>
          </h1>

          <p className="mt-8 max-w-xl text-[15px] leading-8 text-paper/60 sm:text-base">
            转专业、考研、就业、出国、gap——真正昂贵的不是选错，而是在信息不足时，
            把几年押在一个<span className="text-paper">没人替你验证过的假设</span>上。
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <button onClick={onStart} className="btn-seal group inline-flex items-center gap-2 whitespace-nowrap !px-5 !py-3 !text-sm">
              开幕 · 开始排练
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </button>
            <button onClick={onDemo} className="btn-ghost-dark inline-flex items-center gap-2 whitespace-nowrap !px-4 !py-3 !text-sm">
              查看示例档案
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[11px] text-paper/35">
            <span>5 分钟</span>
            <span className="text-paper/15">/</span>
            <span>不需要登录</span>
            <span className="text-paper/15">/</span>
            <span>所有数据可删除</span>
          </div>

          <div className="mt-12 grid gap-5 border-t border-paper/10 pt-6 sm:grid-cols-3">
            {[
              { icon: GitBranch, title: '不是预测', desc: '把未来拆成可推演的分支' },
              { icon: ShieldCheck, title: '不是答案', desc: '每个判断都能点开证据' },
              { icon: FlaskConical, title: '不是空谈', desc: '用两周实验换真实反馈' },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title}>
                <Icon className="mb-2 h-4 w-4 text-red" />
                <div className="text-sm font-semibold text-paper/90">{title}</div>
                <div className="mt-1 text-xs leading-relaxed text-paper/45">{desc}</div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* DOSSIER STACK */}
        <motion.div
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="relative z-10 flex items-center justify-center lg:justify-end"
        >
          <div className="relative w-full max-w-[500px]">
            <div className="pointer-events-none absolute -inset-10 rounded-full bg-[radial-gradient(circle_at_60%_35%,rgba(214,183,126,.2),transparent_62%)]" />

            <div className="absolute inset-0 translate-x-6 translate-y-8 rotate-[4deg] sheet opacity-30" />
            <div className="absolute inset-0 translate-x-3 translate-y-4 rotate-[2deg] sheet opacity-55" />

            <div className="relative sheet sheet-lg rotate-[-1.6deg] p-6 sm:p-7">
              <div className="absolute left-3 top-6 bottom-6 flex flex-col justify-between">
                {[0, 1, 2, 3].map((i) => (
                  <span key={i} className="h-3 w-3 rounded-full bg-stage shadow-[inset_0_1px_2px_rgba(0,0,0,.7),0_1px_0_rgba(255,255,255,.35)]" />
                ))}
              </div>

              <div className="absolute -right-4 -top-3 rotate-3 tape px-5 py-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-ink/70">
                排练档案 · 001
              </div>

              <div className="pl-8">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="label-xs">决策稿 · v0.1</div>
                    <h2 className="mt-1 max-w-[280px] font-serif text-[22px] leading-snug">
                      要不要从材料转到计算机？
                    </h2>
                  </div>
                  <div className="stamp-red shrink-0">未定稿</div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="chip">截止 2027.04.15</span>
                  <span className="chip">中等可逆</span>
                  <span className="chip">4 条主路 + 1 条空白</span>
                </div>

                <div className="relative mt-5">
                  <div className="absolute left-[5px] top-3 bottom-3 w-px bg-red/35" />
                  <div className="space-y-2">
                    {branches.slice(0, 4).map((b, i) => (
                      <div key={b.id} className="relative flex items-center gap-3 pl-5">
                        <span className="absolute left-0 top-1/2 h-[11px] w-[11px] -translate-y-1/2 rounded-full border border-ink/25 bg-paper-2" />
                        <span className="font-mono text-[10px] text-ink-faint">0{i + 1}</span>
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: b.color }} />
                        <span className="flex-1 text-[13px]">{b.short}</span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-ink/30" />
                      </div>
                    ))}
                    <div className="relative flex items-center gap-3 pl-5">
                      <span className="absolute left-0 top-1/2 h-[11px] w-[11px] -translate-y-1/2 rounded-full border border-dashed border-brass/50 bg-paper-2" />
                      <span className="font-mono text-[10px] text-ink-faint">05</span>
                      <span className="h-2 w-2 rounded-full bg-brass" />
                      <span className="flex-1 text-[13px] text-ink/75">第五条，由你写</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-ink/30" />
                    </div>
                  </div>
                </div>

                <div className="mt-5 border-t border-ink/15 pt-4">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="label-xs">决策天平</span>
                    <span className="font-mono text-[9px] text-ink-faint">代价 / 收益</span>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {['学业', '技能', '成本', '压力', '选择'].map((label, i) => {
                      const v = [42, 78, 50, 82, 70][i]
                      return (
                        <div key={label}>
                          <div className="relative h-12 bg-ink/5">
                            <div
                              className="absolute bottom-0 w-full bg-red/55"
                              style={{ height: `${v}%` }}
                            />
                          </div>
                          <div className="mt-1 text-center text-[9px] text-ink-faint">{label}</div>
                        </div>
                      )
                    })}
                  </div>
                </div>

                <div className="mt-4 border-l-2 border-red/50 pl-3">
                  <span className="font-hand text-[14px] text-red">批注 · </span>
                  <span className="text-[12px] leading-6 text-ink-soft">
                    你不需要现在就选。先看清每一条路的代价，再用两周验证一个假设。
                  </span>
                </div>
              </div>

              <div className="absolute -bottom-5 -right-3 rotate-[-4deg] bg-[#f3e7c9] px-3 py-2 shadow-sheet">
                <div className="label-xs text-red">质问</div>
                <div className="font-hand text-[15px] text-ink">如果失败了呢？</div>
              </div>
            </div>

            <div className="absolute -right-2 top-24 rotate-6 bg-[#f3e7c9] px-3 py-2 shadow-sheet">
              <div className="label-xs text-blue">证据 03</div>
              <div className="font-hand text-[13px] text-ink">转专业需补 3 门课</div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* TICKER */}
      <div className="relative border-y border-paper/10 bg-stage-2/60">
        <div className="mx-auto flex max-w-7xl items-center gap-8 overflow-hidden px-5 py-3 sm:px-8">
          {['转专业', '考研', '就业', '出国', 'gap year', '保研', '跨考', '实习', '选调', '二战'].map((t) => (
            <span key={t} className="shrink-0 font-mono text-[10px] uppercase tracking-[0.3em] text-paper/30">
              {t}
            </span>
          ))}
          <span className="ml-auto hidden shrink-0 font-mono text-[10px] uppercase tracking-[0.3em] text-red/70 sm:inline">
            NO REHEARSAL
          </span>
        </div>
      </div>

      {/* THREE ACTS */}
      <section className="relative mx-auto max-w-7xl px-5 py-20 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="label text-brass">THE REHEARSAL</div>
            <h2 className="mt-3 font-serif text-3xl text-paper sm:text-4xl">三幕，把选择演成可验证的假设。</h2>
          </div>
          <p className="max-w-sm text-sm leading-7 text-paper/45">
            不是给你一个答案，而是给你一套可以反复排练、被现实修正的方法。
          </p>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-3">
          {[
            {
              icon: PenLine,
              act: 'ACT 01',
              kicker: '框定',
              title: '把模糊的焦虑，写成一份可调查的档案',
              desc: '选项、截止日期、可逆性、价值观与约束——先让问题变得可以被处理，而不是继续在脑子里打转。',
            },
            {
              icon: GitBranch,
              act: 'ACT 02',
              kicker: '推演',
              title: '让四条路，再加你的一条',
              desc: '四条来自模型，第五条由你定义；每条分支都有时间线、代价、证据与利益相关者声音，而不是一句“建议你”。',
            },
            {
              icon: FlaskConical,
              act: 'ACT 03',
              kicker: '验证',
              title: '用两周，换一个真实答案',
              desc: '旁听、访谈、做一个小项目——让现实替你修正假设，而不是让 AI 替你自圆其说。',
            },
          ].map(({ icon: Icon, act, kicker, title, desc }, i) => (
            <motion.div
              key={act}
              initial={false}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.5, delay: i * 0.08 }}
              className="relative border-t border-paper/15 pt-7"
            >
              <span className="absolute -top-[5px] left-0 h-[9px] w-[9px] rounded-full bg-red shadow-[0_0_0_4px_rgba(193,39,45,.12)]" />
              <div className="flex items-center justify-between">
                <span className="label text-brass/80">{act}</span>
                <span className="font-serif text-5xl text-paper/10">0{i + 1}</span>
              </div>
              <Icon className="mt-6 h-5 w-5 text-red" />
              <div className="mt-3 font-mono text-[10px] uppercase tracking-[0.22em] text-paper/35">{kicker}</div>
              <h3 className="mt-2 font-serif text-2xl leading-snug text-paper">{title}</h3>
              <p className="mt-3 text-sm leading-7 text-paper/50">{desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* EVIDENCE BOARD */}
      <section className="relative border-y border-paper/10 bg-stage-2/50">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[.82fr_1.18fr] lg:items-center">
          <div>
            <Stamp tone="blue">档案板</Stamp>
            <h2 className="headline mt-6 text-4xl text-paper sm:text-5xl">
              不是四张卡片，
              <br />
              是一块被红绳
              <br />
              连起来的档案板。
            </h2>
            <p className="mt-6 max-w-md text-sm leading-8 text-paper/50">
              每一条分支都有时间线、代价、证据与角色证词。你不是在读一份报告，你是在调查自己的人生。
            </p>
            <div className="mt-8 flex items-center gap-4">
              <span className="pin" />
              <span className="label text-paper/35">RED STRING · 证据链</span>
            </div>
          </div>

          <div className="relative">
            <div className="relative grid grid-cols-2 gap-4">
              {branches.slice(0, 4).map((b, i) => (
                <div
                  key={b.id}
                  className={`relative sheet p-4 ${i % 2 === 0 ? 'rotate-[-1.5deg]' : 'rotate-[1.2deg]'}`}
                >
                  <div className="flex items-start justify-between">
                    <span className="font-mono text-[9px] text-ink-faint">DOSSIER 0{i + 1}</span>
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: b.color }} />
                  </div>
                  <div className="mt-3 font-serif text-lg leading-tight">{b.short}</div>
                  <div className="mt-2 text-[11px] leading-5 text-ink-soft">
                    {[
                      '时间线 · 4 个节点 / 1 条退路',
                      '代价 · GPA / 压力 / 机会成本',
                      '证据 · 3 条可溯源脚注',
                      '角色 · 4 位利益相关者',
                    ][i]}
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-ink/10 pt-2">
                    <span className="text-[9px] uppercase tracking-[0.16em] text-ink-faint">匹配</span>
                    <span className="font-mono text-[11px] text-red">{[55, 71, 67, 67][i]}%</span>
                  </div>
                </div>
              ))}

              <div className="relative flex min-h-[150px] flex-col items-center justify-center border border-dashed border-ink/25 bg-paper/35 p-4 text-center">
                <span className="font-mono text-[9px] text-ink-faint">DOSSIER 05</span>
                <span className="mt-3 font-serif text-3xl leading-none text-brass">＋</span>
                <span className="mt-2 font-serif text-base leading-tight">第五条，由你写</span>
                <span className="mt-1 text-[10px] leading-4 text-ink/45">模型给你四条；这一页留给你。</span>
              </div>
            </div>

            <svg
              className="pointer-events-none absolute inset-0 h-full w-full"
              viewBox="0 0 600 420"
              fill="none"
              preserveAspectRatio="none"
              aria-hidden
            >
              <path className="red-string" strokeDasharray="1200" d="M300 210 C 210 150, 150 120, 80 80" />
              <path className="red-string" strokeDasharray="1200" d="M300 210 C 390 150, 450 120, 520 80" />
              <path className="red-string" strokeDasharray="1200" d="M300 210 C 210 270, 150 300, 80 340" />
              <path className="red-string" strokeDasharray="1200" d="M300 210 C 390 270, 450 300, 520 340" />
            </svg>
            <div className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-red shadow-[0_0_0_6px_rgba(193,39,45,.15)]" />
          </div>
        </div>
      </section>

      {/* PRINCIPLES */}
      <section className="relative mx-auto max-w-7xl px-5 py-20 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-[.85fr_1.15fr] lg:items-center">
          <div>
            <div className="label text-brass">DIRECTOR'S NOTE</div>
            <h2 className="mt-4 font-serif text-3xl leading-tight text-paper sm:text-4xl">
              大多数产品给你一个答案。
              <br />
              我们给你一份
              <span className="text-red">可以修改</span>
              的稿子。
            </h2>
          </div>

          <div className="relative sheet rotate-[.6deg] p-7 sm:p-9">
            <div className="absolute -top-3 left-10 h-7 w-24 rotate-[-3deg] tape" />
            <div className="grid gap-6 sm:grid-cols-2">
              {[
                ['不给推荐', '只呈现 trade-off，选择权始终在你。', FileSearch],
                ['证据约束', '每个判断都能点开来源与置信度。', ShieldCheck],
                ['模拟标注', '角色声音明确标注“模拟视角”。', PenLine],
                ['实验闭环', '用真实反馈更新决策，而不是自圆其说。', Sparkles],
              ].map(([title, desc, Icon]) => {
                const I = Icon as ComponentType<{ className?: string }>
                return (
                  <div key={title as string} className="border-t border-ink/15 pt-3">
                    <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                      <I className="h-3.5 w-3.5 text-red" />
                      {title as string}
                    </div>
                    <p className="mt-2 text-xs leading-6 text-ink-soft">{desc as string}</p>
                  </div>
                )
              })}
            </div>
            <div className="mt-7 flex items-end justify-between gap-4 border-t border-ink/15 pt-4">
              <p className="font-hand text-[17px] text-red">如果一句话不能追溯到证据，它就必须被标注为推测。</p>
              <span className="stamp-blue shrink-0">方法</span>
            </div>
          </div>
        </div>
      </section>

      {/* CLOSING */}
      <section className="relative overflow-hidden border-t border-paper/10">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(700px_400px_at_50%_20%,rgba(214,183,126,.14),transparent_65%)]" />
        <div className="relative mx-auto max-w-4xl px-5 py-24 text-center sm:px-8">
          <div className="label text-brass">CURTAIN CALL</div>
          <h2 className="headline mt-5 text-4xl text-paper sm:text-6xl">
            你的人生，
            <span className="text-red">尚未定稿</span>。
          </h2>
          <p className="mt-5 text-sm text-paper/45">先演一遍，再落笔。</p>
          <button onClick={onStart} className="btn-seal group mt-9 inline-flex items-center gap-2 whitespace-nowrap !px-5 !py-3 !text-sm">
            开始排练
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
          </button>
          <div className="mt-8 font-mono text-[10px] uppercase tracking-[0.3em] text-paper/20">
            NO REHEARSAL · UNTIL NOW
          </div>
        </div>
      </section>
    </div>
  )
}
