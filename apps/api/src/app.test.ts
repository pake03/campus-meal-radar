import bcrypt from 'bcryptjs'
import request from 'supertest'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { createApplication } from './app.js'
import type { MealRepository } from './types.js'

const secret = 'test-secret-that-is-long-enough-for-hmac'
const student = { id: 'u1', email: 'student@demo.edu', displayName: '演示同学', role: 'STUDENT' as const }
const admin = { id: 'u2', email: 'admin@demo.edu', displayName: '演示管理员', role: 'ADMIN' as const }
let studentHash = ''
let adminHash = ''

beforeAll(async () => {
  studentHash = await bcrypt.hash('student123', 4)
  adminHash = await bcrypt.hash('admin123', 4)
})

function createHarness() {
  const repository = {
    findUserByEmail: vi.fn(async (email: string) => {
      if (email === student.email) return { ...student, passwordHash: studentHash }
      if (email === admin.email) return { ...admin, passwordHash: adminHash }
      return null
    }),
    listCanteens: vi.fn(async () => [{ id: 'c1', name: '一食堂', location: '北区', description: '', openingNote: '', crowd: null }]),
    getCanteen: vi.fn(async (id: string) => id === 'c1' ? { id, name: '一食堂', location: '北区', description: '', openingNote: '', crowd: null } : null),
    listMenu: vi.fn(async () => []),
    getTrends: vi.fn(async () => []),
    createCrowdReport: vi.fn(async (input: any) => ({ id: 'r1', ...input, reportedAt: new Date().toISOString() })),
    findRecentReport: vi.fn(async () => null),
    createCanteen: vi.fn(async (input: any) => ({ id: 'c2', ...input, crowd: null })),
    updateCanteen: vi.fn(async (id: string, input: any) => ({ id, ...input, crowd: null })),
    upsertMenu: vi.fn(async (input: any) => ({ id: 'm1', canteenId: input.canteenId, date: '2026-12-14', price: input.price, isAvailable: input.isAvailable, dish: { id: 'd1', ...input.dish } })),
  } as unknown as MealRepository
  const app = createApplication({ repository, jwtSecret: secret })
  return { app, repository }
}

async function login(app: ReturnType<typeof createApplication>, email: string, password: string) {
  const response = await request(app).post('/api/auth/login').send({ email, password })
  return response.body.token as string
}

describe('饭点雷达 API', () => {
  it('reports a healthy service and returns the canteen list', async () => {
    const { app } = createHarness()
    expect((await request(app).get('/api/health')).body.status).toBe('ok')
    expect((await request(app).get('/api/canteens')).body).toHaveLength(1)
  })

  it('validates credentials and returns a signed student session', async () => {
    const { app } = createHarness()
    const bad = await request(app).post('/api/auth/login').send({ email: 'invalid', password: 'x' })
    expect(bad.status).toBe(400)
    const denied = await request(app).post('/api/auth/login').send({ email: student.email, password: 'wrong123' })
    expect(denied.status).toBe(401)
    const token = await login(app, student.email, 'student123')
    expect(token).toBeTruthy()
  })

  it('validates menu dates and returns entries for a valid day', async () => {
    const { app, repository } = createHarness()
    expect((await request(app).get('/api/canteens/c1/menu?date=bad')).status).toBe(400)
    expect((await request(app).get('/api/canteens/missing/menu')).status).toBe(404)
    expect((await request(app).get('/api/canteens/c1/menu?date=2026-12-14')).status).toBe(200)
    expect(repository.listMenu).toHaveBeenCalledOnce()
  })

  it('validates recommendation filters and delegates valid filters', async () => {
    const { app, repository } = createHarness()
    expect((await request(app).get('/api/recommendations?maxWait=999')).status).toBe(400)
    expect((await request(app).get('/api/recommendations?maxPrice=18&category=面食')).status).toBe(200)
    expect(repository.listCanteens).toHaveBeenCalled()
  })

  it('requires student login, validates crowd reports, and creates valid reports', async () => {
    const { app, repository } = createHarness()
    expect((await request(app).post('/api/canteens/c1/reports').send({ waitMinutes: 5, queueLevel: 2 })).status).toBe(401)
    const token = await login(app, student.email, 'student123')
    expect((await request(app).post('/api/canteens/c1/reports').set('Authorization', `Bearer ${token}`).send({ waitMinutes: 150, queueLevel: 2 })).status).toBe(400)
    expect((await request(app).post('/api/canteens/missing/reports').set('Authorization', `Bearer ${token}`).send({ waitMinutes: 5, queueLevel: 2 })).status).toBe(404)
    const created = await request(app).post('/api/canteens/c1/reports').set('Authorization', `Bearer ${token}`).send({ waitMinutes: 5, queueLevel: 2, note: '窗口较多' })
    expect(created.status).toBe(201)
    expect(repository.createCrowdReport).toHaveBeenCalledWith(expect.objectContaining({ canteenId: 'c1', userId: student.id }))
  })

  it('enforces the five-minute report cooldown', async () => {
    const { app, repository } = createHarness()
    const token = await login(app, student.email, 'student123')
    vi.mocked(repository.findRecentReport).mockResolvedValue({ id: 'r-old', canteenId: 'c1', waitMinutes: 5, queueLevel: 2, note: null, reportedAt: new Date().toISOString() })
    const response = await request(app).post('/api/canteens/c1/reports').set('Authorization', `Bearer ${token}`).send({ waitMinutes: 6, queueLevel: 3 })
    expect(response.status).toBe(429)
  })

  it('allows menu maintenance only for admins', async () => {
    const { app, repository } = createHarness()
    const studentToken = await login(app, student.email, 'student123')
    const input = { canteenId: 'c1', date: '2026-12-14', price: 12, isAvailable: true, dish: { name: '番茄面', category: '面食', tags: ['清淡'], description: '' } }
    expect((await request(app).post('/api/admin/menu').set('Authorization', `Bearer ${studentToken}`).send(input)).status).toBe(403)
    const adminToken = await login(app, admin.email, 'admin123')
    expect((await request(app).post('/api/admin/menu').set('Authorization', `Bearer ${adminToken}`).send(input)).status).toBe(201)
    expect(repository.upsertMenu).toHaveBeenCalledOnce()
  })

  it('returns structured 404 errors for unknown API paths', async () => {
    const { app } = createHarness()
    const response = await request(app).get('/api/no-such-route')
    expect(response.status).toBe(404)
    expect(response.body.error.code).toBe('NOT_FOUND')
  })
})
