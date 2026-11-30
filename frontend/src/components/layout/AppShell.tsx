import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { BookOpen, Database, LayoutDashboard, ShieldAlert } from 'lucide-react'
import { cn } from '@/lib/utils'
import { SUPPLY_CONFIG } from '@/services/healthcapApi'

interface AppShellProps {
  children: ReactNode
}

export function AppShell({ children }: AppShellProps) {
  const { pathname } = useLocation()

  useEffect(() => {
    const observedElements = new WeakSet<HTMLElement>()
    const revealObserver =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(
            (entries, currentObserver) => {
              entries.forEach((entry) => {
                if (entry.isIntersecting) {
                  entry.target.classList.add('is-visible')
                  currentObserver.unobserve(entry.target)
                }
              })
            },
            { threshold: 0.08, rootMargin: '0px 0px -24px 0px' },
          )

    const observeReveal = (element: HTMLElement) => {
      if (element.classList.contains('is-visible') || observedElements.has(element)) return
      if (revealObserver) {
        revealObserver.observe(element)
        observedElements.add(element)
      } else {
        element.classList.add('is-visible')
      }
    }

    const refreshReveal = (element: HTMLElement) => {
      if (element.classList.contains('is-visible')) return
      revealObserver?.unobserve(element)
      observedElements.delete(element)
      observeReveal(element)
    }

    const observeReveals = (root: ParentNode) => {
      const elements = root.querySelectorAll<HTMLElement>('.motion-reveal')
      if (root instanceof HTMLElement && root.matches('.motion-reveal')) {
        observeReveal(root)
      }
      elements.forEach(observeReveal)
    }

    const content = document.querySelector('main') ?? document.body
    observeReveals(content)

    const mutationObserver = new MutationObserver((records) => {
      records.forEach((record) => {
        const changedElement =
          record.target instanceof HTMLElement
            ? record.target
            : record.target.parentElement
        const changedReveal = changedElement?.closest<HTMLElement>('.motion-reveal')
        if (changedReveal) refreshReveal(changedReveal)

        record.addedNodes.forEach((node) => {
          if (node instanceof HTMLElement) observeReveals(node)
        })
      })
    })
    mutationObserver.observe(content, {
      attributes: true,
      attributeFilter: ['class'],
      childList: true,
      subtree: true,
    })

    return () => {
      mutationObserver.disconnect()
      revealObserver?.disconnect()
    }
  }, [pathname])

  return (
    <div className="flex min-h-[100dvh] flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-white/20 bg-black/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6 lg:px-8">
          <NavLink to="/" className="group flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center text-white transition-transform group-hover:scale-[1.03]" aria-hidden="true">
              <svg width="32" height="32" viewBox="0 0 64 64" fill="none">
                <circle cx="32" cy="32" r="19" stroke="currentColor" strokeWidth="6" />
                <path d="M32 13v38M13 32h38" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
              </svg>
            </div>
            <span className="text-lg font-bold tracking-tight text-white sm:text-xl">
              Oikonomia
            </span>
          </NavLink>

          <nav aria-label="Primary navigation" className="flex shrink-0 items-center gap-0.5 sm:gap-1.5">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors sm:px-3',
                  isActive
                    ? 'mono-active bg-white text-black ring-1 ring-white'
                    : 'text-slate-400 hover:bg-white/10 hover:text-white',
                )
              }
            >
              <LayoutDashboard className="h-4 w-4" />
              <span>Overview</span>
            </NavLink>
            <NavLink
              to="/data"
              className={({ isActive }) =>
                cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors sm:px-3',
                  isActive
                    ? 'mono-active bg-white text-black ring-1 ring-white'
                    : 'text-slate-400 hover:bg-white/10 hover:text-white',
                )
              }
            >
              <Database className="h-4 w-4" />
              <span>Data &amp; Integrations</span>
            </NavLink>
            <NavLink
              to="/method"
              className={({ isActive }) =>
                cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors sm:px-3',
                  isActive
                    ? 'mono-active bg-white text-black ring-1 ring-white'
                    : 'text-slate-400 hover:bg-white/10 hover:text-white',
                )
              }
            >
              <BookOpen className="h-4 w-4" />
              <span>Method</span>
            </NavLink>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-7 sm:px-6 lg:px-8">
        {children}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-600" />
            <span>{SUPPLY_CONFIG.SYNTHETIC_FOOTER}</span>
          </div>
          <span>212 regions · 32 countries · 2018–2024 actuals + 2025 forecast</span>
        </div>
      </footer>
    </div>
  )
}
