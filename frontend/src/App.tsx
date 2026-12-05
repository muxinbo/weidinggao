import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { BookOpen, ClipboardCheck, FlaskConical, GitBranch, RefreshCw, ScrollText } from 'lucide-react'
import { api } from './api'
import type { CustomOptionPayload, Decision, FailureResponse, Meta, Profile, Scenario, TheaterResponse } from './types'
import { cn, downloadText } from './lib'
import Landing from './components/Landing'
import Intake from './components/Intake'
import Cockpit from './components/Cockpit'
import Theater from './components/Theater'
import Failure from './components/Failure'
import Experiments from './components/Experiments'
import Journal from './components/Journal'
import Method from './components/Method'
import CustomPathModal from './components/CustomPathModal'
import CustomDecisionModal from './components/CustomDecisionModal'
import GuidedDecisionModal from './components/GuidedDecisionModal'
import JudgeBrief from './components/JudgeBrief'

const DecisionSpace = lazy(() => import('./components/DecisionSpace'))

type View = 'landing' | 'intake' | 'cockpit' | 'space' | 'theater' | 'failure' | 'experiments' | 'journal'

const TITLES: Record<View, string> = {
  landing: '未定稿',
  intake: '排练前',
  cockpit: '决策驾驶舱',
  space: '推演空间',
  theater: '平行剧场',
  failure: '退路分支',
  experiments: '实验场',
  journal: '决策日志',
}

const STORAGE_KEY = 'draft_decision_id'
const CACHE_KEY = 'draft_decision_json'

export default function App() {
  const [meta, setMeta] = useState<Meta | null>(null)
  const [decision, setDecision] = useState<Decision | null>(null)
  const [view, setView] = useState<View>('landing')
  const [selected, setSelected] = useState<string | null>(null)
  const [theater, setTheater] = useState<TheaterResponse | null>(null)
  const [failure, setFailure] = useState<FailureResponse | null>(null)
  const [experimentsOption, setExperimentsOption] = useState<string | undefined>(undefined)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [methodOpen, setMethodOpen] = useState(false)
  const [judgeOpen, setJudgeOpen] = useState(false)
  const [customOpen, setCustomOpen] = useState(false)
  const [customBusy, setCustomBusy] = useState(false)
  const [customError, setCustomError] = useState<string | null>(null)
  const [decisionOpen, setDecisionOpen] = useState(false)
  const [guidedOpen, setGuidedOpen] = useState(false)
  const [decisionProfile, setDecisionProfile] = useState<Profile | null>(null)
  const bootstrapped = useRef(false)

  useEffect(() => {
    if (bootstrapped.current) return
    bootstrapped.current = true
    ;(async () => {
      try {
        const m = await api.meta()
        setMeta(m)
        const params = new URLSearchParams(window.location.search)
        if (params.get('demo') === '1') {
          const d = await api.demo()
          setDecision(d)
          setSelected(d.scenario.options[0].id)
          setView('cockpit')
          localStorage.setItem(STORAGE_KEY, d.id)
        } else {
          const saved = localStorage.getItem(STORAGE_KEY)
          const cached = localStorage.getItem(CACHE_KEY)
          if (saved) {
            try {
              let d: Decision
              try {
                d = await api.getDecision(saved)
              } catch {
                // 服务器记录丢失（Render 重启 / SQLite 丢失）时，用本地完整备份恢复
                if (!cached) throw new Error('服务器记录丢失且无本地备份')
                const payload = JSON.parse(cached) as Decision
                await api.importDecision(payload)
                d = payload
              }
              setDecision(d)
              setSelected(d.scenario.options[0].id)
              setView('cockpit')
              localStorage.setItem(STORAGE_KEY, d.id)
            } catch {
              localStorage.removeItem(STORAGE_KEY)
              localStorage.removeItem(CACHE_KEY)
              try {
                const d = await api.demo()
                setDecision(d)
                setSelected(d.scenario.options[0].id)
                setView('cockpit')
                localStorage.setItem(STORAGE_KEY, d.id)
              } catch {
                // 连 demo 接口都失败时保持 landing，让用户手动点“看示例”
              }
            }
          }
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : '加载失败')
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [view])

  useEffect(() => {
    if (!decision) return
    localStorage.setItem(STORAGE_KEY, decision.id)
    localStorage.setItem(CACHE_KEY, JSON.stringify(decision))
  }, [decision])

  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(null), 2600)
    return () => window.clearTimeout(t)
  }, [toast])

  const flash = (message: string) => setToast(message)

  const startIntake = () => {
    setError(null)
    setView('intake')
  }

  const startDemo = async () => {
    setBusy(true)
    setError(null)
    try {
      const d = await api.demo()
      setDecision(d)
      setSelected(d.scenario.options[0].id)
      setView('cockpit')
      localStorage.setItem(STORAGE_KEY, d.id)
      flash('已载入示例决策稿')
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载示例失败')
    } finally {
      setBusy(false)
    }
  }

  const createDecision = async (profile: Profile, scenarioId?: string, scenario?: Scenario) => {
    setBusy(true)
    setError(null)
    try {
      const d = await api.createDecision(profile, scenarioId, scenario)
      setDecision(d)
      setSelected(d.scenario.options[0].id)
      setView('cockpit')
      localStorage.setItem(STORAGE_KEY, d.id)
      flash('决策稿 v0.1 已建立')
    } catch (e) {
      setError(e instanceof Error ? e.message : '创建失败')
    } finally {
      setBusy(false)
    }
  }

  const openCustomDecision = (profile: Profile) => {
    setDecisionProfile(profile)
    setDecisionOpen(true)
  }

  const openGuided = (profile: Profile) => {
    setDecisionProfile(profile)
    setGuidedOpen(true)
  }

  const createCustomDecision = async (scenario: Scenario, values?: Record<string, number>) => {
    if (!decisionProfile) return
    setBusy(true)
    setError(null)
    try {
      const profile = values ? { ...decisionProfile, values } : decisionProfile
      const d = await api.createDecision(profile, undefined, scenario)
      setDecision(d)
      setSelected(d.scenario.options[0].id)
      setView('cockpit')
      localStorage.setItem(STORAGE_KEY, d.id)
      setDecisionOpen(false)
      setGuidedOpen(false)
      flash('你的决策稿 v0.1 已建立')
    } catch (e) {
      const message = e instanceof Error ? e.message : '创建失败'
      setError(message)
      throw e
    } finally {
      setBusy(false)
    }
  }

  const openTheater = async (optionId: string) => {
    if (!decision) return
    setBusy(true)
    setError(null)
    try {
      const data = await api.theater(decision.id, optionId)
      setTheater(data)
      setView('theater')
    } catch (e) {
      setError(e instanceof Error ? e.message : '打开剧场失败')
    } finally {
      setBusy(false)
    }
  }

  const openFailure = async (optionId: string) => {
    if (!decision) return
    setBusy(true)
    setError(null)
    try {
      const data = await api.failure(decision.id, optionId)
      setFailure(data)
      setView('failure')
    } catch (e) {
      setError(e instanceof Error ? e.message : '打开退路失败')
    } finally {
      setBusy(false)
    }
  }

  const openExperiments = (optionId?: string) => {
    setExperimentsOption(optionId ?? selected ?? undefined)
    setView('experiments')
  }

  const completeExperiment = async (expId: string, result: string, note: string) => {
    if (!decision) return
    setBusy(true)
    setError(null)
    try {
      const d = await api.completeExperiment(decision.id, expId, result, note)
      setDecision(d)
      flash(`实验已记录 · 决策稿更新到 ${d.version}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : '记录实验失败')
      throw e
    } finally {
      setBusy(false)
    }
  }

  const choose = async (optionId: string) => {
    if (!decision) return
    setBusy(true)
    setError(null)
    try {
      const d = await api.choose(decision.id, optionId)
      setDecision(d)
      setSelected(optionId)
      flash(`已落笔 · ${d.version}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : '保存选择失败')
    } finally {
      setBusy(false)
    }
  }

  const openCustom = () => {
    setCustomError(null)
    setCustomOpen(true)
  }

  const createCustom = async (payload: CustomOptionPayload) => {
    if (!decision) return
    setCustomBusy(true)
    setCustomError(null)
    try {
      const next = await api.addCustomOption(decision.id, payload)
      setDecision(next)
      const created = next.scenario.options[next.scenario.options.length - 1]
      setSelected(created?.id ?? selected)
      setCustomOpen(false)
      setView('cockpit')
      setToast(`第 ${next.scenario.options.filter((o) => o.id.startsWith('custom_')).length + 4} 条已写进档案：${payload.label}`)
    } catch (err) {
      setCustomError(err instanceof Error ? err.message : '写入失败，请稍后再试')
    } finally {
      setCustomBusy(false)
    }
  }

  const exportDraft = async () => {
    if (!decision) return
    try {
      const md = await api.exportMarkdown(decision.id)
      downloadText(`未定稿_${decision.scenario.id}_${decision.version}.md`, md)
      flash('决策稿已导出')
    } catch (e) {
      setError(e instanceof Error ? e.message : '导出失败')
    }
  }

  const restart = () => {
    if (decision && !window.confirm('重新开始会离开当前决策稿（已保存在服务器，可稍后找回）。继续吗？')) return
    setDecision(null)
    setTheater(null)
    setFailure(null)
    setSelected(null)
    setView('landing')
    localStorage.removeItem(STORAGE_KEY)
    localStorage.removeItem(CACHE_KEY)
  }

  const navigate = (v: View) => {
    if (!decision) return
    if (v === 'experiments') return openExperiments(selected ?? undefined)
    if (v === 'theater') return openTheater(selected ?? decision.scenario.options[0].id)
    setView(v)
  }

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-stage text-paper">
        <div className="text-center">
          <div className="serif text-2xl">未定稿</div>
          <div className="mt-2 text-xs text-paper/40">正在铺开稿纸…</div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-stage text-paper">
      <header className="no-print sticky top-0 z-30 border-b border-paper/10 bg-stage/85 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-5 py-3 sm:px-8">
          <button
            onClick={() => (decision ? setView('cockpit') : setView('landing'))}
            className="flex shrink-0 items-baseline gap-1.5 whitespace-nowrap"
          >
            <span className="serif text-xl font-semibold tracking-tight text-paper">未定稿</span>
            <span className="h-1.5 w-1.5 rounded-full bg-red" />
          </button>
          <span className="hidden text-[10px] uppercase tracking-[0.2em] text-brass/60 sm:inline">DRAFT</span>

          {decision && (
            <nav className="no-scrollbar ml-auto hidden items-center gap-1 md:flex">
              <NavButton active={view === 'cockpit' || view === 'failure' || view === 'space'} onClick={() => setView('cockpit')} icon={GitBranch}>
                驾驶舱
              </NavButton>
              <NavButton active={view === 'theater'} onClick={() => navigate('theater')} icon={BookOpen}>
                剧场
              </NavButton>
              <NavButton active={view === 'experiments'} onClick={() => navigate('experiments')} icon={FlaskConical}>
                实验场
              </NavButton>
              <NavButton active={view === 'journal'} onClick={() => setView('journal')} icon={ScrollText}>
                日志
              </NavButton>
            </nav>
          )}

          <div className="ml-auto flex items-center gap-2">
            <button
              onClick={() => setJudgeOpen(true)}
              className="inline-flex items-center gap-1.5 border border-paper/15 px-2.5 py-1.5 text-xs text-paper/60 transition hover:border-brass/50 hover:text-paper"
              title="评审速览：90 秒看懂产品、创新与验证路径"
            >
              <ClipboardCheck className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">评审速览</span>
            </button>
            {decision ? (
              <>
                <span className="hidden font-mono text-[10px] text-paper/40 sm:inline">{decision.version}</span>
                <button onClick={restart} className="inline-flex items-center gap-1 px-2 py-1.5 text-xs text-paper/50 transition hover:text-paper">
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">重新开始</span>
                </button>
              </>
            ) : (
              <>
                <button onClick={startDemo} disabled={busy} className="px-2 py-1.5 text-xs text-paper/55 transition hover:text-paper">
                  看示例
                </button>
                <button onClick={startIntake} className="btn-paper text-xs">
                  开始排练
                </button>
              </>
            )}
          </div>
        </div>

        {decision && (
          <div className="grid grid-cols-4 gap-1 border-t border-paper/10 px-3 pb-2 pt-1 md:hidden">
            <MobileNavButton
              active={view === 'cockpit' || view === 'failure' || view === 'space'}
              onClick={() => setView('cockpit')}
              icon={GitBranch}
            >
              驾驶舱
            </MobileNavButton>
            <MobileNavButton active={view === 'theater'} onClick={() => navigate('theater')} icon={BookOpen}>
              剧场
            </MobileNavButton>
            <MobileNavButton active={view === 'experiments'} onClick={() => navigate('experiments')} icon={FlaskConical}>
              实验场
            </MobileNavButton>
            <MobileNavButton active={view === 'journal'} onClick={() => setView('journal')} icon={ScrollText}>
              日志
            </MobileNavButton>
          </div>
        )}

        {error && (
          <div className="border-t border-red/30 bg-red/10 px-5 py-2 text-xs text-red-soft sm:px-8">
            {error}
            <button onClick={() => setError(null)} className="ml-2 underline underline-offset-2">
              关闭
            </button>
          </div>
        )}
      </header>

      <main>
        <div key={view}>
          {view === 'landing' && <Landing meta={meta} onStart={startIntake} onDemo={startDemo} />}
          {view === 'intake' && (
            <Intake meta={meta} onCreate={createDecision} onCustom={openCustomDecision} onGuided={openGuided} onDemo={startDemo} onBack={() => setView('landing')} loading={busy} />
          )}
          {view === 'cockpit' && decision && (
            <Cockpit
              decision={decision}
              selected={selected}
              onSelect={setSelected}
              onTheater={openTheater}
              onFailure={openFailure}
              onExperiments={openExperiments}
              onJournal={() => setView('journal')}
              onChoose={choose}
              onExport={exportDraft}
              onSpace={() => setView('space')}
              onCustom={openCustom}
              onCustomDecision={() => {
                setDecisionProfile(decision.profile)
                setDecisionOpen(true)
              }}
              busy={busy}
            />
          )}
          {view === 'space' && decision && (
            <Suspense
              fallback={
                <div className="py-24 text-center font-mono text-[11px] tracking-[0.2em] text-paper/40">
                  LOADING DECISION SPACE…
                </div>
              }
            >
              <DecisionSpace
                decision={decision}
                selected={selected}
                onSelect={setSelected}
                onTheater={openTheater}
                onExperiments={openExperiments}
                onBack={() => setView('cockpit')}
                onCustom={openCustom}
                busy={busy}
              />
            </Suspense>
          )}
          {view === 'theater' && decision && theater && (
            <Theater
              decision={decision}
              data={theater}
              onBack={() => setView('cockpit')}
              onExperiments={openExperiments}
              onFailure={openFailure}
            />
          )}
          {view === 'failure' && failure && (
            <Failure
              data={failure}
              onBack={() => setView('cockpit')}
              onExperiments={() => openExperiments(selected ?? undefined)}
            />
          )}
          {view === 'experiments' && decision && (
            <Experiments
              decision={decision}
              optionId={experimentsOption}
              onBack={() => setView('cockpit')}
              onComplete={completeExperiment}
              busy={busy}
            />
          )}
          {view === 'journal' && decision && (
            <Journal
              decision={decision}
              onBack={() => setView('cockpit')}
              onExport={exportDraft}
              onExperiments={() => openExperiments(selected ?? undefined)}
            />
          )}
        </div>
      </main>

      <div className="no-print mx-auto max-w-7xl px-5 pb-6 text-[10px] text-paper/35 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-paper/10 pt-3">
          <span>未定稿 · {TITLES[view]} · 所有角色与推演均为模拟视角，不构成事实或专业建议。</span>
          <button
            onClick={() => setMethodOpen(true)}
            className="underline underline-offset-4 transition hover:text-red-soft"
          >
            方法与边界
          </button>
        </div>
      </div>

      <CustomDecisionModal
        open={decisionOpen}
        onClose={() => setDecisionOpen(false)}
        onCreated={createCustomDecision}
      />

      <GuidedDecisionModal
        open={guidedOpen}
        onClose={() => setGuidedOpen(false)}
        onCreated={createCustomDecision}
      />

      <CustomPathModal
        open={customOpen}
        onClose={() => {
          if (!customBusy) setCustomOpen(false)
        }}
        onSubmit={createCustom}
        busy={customBusy}
        error={customError}
        nextIndex={(decision?.scenario.options.length ?? 4) + 1}
        evidence={decision?.scenario.evidence.slice(0, 8).map((e) => ({ id: e.id, claim: e.claim }))}
      />

      <Method open={methodOpen} onClose={() => setMethodOpen(false)} />

      <JudgeBrief
        open={judgeOpen}
        onClose={() => setJudgeOpen(false)}
        onDemo={() => {
          setJudgeOpen(false)
          void startDemo()
        }}
        onMethod={() => {
          setJudgeOpen(false)
          setMethodOpen(true)
        }}
      />

      {toast && (
        <motion.div
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 border border-paper/20 bg-paper px-4 py-2 text-xs text-ink shadow-sheet"
        >
          {toast}
        </motion.div>
      )}
    </div>
  )
}

function NavButton({
  active,
  onClick,
  icon: Icon,
  children,
}: {
  active: boolean
  onClick: () => void
  icon: React.ComponentType<{ className?: string }>
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      type="button"
      aria-current={active ? 'page' : undefined}
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 border-b-2 px-2.5 py-2 text-xs transition',
        active ? 'border-red text-red-soft' : 'border-transparent text-paper/50 hover:text-paper',
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      {children}
    </button>
  )
}

function MobileNavButton({
  active,
  onClick,
  icon: Icon,
  children,
}: {
  active: boolean
  onClick: () => void
  icon: React.ComponentType<{ className?: string }>
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      type="button"
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex flex-col items-center gap-1 rounded border py-1.5 text-[10px] transition',
        active ? 'border-red/40 bg-red/10 text-red-soft' : 'border-transparent text-paper/45 hover:bg-paper/5',
      )}
    >
      <Icon className="h-4 w-4" />
      {children}
    </button>
  )
}
