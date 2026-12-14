import type { ReactNode } from 'react'
import { cn } from '../lib/cn'

export function Badge({
  children,
  tone = 'ink',
  className,
}: {
  children: ReactNode
  tone?: 'ink' | 'lime' | 'amber' | 'coral' | 'sky' | 'mist' | 'dark'
  className?: string
}) {
  const tones = {
    ink: 'bg-ink text-lime',
    lime: 'bg-lime text-ink',
    amber: 'bg-amber/20 text-ink border border-amber/40',
    coral: 'bg-coral/15 text-coral border border-coral/30',
    sky: 'bg-sky/15 text-ink border border-sky/35',
    mist: 'bg-mist/80 text-ink',
    dark: 'bg-ink-soft text-mist border border-white/10',
  }
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold tracking-wide uppercase',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

export function Card({
  children,
  className,
  dark,
  onClick,
  active,
}: {
  children: ReactNode
  className?: string
  dark?: boolean
  onClick?: () => void
  active?: boolean
}) {
  const interactive = Boolean(onClick)
  return (
    <div
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        interactive
          ? (event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                onClick?.()
              }
            }
          : undefined
      }
      className={cn(
        'relative overflow-hidden rounded-2xl p-4 transition duration-200',
        dark ? 'panel-dark' : 'panel',
        interactive && 'cursor-pointer hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime',
        active && (dark ? 'ring-2 ring-lime' : 'ring-2 ring-ink'),
        className,
      )}
    >
      {children}
    </div>
  )
}

export function SectionHead({
  eyebrow,
  title,
  lead,
}: {
  eyebrow: string
  title: ReactNode
  lead: string
}) {
  return (
    <header className="mb-8 max-w-2xl">
      <p className="mb-2 text-xs font-semibold tracking-[0.18em] text-lime uppercase">{eyebrow}</p>
      <h2 className="font-display text-3xl leading-none font-bold text-paper md:text-4xl">{title}</h2>
      <p className="mt-3 text-base leading-relaxed text-mist/85">{lead}</p>
    </header>
  )
}

export function ProgressBar({ value, tone = 'lime' }: { value: number; tone?: 'lime' | 'coral' | 'sky' | 'amber' }) {
  const colors = {
    lime: 'bg-lime',
    coral: 'bg-coral',
    sky: 'bg-sky',
    amber: 'bg-amber',
  }
  return (
    <div className="h-2 overflow-hidden rounded-full bg-ink/10">
      <div
        className={cn('h-full rounded-full transition-all duration-500', colors[tone])}
        style={{ width: `${Math.max(4, Math.min(100, value))}%` }}
      />
    </div>
  )
}

export function ArrowRight({ className }: { className?: string }) {
  return (
    <svg className={cn('h-5 w-5 shrink-0 text-lime', className)} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M4 12h14M13 5l7 7-7 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
