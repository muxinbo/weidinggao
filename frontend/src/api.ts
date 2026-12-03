import type {
  CustomOptionPayload,
  Decision,
  Experiment,
  FailureResponse,
  Meta,
  PathDraft,
  TheaterResponse,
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
  assistPath: (idea: string) =>
    request<PathDraft>('/api/assist/path', {
      method: 'POST',
      body: JSON.stringify({ idea }),
    }),
  demo: (reset = false) => request<Decision>(`/api/demo${reset ? '?reset=true' : ''}`),
  createDecision: (profile?: unknown, scenarioId?: string) =>
    request<Decision>('/api/decisions', {
      method: 'POST',
      body: JSON.stringify({ profile, scenario_id: scenarioId }),
    }),
  getDecision: (id: string) => request<Decision>(`/api/decisions/${id}`),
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
