import { describe, expect, it } from 'vitest'
import { buildRecommendationQuery, getQueueLabel, getQueueTone, reportFreshnessLabel } from './filters.js'

describe('buildRecommendationQuery', () => {
  it('encodes only meaningful recommendation filters', () => {
    expect(buildRecommendationQuery({ maxPrice: 16, maxWait: 10, category: '面食', date: '2026-12-14' }))
      .toBe('?maxPrice=16&maxWait=10&category=%E9%9D%A2%E9%A3%9F&date=2026-12-14')
  })

  it('omits default or invalid filters', () => {
    expect(buildRecommendationQuery({ maxPrice: Number.NaN, maxWait: 120, category: '全部' })).toBe('')
  })
})

describe('queue copy', () => {
  it('labels unknown, light, moderate, and busy queues', () => {
    expect(getQueueTone(null)).toBe('unknown')
    expect(getQueueLabel(null)).toContain('暂无')
    expect(getQueueLabel(4)).toContain('比较空')
    expect(getQueueLabel(10)).toContain('从容')
    expect(getQueueLabel(20)).toContain('较忙')
  })
})

describe('reportFreshnessLabel', () => {
  const now = new Date('2026-12-14T12:00:00.000Z')

  it('labels missing, current, and expired reports', () => {
    expect(reportFreshnessLabel(null, now)).toContain('等一条')
    expect(reportFreshnessLabel('2026-12-14T11:59:20.000Z', now)).toBe('刚刚更新')
    expect(reportFreshnessLabel('2026-12-14T11:55:00.000Z', now)).toBe('5 分钟前更新')
    expect(reportFreshnessLabel('2026-12-14T11:20:00.000Z', now)).toContain('过期')
  })
})
