export interface Profile {
  name: string
  school: string
  major: string
  year: string
  gpa: string
  city: string
  summary: string
  values?: Record<string, number>
}

export interface ValueItem {
  key: string
  label: string
  weight: number
}

export interface ConstraintItem {
  key: string
  label: string
  value: string
}

export interface Dimension {
  key: string
  label: string
  inverse: boolean
}

export interface TimelineNode {
  period: string
  title: string
  detail: string
  risk: string
  evidence: string[]
}

export interface FailureMode {
  trigger: string
  fallback: string
  note?: string
}

export interface Option {
  id: string
  label: string
  short: string
  tagline: string
  thesis: string
  color: string
  value_fit: Record<string, number>
  timeline: TimelineNode[]
  costs: Record<string, number>
  gains: string[]
  tradeoffs: string[]
  failure_modes: FailureMode[]
  experiment_ids: string[]
  stakeholder_ids: string[]
}

export interface Evidence {
  id: string
  claim: string
  source: string
  date: string
  confidence: number
  scope: string
  kind: string
}

export interface Statement {
  text: string
  claim: string
  evidence: string[]
  evidence_detail?: Evidence[]
  confidence: number
  label: string
  simulated?: boolean
}

export interface Stakeholder {
  id: string
  role: string
  name: string
  emoji: string
  color: string
  stance: string
  statements: Statement[]
}

export interface Assumption {
  id: string
  text: string
  confidence: number
  falsifier: string
  category: string
}

export interface Experiment {
  id: string
  title: string
  action: string
  cost: string
  signal: string
  deadline: string
  tests: string[]
  tests_detail?: { id: string; text: string; confidence: number }[]
  icon: string
  state?: {
    status: string
    result?: string | null
    note?: string
    completed_at?: string | null
  }
}

export interface HashNode {
  hash: string
  prev: string
  version: string
  snapshot?: Record<string, unknown>
}

export interface VerifyResponse {
  valid: boolean
  revisions: number
  reason?: string
  chain?: HashNode[]
}

export interface JournalEntry {
  id: string
  kind: string
  title: string
  body: string
  payload: Record<string, unknown>
  created_at: string
}

export interface AssumptionState {
  id: string
  confidence: number
  status: string
}

export interface ExperimentState {
  id: string
  status: string
  result?: string | null
  note?: string
  completed_at?: string | null
}

export interface ClarityParts {
  assumption: number
  experiment: number
  evidence: number
  failure: number
  choice: number
}

export interface Clarity {
  score: number
  parts: ClarityParts
  tested: number
  done: number
  total_assumptions: number
  total_experiments: number
}

export interface Quality {
  framing: number
  evidence: number
  assumptions: number
  experiments: number
  alternatives: number
  failure: number
  overall: number
  advice: string
}

export interface DecisionState {
  assumptions: AssumptionState[]
  experiments: ExperimentState[]
  chosen_option: string | null
  journal: JournalEntry[]
  fit_scores?: Record<string, number>
  clarity?: Clarity
  quality?: Quality
  hash_chain?: HashNode[]
}

export interface Scenario {
  id: string
  title: string
  subtitle: string
  deadline: string
  deadline_label: string
  reversibility: string
  reversibility_label: string
  opening: string
  persona: Profile
  values: ValueItem[]
  constraints: ConstraintItem[]
  dimensions: Dimension[]
  options: Option[]
  assumptions: Assumption[]
  evidence: Evidence[]
  stakeholders: Stakeholder[]
  experiments: Experiment[]
}

export type CustomOptionPayload = {
  label: string
  thesis: string
  failure: string
  experiment: string
}

export type PathDraft = CustomOptionPayload & {
  source: 'glm' | 'offline'
  note: string
  evidence_ids?: string[]
  confidence?: number
}

export interface TheaterAnswer {
  role: string
  text: string
  claims: string[]
  evidence_ids: string[]
  confidence: number
  source: 'glm' | 'offline'
  note?: string
}

export interface LetterResponse {
  letter: string
  source: 'glm' | 'offline'
  note?: string
}

export interface Decision {
  id: string
  version: string
  profile: Profile
  scenario: Scenario
  state: DecisionState
  created_at: string
  updated_at: string
}

export interface ScenarioBrief {
  id: string
  title: string
  subtitle: string
  persona: Profile
  option_count: number
  evidence_count: number
  experiment_count: number
}

export interface CustomScenarioPayload {
  title: string
  context: string
  deadline?: string
  reversibility?: 'low' | 'medium' | 'high'
  options?: string[]
  values?: { interest: number; stability: number; income: number; freedom: number; impact: number }
}

export interface Meta {
  scenario_id: string
  title: string
  subtitle: string
  deadline: string
  deadline_label: string
  reversibility: string
  reversibility_label: string
  persona: Profile
  scenarios?: ScenarioBrief[]
  options: { id: string; label: string; short: string; tagline: string; color: string }[]
  assumption_count: number
  evidence_count: number
  experiment_count: number
  stakeholder_count: number
  demo_id: string
  llm_enabled: boolean
}

export interface TheaterResponse {
  option: { id: string; label: string; short: string; thesis: string }
  stakeholders: Stakeholder[]
}

export interface FailureResponse {
  option: { id: string; label: string }
  failure_modes: FailureMode[]
}
