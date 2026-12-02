import type { Assumption, Decision, Evidence, Option } from './types'

export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(' ')
}

export function pct(value: number, digits = 0) {
  return `${(value * 100).toFixed(digits)}%`
}

export function evidenceMap(decision: Decision): Record<string, Evidence> {
  return Object.fromEntries(decision.scenario.evidence.map((e) => [e.id, e]))
}

export function assumptionById(decision: Decision, id: string): Assumption | undefined {
  return decision.scenario.assumptions.find((a) => a.id === id)
}

export function assumptionState(decision: Decision, id: string) {
  return decision.state.assumptions.find((a) => a.id === id)
}

export function optionById(decision: Decision, id: string | null | undefined): Option | undefined {
  if (!id) return undefined
  return decision.scenario.options.find((o) => o.id === id)
}

export function evidenceById(decision: Decision, id: string): Evidence | undefined {
  return evidenceMap(decision)[id]
}

export function costTone(value: number, inverse: boolean) {
  const good = inverse ? value < 0.45 : value > 0.6
  const bad = inverse ? value > 0.66 : value < 0.35
  if (good) return 'text-moss'
  if (bad) return 'text-red'
  return 'text-gold'
}

export function resultLabel(result?: string | null) {
  switch (result) {
    case 'confirmed':
      return '支持了假设'
    case 'refuted':
      return '推翻了假设'
    case 'partial':
      return '部分修正'
    default:
      return '待验证'
  }
}

export function formatDate(iso: string) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`
}

export function downloadText(filename: string, text: string) {
  const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function confidenceTone(value: number) {
  if (value >= 0.7) return 'bg-moss'
  if (value >= 0.5) return 'bg-gold'
  return 'bg-red'
}
