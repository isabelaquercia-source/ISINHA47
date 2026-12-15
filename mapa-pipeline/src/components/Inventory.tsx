import { useEffect, useMemo, useState } from 'react'
import { LABS, MATURITY_LABEL, type Maturity, type Relevance, type Tech } from '../data/mapa'
import { Badge, Card, SectionHead } from './ui'
import { cn } from '../lib/cn'

const TECH_FILTERS: Array<Tech | 'Todas'> = ['Todas', 'SVG', 'Canvas', 'WebGL', 'HTML/CSS', 'Markdown']
const REL_FILTERS: Array<Relevance | 'Todas'> = ['Todas', 'alta', 'baixa', 'nula', '—']

function maturityTone(m: Maturity) {
  if (m === 'quase-produto' || m === 'avançado') return 'lime' as const
  if (m === 'ausente') return 'coral' as const
  if (m === 'docs') return 'mist' as const
  if (m === 'protótipo') return 'amber' as const
  return 'sky' as const
}

function relevanceTone(r: Relevance) {
  if (r === 'alta') return 'lime' as const
  if (r === 'baixa') return 'amber' as const
  if (r === 'nula') return 'coral' as const
  return 'mist' as const
}

export function Inventory() {
  const [tech, setTech] = useState<(typeof TECH_FILTERS)[number]>('Todas')
  const [rel, setRel] = useState<(typeof REL_FILTERS)[number]>('Todas')
  const [selected, setSelected] = useState(LABS[0].id)

  const filtered = useMemo(
    () =>
      LABS.filter((lab) => {
        const okTech = tech === 'Todas' || lab.tech.includes(tech as Tech)
        const okRel = rel === 'Todas' || lab.relevance === rel
        return okTech && okRel
      }),
    [tech, rel],
  )

  const active = filtered.find((lab) => lab.id === selected) ?? filtered[0]

  useEffect(() => {
    if (filtered.length && !filtered.some((lab) => lab.id === selected)) {
      setSelected(filtered[0].id)
    }
  }, [filtered, selected])

  return (
    <section id="inventario" className="scroll-mt-28">
      <SectionHead
        eyebrow="01 · Inventário"
        title={
          <>
            Laboratórios do <em className="text-lime not-italic">monorepo</em>
          </>
        }
        lead="Filtre por tecnologia e relevância para o boneco articulado 2.5D. Clique num card para detalhar."
      />

      <div className="mb-5 flex flex-wrap gap-2">
        {TECH_FILTERS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTech(item)}
            className={cn(
              'rounded-full px-3 py-1.5 text-sm font-medium transition',
              tech === item ? 'bg-lime text-ink' : 'bg-white/10 text-mist hover:bg-white/15',
            )}
          >
            {item}
          </button>
        ))}
      </div>
      <div className="mb-6 flex flex-wrap gap-2">
        {REL_FILTERS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setRel(item)}
            className={cn(
              'rounded-full border px-3 py-1 text-xs font-semibold tracking-wide uppercase transition',
              rel === item ? 'border-lime bg-lime/20 text-lime' : 'border-white/15 text-mist/80 hover:border-white/30',
            )}
          >
            relev. {item}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_0.9fr]">
        <div className="grid gap-3 sm:grid-cols-2">
          {filtered.map((lab, index) => (
            <Card
              key={lab.id}
              dark
              active={selected === lab.id}
              onClick={() => setSelected(lab.id)}
              className="fade-up"
            >
              <div className="mb-3 flex items-start justify-between gap-2">
                <span className="font-display text-lg font-bold text-paper">{lab.name}</span>
                <Badge tone={maturityTone(lab.maturity)}>{MATURITY_LABEL[lab.maturity]}</Badge>
              </div>
              <p className="mb-4 text-sm leading-relaxed text-mist/80">{lab.blurb}</p>
              <div className="flex flex-wrap gap-1.5">
                {lab.tech.length ? (
                  lab.tech.map((t) => (
                    <Badge key={t} tone="dark">
                      {t}
                    </Badge>
                  ))
                ) : (
                  <Badge tone="coral">sem tech</Badge>
                )}
              </div>
              <div className="pointer-events-none absolute -right-2 -bottom-3 font-display text-6xl font-extrabold text-white/5">
                {String(index + 1).padStart(2, '0')}
              </div>
            </Card>
          ))}
          {!filtered.length && (
            <p className="col-span-full rounded-2xl border border-dashed border-white/20 p-6 text-mist/70">
              Nenhum laboratório com esses filtros.
            </p>
          )}
        </div>

        {active && (
          <aside className="panel sticky top-28 h-fit rounded-2xl p-5 fade-up">
            <p className="text-xs font-semibold tracking-[0.16em] text-moss uppercase">Detalhe</p>
            <h3 className="font-display mt-1 text-2xl font-bold text-ink">{active.name}</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink/75">{active.blurb}</p>
            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3 border-b border-ink/10 pb-2">
                <dt className="text-sage">Maturidade</dt>
                <dd>
                  <Badge tone={maturityTone(active.maturity)}>{MATURITY_LABEL[active.maturity]}</Badge>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 border-b border-ink/10 pb-2">
                <dt className="text-sage">Relevância boneco</dt>
                <dd>
                  <Badge tone={relevanceTone(active.relevance)}>{active.relevance}</Badge>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 border-b border-ink/10 pb-2">
                <dt className="text-sage">Papel proposto</dt>
                <dd className="font-semibold text-ink">{active.role}</dd>
              </div>
              <div>
                <dt className="mb-2 text-sage">Stack de render</dt>
                <dd className="flex flex-wrap gap-1.5">
                  {active.tech.length ? (
                    active.tech.map((t) => (
                      <Badge key={t} tone="sky">
                        {t}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-ink/50">—</span>
                  )}
                </dd>
              </div>
            </dl>
          </aside>
        )}
      </div>
    </section>
  )
}
