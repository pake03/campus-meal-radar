import { computed, ref } from 'vue'
import type { SessionUser } from '../types.js'

const tokenState = ref(typeof localStorage === 'undefined' ? '' : localStorage.getItem('meal-radar-token') ?? '')
const userState = ref<SessionUser | null>(readSavedUser())

function readSavedUser(): SessionUser | null {
  if (typeof localStorage === 'undefined') return null
  try {
    const value = localStorage.getItem('meal-radar-user')
    return value ? JSON.parse(value) as SessionUser : null
  } catch {
    localStorage.removeItem('meal-radar-user')
    return null
  }
}

export function useSession() {
  function save(token: string, user: SessionUser) {
    tokenState.value = token
    userState.value = user
    localStorage.setItem('meal-radar-token', token)
    localStorage.setItem('meal-radar-user', JSON.stringify(user))
  }

  function clear() {
    tokenState.value = ''
    userState.value = null
    localStorage.removeItem('meal-radar-token')
    localStorage.removeItem('meal-radar-user')
  }

  return {
    token: computed(() => tokenState.value),
    user: computed(() => userState.value),
    isAdmin: computed(() => userState.value?.role === 'ADMIN'),
    save,
    clear,
  }
}
