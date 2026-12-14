export interface MenuCandidate {
  id: string
  canteenId: string
  canteenName: string
  dishName: string
  category: string
  tags: string[]
  price: number
  waitMinutes: number | null
  crowdReportedAt: string | null
}

export interface RecommendationFilters {
  maxPrice?: number
  maxWait?: number
  category?: string
  tag?: string
  now?: Date
}

const REPORT_TTL_MS = 30 * 60 * 1000

export function isFreshReport(reportedAt: string | Date | null | undefined, now = new Date()): boolean {
  if (!reportedAt) return false
  const time = new Date(reportedAt).getTime()
  const age = now.getTime() - time
  return Number.isFinite(time) && age >= 0 && age <= REPORT_TTL_MS
}

export function normalizeCandidate(candidate: MenuCandidate, now = new Date()): MenuCandidate {
  if (!isFreshReport(candidate.crowdReportedAt, now)) {
    return { ...candidate, waitMinutes: null, crowdReportedAt: null }
  }
  return candidate
}

export function recommendMeals(
  candidates: MenuCandidate[],
  filters: RecommendationFilters = {},
): MenuCandidate[] {
  const now = filters.now ?? new Date()
  const normalized = candidates.map((candidate) => normalizeCandidate(candidate, now))

  return normalized
    .filter((candidate) => filters.maxPrice === undefined || candidate.price <= filters.maxPrice)
    .filter((candidate) => filters.maxWait === undefined || (candidate.waitMinutes !== null && candidate.waitMinutes <= filters.maxWait))
    .filter((candidate) => !filters.category || candidate.category === filters.category)
    .filter((candidate) => !filters.tag || candidate.tags.includes(filters.tag))
    .sort((a, b) => {
      const aWait = a.waitMinutes ?? Number.MAX_SAFE_INTEGER
      const bWait = b.waitMinutes ?? Number.MAX_SAFE_INTEGER
      return aWait - bWait || a.price - b.price || a.dishName.localeCompare(b.dishName, 'zh-CN')
    })
}

export function validateCrowdReport(waitMinutes: number, queueLevel: number): string | null {
  if (!Number.isInteger(waitMinutes) || waitMinutes < 0 || waitMinutes > 120) {
    return '等待时间必须是 0 到 120 分钟之间的整数'
  }
  if (!Number.isInteger(queueLevel) || queueLevel < 1 || queueLevel > 5) {
    return '排队热度必须是 1 到 5 之间的整数'
  }
  return null
}
