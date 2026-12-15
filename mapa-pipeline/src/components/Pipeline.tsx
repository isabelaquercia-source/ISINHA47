import { useState } from 'react'
import { BERCOS, STAGES, labById, type Stage } from '../data/mapa'
import { ArrowRight, Badge, Card, SectionHead } from './ui'
import { cn } from '../lib/cn'

function statusTone(status: Stage['status']) {
  if (status === 'existe') return 'lime' as const
  if (status === 'parcial') return 'amber' as const
  return 'coral' as const
}

function statusLabel(status: Stage['status']) {
  if (status === 'existe') return 'existe'
  if (status === 'parcial') return 'parcial'
  return 'falta'
}

export function Pipeline() {
  const [activeId, setActiveId] = useState(STAGES[0].id)
  const active = STAGES.find((s) => s.id === activeId) ?? STAGES[0]

  return (
    <section id="pipeline" className="scroll-mt-28">
      <SectionHead
        eyebrow="02 · Pipeline"
        title={
          <>
            Do nascimento ao <em className="text-lime not-italic">resultado</em>
          </>
        }
        lead="Três berços de ilustração, depois as etapas em ordem. Clique numa etapa para ver status e labs."
      />

      <div className="mb-8 grid gap-3 md:grid-cols-3">
        {BERCOS.map((berco) => (
          <Card key={berco.id} className="fade-up" >
            <div className="absolute inset-x-0 top-0 h-1.5" style={{ background: berco.color }} aria-hidden />
            <div className="mb-2 flex items-center gap-2 pt-1">
              <span className="h-3 w-3 rounded-full" style={{ background: berco.color }} />
              <h3 className="font-display text-xl font-bold text-ink">{berco.name}</h3>
            </div>
            <p className="text-sm text-ink/70">{berco.nature}</p>
            <p className="mt-3 border-t border-ink/10 pt-3 text-xs font-medium tracking-wide text-moss uppercase">
              No monorepo
            </p>
            <p className="mt-1 text-sm text-ink/80">{berco.role}</p>
          </Card>
        ))}
      </div>

      <div className="panel-dark mb-4 overflow-x-auto rounded-2xl p-4">
        <div className="flex min-w-max items-stretch gap-2 pb-1">
          {STAGES.map((stage, index) => (
            <div key={stage.id} className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveId(stage.id)}
                className={cn(
                  'w-36 rounded-xl border px-3 py-3 text-left transition',
                  activeId === stage.id
                    ? 'border-lime bg-lime/15 text-paper'
                    : 'border-white/10 bg-white/5 text-mist hover:border-white/25',
                )}
              >
                <span className="mb-2 block font-mono text-[10px] tracking-wider text-lime/80">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="font-display block text-sm font-bold leading-tight">{stage.name}</span>
                <span className="mt-2 inline-block">
                  <Badge tone={statusTone(stage.status)}>{statusLabel(stage.status)}</Badge>
                </span>
              </button>
              {index < STAGES.length - 1 && <ArrowRight className="text-lime/70" />}
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.1fr]">
        <Card dark className="fade-up">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Badge tone={statusTone(active.status)}>{statusLabel(active.status)}</Badge>
            <span className="text-xs tracking-wide text-mist/60 uppercase">etapa ativa</span>
          </div>
          <h3 className="font-display text-3xl font-bold text-paper">{active.name}</h3>
          <p className="mt-3 text-base leading-relaxed text-mist/85">{active.blurb}</p>
          <div className="mt-5">
            <p className="mb-2 text-xs font-semibold tracking-[0.14em] text-lime uppercase">Labs ligados</p>
            <div className="flex flex-wrap gap-2">
              {active.labs.length ? (
                active.labs.map((id) => {
                  const lab = labById(id)
                  return (
                    <Badge key={id} tone="dark">
                      {lab?.name ?? id}
                    </Badge>
                  )
                })
              ) : (
                <p className="text-sm text-coral">Nenhum lab cobre esta etapa ainda — lacuna.</p>
              )}
            </div>
          </div>
        </Card>

        <Card className="fade-up overflow-hidden p-0">
          <svg viewBox="0 0 640 280" className="h-auto w-full" role="img" aria-label="Fluxo do pipeline">
            <defs>
              <linearGradient id="flow" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#5eb7c9" />
                <stop offset="55%" stopColor="#c8f042" />
                <stop offset="100%" stopColor="#f0b429" />
              </linearGradient>
            </defs>
            <rect width="640" height="280" fill="#eef3ee" />
            <path
              className="draw-line"
              d="M40 140 C120 40, 200 240, 300 140 S480 40, 600 140"
              fill="none"
              stroke="url(#flow)"
              strokeWidth="3"
            />
            {[
              { x: 40, y: 140, label: 'Berço' },
              { x: 220, y: 90, label: 'Traço' },
              { x: 360, y: 180, label: 'Corpo' },
              { x: 500, y: 100, label: '2.5D' },
              { x: 600, y: 140, label: 'Export' },
            ].map((node) => (
              <g key={node.label}>
                <circle cx={node.x} cy={node.y} r="10" fill="#121612" />
                <circle cx={node.x} cy={node.y} r="4.5" fill="#c8f042" />
                <text x={node.x} y={node.y + 28} textAnchor="middle" fontSize="12" fontFamily="Syne, sans-serif" fill="#2f4636" fontWeight="700">
                  {node.label}
                </text>
              </g>
            ))}
            <path
              d="M40 140 C120 40, 200 240, 300 140 S480 40, 600 140"
              fill="none"
              stroke="#121612"
              strokeWidth="1"
              strokeOpacity="0.12"
            />
            <text x="24" y="32" fontFamily="Figtree, sans-serif" fontSize="11" fill="#6f8a74">
              Mapa visual · berço → traço → corpo → 2.5D → export
            </text>
          </svg>
        </Card>
      </div>
    </section>
  )
}
