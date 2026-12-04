import { useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, MessageCircleQuestion, PenLine, UserRound } from 'lucide-react'
import type { Meta, Profile } from '../types'
import { cn } from '../lib'
import { Stamp } from './ui'

const DEFAULT: Profile = {
  name: '林知远',
  school: '某 211 高校',
  major: '材料科学与工程',
  year: '大二',
  gpa: '3.6 / 4.0（专业前 15%）',
  city: '有互联网产业的一线城市',
  summary: '数理基础不错，做过 Python 小工具；不想读博，对写代码有持续兴趣，但还没做过完整项目。家庭希望稳定。',
}

export default function Intake({
  meta,
  onCreate,
  onCustom,
  onGuided,
  onDemo,
  onBack,
  loading,
}: {
  meta: Meta | null
  onCreate: (profile: Profile, scenarioId: string) => void
  onCustom: (profile: Profile) => void
  onGuided: (profile: Profile) => void
  onDemo: () => void
  onBack: () => void
  loading: boolean
}) {
  const scenarios = meta?.scenarios ?? []
  const [scenarioId, setScenarioId] = useState(meta?.scenario_id ?? 'major_transfer')
  const [profile, setProfile] = useState<Profile>(meta?.persona ?? DEFAULT)
  const [values, setValues] = useState({ interest: 90, stability: 50, income: 60, freedom: 70, impact: 50 })

  const set = (key: keyof Profile, value: string) => setProfile((p) => ({ ...p, [key]: value }))

  const pickScenario = (id: string) => {
    const next = scenarios.find((s) => s.id === id)
    setScenarioId(id)
    if (next?.persona) setProfile(next.persona)
  }

  const composedProfile = (): Profile => ({
    ...profile,
    values: {
      interest: values.interest / 100,
      stability: values.stability / 100,
      income: values.income / 100,
      freedom: values.freedom / 100,
      impact: values.impact / 100,
    },
  })

  const submit = () => {
    onCreate(composedProfile(), scenarioId)
  }

  const openCustom = () => {
    onCustom(composedProfile())
  }

  return (
    <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
      <button onClick={onBack} className="btn-quiet mb-6 -ml-2">
        <ArrowLeft className="h-4 w-4" />
        返回
      </button>

      <div className="grid gap-10 lg:grid-cols-[.85fr_1.15fr]">
        <div>
          <Stamp tone="red">排练前 · 建立上下文</Stamp>
          <h1 className="mt-4 text-balance text-4xl leading-[1.15] sm:text-5xl">
            先花 5 分钟，
            <br />
            把问题放到桌面上。
          </h1>
          <p className="mt-4 max-w-md text-sm leading-7 text-ink-soft">
            你写下的不是答案，是问题的边界。越具体，后面的分支越像你的人生，而不是一份通用的职业规划报告。
          </p>

          {scenarios.length > 1 && (
            <>
            <div className="mt-7">
              <div className="font-mono text-[10px] tracking-[0.2em] text-ink-faint">选择要排练的决策</div>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {scenarios.map((s, i) => {
                  const active = s.id === scenarioId
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => pickScenario(s.id)}
                      className={cn(
                        'border p-3 text-left transition',
                        active
                          ? 'border-red/70 bg-red/10 text-paper'
                          : 'border-paper/15 bg-white/[0.03] text-paper/75 hover:border-paper/35',
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[9px] tracking-[0.18em] text-red">
                          CASE {String(i + 1).padStart(3, '0')}
                        </span>
                        {active && <span className="font-mono text-[9px] text-red-soft">已选中</span>}
                      </div>
                      <div className="mt-1.5 font-serif text-[13px] leading-snug">{s.title}</div>
                      <div className="mt-1 font-mono text-[9px] text-paper/40">
                        {s.option_count} 条路 · {s.evidence_count} 张证据
                      </div>
                    </button>
                  )
                })}
              </div>
              <button
                type="button"
                onClick={openCustom}
                className="mt-2 flex w-full items-start gap-3 border border-dashed border-brass/50 bg-brass/[0.06] p-3 text-left text-paper/75 transition hover:border-brass hover:bg-brass/10"
              >
                <PenLine className="mt-0.5 h-4 w-4 shrink-0 text-brass" />
                <span className="min-w-0">
                  <span className="flex items-center gap-2">
                    <span className="font-mono text-[9px] tracking-[0.18em] text-brass">CASE 003</span>
                    <span className="font-mono text-[9px] text-paper/35">自己写</span>
                  </span>
                  <span className="mt-1 block font-serif text-[13px] leading-snug text-paper">写我自己的决策</span>
                  <span className="mt-1 block text-[11px] leading-5 text-paper/45">
                    标题、背景、截止由你定；AI 起 4 条可验证的路
                  </span>
                </span>
              </button>
            </div>
            <div className="mt-2">
              <button
                type="button"
                onClick={() => onGuided(composedProfile())}
                className="inline-flex items-center gap-1.5 px-1 py-1 text-[11px] text-paper/45 transition hover:text-brass"
              >
                <MessageCircleQuestion className="h-3.5 w-3.5" />
                我还没想清楚？先回答三个问题
              </button>
            </div>
            </>
          )}

          <div className="mt-8 space-y-5">
            {[
              ['01', '你现在在哪', '专业、年级、成绩、技能——先承认约束。'],
              ['02', '你想要什么', '兴趣、稳定、收入、自由度——没有排序，就没有取舍。'],
              ['03', '你怕什么', '沉没成本、家庭期待、失败后的身份——写下来，才能被处理。'],
              ['04', '你要决定什么', '一句话 + 截止日期 + 可逆性。'],
            ].map(([num, title, desc]) => (
              <div key={num} className="flex gap-3">
                <span className="font-mono text-[11px] text-red">{num}</span>
                <div>
                  <div className="text-sm font-semibold">{title}</div>
                  <div className="mt-0.5 text-xs leading-relaxed text-ink-soft">{desc}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 margin-note">
            <span className="text-red">批注 · </span>
            两份可排练的档案：材料 → 计算机；考研 / 就业。它们都不是标准答案，而是足够真实、足够有张力的样本。
          </div>
        </div>

        <motion.div
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="card-paper relative p-5 sm:p-7"
        >
          <div className="absolute right-5 top-4 hidden sm:block">
            <Stamp tone="blue">v0.1 草稿</Stamp>
          </div>

          <div className="flex items-center gap-2">
            <PenLine className="h-4 w-4 text-red" />
            <span className="label-xs">决策稿 · 基本信息</span>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label="你的名字" value={profile.name} onChange={(v) => set('name', v)} placeholder="怎么称呼你" />
            <Field label="学校" value={profile.school} onChange={(v) => set('school', v)} placeholder="学校（可匿名）" />
            <Field label="专业" value={profile.major} onChange={(v) => set('major', v)} placeholder="当前专业" />
            <Field label="年级" value={profile.year} onChange={(v) => set('year', v)} placeholder="大二 / 大三" />
            <Field label="GPA / 排名" value={profile.gpa} onChange={(v) => set('gpa', v)} placeholder="3.6 / 4.0" />
            <Field label="所在城市" value={profile.city} onChange={(v) => set('city', v)} placeholder="城市" />
          </div>

          <div className="mt-5">
            <label className="label-xs">用一句话说说，你现在最纠结什么？</label>
            <textarea
              value={profile.summary}
              onChange={(e) => set('summary', e.target.value)}
              rows={3}
              className="mt-2 w-full resize-none border border-ink/20 bg-paper/40 px-3 py-2 text-sm leading-relaxed outline-none transition focus:border-red"
              placeholder="例如：我喜欢写代码，但家里希望我读材料的研究生……"
            />
          </div>

          <div className="mt-6">
            <div className="label-xs mb-3">你更看重什么？（拖动排序权重）</div>
            <div className="grid gap-3 sm:grid-cols-2">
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
                    value={values[key as keyof typeof values]}
                    onChange={(e) => setValues((v) => ({ ...v, [key]: Number(e.target.value) }))}
                    className="h-1 flex-1 cursor-pointer appearance-none bg-ink/15 accent-red"
                  />
                  <span className="w-8 text-right font-mono text-[10px] text-ink-faint">
                    {values[key as keyof typeof values]}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="mt-7 flex flex-col gap-3 border-t border-ink/15 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <button onClick={onDemo} className="btn-ghost text-xs">
              <UserRound className="h-3.5 w-3.5" />
              直接用示例人物
            </button>
            <button onClick={submit} disabled={loading} className="btn-red">
              {loading ? '正在起草…' : '生成决策稿'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <p className="mt-3 text-[11px] leading-relaxed text-ink-faint">
            所有内容只保存在你的决策稿里；你可以随时导出或删除。当前版本不会上传到第三方。
          </p>
        </motion.div>
      </div>
    </div>
  )
}

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
}) {
  return (
    <label className="block">
      <span className="label-xs">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="mt-1 w-full border-b border-ink/20 bg-transparent py-1.5 text-sm outline-none transition focus:border-red"
      />
    </label>
  )
}
