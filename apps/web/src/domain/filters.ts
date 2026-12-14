export const mealCategories = ['全部', '米饭', '面食', '素食'] as const
export type MealCategory = (typeof mealCategories)[number]

export function buildRecommendationQuery(input: {
  maxPrice: number
  maxWait: number
  category: MealCategory
  date?: string
}): string {
  const params = new URLSearchParams()
  if (Number.isFinite(input.maxPrice) && input.maxPrice > 0) params.set('maxPrice', String(input.maxPrice))
  if (Number.isFinite(input.maxWait) && input.maxWait >= 0 && input.maxWait < 120) params.set('maxWait', String(input.maxWait))
  if (input.category !== '全部') params.set('category', input.category)
  if (input.date) params.set('date', input.date)
  const query = params.toString()
  return query ? `?${query}` : ''
}

export function getQueueTone(waitMinutes: number | null): 'quiet' | 'steady' | 'busy' | 'unknown' {
  if (waitMinutes === null) return 'unknown'
  if (waitMinutes <= 5) return 'quiet'
  if (waitMinutes <= 15) return 'steady'
  return 'busy'
}

export function getQueueLabel(waitMinutes: number | null): string {
  const tone = getQueueTone(waitMinutes)
  if (tone === 'unknown') return '暂无实时排队信息'
  if (tone === 'quiet') return `约 ${waitMinutes} 分钟 · 现在比较空`
  if (tone === 'steady') return `约 ${waitMinutes} 分钟 · 还算从容`
  return `约 ${waitMinutes} 分钟 · 当前较忙`
}

export function reportFreshnessLabel(reportedAt: string | null, now = new Date()): string {
  if (!reportedAt) return '等一条新的饭点情报'
  const age = now.getTime() - new Date(reportedAt).getTime()
  if (!Number.isFinite(age) || age < 0 || age > 30 * 60 * 1000) return '这条情报已经过期'
  if (age < 60 * 1000) return '刚刚更新'
  return `${Math.floor(age / 60_000)} 分钟前更新`
}
