import { LogOut, MoreVertical, Moon, Search, Sun } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { useAuth } from '@/hooks/useAuth'
import { useTheme } from '@/hooks/useTheme'
import { cn } from '@/utils/cn'

export function Topbar({
  onMenu,
  className,
}: {
  onMenu?: () => void
  className?: string
}) {
  const { user, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const nav = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const isDark = theme === 'dark'

  const initials = useMemo(() => {
    const n = user?.name ?? 'U'
    const parts = n.trim().split(/\s+/)
    const a = parts[0]?.[0] ?? 'U'
    const b = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? '' : ''
    return (a + b).toUpperCase()
  }, [user?.name])

  useEffect(() => {
    if (!menuOpen) return
    function onDocMouseDown(e: MouseEvent) {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false)
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('mousedown', onDocMouseDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDocMouseDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  return (
    <header
      className={cn(
        'sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-fos-border/60 bg-fos-bg/55 px-4 backdrop-blur-xl print:hidden sm:gap-4 sm:px-6 lg:px-8',
        className,
      )}
    >
      {onMenu ? (
        <button
          type="button"
          onClick={onMenu}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-fos-border bg-fos-surface/55 text-fos-muted hover:text-fos-text lg:hidden"
          aria-label="Abrir menu"
        >
          <span className="flex flex-col gap-1">
            <span className="block h-0.5 w-5 rounded-full bg-current" />
            <span className="block h-0.5 w-5 rounded-full bg-current" />
            <span className="block h-0.5 w-5 rounded-full bg-current" />
          </span>
        </button>
      ) : null}

      <div className="relative min-w-0 flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fos-dim" />
        <input
          type="search"
          placeholder="Busca global…"
          className="h-10 w-full max-w-none rounded-xl border border-fos-border/90 bg-fos-navy/35 py-2 pl-10 pr-3 text-sm text-fos-text placeholder:text-fos-dim/90 focus:border-fos-purple/45 focus:outline-none focus:ring-1 focus:ring-fos-purple/30 md:max-w-xl"
        />
      </div>

      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        <div className="hidden min-w-0 items-center gap-3 sm:flex">
          <div className="max-w-[140px] text-right md:max-w-[200px] lg:max-w-none">
            <p className="truncate text-sm font-semibold leading-tight text-fos-text">{user?.name}</p>
            <p className="truncate text-[11px] text-fos-dim">{user?.email}</p>
          </div>
          <div
            className="flex size-10 shrink-0 items-center justify-center rounded-full border border-fos-purple/35 bg-fos-purple-bg text-xs font-bold text-fos-purple-light"
            aria-hidden
          >
            {initials}
          </div>
        </div>

        <div
          className="flex size-10 shrink-0 items-center justify-center rounded-full border border-fos-purple/35 bg-fos-purple-bg text-xs font-bold text-fos-purple-light sm:hidden"
          aria-hidden
        >
          {initials}
        </div>

        <div className="relative shrink-0" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className={cn(
              'flex size-10 items-center justify-center rounded-xl border border-fos-border/90 bg-fos-surface/40 text-fos-muted transition-colors hover:border-fos-purple/35 hover:text-fos-text',
              menuOpen && 'border-fos-purple/45 text-fos-text',
            )}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            aria-label="Menu da conta"
          >
            <MoreVertical className="size-[18px]" strokeWidth={1.75} />
          </button>

          {menuOpen ? (
            <div
              role="menu"
              aria-orientation="vertical"
              className="absolute right-0 top-[calc(100%+0.375rem)] z-50 min-w-[11rem] rounded-xl border border-fos-border/90 bg-fos-surface py-1 shadow-fos-card"
            >
              <button
                type="button"
                role="menuitem"
                className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm font-medium text-fos-text transition-colors hover:bg-fos-hover"
                onClick={() => {
                  toggleTheme()
                  setMenuOpen(false)
                }}
              >
                {isDark ? (
                  <Sun className="size-4 shrink-0 text-fos-muted" strokeWidth={1.75} />
                ) : (
                  <Moon className="size-4 shrink-0 text-fos-muted" strokeWidth={1.75} />
                )}
                Tema
              </button>
              <button
                type="button"
                role="menuitem"
                className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm font-medium text-fos-error transition-colors hover:bg-fos-hover"
                onClick={() => {
                  setMenuOpen(false)
                  logout()
                  nav('/login', { replace: true })
                }}
              >
                <LogOut className="size-4 shrink-0" strokeWidth={1.75} />
                Sair
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  )
}
