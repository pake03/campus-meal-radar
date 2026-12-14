export type UserRole = 'STUDENT' | 'ADMIN'

export interface SessionUser {
  id: string
  email: string
  displayName: string
  role: UserRole
}

export interface CanteenRecord {
  id: string
  name: string
  location: string
  description: string
  openingNote: string
  crowd: CrowdRecord | null
}

export interface CrowdRecord {
  id: string
  canteenId: string
  waitMinutes: number
  queueLevel: number
  note: string | null
  reportedAt: string
  reporterName?: string
}

export interface MenuRecord {
  id: string
  canteenId: string
  date: string
  price: number
  isAvailable: boolean
  dish: { id: string; name: string; category: string; tags: string[]; description: string }
}

export interface TrendRecord {
  label: string
  averageWaitMinutes: number
  reportCount: number
}

export interface MealRepository {
  findUserByEmail(email: string): Promise<(SessionUser & { passwordHash: string }) | null>
  listCanteens(): Promise<CanteenRecord[]>
  getCanteen(id: string): Promise<CanteenRecord | null>
  listMenu(canteenId: string, date: Date): Promise<MenuRecord[]>
  getTrends(canteenId: string, since: Date): Promise<TrendRecord[]>
  createCrowdReport(input: Omit<CrowdRecord, 'id' | 'reportedAt' | 'reporterName'> & { userId: string }): Promise<CrowdRecord>
  findRecentReport(userId: string, canteenId: string, since: Date): Promise<CrowdRecord | null>
  createCanteen(input: Omit<CanteenRecord, 'id' | 'crowd'>): Promise<CanteenRecord>
  updateCanteen(id: string, input: Omit<CanteenRecord, 'id' | 'crowd'>): Promise<CanteenRecord | null>
  upsertMenu(input: { id?: string; canteenId: string; dish: { name: string; category: string; tags: string[]; description: string }; date: Date; price: number; isAvailable: boolean }): Promise<MenuRecord>
}
