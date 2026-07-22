import { useCallback, useMemo, useState, type ReactNode } from 'react'

import { AuthContext } from '@/contexts/auth-context'
import { authService } from '@/services/authService'
import type { SessionUser } from '@/services/authService'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(() => authService.getSession())

  const login = useCallback((email: string, password: string) => {
    setUser(authService.login(email, password))
  }, [])

  const register = useCallback(
    (data: { name: string; email: string; document: string; password: string }) => {
      setUser(authService.register(data))
    },
    [],
  )

  const logout = useCallback(() => {
    authService.logout()
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({
      user,
      login,
      register,
      logout,
    }),
    [user, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
