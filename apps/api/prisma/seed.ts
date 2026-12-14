import dotenv from 'dotenv'
import path from 'node:path'
import bcrypt from 'bcryptjs'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../generated/client/client.js'

dotenv.config({ path: path.resolve(process.cwd(), '../../.env') })
const connectionString = process.env.DATABASE_URL
if (!connectionString) throw new Error('DATABASE_URL must be configured before seeding')
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) })

const studentPassword = process.env.SEED_STUDENT_PASSWORD || (process.env.NODE_ENV === 'production' ? '' : 'student123')
const adminPassword = process.env.SEED_ADMIN_PASSWORD || (process.env.NODE_ENV === 'production' ? '' : 'admin123')
if (!studentPassword || !adminPassword) throw new Error('Set SEED_STUDENT_PASSWORD and SEED_ADMIN_PASSWORD before production seeding')

const canteenRows = [
  { name: '青禾食堂', location: '北区 · 一层', description: '家常菜和米饭套餐，午间窗口多，翻台快。', openingNote: '早餐 07:00 · 午餐 10:30 · 晚餐 16:30' },
  { name: '南风小厨', location: '南区 · 二层', description: '面食、砂锅和现炒小份菜。', openingNote: '午餐 10:45 · 晚餐 16:45' },
  { name: '知味广场', location: '中心区 · 地下一层', description: '轻食、盖饭与特色档口集中区。', openingNote: '全天 08:00–20:30' },
]

const dishes = [
  { name: '番茄鸡蛋面', category: '面食', tags: ['清淡', '热汤'], description: '现煮面条搭配番茄和鸡蛋。' },
  { name: '香菇滑鸡饭', category: '米饭', tags: ['家常', '不辣'], description: '香菇鸡肉与时蔬，附米饭。' },
  { name: '香辣鸡腿饭', category: '米饭', tags: ['微辣', '人气'], description: '香辣鸡腿搭配当日配菜。' },
  { name: '牛肉粉丝汤', category: '面食', tags: ['热汤', '招牌'], description: '牛肉片、粉丝和青菜。' },
  { name: '照烧鸡排饭', category: '米饭', tags: ['不辣', '人气'], description: '照烧鸡排与米饭、蔬菜。' },
  { name: '三鲜馄饨', category: '面食', tags: ['清淡', '热汤'], description: '鲜肉、虾仁和青菜馅。' },
  { name: '咖喱土豆牛肉', category: '米饭', tags: ['微辣', '家常'], description: '咖喱牛肉、土豆与米饭。' },
  { name: '鸡丝凉面', category: '面食', tags: ['清爽', '不辣'], description: '鸡丝、黄瓜丝和芝麻酱。' },
  { name: '菌菇素烩饭', category: '素食', tags: ['素食', '清淡'], description: '多种菌菇与当季蔬菜。' },
]

const priceGrid: Record<string, number[]> = {
  '青禾食堂': [11, 15, 16, 14, 16, 12, 17, 12, 13],
  '南风小厨': [12, 16, 17, 15, 17, 13, 18, 13, 14],
  '知味广场': [13, 18, 19, 16, 18, 14, 20, 14, 15],
}

async function main() {
  const studentHash = await bcrypt.hash(studentPassword, 10)
  const adminHash = await bcrypt.hash(adminPassword, 10)
  const student = await prisma.user.upsert({
    where: { email: 'student@demo.edu' },
    create: { email: 'student@demo.edu', displayName: '演示同学', passwordHash: studentHash, role: 'STUDENT' },
    update: { passwordHash: studentHash },
  })
  await prisma.user.upsert({
    where: { email: 'admin@demo.edu' },
    create: { email: 'admin@demo.edu', displayName: '菜单管理员', passwordHash: adminHash, role: 'ADMIN' },
    update: { passwordHash: adminHash },
  })

  const canteens = []
  for (const input of canteenRows) {
    canteens.push(await prisma.canteen.upsert({ where: { name: input.name }, create: input, update: input }))
  }
  const dishRecords = []
  for (const input of dishes) {
    dishRecords.push(await prisma.dish.upsert({ where: { name: input.name }, create: input, update: input }))
  }

  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)
  for (let dayOffset = 0; dayOffset < 7; dayOffset += 1) {
    const menuDate = new Date(today.getTime() + dayOffset * 24 * 60 * 60 * 1000)
    for (let canteenIndex = 0; canteenIndex < canteens.length; canteenIndex += 1) {
      const canteen = canteens[canteenIndex]!
      for (let dishIndex = 0; dishIndex < dishRecords.length; dishIndex += 1) {
        const dish = dishRecords[dishIndex]!
        const price = priceGrid[canteen.name]![dishIndex]!
        await prisma.menuEntry.upsert({
          where: { canteenId_dishId_menuDate: { canteenId: canteen.id, dishId: dish.id, menuDate } },
          create: { canteenId: canteen.id, dishId: dish.id, menuDate, price },
          update: { price, isAvailable: true },
        })
      }
    }
  }

  const now = new Date()
  for (let canteenIndex = 0; canteenIndex < canteens.length; canteenIndex += 1) {
    const canteen = canteens[canteenIndex]!
    if (await prisma.crowdReport.count({ where: { canteenId: canteen.id } })) continue
    for (let day = 6; day >= 0; day -= 1) {
      const hoursAgo = day === 0 ? 0.1 + canteenIndex * 0.12 : day * 24 + 1 + canteenIndex
      const reportedAt = new Date(now.getTime() - hoursAgo * 60 * 60 * 1000)
      await prisma.crowdReport.create({
        data: {
          canteenId: canteen.id,
          userId: student.id,
          waitMinutes: 4 + ((day * 5 + canteenIndex * 7) % 19),
          queueLevel: 1 + ((day + canteenIndex) % 5),
          note: day === 0 ? '演示数据，欢迎同学更新' : null,
          reportedAt,
        },
      })
    }
  }
  console.info('已写入演示账号、3 个食堂、一周菜单和排队趋势样例。')
}

main().finally(async () => prisma.$disconnect())
