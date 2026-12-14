import jwt from 'jsonwebtoken'
import type { Request, Response, NextFunction } from 'express'
import type { SessionUser, UserRole } from './types.js'

declare global {
  namespace Express {
    interface Request { user?: SessionUser }
  }
}

export function createAccessToken(user: SessionUser, secret: string): string {
  return jwt.sign({ email: user.email, displayName: user.displayName, role: user.role }, secret, {
    subject: user.id,
    expiresIn: '12h',
  })
}

export function authenticate(secret: string) {
  return (request: Request, response: Response, next: NextFunction) => {
    const header = request.header('authorization')
    const token = header?.startsWith('Bearer ') ? header.slice(7) : ''
    if (!token) return response.status(401).json({ error: { code: 'UNAUTHENTICATED', message: '请先登录后再提交排队信息' } })

    try {
      const payload = jwt.verify(token, secret)
      if (typeof payload === 'string' || !payload.sub || !payload.email || !payload.displayName || !payload.role) {
        return response.status(401).json({ error: { code: 'INVALID_TOKEN', message: '登录状态无效，请重新登录' } })
      }
      request.user = {
        id: payload.sub,
        email: String(payload.email),
        displayName: String(payload.displayName),
        role: payload.role as UserRole,
      }
      return next()
    } catch {
      return response.status(401).json({ error: { code: 'INVALID_TOKEN', message: '登录状态已过期，请重新登录' } })
    }
  }
}

export function requireRole(role: UserRole) {
  return (request: Request, response: Response, next: NextFunction) => {
    if (request.user?.role !== role) {
      return response.status(403).json({ error: { code: 'FORBIDDEN', message: '当前账号没有执行此操作的权限' } })
    }
    return next()
  }
}
