import { describe, expect, it, vi } from 'vitest'
import { authenticate, createAccessToken, requireRole } from './auth.js'
import type { Request, Response, NextFunction } from 'express'

const user = { id: 'u1', email: 'student@example.test', displayName: '同学', role: 'STUDENT' as const }

function responseMock() {
  const response = { status: vi.fn(), json: vi.fn() }
  response.status.mockReturnValue(response)
  return response as unknown as Response & { status: ReturnType<typeof vi.fn>; json: ReturnType<typeof vi.fn> }
}

describe('authentication middleware', () => {
  it('rejects a missing token', () => {
    const response = responseMock()
    const next = vi.fn()
    authenticate('test-secret')({ header: () => undefined } as unknown as Request, response, next)
    expect(response.status).toHaveBeenCalledWith(401)
    expect(next).not.toHaveBeenCalled()
  })

  it('adds a verified user to the request', () => {
    const request = { header: () => `Bearer ${createAccessToken(user, 'test-secret')}` } as unknown as Request
    const next = vi.fn() as NextFunction
    authenticate('test-secret')(request, responseMock(), next)
    expect(request.user).toMatchObject(user)
    expect(next).toHaveBeenCalledOnce()
  })

  it('rejects expired or forged tokens', () => {
    const response = responseMock()
    authenticate('test-secret')({ header: () => 'Bearer not-a-token' } as unknown as Request, response, vi.fn())
    expect(response.status).toHaveBeenCalledWith(401)
  })
})

describe('role guard', () => {
  it('rejects a student from admin routes', () => {
    const response = responseMock()
    const next = vi.fn()
    requireRole('ADMIN')({ user } as unknown as Request, response, next)
    expect(response.status).toHaveBeenCalledWith(403)
    expect(next).not.toHaveBeenCalled()
  })
})
