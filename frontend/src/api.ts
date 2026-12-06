import type {
  CustomOptionPayload,
  CustomScenarioPayload,
  Decision,
  Experiment,
  FailureResponse,
  Meta,
  PathDraft,
  LetterResponse,
  Scenario,
  TheaterAnswer,
  TheaterResponse,
  VerifyResponse,
} from './types'

const BASE = ''

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    ...init,
  })
  if (!res.ok) {
    let detail = `${res.status}`
    try {
      const body = await res.json()
      detail = body.detail || detail
    } catch {
      /* ignore */
    }
    throw new Error(detail)
  }
  return res.json() as Promise<T>
}

export const api = {
  meta: () => request<Meta>('/api/meta'),
  assistPath: (idea: string, evidence?: { id: string; claim: string }[]) =>
    request<PathDraft>('/api/assist/path', {
      method: 'POST',
      body: JSON.stringify({ idea, evidence }),
    }),
  demo: (reset = false) => request<Decision>(`/api/demo${reset ? '?reset=true' : ''}`),
  createDecision: (profile?: unknown, scenarioId?: string, scenario?: Scenario) =>
    request<Decision>('/api/decisions', {
      method: 'POST',
      body: JSON.stringify({ profile, scenario_id: scenarioId, scenario }),
    }),
  createCustomScenario: (payload: CustomScenarioPayload) =>
    request<{ scenario: Scenario }>('/api/scenarios/custom', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getDecision: (id: string) => request<Decision>(`/api/decisions/${id}`),
  exportJson: (id: string) => request<Decision>(`/api/decisions/${id}/export-json`),
  verifyDecision: (id: string) => request<VerifyResponse>(`/api/decisions/${id}/verify`),
  importDecision: (payload: Decision) =>
    request<{ status: string; id: string }>('/api/decisions/import', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  addCustomOption: (id: string, payload: CustomOptionPayload) =>
    request<Decision>(`/api/decisions/${id}/custom`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  theater: (id: string, optionId: string) =>
    request<TheaterResponse>(`/api/decisions/${id}/theater`, {
      method: 'POST',
      body: JSON.stringify({ option_id: optionId }),
    }),
  theaterAsk: (id: string, optionId: string, question: string) =>
    request<TheaterAnswer>(`/api/decisions/${id}/theater/ask`, {
      method: 'POST',
      body: JSON.stringify({ option_id: optionId, question }),
    }),
  theaterAskStream: async (
    id: string,
    optionId: string,
    question: string,
    onDelta: (text: string) => void,
    onFinal: (answer: TheaterAnswer) => void,
  ): Promise<void> => {
    const res = await fetch(`${BASE}/api/decisions/${id}/theater/ask-stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ option_id: optionId, question }),
    })
    if (!res.ok || !res.body) throw new Error(`${res.status}`)
    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n\n')
      buffer = lines.pop() || ''
      for (const line of lines) {
        if (!line.startsWith('data: ')) continue
        const msg = JSON.parse(line.slice(6))
        if (msg.type === 'delta') onDelta(msg.text)
        if (msg.type === 'final') onFinal(msg.answer)
        if (msg.type === 'error') throw new Error(msg.detail)
      }
    }
  },
  explain: (id: string) =>
    request<LetterResponse>(`/api/decisions/${id}/explain`, {
      method: 'POST',
    }),
  failure: (id: string, optionId: string) =>
    request<FailureResponse>(`/api/decisions/${id}/failure`, {
      method: 'POST',
      body: JSON.stringify({ option_id: optionId }),
    }),
  experiments: (id: string, optionId?: string) =>
    request<{ experiments: Experiment[] }>(
      `/api/decisions/${id}/experiments${optionId ? `?option_id=${optionId}` : ''}`,
    ),
  completeExperiment: (id: string, expId: string, result: string, note = '') =>
    request<Decision>(`/api/decisions/${id}/experiments/${expId}`, {
      method: 'POST',
      body: JSON.stringify({ result, note }),
    }),
  choose: (id: string, optionId: string) =>
    request<Decision>(`/api/decisions/${id}/choose`, {
      method: 'POST',
      body: JSON.stringify({ option_id: optionId }),
    }),
  exportMarkdown: async (id: string): Promise<string> => {
    const res = await fetch(`${BASE}/api/decisions/${id}/export`)
    if (!res.ok) throw new Error(`${res.status}`)
    return res.text()
  },
}
