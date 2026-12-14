import { useEffect, useState } from 'react'
import { Boxes, GitBranch, Layers3, Sparkles, Waypoints } from 'lucide-react'
import { DependencyMap } from './components/DependencyMap'
import { GapsSkills } from './components/GapsSkills'
import { Inventory } from './components/Inventory'
import { Pipeline } from './components/Pipeline'
import { Styles } from './components/Styles'
import { SECTIONS } from './data/mapa'
import { cn } from './lib/cn'

const SECTION_ICONS = {
  inventario: Boxes,
  pipeline: Waypoints,
  estilos: Layers3,
  mapa: GitBranch,
  lacunas: Sparkles,
} as const

export default function App() {
  const [section, setSection] = useState<string>('inventario')

  useEffect(() => {
    const nodes = SECTIONS.map((item) => document.getElementById(item.id)).filter(Boolean) as HTMLElement[]
    if (!nodes.length) return

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
        if (visible?.target?.id) setSection(visible.target.id)
      },
      { rootMargin: '-20% 0px -60% 0px', threshold: [0, 0.08, 0.2, 0.4] },
    )

    nodes.forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [])

  return (
    <div className="relative min-h-screen text-paper">
      <div className="grain fixed inset-0 z-0" aria-hidden />

      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0f1410]/88 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-6">
          <a href="#topo" className="group flex items-center gap-2 no-underline">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-lime font-display text-sm font-extrabold text-ink">
              m.
            </span>
            <span className="leading-none">
              <span className="font-display block text-lg font-bold tracking-tight text-paper group-hover:text-lime">
                Mapa Pipeline
              </span>
              <span className="text-[11px] tracking-[0.14em] text-mist/60 uppercase">ISINHA47 · ilustração</span>
            </span>
          </a>

          <nav className="flex max-w-full gap-1 overflow-x-auto pb-1" aria-label="Seções">
            {SECTIONS.map((item) => {
              const Icon = SECTION_ICONS[item.id]
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium no-underline transition',
                    section === item.id ? 'bg-lime text-ink' : 'text-mist/80 hover:bg-white/10 hover:text-paper',
                  )}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden />
                  {item.label}
                </a>
              )
            })}
          </nav>
        </div>
      </header>

      <main id="topo" className="relative z-10 mx-auto max-w-6xl px-4 pb-24 md:px-6">
        <section className="grid gap-8 py-10 md:grid-cols-[1.15fr_0.85fr] md:items-end md:py-14">
          <div className="fade-up">
            <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-lime/30 bg-lime/10 px-3 py-1 text-xs font-semibold tracking-[0.16em] text-lime uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-lime pulse-dot" />
              Roadmap vivo
            </p>
            <h1 className="font-display text-4xl leading-[0.95] font-extrabold tracking-tight text-paper sm:text-5xl md:text-6xl">
              Mapa Pipeline
              <span className="mt-2 block text-lime">do traço ao boneco.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-mist/85 md:text-lg">
              Interface do levantamento ISINHA47: inventário dos labs, pipeline com setas, estilos de render, grafo de
              dependências e skills — inclusive a corretora.
            </p>
          </div>

          <div className="panel-dark fade-up grid grid-cols-2 gap-3 rounded-2xl p-4 sm:grid-cols-4 md:grid-cols-2">
            {[
              { k: '9', v: 'itens no inventário' },
              { k: '13', v: 'etapas' },
              { k: '11', v: 'estilos' },
              { k: '9', v: 'skills' },
            ].map((stat) => (
              <div key={stat.v} className="rounded-xl bg-white/5 px-3 py-3">
                <p className="font-display text-3xl font-extrabold text-lime">{stat.k}</p>
                <p className="text-xs tracking-wide text-mist/65 uppercase">{stat.v}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="space-y-24">
          <Inventory />
          <Pipeline />
          <Styles />
          <DependencyMap />
          <GapsSkills />
        </div>

        <footer className="mt-20 border-t border-white/10 pt-8 text-sm text-mist/60">
          <p>
            Síntese: captura vetorial + UI anatômica + NPR/2.5D + rig 3D já existem. Falta o miolo — patches musculares
            articulados e o fio Prancha → Body → NPR/Auralis.
          </p>
          <p className="mt-2">Fonte: levantamento do repositório · sem PRs no doc original · esta UI é o mapa vivo.</p>
        </footer>
      </main>
    </div>
  )
}
