import { STYLES } from '../data/mapa'
import { Badge, Card, ProgressBar, SectionHead } from './ui'

function toneFor(tone: (typeof STYLES)[number]['tone']) {
  if (tone === 'gap') return 'coral' as const
  if (tone === 'npr') return 'lime' as const
  if (tone === 'hybrid') return 'sky' as const
  if (tone === 'game') return 'amber' as const
  return 'mist' as const
}

function barTone(tone: (typeof STYLES)[number]['tone']) {
  if (tone === 'gap') return 'coral' as const
  if (tone === 'hybrid') return 'sky' as const
  if (tone === 'game') return 'amber' as const
  return 'lime' as const
}

export function Styles() {
  return (
    <section id="estilos" className="scroll-mt-28">
      <SectionHead
        eyebrow="03 · Estilos de render"
        title={
          <>
            Até onde cada <em className="text-lime not-italic">linguagem</em> chega
          </>
        }
        lead="Do esquemático fitness ao skinned 3D. A barra mostra o alcance atual — o músculo realista 2.5D ainda é lacuna."
      />

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {STYLES.map((style) => (
          <Card key={style.id} dark={style.tone === 'gap'} className="fade-up">
            <div className="mb-3 flex items-start justify-between gap-2">
              <h3 className={`font-display text-lg font-bold ${style.tone === 'gap' ? 'text-paper' : 'text-ink'}`}>
                {style.name}
              </h3>
              <Badge tone={toneFor(style.tone)}>{style.home}</Badge>
            </div>
            <p className={`mb-4 text-sm ${style.tone === 'gap' ? 'text-mist/80' : 'text-ink/70'}`}>{style.reachLabel}</p>
            <div className="mb-2 flex items-center justify-between text-xs font-semibold tracking-wide uppercase">
              <span className={style.tone === 'gap' ? 'text-mist/60' : 'text-sage'}>Alcance</span>
              <span className={style.tone === 'gap' ? 'text-coral' : 'text-ink'}>{style.reach}%</span>
            </div>
            <ProgressBar value={style.reach} tone={barTone(style.tone)} />
          </Card>
        ))}
      </div>
    </section>
  )
}
