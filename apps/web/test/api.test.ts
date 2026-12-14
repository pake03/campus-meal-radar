import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useSession } from '../src/services/session.js'

const fetchMock = vi.fn<typeof fetch>()
vi.stubGlobal('fetch', fetchMock)

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

describe('web API client', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    useSession().clear()
  })

  it('sends list, detail, menu, and recommendation requests with encoded values', async () => {
    fetchMock.mockImplementation(async () => jsonResponse([]))
    const { api } = await import('../src/services/api.js')
    await api.canteens()
    await api.canteen('北区/一食堂')
    await api.menu('c 1', '2026-12-14')
    await api.recommendations('?category=%E9%9D%A2%E9%A3%9F')
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      '/api/canteens', '/api/canteens/%E5%8C%97%E5%8C%BA%2F%E4%B8%80%E9%A3%9F%E5%A0%82',
      '/api/canteens/c%201/menu?date=2026-12-14', '/api/recommendations?category=%E9%9D%A2%E9%A3%9F',
    ])
  })

  it('sends session and admin mutations as JSON with the saved bearer token', async () => {
    useSession().save('jwt-token', { id: 'a1', email: 'admin@demo.edu', displayName: '管理员', role: 'ADMIN' })
    fetchMock.mockImplementation(async () => jsonResponse({ id: 'x' }))
    const { api } = await import('../src/services/api.js')
    await api.report('c1', { waitMinutes: 8, queueLevel: 2, note: '刚刚排队' })
    await api.login('admin@demo.edu', 'admin123')
    await api.createCanteen({ name: '新食堂', location: '东区', description: '', openingNote: '' })
    await api.saveMenu({ canteenId: 'c1', date: '2026-12-14', price: 13, isAvailable: true, dish: { name: '素饭', category: '素食', tags: ['清淡'], description: '' } })
    for (const [input, init] of fetchMock.mock.calls) {
      const headers = new Headers(init?.headers)
      expect(headers.get('Authorization')).toBe('Bearer jwt-token')
      expect(headers.get('Content-Type')).toBe('application/json')
      expect(JSON.parse(String(init?.body))).toBeTruthy()
      expect(String(input)).toMatch(/^\/api\//)
    }
  })

  it('handles no-content success and returns structured server errors', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }))
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: { code: 'NOT_FOUND', message: '没有这个食堂' } }, 404))
    const { api } = await import('../src/services/api.js')
    await expect(api.saveMenu({ canteenId: 'c', date: '2026-12-14', price: 1, isAvailable: true, dish: { name: '菜', category: '饭', tags: [], description: '' } })).resolves.toBeUndefined()
    await expect(api.canteen('missing')).rejects.toMatchObject({ name: 'ApiError', status: 404, code: 'NOT_FOUND', message: '没有这个食堂' })
  })

  it('falls back to a readable message when an error response is not JSON', async () => {
    fetchMock.mockResolvedValue(jsonResponse({}, 503))
    const { api } = await import('../src/services/api.js')
    await expect(api.canteens()).rejects.toMatchObject({ name: 'ApiError', status: 503, message: '请求失败（503）' })
  })
})
