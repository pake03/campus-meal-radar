import type { PrismaClient } from '../../generated/client/client.js'
import { isFreshReport } from '../domain/recommendations.js'
import type { CanteenRecord, CrowdRecord, MealRepository, MenuRecord, TrendRecord } from '../types.js'

type PrismaLike = PrismaClient

function mapCrowd(report: { id: string; canteenId: string; waitMinutes: number; queueLevel: number; note: string | null; reportedAt: Date; user?: { displayName: string } }): CrowdRecord {
  return {
    id: report.id,
    canteenId: report.canteenId,
    waitMinutes: report.waitMinutes,
    queueLevel: report.queueLevel,
    note: report.note,
    reportedAt: report.reportedAt.toISOString(),
    reporterName: report.user?.displayName,
  }
}

function mapCanteen(record: any): CanteenRecord {
  const crowd = record.reports?.[0] ? mapCrowd(record.reports[0]) : null
  return {
    id: record.id,
    name: record.name,
    location: record.location,
    description: record.description,
    openingNote: record.openingNote,
    crowd: crowd && isFreshReport(crowd.reportedAt) ? crowd : null,
  }
}

function mapMenu(record: any): MenuRecord {
  return {
    id: record.id,
    canteenId: record.canteenId,
    date: record.menuDate.toISOString().slice(0, 10),
    price: Number(record.price),
    isAvailable: record.isAvailable,
    dish: {
      id: record.dish.id,
      name: record.dish.name,
      category: record.dish.category,
      tags: record.dish.tags,
      description: record.dish.description,
    },
  }
}

export class PrismaMealRepository implements MealRepository {
  constructor(private readonly db: PrismaLike) {}

  async findUserByEmail(email: string) {
    const user = await this.db.user.findUnique({ where: { email } })
    return user ? { id: user.id, email: user.email, displayName: user.displayName, role: user.role, passwordHash: user.passwordHash } : null
  }

  async listCanteens() {
    const records = await this.db.canteen.findMany({
      include: { reports: { orderBy: { reportedAt: 'desc' }, take: 1, include: { user: { select: { displayName: true } } } } },
      orderBy: { name: 'asc' },
    })
    return records.map(mapCanteen)
  }

  async getCanteen(id: string) {
    const record = await this.db.canteen.findUnique({
      where: { id },
      include: { reports: { orderBy: { reportedAt: 'desc' }, take: 1, include: { user: { select: { displayName: true } } } } },
    })
    return record ? mapCanteen(record) : null
  }

  async listMenu(canteenId: string, date: Date) {
    const start = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
    return (await this.db.menuEntry.findMany({
      where: { canteenId, menuDate: start },
      include: { dish: true },
      orderBy: [{ isAvailable: 'desc' }, { dish: { category: 'asc' } }, { dish: { name: 'asc' } }],
    })).map(mapMenu)
  }

  async getTrends(canteenId: string, since: Date): Promise<TrendRecord[]> {
    const reports = await this.db.crowdReport.findMany({
      where: { canteenId, reportedAt: { gte: since } },
      select: { waitMinutes: true, reportedAt: true },
      orderBy: { reportedAt: 'asc' },
    })
    const buckets = new Map<string, number[]>()
    for (const report of reports) {
      const label = report.reportedAt.toISOString().slice(5, 10)
      buckets.set(label, [...(buckets.get(label) ?? []), report.waitMinutes])
    }
    return [...buckets.entries()].map(([label, waits]) => ({
      label,
      averageWaitMinutes: Math.round(waits.reduce((sum, value) => sum + value, 0) / waits.length),
      reportCount: waits.length,
    }))
  }

  async createCrowdReport(input: { canteenId: string; userId: string; waitMinutes: number; queueLevel: number; note: string | null }) {
    const record = await this.db.crowdReport.create({ data: input })
    return mapCrowd(record)
  }

  async findRecentReport(userId: string, canteenId: string, since: Date) {
    const record = await this.db.crowdReport.findFirst({
      where: { userId, canteenId, reportedAt: { gte: since } },
      orderBy: { reportedAt: 'desc' },
    })
    return record ? mapCrowd(record) : null
  }

  async createCanteen(input: Omit<CanteenRecord, 'id' | 'crowd'>) {
    return mapCanteen(await this.db.canteen.create({ data: input }))
  }

  async updateCanteen(id: string, input: Omit<CanteenRecord, 'id' | 'crowd'>) {
    const existing = await this.db.canteen.findUnique({ where: { id } })
    if (!existing) return null
    return mapCanteen(await this.db.canteen.update({ where: { id }, data: input }))
  }

  async upsertMenu(input: { id?: string; canteenId: string; dish: { name: string; category: string; tags: string[]; description: string }; date: Date; price: number; isAvailable: boolean }) {
    const dish = await this.db.dish.upsert({
      where: { name: input.dish.name },
      create: input.dish,
      update: { category: input.dish.category, tags: input.dish.tags, description: input.dish.description },
    })
    const menuDate = new Date(Date.UTC(input.date.getUTCFullYear(), input.date.getUTCMonth(), input.date.getUTCDate()))
    const record = input.id
      ? await this.db.menuEntry.upsert({
          where: { id: input.id },
          create: { canteenId: input.canteenId, dishId: dish.id, menuDate, price: input.price, isAvailable: input.isAvailable },
          update: { canteenId: input.canteenId, dishId: dish.id, menuDate, price: input.price, isAvailable: input.isAvailable },
          include: { dish: true },
        })
      : await this.db.menuEntry.upsert({
          where: { canteenId_dishId_menuDate: { canteenId: input.canteenId, dishId: dish.id, menuDate } },
          create: { canteenId: input.canteenId, dishId: dish.id, menuDate, price: input.price, isAvailable: input.isAvailable },
          update: { price: input.price, isAvailable: input.isAvailable },
          include: { dish: true },
        })
    return mapMenu(record)
  }
}
