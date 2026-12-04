import { motion } from 'framer-motion'
import { Database, GitBranch, ShieldQuestion, X } from 'lucide-react'
import { Stamp } from './ui'

export default function Method({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null

  return (
    <div
      className="no-print fixed inset-0 z-50 grid place-items-center bg-ink/45 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={false}
        animate={{ opacity: 1, y: 0 }}
        className="card-paper relative max-h-[86vh] w-full max-w-3xl overflow-y-auto p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute right-4 top-4 grid h-8 w-8 place-items-center border border-ink/15 text-ink-soft transition hover:border-red hover:text-red"
          aria-label="关闭"
        >
          <X className="h-4 w-4" />
        </button>

        <Stamp tone="red">方法与边界</Stamp>
        <h2 className="mt-4 font-serif text-3xl leading-tight sm:text-4xl">我们不预测未来。</h2>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-ink-soft">
          我们只做三件事：把假设摆上桌面，把后果演给你看，把成本最低的现实实验找出来。最终的选择权，始终在你。
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <section className="border-t border-ink/15 pt-3">
            <Database className="h-5 w-5 text-blue" />
            <h3 className="mt-2 font-serif text-lg">证据从哪来</h3>
            <ul className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-ink-soft">
              <li>· 公开转专业政策、培养方案、课程大纲</li>
              <li>· 招聘平台岗位描述与技能要求</li>
              <li>· 校友去向与真实访谈</li>
              <li>· 每条证据带来源、日期、适用范围、置信度</li>
            </ul>
          </section>

          <section className="border-t border-ink/15 pt-3">
            <GitBranch className="h-5 w-5 text-red" />
            <h3 className="mt-2 font-serif text-lg">推演怎么做</h3>
            <ul className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-ink-soft">
              <li>· 确定性情景引擎：年级、GPA、先修课、时间窗口</li>
              <li>· 大模型只负责叙事与解释，不负责编造规则</li>
              <li>· 不确定性用区间表达，不给点预测</li>
              <li>· 每个角色先拿证据包，再说话</li>
            </ul>
          </section>

          <section className="border-t border-ink/15 pt-3">
            <ShieldQuestion className="h-5 w-5 text-moss" />
            <h3 className="mt-2 font-serif text-lg">我们不做什么</h3>
            <ul className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-ink-soft">
              <li>· 不预测你的未来</li>
              <li>· 不替你做决定</li>
              <li>· 不把示例数据伪装成真实统计</li>
              <li>· 不替代专业咨询与心理支持</li>
            </ul>
          </section>
        </div>

        <div className="mt-6 border-l-2 border-red/50 pl-4">
          <p className="font-serif text-lg leading-relaxed">
            “如果一句话不能追溯到证据，它就必须被标注为推测。”
          </p>
        </div>

        <div className="mt-5 border border-ink/15 bg-paper-2/40 p-4">
          <p className="label-xs">演示数据说明</p>
          <p className="mt-1.5 text-[11px] leading-relaxed text-ink-soft">
            当前使用可复现的示例场景：转专业政策、课程负担、招聘要求等证据卡均标注“示例 / 公开政策”，不代表任何一所学校的实时数据。正式使用时，证据层会接入学校教务公开信息、招聘平台与校友访谈，并保留来源与时间戳。
          </p>
        </div>

        <div className="mt-4 border border-ink/15 bg-paper-2/30 p-4">
          <p className="label-xs">说人话</p>
          <ul className="mt-1.5 space-y-1 text-[11px] leading-relaxed text-ink-soft">
            <li>· <strong>中等可逆</strong> = 能不能反悔；部分可以，但不是完全回得去。</li>
            <li>· <strong>沉没成本</strong> = 已经花掉、收不回的时间/钱；它不该成为继续的理由。</li>
            <li>· <strong>先修课</strong> = 转专业前必须补的课；不是“建议”，是门槛。</li>
          </ul>
        </div>

        <div className="mt-6 flex justify-end">
          <button onClick={onClose} className="btn-ink">
            继续排练
          </button>
        </div>
      </motion.div>
    </div>
  )
}
