import { beforeEach, describe, expect, it, vi } from 'vitest'

const student = { id: 'u1', email: 'student@demo.edu', displayName: '演示同学', role: 'STUDENT' as const }

describe('session persistence', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.resetModules()
  })

  it('restores a valid session, saves changes, and clears it', async () => {
    localStorage.setItem('meal-radar-token', 'saved-token')
    localStorage.setItem('meal-radar-user', JSON.stringify({ ...student, role: 'ADMIN' }))
    const { useSession } = await import('../src/services/session.js')
    const session = useSession()
    expect(session.token.value).toBe('saved-token')
    expect(session.isAdmin.value).toBe(true)

    session.save('new-token', student)
    expect(localStorage.getItem('meal-radar-token')).toBe('new-token')
    expect(session.user.value).toEqual(student)
    expect(session.isAdmin.value).toBe(false)

    session.clear()
    expect(session.token.value).toBe('')
    expect(localStorage.getItem('meal-radar-user')).toBeNull()
  })

  it('removes malformed saved user data', async () => {
    localStorage.setItem('meal-radar-user', '{broken-json')
    const { useSession } = await import('../src/services/session.js')
    expect(useSession().user.value).toBeNull()
    expect(localStorage.getItem('meal-radar-user')).toBeNull()
  })
})
