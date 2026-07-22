import { useMemo } from 'react'
import { NavLink } from 'react-router-dom'

import { Logo } from '@/components/Logo'
import { APP_NAV } from '@/config/navigation'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/utils/cn'

export function Sidebar({
  onNavigate,
  className,
}: {
  onNavigate?: () => void
  className?: string
}) {
  const { user } = useAuth()

  const initials = useMemo(() => {
    const n = user?.name ?? 'U'
    const parts = n.trim().split(/\s+/)
    const a = parts[0]?.[0] ?? 'U'
    const b = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? '' : ''
    return (a + b).toUpperCase()
  }, [user?.name])

  return (
    <aside
      className={cn(
        'flex h-full w-[260px] shrink-0 flex-col border-r border-fos-border bg-fos-surface/90 backdrop-blur-xl',
        className,
      )}
    >
      <div className="border-b border-fos-border/80 px-5 py-5">
        <Logo compact />
      </div>

      {/* Menu lateral: lista em config/navigation.ts (itens reduzidos temporariamente). */}
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
        {APP_NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-fos-purple-bg text-fos-purple-light shadow-[inset_0_0_0_1px_rgba(124,58,237,0.35),0_0_24px_-12px_rgba(124,58,237,0.55)]'
                  : 'text-fos-muted hover:bg-fos-hover hover:text-fos-text',
              )
            }
          >
            {({ isActive }) => (
              <>
                <item.icon
                  className={cn(
                    'size-[18px] shrink-0 transition-colors',
                    isActive
                      ? 'text-fos-purple-light'
                      : 'text-fos-dim group-hover:text-fos-purple-secondary',
                  )}
                  strokeWidth={1.75}
                />
                <span className="truncate">{item.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-fos-border/80 p-4">
        <div className="flex items-center gap-3 rounded-xl border border-fos-border/80 bg-fos-navy/45 px-3 py-3">
          <div className="relative">
            <div className="flex size-9 items-center justify-center rounded-full border border-fos-purple/40 bg-fos-purple-bg text-[11px] font-semibold text-fos-purple-light">
              {initials}
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full border-2 border-fos-surface bg-fos-success shadow-[0_0_10px_rgba(16,185,129,0.65)]" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-fos-text">{user?.name}</p>
            <p className="truncate text-[11px] text-fos-dim">{user?.email}</p>
            <p className="mt-1 text-[10px] font-medium uppercase tracking-wider text-fos-success">
              Online
            </p>
          </div>
        </div>
      </div>
    </aside>
  )
}
