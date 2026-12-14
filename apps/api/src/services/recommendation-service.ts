import { recommendMeals, type MenuCandidate, type RecommendationFilters } from '../domain/recommendations.js'
import type { MealRepository } from '../types.js'

export async function getRecommendations(
  repository: Pick<MealRepository, 'listCanteens' | 'listMenu'>,
  filters: RecommendationFilters & { date?: Date } = {},
): Promise<MenuCandidate[]> {
  const date = filters.date ?? new Date()
  const canteens = await repository.listCanteens()
  const results: MenuCandidate[] = []

  for (const canteen of canteens) {
    const menu = await repository.listMenu(canteen.id, date)
    for (const item of menu) {
      if (!item.isAvailable) continue
      results.push({
        id: item.id,
        canteenId: canteen.id,
        canteenName: canteen.name,
        dishName: item.dish.name,
        category: item.dish.category,
        tags: item.dish.tags,
        price: item.price,
        waitMinutes: canteen.crowd?.waitMinutes ?? null,
        crowdReportedAt: canteen.crowd?.reportedAt ?? null,
      })
    }
  }

  return recommendMeals(results, filters)
}
