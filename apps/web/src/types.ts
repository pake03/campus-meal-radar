export type UserRole = 'STUDENT' | 'ADMIN'

export interface SessionUser {
  id: string
  email: string
  displayName: string
  role: UserRole
}

export interface CrowdReport {
  id: string
  canteenId: string
  waitMinutes: number
  queueLevel: number
  note: string | null
  reportedAt: string
  reporterName?: string
}

export interface Canteen {
  id: string
  name: string
  location: string
  description: string
  openingNote: string
  crowd: CrowdReport | null
}

export interface Dish {
  id: string
  name: string
  category: string
  tags: string[]
  description: string
}

export interface MenuEntry {
  id: string
  canteenId: string
  date: string
  price: number
  isAvailable: boolean
  dish: Dish
}

export interface Recommendation extends MenuEntry {
  canteenName: string
  dishName: string
  category: string
  tags: string[]
  waitMinutes: number | null
  crowdReportedAt: string | null
}

export interface TrendPoint {
  label: string
  averageWaitMinutes: number
  reportCount: number
}
