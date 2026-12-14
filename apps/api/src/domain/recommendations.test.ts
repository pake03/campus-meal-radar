import { describe, expect, it } from 'vitest'
import { isFreshReport, recommendMeals, validateCrowdReport, type MenuCandidate } from './recommendations.js'

const now = new Date('2026-12-14T12:00:00.000Z')
const menu: MenuCandidate[] = [
  { id: '1', canteenId: 'a', canteenName: '一食堂', dishName: '番茄鸡蛋面', category: '面食', tags: ['清淡'], price: 12, waitMinutes: 8, crowdReportedAt: '2026-12-14T11:50:00.000Z' },
  { id: '2', canteenId: 'b', canteenName: '二食堂', dishName: '香辣鸡腿饭', category: '米饭', tags: ['辣'], price: 16, waitMinutes: 4, crowdReportedAt: '2026-12-14T11:40:00.000Z' },
  { id: '3', canteenId: 'c', canteenName: '三食堂', dishName: '牛肉盖饭', category: '米饭', tags: ['招牌'], price: 18, waitMinutes: 2, crowdReportedAt: '2026-12-14T10:00:00.000Z' },
]

describe('isFreshReport', () => {
  it('accepts reports no older than thirty minutes', () => {
    expect(isFreshReport('2026-12-14T11:30:00.000Z', now)).toBe(true)
    expect(isFreshReport('2026-12-14T11:29:59.999Z', now)).toBe(false)
  })

  it('rejects missing, future, and malformed timestamps', () => {
    expect(isFreshReport(null, now)).toBe(false)
    expect(isFreshReport('tomorrow', now)).toBe(false)
    expect(isFreshReport('2026-12-14T12:01:00.000Z', now)).toBe(false)
  })
})

describe('recommendMeals', () => {
  it('filters by budget, wait, category, and tags, then sorts by wait and price', () => {
    const results = recommendMeals(menu, { maxPrice: 16, maxWait: 10, category: '米饭', tag: '辣', now })
    expect(results.map((item) => item.id)).toEqual(['2'])
  })

  it('keeps fresh unknown-queue choices but puts them after reported choices', () => {
    const results = recommendMeals(menu, { now })
    expect(results.map((item) => item.id)).toEqual(['2', '1', '3'])
    expect(results[2]?.waitMinutes).toBeNull()
    expect(results[2]?.crowdReportedAt).toBeNull()
  })

  it('does not let an unknown queue appear to satisfy a maximum wait filter', () => {
    const results = recommendMeals(menu, { maxWait: 10, now })
    expect(results.map((item) => item.id)).toEqual(['2', '1'])
  })

  it('returns an empty list if no meal meets the budget', () => {
    expect(recommendMeals(menu, { maxPrice: 5, now })).toEqual([])
  })
})

describe('validateCrowdReport', () => {
  it('accepts boundary values', () => {
    expect(validateCrowdReport(0, 1)).toBeNull()
    expect(validateCrowdReport(120, 5)).toBeNull()
  })

  it('rejects non-integer or out-of-range values', () => {
    expect(validateCrowdReport(-1, 3)).toContain('等待时间')
    expect(validateCrowdReport(121, 3)).toContain('等待时间')
    expect(validateCrowdReport(5.5, 3)).toContain('等待时间')
    expect(validateCrowdReport(5, 0)).toContain('热度')
    expect(validateCrowdReport(5, 6)).toContain('热度')
  })
})
