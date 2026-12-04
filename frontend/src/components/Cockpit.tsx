import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  Box,
  Check,
  ChevronDown,
  CornerDownRight,
  Download,
  FileText,
  FlaskConical,
  Gavel,
  PenLine,
  X,
} from 'lucide-react';
import type { Decision, Evidence, Option } from '../types';
import {
  assumptionById,
  assumptionState,
  cn,
  evidenceById,
  optionById,
  pct,
} from '../lib';
import {
  ConfidenceBar,
  CostBars,
  EvidenceItem,
  InkRule,
  Stamp,
  Timeline,
} from './ui';
import ReportCard from './ReportCard';

type Props = {
  decision: Decision;
  selected: string | null;
  onSelect: (id: string) => void;
  onTheater: (id: string) => void;
  onFailure: (id: string) => void;
  onExperiments: (id?: string) => void;
  onJournal: () => void;
  onChoose: (id: string) => void;
  onExport: () => void;
  onSpace: () => void;
  onCustom: () => void;
  onCustomDecision: () => void;
  busy?: boolean;
};

const TILTS = ['sm:-rotate-1', 'sm:rotate-1', 'sm:rotate-[.6deg]', 'sm:-rotate-[.6deg]'];

const ASSUMPTION_TONE: Record<string, string> = {
  confirmed: 'text-moss',
  refuted: 'text-red',
  partial: 'text-brass',
};

function CaseStat({ label, value, hint }: { label: string; value: string | number; hint: string }) {
  return (
    <div className="sheet px-2 py-2 sm:px-3 sm:py-2.5">
      <div className="label-xs text-[9px] text-ink/45 sm:text-[10px]">{label}</div>
      <div className="mt-0.5 flex items-baseline gap-1">
        <span className="font-serif text-base leading-none text-ink sm:text-xl">{value}</span>
        <span className="hidden text-[10px] text-ink/45 sm:inline">{hint}</span>
      </div>
    </div>
  );
}

function BranchCard({
  option,
  index,
  dimensions,
  active,
  fit,
  onOpen,
  onTheater,
  onFailure,
  onExperiments,
}: {
  option: Option;
  index: number;
  dimensions: Decision['scenario']['dimensions'];
  active: boolean;
  fit?: number;
  onOpen: () => void;
  onTheater: () => void;
  onFailure: () => void;
  onExperiments: () => void;
}) {
  return (
    <article
      onClick={onOpen}
      className={cn(
        'group relative cursor-pointer sheet dossier p-4 transition duration-300 sm:p-5',
        TILTS[index % TILTS.length],
        active
          ? 'z-10 -translate-y-1 ring-2 ring-red/70 shadow-sheet-lg'
          : 'hover:-translate-y-1 hover:shadow-sheet-lg',
      )}
    >
      <span className="pin absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2" />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] tracking-[.2em] text-ink/45">0{index + 1}</span>
            <span className="h-2 w-2 rounded-full" style={{ background: option.color }} />
            <span className="label-xs truncate text-ink/45">{option.label}</span>
          </div>
          <h3 className="mt-1 font-serif text-[21px] leading-tight text-ink sm:text-[23px]">
            {option.short}
          </h3>
        </div>
        {typeof fit === 'number' && (
          <span className={`stamp ${option.id.startsWith('custom_') ? 'stamp-brass' : 'stamp-red'} shrink-0 px-2 py-1 font-mono text-[10px]`}>
            {option.id.startsWith('custom_') ? '待验证' : `匹配 ${Math.round(fit)}%`}
          </span>
        )}
      </div>

      <p className="mt-2 line-clamp-2 text-[12.5px] leading-relaxed text-ink/65">{option.tagline}</p>

      <div className="mt-3 flex items-center gap-1.5">
        {option.timeline.map((node, i) => (
          <div key={`${node.period}-${i}`} className="min-w-0 flex-1">
            <div
              className="h-1 rounded-full"
              style={{ background: i === 0 ? option.color : `${option.color}38` }}
            />
            <div className="mt-1 truncate text-center font-mono text-[9px] text-ink/45">
              {node.period}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3">
        <CostBars option={option} dimensions={dimensions} compact />
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-ink/10 pt-2">
        <div className="flex items-center gap-3">
          <button
            onClick={(event) => {
              event.stopPropagation();
              onTheater();
            }}
            className="label-xs text-ink/55 transition hover:text-red"
          >
            开庭
          </button>
          <button
            onClick={(event) => {
              event.stopPropagation();
              onFailure();
            }}
            className="label-xs text-ink/55 transition hover:text-red"
          >
            退路
          </button>
          <button
            onClick={(event) => {
              event.stopPropagation();
              onExperiments();
            }}
            className="label-xs text-ink/55 transition hover:text-red"
          >
            实验
          </button>
        </div>
        <ArrowRight className="h-4 w-4 text-ink/30 transition group-hover:translate-x-0.5 group-hover:text-red" />
      </div>
    </article>
  );
}

function AssumptionRow({ decision, id }: { decision: Decision; id: string }) {
  const [open, setOpen] = useState(false);
  const assumption = assumptionById(decision, id);
  if (!assumption) return null;
  const state = assumptionState(decision, id);
  const confidence = state?.confidence ?? assumption.confidence;
  const status = state?.status ?? 'open';
  const tone = ASSUMPTION_TONE[status] ?? 'text-ink/40';
  const statusLabel =
    status === 'confirmed'
      ? '已验证'
      : status === 'refuted'
        ? '已推翻'
        : status === 'partial'
          ? '部分修正'
          : '待验证';

  return (
    <div className="border-b border-ink/10 pb-2 last:border-0 last:pb-0">
      <button
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-start gap-2 text-left"
      >
        <ChevronDown
          className={cn('mt-0.5 h-3.5 w-3.5 shrink-0 text-ink/35 transition', open && 'rotate-180')}
        />
        <span className="line-clamp-3 flex-1 text-[12.5px] leading-snug text-ink/75">
          {assumption.text}
        </span>
        <span className={cn('shrink-0 font-mono text-[10px]', tone)}>{pct(confidence)}</span>
      </button>
      <div className="mt-1 pl-5">
        <ConfidenceBar value={confidence} />
        <div className="mt-1 flex items-center justify-between">
          <span className={cn('font-mono text-[9px] uppercase tracking-wider', tone)}>{statusLabel}</span>
          <span className="font-mono text-[9px] text-ink/35">{assumption.category}</span>
        </div>
        {open && (
          <p className="mt-1.5 border-l border-red/30 pl-2 text-[11px] leading-relaxed text-ink/50">
            推翻条件 · {assumption.falsifier}
          </p>
        )}
      </div>
    </div>
  );
}

function ComparisonColumn({
  option,
  side,
  dimensions,
  fit,
  evidenceLookup,
  onTheater,
  onFailure,
  onChoose,
  busy,
}: {
  option: Option;
  side: 'A' | 'B';
  dimensions: Decision['scenario']['dimensions'];
  fit?: number;
  evidenceLookup: (id: string) => Evidence | undefined;
  onTheater: (id: string) => void;
  onFailure: (id: string) => void;
  onChoose: (id: string) => void;
  busy?: boolean;
}) {
  const timeline = option.timeline.slice(0, 4);
  const evidence = Array.from(new Set(timeline.flatMap((node) => node.evidence)))
    .map((id) => evidenceLookup(id))
    .filter((item): item is Evidence => Boolean(item))
    .slice(0, 4);
  const fitLabel = option.id.startsWith('custom_')
    ? '待验证'
    : typeof fit === 'number'
      ? `匹配 ${Math.round(fit)}%`
      : '匹配 —';

  return (
    <article className="min-w-0 break-words border border-ink/15 bg-paper-2/35 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Stamp tone={side === 'A' ? 'red' : 'blue'}>路线 {side}</Stamp>
        <span className="font-mono text-[10px] tracking-wider text-ink/55">{fitLabel}</span>
      </div>
      <div className="mt-3 label-xs text-ink/45">{option.label}</div>
      <h3 className="mt-1 font-serif text-2xl leading-tight text-ink">{option.short}</h3>

      <p className="mt-4 border-l-2 border-red/50 pl-3 font-serif text-[15px] leading-relaxed text-ink/80">
        “{option.thesis}”
      </p>

      <section className="mt-6">
        <div className="label-xs text-ink/45">四年时间线</div>
        <div className="mt-3">
          <Timeline nodes={timeline} color={option.color} evidenceLookup={evidenceLookup} />
        </div>
      </section>

      <section className="mt-6">
        <div className="label-xs text-ink/45">五维代价</div>
        <div className="mt-3">
          <CostBars option={option} dimensions={dimensions} />
        </div>
      </section>

      <section className="mt-6 grid gap-4 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
        <div>
          <div className="label-xs text-moss">得到 · 前三条</div>
          <ul className="mt-2 space-y-2">
            {option.gains.slice(0, 3).map((gain, index) => (
              <li key={`${gain}-${index}`} className="flex gap-2 text-[12px] leading-relaxed text-ink/70">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-moss" />
                {gain}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <div className="label-xs text-red">放弃 · 前三条</div>
          <ul className="mt-2 space-y-2">
            {option.tradeoffs.slice(0, 3).map((tradeoff, index) => (
              <li key={`${tradeoff}-${index}`} className="flex gap-2 text-[12px] leading-relaxed text-ink/70">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-red" />
                {tradeoff}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mt-6">
        <div className="label-xs text-ink/45">失败后的退路 · 前两条</div>
        <div className="mt-2 space-y-3">
          {option.failure_modes.slice(0, 2).map((failure, index) => (
            <div key={`${failure.trigger}-${index}`} className="border-l border-red/35 pl-3">
              <div className="font-mono text-[9px] tracking-wider text-red/70">失败 0{index + 1}</div>
              <p className="mt-1 text-[12px] leading-relaxed text-ink/75">{failure.trigger}</p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-ink/55">退路 · {failure.fallback}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6">
        <div className="label-xs text-ink/45">证据脚注 · 去重后最多四条</div>
        <div className="mt-1">
          {evidence.length > 0 ? (
            evidence.map((item, index) => (
              <EvidenceItem key={item.id} evidence={item} index={index} showDetails />
            ))
          ) : (
            <p className="py-2 text-[11px] text-ink/45">这条时间线还没有关联证据。</p>
          )}
        </div>
      </section>

      <div className="mt-6 flex flex-wrap gap-2 border-t border-ink/15 pt-4">
        <button
          type="button"
          onClick={() => onTheater(option.id)}
          className="btn-red inline-flex flex-1 items-center justify-center gap-1.5 !px-3 !py-2 text-[11px]"
        >
          <Gavel className="h-3.5 w-3.5" />
          开庭
        </button>
        <button
          type="button"
          onClick={() => onFailure(option.id)}
          className="btn-ink inline-flex flex-1 items-center justify-center gap-1.5 !px-3 !py-2 text-[11px]"
        >
          <CornerDownRight className="h-3.5 w-3.5" />
          如果失败
        </button>
        <button
          type="button"
          onClick={() => onChoose(option.id)}
          disabled={busy}
          className="btn-ghost inline-flex flex-1 items-center justify-center gap-1.5 !px-3 !py-2 text-[11px]"
        >
          <Check className="h-3.5 w-3.5" />
          选这条
        </button>
      </div>
    </article>
  );
}

function ComparisonModal({
  decision,
  optionA,
  optionB,
  evidenceLookup,
  onSelectA,
  onSelectB,
  onClose,
  onTheater,
  onFailure,
  onChoose,
  busy,
}: {
  decision: Decision;
  optionA: Option;
  optionB: Option;
  evidenceLookup: (id: string) => Evidence | undefined;
  onSelectA: (id: string) => void;
  onSelectB: (id: string) => void;
  onClose: () => void;
  onTheater: (id: string) => void;
  onFailure: (id: string) => void;
  onChoose: (id: string) => void;
  busy?: boolean;
}) {
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  const timelineA = optionA.timeline.slice(0, 4);
  const timelineB = optionB.timeline.slice(0, 4);
  const costDifference = decision.scenario.dimensions
    .map((dimension) => {
      const a = optionA.costs[dimension.key] ?? 0;
      const b = optionB.costs[dimension.key] ?? 0;
      return { dimension, a, b, difference: Math.abs(a - b) };
    })
    .sort((a, b) => b.difference - a.difference)[0];
  const divergenceIndex = Array.from({
    length: Math.max(timelineA.length, timelineB.length),
  }).findIndex((_, index) => {
    const a = timelineA[index];
    const b = timelineB[index];
    return a?.period !== b?.period || a?.title !== b?.title;
  });
  const firstTriggerA = optionA.failure_modes[0]?.trigger ?? '无';
  const firstTriggerB = optionB.failure_modes[0]?.trigger ?? '无';
  const failureDiffers =
    optionA.failure_modes.length !== optionB.failure_modes.length || firstTriggerA !== firstTriggerB;
  const nodeLabel = (node: Option['timeline'][number] | undefined) =>
    node ? `${node.period} · ${node.title}` : '无此节点';
  const differences = [
    {
      title: '代价差最大的维度',
      body: costDifference
        ? `${costDifference.dimension.label}相差 ${pct(costDifference.difference)} · A ${pct(costDifference.a)} / B ${pct(costDifference.b)}`
        : '没有可比较的代价维度。',
    },
    {
      title: '时间线最早分岔',
      body:
        divergenceIndex >= 0
          ? `第 ${divergenceIndex + 1} 个节点 · A「${nodeLabel(timelineA[divergenceIndex])}」/ B「${nodeLabel(timelineB[divergenceIndex])}」`
          : '四年时间线的阶段与标题一致。',
    },
    {
      title: '失败模式差异',
      body: failureDiffers
        ? `数量 A ${optionA.failure_modes.length} / B ${optionB.failure_modes.length} · 首条触发 A「${firstTriggerA}」/ B「${firstTriggerB}」`
        : `数量均为 ${optionA.failure_modes.length}，首条触发条件一致。`,
    },
  ];
  const runAndClose = (action: (id: string) => void, id: string) => {
    onClose();
    action(id);
  };

  return (
    <div
      className="fixed inset-0 z-[65] overflow-y-auto overflow-x-hidden bg-stage/85 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        className="sheet sheet-lg relative mx-auto my-2 w-full min-w-0 max-w-[1100px] break-words p-4 text-ink sm:my-6 sm:p-7"
        role="dialog"
        aria-modal="true"
        aria-labelledby="comparison-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭方案对比"
          className="absolute right-3 top-3 grid h-8 w-8 place-items-center border border-ink/15 text-ink/50 transition hover:border-ink/35 hover:text-ink sm:right-5 sm:top-5"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="pr-10">
          <Stamp>方案对比 · A/B</Stamp>
          <h2 id="comparison-title" className="mt-4 text-balance font-serif text-3xl leading-tight sm:text-4xl">
            把两条路，放在一张桌子上。
          </h2>
          <p className="mt-2 text-[13px] leading-6 text-ink/55">
            不选边，先看代价、时间线和失败后的退路。
          </p>
        </div>

        <div className="mt-5 grid min-w-0 gap-3 sm:grid-cols-2">
          {([
            ['A', optionA.id, onSelectA],
            ['B', optionB.id, onSelectB],
          ] as const).map(([side, value, onChange]) => (
            <label key={side} className="min-w-0 border border-ink/15 bg-paper-2/35 p-3">
              <span className="label-xs text-ink/45">路线 {side}</span>
              <select
                aria-label={`方案 ${side}`}
                value={value}
                onChange={(event) => onChange(event.target.value)}
                autoFocus={side === 'A'}
                className="mt-2 w-full min-w-0 border border-ink/20 bg-paper px-3 py-2 font-serif text-sm text-ink outline-none focus:border-red/60"
              >
                {decision.scenario.options.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.short} · {option.label}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>

        <div className="mt-4 grid min-w-0 gap-4 md:grid-cols-2">
          <ComparisonColumn
            option={optionA}
            side="A"
            dimensions={decision.scenario.dimensions}
            fit={decision.state.fit_scores?.[optionA.id]}
            evidenceLookup={evidenceLookup}
            onTheater={(id) => runAndClose(onTheater, id)}
            onFailure={(id) => runAndClose(onFailure, id)}
            onChoose={(id) => runAndClose(onChoose, id)}
            busy={busy}
          />
          <ComparisonColumn
            option={optionB}
            side="B"
            dimensions={decision.scenario.dimensions}
            fit={decision.state.fit_scores?.[optionB.id]}
            evidenceLookup={evidenceLookup}
            onTheater={(id) => runAndClose(onTheater, id)}
            onFailure={(id) => runAndClose(onFailure, id)}
            onChoose={(id) => runAndClose(onChoose, id)}
            busy={busy}
          />
        </div>

        <section className="mt-5 border-t border-ink/20 pt-5">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="h-4 w-4 text-red" />
            <h3 className="font-serif text-2xl">差异</h3>
            <span className="font-mono text-[9px] tracking-wider text-ink/40">只比较档案里已有的数据</span>
          </div>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            {differences.map((difference, index) => (
              <div key={difference.title} className="min-w-0 border border-ink/15 bg-paper-2/35 p-4">
                <div className="font-mono text-[9px] tracking-wider text-red/70">0{index + 1}</div>
                <div className="mt-1 label-xs text-ink/55">{difference.title}</div>
                <p className="mt-2 text-[12px] leading-relaxed text-ink/70">{difference.body}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export default function Cockpit({
  decision,
  selected,
  onSelect,
  onTheater,
  onFailure,
  onExperiments,
  onJournal,
  onChoose,
  onExport,
  onSpace,
  onCustom,
  onCustomDecision,
  busy,
}: Props) {
  const scenario = decision.scenario;
  const state = decision.state;
  const versionLabel = decision.version?.startsWith('v') ? decision.version : `v${decision.version}`;
  const reversibilityPlain =
    scenario.reversibility === 'high'
      ? '高 · 基本可以反悔'
      : scenario.reversibility === 'low'
        ? '低 · 很难反悔'
        : '中等 · 部分可以反悔';
  const current = optionById(decision, selected) ?? scenario.options[0];
  const currentFit = state.fit_scores?.[current.id];
  const chosen = state.chosen_option ? optionById(decision, state.chosen_option) : undefined;
  const clarity = state.clarity;
  const customCount = scenario.options.filter((o) => o.id.startsWith('custom_')).length;
  const extraCustomAllowed = customCount < 2;
  const done = state.experiments.filter((experiment) => experiment.status === 'done').length;
  const total = state.experiments.length;
  const tested = state.assumptions.filter((assumption) =>
    ['confirmed', 'refuted', 'partial'].includes(assumption.status ?? ''),
  ).length;

  const lookup = useMemo(() => (id: string) => evidenceById(decision, id), [decision]);
  const experimentById = useMemo(
    () => new Map(scenario.experiments.map((experiment) => [experiment.id, experiment])),
    [scenario],
  );
  const branchEvidence = useMemo(() => {
    const ids = new Set<string>();
    current.timeline.forEach((node) => node.evidence.forEach((id) => ids.add(id)));
    return Array.from(ids)
      .map((id) => lookup(id))
      .filter((evidence): evidence is Evidence => Boolean(evidence));
  }, [current, lookup]);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareA, setCompareA] = useState(scenario.options[0]?.id ?? '');
  const [compareB, setCompareB] = useState(scenario.options[1]?.id ?? scenario.options[0]?.id ?? '');
  const [showAllEvidence, setShowAllEvidence] = useState(false);
  const [showAllAssumptions, setShowAllAssumptions] = useState(false);

  const comparisonA = optionById(decision, compareA) ?? scenario.options[0];
  const comparisonB = optionById(decision, compareB) ?? scenario.options[1] ?? scenario.options[0];
  const optionIndex = scenario.options.findIndex((option) => option.id === current.id);
  const openBranch = (id: string) => {
    onSelect(id);
    setDrawerOpen(true);
  };

  const clarityParts = clarity
    ? [
        { label: '假设验证', value: clarity.parts.assumption, max: 30 },
        { label: '实验完成', value: clarity.parts.experiment, max: 30 },
        { label: '证据覆盖', value: clarity.parts.evidence, max: 15 },
        { label: '退路准备', value: clarity.parts.failure, max: 15 },
        { label: '选择清晰', value: clarity.parts.choice, max: 10 },
      ]
    : [];

  const visibleAssumptions = showAllAssumptions
    ? scenario.assumptions
    : scenario.assumptions.slice(0, 3);
  const visibleEvidence = showAllEvidence ? scenario.evidence : scenario.evidence.slice(0, 3);

  return (
    <div className="relative">
      <div className="stage-light pointer-events-none absolute inset-x-0 top-0 h-[520px]" />

      <div className="relative mx-auto max-w-[1440px] px-4 pb-16 pt-4 sm:px-6 sm:pt-6 lg:px-8">
        <header className="flex flex-wrap items-start justify-between gap-6">
          <div className="min-w-0 max-w-3xl">
            <div className="flex flex-wrap items-center gap-3">
              <Stamp>{scenario.id === 'postgrad_job' ? 'CASE 002' : scenario.id.startsWith('custom_') ? 'CASE 003' : 'CASE 001'}</Stamp>
              <span className="font-mono text-[10px] tracking-[.2em] text-paper/45">决策稿 · {versionLabel}</span>
              <span className="chip-dark">排练中</span>
            </div>

            <h1 className="mt-3 text-balance font-serif text-3xl leading-[1.16] text-paper sm:text-4xl lg:text-[50px]">
              {scenario.title}
            </h1>
            <p className="mt-2 text-sm text-paper/55">{scenario.subtitle}</p>

            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] tracking-[.12em] text-paper/35">
              <span>01 选一条路</span>
              <span className="text-paper/15">→</span>
              <span>02 开庭听一个声音</span>
              <span className="text-paper/15">→</span>
              <span>03 做一个两周实验</span>
            </div>

            {!scenario.id.startsWith('custom_') && (
              <button
                onClick={onCustomDecision}
                className="mt-2 inline-flex items-center gap-1.5 border-b border-brass/40 pb-0.5 text-[11px] text-brass-soft/85 transition hover:text-brass-soft"
              >
                <PenLine className="h-3.5 w-3.5" />
                这不是我的情况？写我自己的决策
              </button>
            )}

            <div className="mt-3 flex flex-wrap gap-1.5">
              <span className="sheet px-2 py-1 font-mono text-[10px] text-ink/70 sm:px-3 sm:py-1.5 sm:text-[11px]">
                截止 · {scenario.deadline_label}
              </span>
              <span
                title={scenario.reversibility_label}
                className="sheet px-2 py-1 font-mono text-[10px] text-ink/70 sm:px-3 sm:py-1.5 sm:text-[11px]"
              >
                能不能反悔 · {reversibilityPlain}
              </span>
            </div>

            <div className="mt-4 hidden max-w-xl border-l-2 border-red/60 pl-4 sm:block">
              <p className="font-serif text-[14.5px] leading-relaxed text-paper/80">“{scenario.opening}”</p>
              <div className="mt-1 font-mono text-[10px] uppercase tracking-[.2em] text-paper/35">
                OPENING NOTE
              </div>
            </div>
          </div>

          <div className="grid w-full grid-cols-4 gap-1.5 sm:w-auto sm:grid-cols-2 sm:gap-2">
            <CaseStat label="分支" value={scenario.options.length} hint="条未来" />
            <CaseStat label="证据" value={scenario.evidence.length} hint="张卡片" />
            <CaseStat label="实验" value={`${done}/${total}`} hint="已完成" />
            <CaseStat label="假设" value={`${tested}/${scenario.assumptions.length}`} hint="已验证" />
          </div>
        </header>

        <InkRule className="my-4 opacity-30 sm:my-5" />

        <div className="grid gap-6 xl:grid-cols-[1.55fr_.78fr]">
          <section className="min-w-0">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="label text-red-soft/80">第一幕 · 路不止四条</div>
                <h2 className="mt-1 font-serif text-2xl text-paper sm:text-3xl">先不选，先把每条路看清楚。</h2>
                <p className="mt-1 text-xs text-paper/45">
                  点击任意档案，翻开这条路上的时间线、代价与证据。
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <span className="label hidden text-paper/30 sm:block">RED STRING / CASE BOARD</span>
                {extraCustomAllowed && (
                  <button
                    onClick={onCustom}
                    className="btn-ghost-dark inline-flex items-center gap-1.5 !px-3 !py-1.5 text-[11px]"
                  >
                    <PenLine className="h-3.5 w-3.5" />
                    写第 {scenario.options.length + 1} 条
                  </button>
                )}
                <button
                  onClick={onSpace}
                  className="btn-ghost-dark inline-flex items-center gap-1.5 !px-3 !py-1.5 text-[11px]"
                >
                  <Box className="h-3.5 w-3.5" />
                  3D 推演
                </button>
                <button
                  onClick={() => setCompareOpen(true)}
                  aria-haspopup="dialog"
                  className="btn-ghost-dark inline-flex items-center gap-1.5 !px-3 !py-1.5 text-[11px]"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                  方案对比
                </button>
                <button
                  onClick={() => setReportOpen(true)}
                  className="btn-ghost-dark inline-flex items-center gap-1.5 !px-3 !py-1.5 text-[11px]"
                >
                  <FileText className="h-3.5 w-3.5" />
                  决策体检报告
                </button>
              </div>
            </div>

            <div className="relative mt-4">
              <svg
                className="pointer-events-none absolute inset-0 hidden h-full w-full sm:block"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                {[
                  [25, 25],
                  [75, 25],
                  [25, 75],
                  [75, 75],
                ].map(([x, y]) => (
                  <line
                    key={`${x}-${y}`}
                    x1={x}
                    y1={y}
                    x2="50"
                    y2="50"
                    stroke="#C1272D"
                    strokeWidth="0.5"
                    strokeDasharray="1.5 1.2"
                    opacity="0.7"
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
                <circle cx="50" cy="50" r="1.1" fill="#C1272D" opacity="0.8" />
              </svg>

              <div className="relative grid gap-4 sm:grid-cols-2">
                {scenario.options.slice(0, 4).map((option, index) => (
                  <BranchCard
                    key={option.id}
                    option={option}
                    index={index}
                    dimensions={scenario.dimensions}
                    active={option.id === current.id}
                    fit={state.fit_scores?.[option.id]}
                    onOpen={() => openBranch(option.id)}
                    onTheater={() => onTheater(option.id)}
                    onFailure={() => onFailure(option.id)}
                    onExperiments={() => onExperiments(option.id)}
                  />
                ))}
              </div>

              {(scenario.options.length > 4 || extraCustomAllowed) && (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {scenario.options.slice(4).map((option, index) => (
                    <BranchCard
                      key={option.id}
                      option={option}
                      index={index + 4}
                      dimensions={scenario.dimensions}
                      active={option.id === current.id}
                      fit={state.fit_scores?.[option.id]}
                      onOpen={() => openBranch(option.id)}
                      onTheater={() => onTheater(option.id)}
                      onFailure={() => onFailure(option.id)}
                      onExperiments={() => onExperiments(option.id)}
                    />
                  ))}

                  {extraCustomAllowed && (
                    <button
                      onClick={onCustom}
                      className={`group relative flex min-h-[190px] flex-col items-center justify-center gap-2 border border-dashed border-brass/40 bg-stage-2/35 p-6 text-center transition hover:border-brass/70 hover:bg-stage-2/55 ${
                        scenario.options.length <= 4 ? 'sm:col-span-2' : ''
                      }`}
                    >
                      <span className="border border-brass/40 px-2 py-1 font-mono text-[9px] tracking-[0.2em] text-brass/80">
                        第 {String(scenario.options.length + 1).padStart(2, '0')} 条
                      </span>
                      <PenLine className="mt-1 h-6 w-6 text-brass/70" />
                      <div className="font-serif text-xl text-paper">这条路由你写</div>
                      <p className="max-w-sm text-xs leading-6 text-paper/45">
                        模型给你四条主路；空白的那条，由你写。写进来，它会以一条假设进入推演。
                      </p>
                      <span className="mt-1 font-mono text-[10px] tracking-[0.16em] text-brass/70">
                        ＋ 写进档案
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {clarity && (
              <div className="sheet mt-6 p-4 sm:p-5">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <div className="label-xs text-ink/45">决策清晰度</div>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="font-serif text-4xl leading-none text-ink">{clarity.score}</span>
                      <span className="text-sm text-ink/40">/ 100</span>
                    </div>
                  </div>
                  <p className="max-w-md text-[11.5px] leading-relaxed text-ink/50">
                    清晰度不是正确率，而是你把多少假设变成了可验证的事实。
                  </p>
                </div>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink/10">
                  <div
                    className="h-full rounded-full bg-red transition-all duration-500"
                    style={{ width: `${clarity.score}%` }}
                  />
                </div>
                <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-5">
                  {clarityParts.map((part) => (
                    <div key={part.label}>
                      <div className="flex items-center justify-between font-mono text-[10px] text-ink/45">
                        <span>{part.label}</span>
                        <span>
                          {part.value}/{part.max}
                        </span>
                      </div>
                      <div className="mt-1 h-1 overflow-hidden rounded-full bg-ink/10">
                        <div
                          className="h-full rounded-full bg-ink/55"
                          style={{ width: `${Math.min(100, (part.value / part.max) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          <aside className="min-w-0 space-y-3">
            <div className="sheet p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="label-xs text-ink/45">当前选择</span>
                <Stamp tone={chosen ? 'moss' : 'red'}>{chosen ? '已落笔' : '未落笔'}</Stamp>
              </div>
              {chosen ? (
                <>
                  <div className="mt-2 font-serif text-xl text-ink">{chosen.short}</div>
                  <p className="mt-1 text-[12px] leading-relaxed text-ink/55">{chosen.tagline}</p>
                  <button onClick={onJournal} className="btn-ghost mt-3 w-full">
                    查看决策日志
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </>
              ) : (
                <>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-ink/60">
                    还没有落笔。先去实验场，或直接选择一条路——但先看清楚它的代价。
                  </p>
                  <button
                    onClick={() => setDrawerOpen(true)}
                    className="btn-ghost mt-3 w-full"
                  >
                    打开当前档案
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>

            <div className="sheet p-4">
              <div className="flex items-center justify-between">
                <span className="label-xs text-ink/45">假设面板</span>
                <span className="font-mono text-[10px] text-ink/40">
                  {tested}/{scenario.assumptions.length}
                </span>
              </div>
              <div className="mt-2 space-y-2">
                {visibleAssumptions.map((assumption) => (
                  <AssumptionRow key={assumption.id} decision={decision} id={assumption.id} />
                ))}
              </div>
              {scenario.assumptions.length > 3 && (
                <button
                  onClick={() => setShowAllAssumptions((value) => !value)}
                  className="mt-2 font-mono text-[10px] uppercase tracking-wider text-ink/45 hover:text-red"
                >
                  {showAllAssumptions ? '收起' : `查看全部 ${scenario.assumptions.length} 条`}
                </button>
              )}
            </div>

            <div className="sheet p-4">
              <div className="flex items-center justify-between">
                <span className="label-xs text-ink/45">证据账本</span>
                <span className="font-mono text-[10px] text-ink/40">{scenario.evidence.length}</span>
              </div>
              <div className="mt-2 space-y-2">
                {visibleEvidence.map((evidence) => (
                  <div key={evidence.id} className="border-b border-ink/10 pb-2 last:border-0 last:pb-0">
                    <div className="line-clamp-2 text-[12px] leading-snug text-ink/75">{evidence.claim}</div>
                    <div className="mt-1 font-mono text-[9px] text-ink/40">
                      {evidence.source} · {evidence.date}
                    </div>
                  </div>
                ))}
              </div>
              {scenario.evidence.length > 3 && (
                <button
                  onClick={() => setShowAllEvidence((value) => !value)}
                  className="mt-2 font-mono text-[10px] uppercase tracking-wider text-ink/45 hover:text-red"
                >
                  {showAllEvidence ? '收起' : '查看全部'}
                </button>
              )}
            </div>

            <div className="sheet p-4">
              <div className="flex items-center justify-between">
                <span className="label-xs text-ink/45">实验场</span>
                <span className="font-mono text-[10px] text-ink/40">
                  {done}/{total}
                </span>
              </div>
              <div className="mt-2 space-y-1.5">
                {state.experiments.slice(0, 3).map((experimentState) => {
                  const experiment = experimentById.get(experimentState.id);
                  return (
                    <div
                      key={experimentState.id}
                      className={cn(
                        'flex items-center gap-2 text-[11.5px] leading-snug',
                        experimentState.status === 'done' ? 'text-ink/35 line-through' : 'text-ink/70',
                      )}
                    >
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-red/60" />
                      <span className="truncate">{experiment?.title ?? experimentState.id}</span>
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-ink/10">
                <div
                  className="h-full rounded-full bg-moss"
                  style={{ width: `${total ? (done / total) * 100 : 0}%` }}
                />
              </div>
              <button onClick={() => onExperiments(current.id)} className="btn-ghost mt-3 w-full">
                去实验场
                <FlaskConical className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button onClick={onJournal} className="btn-paper">
                <BookOpen className="h-4 w-4" />
                日志
              </button>
              <button onClick={onExport} className="btn-ghost-dark !text-paper">
                <Download className="h-4 w-4" />
                导出
              </button>
            </div>
          </aside>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-paper/10 pt-5">
          <p className="font-serif text-lg text-paper/55">
            这不是终稿。下一版，等你带着实验结果回来。
          </p>
          <span className="font-mono text-[10px] uppercase tracking-[.25em] text-paper/30">
            未定稿 · {versionLabel}
          </span>
        </div>
      </div>

      {drawerOpen && current && (
        <div className="fixed inset-0 z-40">
          <div
            className="absolute inset-0 bg-stage/80 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="absolute right-0 top-0 h-full w-full max-w-[560px] overflow-y-auto border-l border-ink/20 bg-paper text-ink shadow-2xl animate-[fade-up_.25s_ease-out]">
            <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-ink/15 bg-paper/95 px-5 py-4 backdrop-blur">
              <div className="min-w-0">
                <div className="label-xs text-ink/45">
                  档案 · 0{optionIndex + 1} / {current.label}
                </div>
                <h2 className="mt-1 truncate font-serif text-2xl text-ink">{current.short}</h2>
                <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[10px] text-ink/50">
                  <span>{current.label}</span>
                  {typeof currentFit === 'number' && (
                    <span>· {current.id.startsWith('custom_') ? '待验证' : `匹配 ${Math.round(currentFit)}%`}</span>
                  )}
                </div>
              </div>
              <button
                onClick={() => setDrawerOpen(false)}
                className="shrink-0 rounded-full border border-ink/15 p-2 text-ink/60 transition hover:bg-ink/5"
                aria-label="关闭档案"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-6 p-5">
              <div className="flex flex-wrap gap-2">
                <button className="btn-red" onClick={() => onTheater(current.id)}>
                  <Gavel className="h-4 w-4" />
                  开庭
                </button>
                <button className="btn-ink" onClick={() => onFailure(current.id)}>
                  <CornerDownRight className="h-4 w-4" />
                  如果失败
                </button>
                <button className="btn-ghost" onClick={() => onExperiments(current.id)}>
                  <FlaskConical className="h-4 w-4" />
                  实验
                </button>
                <button
                  className="btn-ghost ml-auto"
                  onClick={() => onChoose(current.id)}
                  disabled={busy}
                >
                  <Check className="h-4 w-4" />
                  选择这条
                </button>
              </div>

              <div className="border-l-2 border-red/60 pl-4">
                <p className="font-serif text-lg leading-relaxed text-ink/85">“{current.thesis}”</p>
              </div>

              <section>
                <div className="label-xs text-ink/45">匹配度拆解</div>
                <p className="mt-1 text-[10px] leading-relaxed text-ink/40">
                  匹配度按你在排练前设定的价值观权重计算；不是成功率，也不是对你的评分。
                </p>
                <div className="mt-2 space-y-2">
                  {scenario.values.map((value) => {
                    const weight = decision.profile.values?.[value.key] ?? value.weight;
                    const fitValue = current.value_fit?.[value.key] ?? 0.5;
                    return (
                      <div key={value.key}>
                        <div className="flex items-center justify-between font-mono text-[10px] text-ink/50">
                          <span>
                            {value.label} · 权重 {pct(weight)}
                          </span>
                          <span>{pct(fitValue)}</span>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink/10">
                          <div
                            className="h-full rounded-full bg-blue"
                            style={{ width: `${fitValue * 100}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section>
                <div className="label-xs text-ink/45">四年时间线</div>
                <div className="mt-3">
                  <Timeline nodes={current.timeline} color={current.color} evidenceLookup={lookup} />
                </div>
              </section>

              <section>
                <div className="label-xs text-ink/45">代价与收益</div>
                <div className="mt-2">
                  <CostBars option={current} dimensions={scenario.dimensions} />
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <div className="label-xs text-moss">得到</div>
                    <ul className="mt-1.5 space-y-1.5">
                      {current.gains.map((gain) => (
                        <li key={gain} className="flex gap-2 text-[12px] leading-snug text-ink/70">
                          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-moss" />
                          {gain}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="label-xs text-red">放弃</div>
                    <ul className="mt-1.5 space-y-1.5">
                      {current.tradeoffs.map((tradeoff) => (
                        <li key={tradeoff} className="flex gap-2 text-[12px] leading-snug text-ink/70">
                          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-red" />
                          {tradeoff}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </section>

              <section>
                <div className="label-xs text-ink/45">证据脚注</div>
                <div className="mt-2 space-y-2">
                  {branchEvidence.map((evidence, index) => (
                    <EvidenceItem key={evidence.id} evidence={evidence} index={index + 1} />
                  ))}
                </div>
              </section>

              <div className="border-t border-ink/10 pt-3 text-[11px] text-ink/45">
                这是排练，不是判决。你可以随时改稿。
              </div>
            </div>
          </aside>
        </div>
      )}

      {compareOpen && comparisonA && comparisonB && (
        <ComparisonModal
          decision={decision}
          optionA={comparisonA}
          optionB={comparisonB}
          evidenceLookup={lookup}
          onSelectA={setCompareA}
          onSelectB={setCompareB}
          onClose={() => setCompareOpen(false)}
          onTheater={onTheater}
          onFailure={onFailure}
          onChoose={onChoose}
          busy={busy}
        />
      )}

      <ReportCard open={reportOpen} onClose={() => setReportOpen(false)} decision={decision} />
    </div>
  );
}
