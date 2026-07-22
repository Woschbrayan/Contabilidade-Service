import { AnimatePresence, motion } from 'framer-motion'
import { FileText, MoreVertical, Pencil, Trash2 } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/Button'
import type { Client } from '@/types/client'
import { clientService } from '@/services/clientService'
import { cn } from '@/utils/cn'

const MENU_W = 216

type ClientRowActionsMenuProps = {
  client: Client
  isOpen: boolean
  onToggle: () => void
  onClose: () => void
  onDeleted: () => void
}

export function ClientRowActionsMenu({
  client,
  isOpen,
  onToggle,
  onClose,
  onDeleted,
}: ClientRowActionsMenuProps) {
  const btnRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null)

  const updatePosition = () => {
    const el = btnRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    let left = r.right - MENU_W
    if (left < 8) left = 8
    if (left + MENU_W > window.innerWidth - 8) {
      left = window.innerWidth - MENU_W - 8
    }
    setCoords({ top: r.bottom + 6, left })
  }

  useLayoutEffect(() => {
    if (!isOpen) {
      return
    }
    updatePosition()
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return
    const onWin = () => updatePosition()
    window.addEventListener('resize', onWin)
    return () => window.removeEventListener('resize', onWin)
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return
    const onDoc = (e: MouseEvent) => {
      const t = e.target as Node
      if (btnRef.current?.contains(t)) return
      if (menuRef.current?.contains(t)) return
      onClose()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [isOpen, onClose])

  const itemCls =
    'flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-fos-text transition-colors hover:bg-fos-hover'

  const portal =
    typeof document !== 'undefined' ? (
      createPortal(
        <AnimatePresence>
          {isOpen && coords ? (
            <motion.div
              key="client-row-menu"
              ref={menuRef}
              role="menu"
              aria-orientation="vertical"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className={cn(
                'fixed z-[200] overflow-hidden rounded-xl border border-fos-border bg-fos-surface py-1 shadow-fos-card',
              )}
              style={{ top: coords.top, left: coords.left, width: MENU_W }}
            >
              <Link
                to={`/clientes/${client.id}/editar`}
                role="menuitem"
                className={itemCls}
                onClick={onClose}
              >
                <Pencil className="size-4 text-fos-muted" strokeWidth={1.75} />
                Editar
              </Link>
              <Link
                to={`/clientes/${client.id}/documentos`}
                role="menuitem"
                className={itemCls}
                onClick={onClose}
              >
                <FileText className="size-4 text-fos-muted" strokeWidth={1.75} />
                Documentos
              </Link>
              <button
                type="button"
                role="menuitem"
                className={cn(itemCls, 'text-fos-error hover:text-fos-error')}
                onClick={() => {
                  if (
                    !window.confirm(
                      `Excluir cliente «${client.nome}»? Esta ação não pode ser desfeita.`,
                    )
                  ) {
                    return
                  }
                  clientService.delete(client.id)
                  onDeleted()
                  onClose()
                }}
              >
                <Trash2 className="size-4" strokeWidth={1.75} />
                Excluir
              </button>
            </motion.div>
          ) : null}
        </AnimatePresence>,
        document.body,
      )
    ) : null

  return (
    <div className="relative flex justify-end">
      <Button
        ref={btnRef}
        type="button"
        variant="ghost"
        className="!size-9 !p-0 text-fos-muted hover:text-fos-text"
        aria-label="Abrir ações do cliente"
        aria-expanded={isOpen}
        aria-haspopup="menu"
        onClick={onToggle}
      >
        <MoreVertical className="size-[18px]" strokeWidth={1.75} />
      </Button>
      {portal}
    </div>
  )
}
