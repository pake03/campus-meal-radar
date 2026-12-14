import bcrypt from 'bcryptjs'
import express, { type ErrorRequestHandler } from 'express'
import helmet from 'helmet'
import { z } from 'zod'
import { createAccessToken, authenticate, requireRole } from './auth.js'
import { validateCrowdReport, isFreshReport } from './domain/recommendations.js'
import { getRecommendations } from './services/recommendation-service.js'
import type { MealRepository } from './types.js'

const loginSchema = z.object({ email: z.email(), password: z.string().min(6).max(120) })
const reportSchema = z.object({
  waitMinutes: z.number().int(),
  queueLevel: z.number().int(),
  note: z.string().trim().max(120).optional().default(''),
})
const canteenSchema = z.object({
  name: z.string().trim().min(2).max(40),
  location: z.string().trim().min(2).max(80),
  description: z.string().trim().max(240).default(''),
  openingNote: z.string().trim().max(80).default(''),
})
const menuSchema = z.object({
  id: z.string().optional(),
  canteenId: z.string().min(1),
  date: z.iso.date(),
  price: z.number().positive().max(999),
  isAvailable: z.boolean().default(true),
  dish: z.object({
    name: z.string().trim().min(1).max(50),
    category: z.string().trim().min(1).max(24),
    tags: z.array(z.string().trim().min(1).max(16)).max(8).default([]),
    description: z.string().trim().max(120).default(''),
  }),
})

export class HttpError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message)
    this.name = 'HttpError'
  }
}

export function createApplication(options: { repository: MealRepository; jwtSecret: string; staticDirectory?: string }) {
  const { repository, jwtSecret, staticDirectory } = options
  const app = express()
  app.disable('x-powered-by')
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))
  app.use(express.json({ limit: '32kb' }))

  const requireLogin = authenticate(jwtSecret)
  const requireAdmin = requireRole('ADMIN')

  app.get('/api/health', (_request, response) => response.json({ status: 'ok' }))

  app.post('/api/auth/login', async (request, response) => {
    const parsed = loginSchema.safeParse(request.body)
    if (!parsed.success) throw new HttpError(400, 'INVALID_INPUT', '请输入有效邮箱和密码')
    const user = await repository.findUserByEmail(parsed.data.email.toLowerCase())
    if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
      throw new HttpError(401, 'INVALID_CREDENTIALS', '邮箱或密码不正确')
    }
    const { passwordHash: _passwordHash, ...sessionUser } = user
    return response.json({ token: createAccessToken(sessionUser, jwtSecret), user: sessionUser })
  })

  app.get('/api/canteens', async (_request, response) => {
    response.json(await repository.listCanteens())
  })

  app.get('/api/canteens/:id', async (request, response) => {
    const canteen = await repository.getCanteen(request.params.id)
    if (!canteen) throw new HttpError(404, 'NOT_FOUND', '没有找到这个食堂')
    response.json(canteen)
  })

  app.get('/api/canteens/:id/menu', async (request, response) => {
    const dateValue = typeof request.query.date === 'string' ? request.query.date : new Date().toISOString().slice(0, 10)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateValue) || Number.isNaN(Date.parse(`${dateValue}T00:00:00.000Z`))) {
      throw new HttpError(400, 'INVALID_DATE', '日期格式应为 YYYY-MM-DD')
    }
    const canteen = await repository.getCanteen(request.params.id)
    if (!canteen) throw new HttpError(404, 'NOT_FOUND', '没有找到这个食堂')
    response.json(await repository.listMenu(canteen.id, new Date(`${dateValue}T00:00:00.000Z`)))
  })

  app.get('/api/canteens/:id/crowd', async (request, response) => {
    const canteen = await repository.getCanteen(request.params.id)
    if (!canteen) throw new HttpError(404, 'NOT_FOUND', '没有找到这个食堂')
    response.json(canteen.crowd && isFreshReport(canteen.crowd.reportedAt) ? canteen.crowd : null)
  })

  app.get('/api/canteens/:id/trends', async (request, response) => {
    const canteen = await repository.getCanteen(request.params.id)
    if (!canteen) throw new HttpError(404, 'NOT_FOUND', '没有找到这个食堂')
    const days = Math.min(14, Math.max(1, Number(request.query.days) || 7))
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
    response.json(await repository.getTrends(canteen.id, since))
  })

  app.get('/api/recommendations', async (request, response) => {
    const maxPrice = request.query.maxPrice === undefined ? undefined : Number(request.query.maxPrice)
    const maxWait = request.query.maxWait === undefined ? undefined : Number(request.query.maxWait)
    if ((maxPrice !== undefined && (!Number.isFinite(maxPrice) || maxPrice < 0)) || (maxWait !== undefined && (!Number.isInteger(maxWait) || maxWait < 0 || maxWait > 120))) {
      throw new HttpError(400, 'INVALID_FILTER', '预算或等待时长筛选无效')
    }
    const category = typeof request.query.category === 'string' ? request.query.category : undefined
    const tag = typeof request.query.tag === 'string' ? request.query.tag : undefined
    const dateValue = typeof request.query.date === 'string' ? request.query.date : new Date().toISOString().slice(0, 10)
    const data = await getRecommendations(repository, {
      maxPrice,
      maxWait,
      category,
      tag,
      now: new Date(),
      date: new Date(`${dateValue}T00:00:00.000Z`),
    })
    response.json(data)
  })

  app.post('/api/canteens/:id/reports', requireLogin, async (request, response) => {
    const parsed = reportSchema.safeParse(request.body)
    if (!parsed.success) throw new HttpError(400, 'INVALID_INPUT', '请填写有效的等待时间和排队热度')
    const invalid = validateCrowdReport(parsed.data.waitMinutes, parsed.data.queueLevel)
    if (invalid) throw new HttpError(400, 'INVALID_REPORT', invalid)
    const canteen = await repository.getCanteen(request.params.id)
    if (!canteen) throw new HttpError(404, 'NOT_FOUND', '没有找到这个食堂')
    const recent = await repository.findRecentReport(request.user!.id, canteen.id, new Date(Date.now() - 5 * 60 * 1000))
    if (recent) throw new HttpError(429, 'REPORT_COOLDOWN', '每个食堂每 5 分钟只能上报一次')
    const report = await repository.createCrowdReport({
      canteenId: canteen.id,
      userId: request.user!.id,
      waitMinutes: parsed.data.waitMinutes,
      queueLevel: parsed.data.queueLevel,
      note: parsed.data.note || null,
    })
    response.status(201).json(report)
  })

  app.post('/api/admin/canteens', requireLogin, requireAdmin, async (request, response) => {
    const parsed = canteenSchema.safeParse(request.body)
    if (!parsed.success) throw new HttpError(400, 'INVALID_INPUT', '请检查食堂名称、位置和介绍')
    response.status(201).json(await repository.createCanteen(parsed.data))
  })

  app.put('/api/admin/canteens/:id', requireLogin, requireAdmin, async (request, response) => {
    const parsed = canteenSchema.safeParse(request.body)
    if (!parsed.success) throw new HttpError(400, 'INVALID_INPUT', '请检查食堂名称、位置和介绍')
    const canteen = await repository.updateCanteen(request.params.id, parsed.data)
    if (!canteen) throw new HttpError(404, 'NOT_FOUND', '没有找到这个食堂')
    response.json(canteen)
  })

  app.post('/api/admin/menu', requireLogin, requireAdmin, async (request, response) => {
    const parsed = menuSchema.safeParse(request.body)
    if (!parsed.success) throw new HttpError(400, 'INVALID_INPUT', '请检查菜品、价格、食堂和日期')
    if (!(await repository.getCanteen(parsed.data.canteenId))) throw new HttpError(404, 'NOT_FOUND', '没有找到这个食堂')
    const { date, ...rest } = parsed.data
    response.status(201).json(await repository.upsertMenu({ ...rest, date: new Date(`${date}T00:00:00.000Z`) }))
  })

  if (staticDirectory) {
    app.use(express.static(staticDirectory, { maxAge: '1h' }))
    app.use((request, response, next) => {
      if (request.method !== 'GET' || request.path.startsWith('/api/')) return next()
      response.sendFile('index.html', { root: staticDirectory })
    })
  }

  app.use((_request, response) => response.status(404).json({ error: { code: 'NOT_FOUND', message: '没有找到这个接口' } }))
  const errorHandler: ErrorRequestHandler = (error: unknown, _request, response, _next) => {
    if (error instanceof HttpError) return response.status(error.status).json({ error: { code: error.code, message: error.message } })
    console.error(error)
    return response.status(500).json({ error: { code: 'INTERNAL_ERROR', message: '服务暂时遇到问题，请稍后重试' } })
  }
  app.use(errorHandler)
  return app
}
