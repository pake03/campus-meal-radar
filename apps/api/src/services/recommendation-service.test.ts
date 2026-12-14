import { describe, expect, it, vi } from 'vitest'
import { getRecommendations } from './recommendation-service.js'
import type { CanteenRecord, MealRepository, MenuRecord } from '../types.js'

describe('getRecommendations', () => {
  it('combines available menu entries with fresh canteen wait data', async () => {
    const now = new Date('2026-12-14T12:00:00.000Z')
    const canteens: CanteenRecord[] = [{
      id: 'c1', name: '一食堂', location: '北区', description: '', openingNote: '',
      crowd: { id: 'r1', canteenId: 'c1', waitMinutes: 7, queueLevel: 2, note: null, reportedAt: '2026-12-14T11:55:00.000Z' },
    }]
    const menu: MenuRecord[] = [{
      id: 'm1', canteenId: 'c1', date: '2026-12-14', price: 13, isAvailable: true,
      dish: { id: 'd1', name: '鸡蛋面', category: '面食', tags: ['清淡'], description: '' },
    }, {
      id: 'm2', canteenId: 'c1', date: '2026-12-14', price: 10, isAvailable: false,
      dish: { id: 'd2', name: '停售套餐', category: '米饭', tags: [], description: '' },
    }]
    const repository = {
      listCanteens: vi.fn().mockResolvedValue(canteens),
      listMenu: vi.fn().mockResolvedValue(menu),
    } as unknown as Pick<MealRepository, 'listCanteens' | 'listMenu'>

    const result = await getRecommendations(repository, { maxPrice: 20, now })
    expect(result).toHaveLength(1)
    expect(result[0]).toMatchObject({ id: 'm1', canteenName: '一食堂', waitMinutes: 7, price: 13 })
    expect(repository.listMenu).toHaveBeenCalledWith('c1', expect.any(Date))
  })
})
