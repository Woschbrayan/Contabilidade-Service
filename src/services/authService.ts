export type SessionUser = {
  id: string
  name: string
  email: string
  document?: string
}

const STORAGE_KEY = 'fiscalos_auth'

function read(): SessionUser | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as SessionUser
  } catch {
    return null
  }
}

function write(user: SessionUser | null) {
  if (!user) localStorage.removeItem(STORAGE_KEY)
  else localStorage.setItem(STORAGE_KEY, JSON.stringify(user))
}

function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `u_${Math.random().toString(36).slice(2)}`
}

export const authService = {
  getSession(): SessionUser | null {
    return read()
  },

  login(email: string, password: string): SessionUser {
    void password
    const existing = read()
    const name =
      existing?.email === email.trim().toLowerCase()
        ? existing.name
        : email.split('@')[0]?.replace(/[._]/g, ' ') ?? 'Usuário'

    const user: SessionUser = {
      id: existing?.email === email.trim().toLowerCase() ? existing.id : uid(),
      name: name.replace(/\b\w/g, (c) => c.toUpperCase()),
      email: email.trim().toLowerCase(),
      document: existing?.email === email.trim().toLowerCase() ? existing.document : undefined,
    }
    write(user)
    return user
  },

  register(input: {
    name: string
    email: string
    document: string
    password: string
  }): SessionUser {
    const user: SessionUser = {
      id: uid(),
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      document: input.document,
    }
    write(user)
    void input.password
    return user
  },

  logout() {
    write(null)
  },
}
