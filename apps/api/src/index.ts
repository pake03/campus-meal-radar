import dotenv from 'dotenv'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createApplication } from './app.js'
import { prisma } from './db/prisma.js'
import { PrismaMealRepository } from './db/prisma-repository.js'

dotenv.config({ path: path.resolve(process.cwd(), '../../.env') })
const port = Number(process.env.PORT) || 8787
const jwtSecret = process.env.JWT_SECRET
if (process.env.NODE_ENV === 'production' && (!jwtSecret || jwtSecret.length < 32)) {
  throw new Error('JWT_SECRET must contain at least 32 characters in production')
}
const directory = path.dirname(fileURLToPath(import.meta.url))
const staticDirectory = path.resolve(directory, '../../../web/dist')
const app = createApplication({
  repository: new PrismaMealRepository(prisma),
  jwtSecret: jwtSecret || 'local-only-secret-do-not-use-in-production',
  staticDirectory: process.env.NODE_ENV === 'production' ? staticDirectory : undefined,
})

const server = app.listen(port, '0.0.0.0', () => console.info(`饭点雷达 API listening on ${port}`))

async function shutdown() {
  server.close()
  await prisma.$disconnect()
  process.exit(0)
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
