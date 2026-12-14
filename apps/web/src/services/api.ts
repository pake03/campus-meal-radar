import type { Canteen, CrowdReport, MenuEntry, Recommendation, SessionUser } from '../types.js'
import { useSession } from './session.js'

const API_BASE = import.meta.env.VITE_API_BASE || '/api'

export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly code = 'REQUEST_FAILED') {
    super(message)
    this.name = 'ApiError'
  }
}

async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const { token } = useSession()
  const headers = new Headers(init.headers)
  if (init.body) headers.set('Content-Type', 'application/json')
  if (token.value) headers.set('Authorization', `Bearer ${token.value}`)
  const response = await fetch(`${API_BASE}${path}`, { ...init, headers })
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: { message?: string; code?: string } } | null
    throw new ApiError(body?.error?.message || `请求失败（${response.status}）`, response.status, body?.error?.code)
  }
  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}

export const api = {
  canteens: () => apiRequest<Canteen[]>('/canteens'),
  canteen: (id: string) => apiRequest<Canteen>(`/canteens/${encodeURIComponent(id)}`),
  menu: (id: string, date: string) => apiRequest<MenuEntry[]>(`/canteens/${encodeURIComponent(id)}/menu?date=${encodeURIComponent(date)}`),
  recommendations: (query: string) => apiRequest<Recommendation[]>(`/recommendations${query}`),
  report: (id: string, input: { waitMinutes: number; queueLevel: number; note: string }) => apiRequest<CrowdReport>(`/canteens/${encodeURIComponent(id)}/reports`, { method: 'POST', body: JSON.stringify(input) }),
  login: (email: string, password: string) => apiRequest<{ token: string; user: SessionUser }>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  createCanteen: (input: { name: string; location: string; description: string; openingNote: string }) => apiRequest<Canteen>('/admin/canteens', { method: 'POST', body: JSON.stringify(input) }),
  saveMenu: (input: { canteenId: string; date: string; price: number; isAvailable: boolean; dish: { name: string; category: string; tags: string[]; description: string } }) => apiRequest<MenuEntry>('/admin/menu', { method: 'POST', body: JSON.stringify(input) }),
}
