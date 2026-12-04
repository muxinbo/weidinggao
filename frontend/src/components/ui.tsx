import { useState } from 'react'
import { ChevronDown, ChevronRight, FileText, Quote } from 'lucide-react'
import type { Dimension, Evidence, Option, TimelineNode } from '../types'
import { cn, costTone, pct } from '../lib'

export function Stamp({
  children,
  tone = 'red',
  className,
}: {
  children: React.ReactNode
  tone?: 'red' | 'blue' | 'moss'
  className?: string
}) {
  const map = {
    red: 'stamp-red',
    blue: 'stamp-blue',
    moss: 'stamp-moss',
  }
  return <span className={cn(map[tone], className)}>{children}</span>
}

export function InkRule({ className }: { className?: string }) {
  return <div className={cn('h-px w-full bg-ink/15', className)} />
}

export function SectionTitle({
  eyebrow,
  title,
  desc,
  right,
}: {
  eyebrow?: string
  title: string
  desc?: string
  right?: React.ReactNode
}) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <div className="label-xs mb-1">{eyebrow}</div>}
        <h2 className="text-2xl leading-tight sm:text-3xl">{title}</h2>
        {desc && <p className="mt-1 max-w-2xl text-sm leading-relaxed text-ink-soft">{desc}</p>}
      </div>
      {right}
    </div>
  )
}

export function ConfidenceBar({ value, className }: { value: number; className?: string }) {
  const tone = value >= 0.7 ? 'bg-moss' : value >= 0.5 ? 'bg-gold' : 'bg-red'
  return (
    <div className={cn('h-1.5 w-full bg-ink/10', className)}>
      <div className={cn('h-full transition-all duration-500', tone)} style={{ width: `${Math.round(value * 100)}%` }} />
    </div>
  )
}

export function CostBars({
  option,
  dimensions,
  compact = false,
}: {
  option: Option
  dimensions: Dimension[]
  compact?: boolean
}) {
  return (
    <div className={cn('space-y-2', compact && 'space-y-1.5')}>
      {dimensions.map((d) => {
        const value = option.costs[d.key] ?? 0
        return (
          <div key={d.key} className="flex items-center gap-2">
            <span className={cn('w-16 shrink-0 text-ink-soft', compact ? 'text-[10px]' : 'text-xs')}>{d.label}</span>
            <div className="h-1.5 flex-1 bg-ink/10">
              <div
                className={cn('h-full bg-current transition-all duration-700', costTone(value, d.inverse))}
                style={{ width: `${Math.round(value * 100)}%` }}
              />
            </div>
            <span className={cn('w-8 text-right font-mono text-ink-faint', compact ? 'text-[10px]' : 'text-[11px]')}>
              {pct(value)}
            </span>
          </div>
        )
      })}
    </div>
  )
}

export function Timeline({
  nodes,
  color = '#C7462D',
  evidenceLookup,
}: {
  nodes: TimelineNode[]
  color?: string
  evidenceLookup: (id: string) => Evidence | undefined
}) {
  return (
    <ol className="relative space-y-5 border-l border-ink/20 pl-5">
      {nodes.map((node, i) => (
        <li key={node.period} className="relative">
          <span
            className="absolute -left-[26px] top-1 flex h-3 w-3 items-center justify-center rounded-full border-2 bg-paper"
            style={{ borderColor: color }}
          >
            <span className="h-1 w-1 rounded-full" style={{ backgroundColor: color }} />
          </span>
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-faint">{node.period}</span>
            <span className="text-sm font-semibold text-ink">{node.title}</span>
          </div>
          <p className="mt-1 text-sm leading-relaxed text-ink-soft">{node.detail}</p>
          <p className="mt-1 text-xs leading-relaxed text-red/80">风险 · {node.risk}</p>
          {node.evidence.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-1.5">
              {node.evidence.map((id) => {
                const ev = evidenceLookup(id)
                if (!ev) return null
                return (
                  <span key={id} className="chip" title={`${ev.source} · ${ev.date}`}>
                    <FileText className="h-3 w-3" />
                    {ev.claim.slice(0, 18)}…
                  </span>
                )
              })}
            </div>
          )}
        </li>
      ))}
    </ol>
  )
}

export function EvidenceItem({
  evidence,
  index,
  showDetails = false,
}: {
  evidence: Evidence
  index: number
  showDetails?: boolean
}) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border-b border-ink/10 py-2 last:border-0">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-start gap-2 text-left"
      >
        <span className="footnote mt-0.5">[{index + 1}]</span>
        <span className="flex-1 text-sm leading-relaxed text-ink">{evidence.claim}</span>
        {!showDetails && (
          <ChevronDown className={cn('mt-1 h-3.5 w-3.5 shrink-0 text-ink-faint transition', open && 'rotate-180')} />
        )}
      </button>
      {(showDetails || open) && (
        <div className="ml-5 mt-2 border-l border-ink/15 pl-3 text-xs leading-relaxed text-ink-soft">
          <div className="mb-1 inline-block border border-ink/15 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-ink/45">
            示例 / 公开信息 / 用户输入 · 非实时
          </div>
          <div>来源：{evidence.source}</div>
          <div>时间：{evidence.date} · 置信度 {pct(evidence.confidence)}</div>
          <div>适用范围：{evidence.scope}</div>
        </div>
      )}
    </div>
  )
}

export function QuoteBlock({ children, cite }: { children: React.ReactNode; cite?: string }) {
  return (
    <blockquote className="margin-note relative">
      <Quote className="absolute -left-1 -top-1 h-3 w-3 text-red/40" />
      <p className="italic">{children}</p>
      {cite && <footer className="mt-1 text-[11px] uppercase tracking-[0.16em] text-ink-faint">{cite}</footer>}
    </blockquote>
  )
}

export function Stat({
  label,
  value,
  hint,
}: {
  label: string
  value: React.ReactNode
  hint?: string
}) {
  return (
    <div className="border border-ink/15 bg-[#F8F4EA] px-3 py-2">
      <div className="label-xs">{label}</div>
      <div className="mt-1 font-serif text-xl leading-none">{value}</div>
      {hint && <div className="mt-1 text-[11px] text-ink-faint">{hint}</div>}
    </div>
  )
}

export function LinkLike({
  children,
  onClick,
  className,
}: {
  children: React.ReactNode
  onClick?: () => void
  className?: string
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1 text-sm text-blue underline decoration-blue/30 underline-offset-4 transition hover:decoration-blue',
        className,
      )}
    >
      {children}
      <ChevronRight className="h-3.5 w-3.5" />
    </button>
  )
}
