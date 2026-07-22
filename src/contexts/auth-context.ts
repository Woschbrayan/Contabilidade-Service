import { createContext } from 'react'

import type { SessionUser } from '@/services/authService'

export type AuthContextValue = {
  user: SessionUser | null
  login: (email: string, password: string) => void
  register: (data: {
    name: string
    email: string
    document: string
    password: string
  }) => void
  logout: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
