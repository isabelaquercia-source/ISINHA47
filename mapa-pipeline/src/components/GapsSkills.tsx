import { GAPS, SKILLS } from '../data/mapa'
import { Badge, Card, SectionHead } from './ui'
import { cn } from '../lib/cn'

export function GapsSkills() {
  return (
    <section id="lacunas" className="scroll-mt-28">
      <SectionHead
        eyebrow="05 · Lacunas & skills"
        title={
          <>
            O miolo que ainda <em className="text-lime not-italic">falta</em>
          </>
        }
        lead="Tijolos ausentes para o boneco articulado 2.5D com músculos — e as skills por etapa, com a corretora como gate."
      />

      <div className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {GAPS.map((gap, index) => (
          <Card key={gap} dark className="fade-up">
            <div className="mb-2 flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-coral/20 font-mono text-xs font-bold text-coral">
                {index + 1}
              </span>
              <Badge tone="coral">lacuna</Badge>
            </div>
            <p className="font-display text-base font-semibold leading-snug text-paper">{gap}</p>
          </Card>
        ))}
      </div>

      <div className="panel rounded-2xl p-5 md:p-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-moss uppercase">Skills do ofício</p>
            <h3 className="font-display text-2xl font-bold text-ink">Da captura à corretora</h3>
          </div>
          <Badge tone="lime">skill-corretora = gate</Badge>
        </div>

        <ol className="relative space-y-0">
          <div className="absolute top-2 bottom-2 left-[15px] w-px bg-ink/15 md:left-[19px]" aria-hidden />
          {SKILLS.map((skill, index) => (
            <li key={skill.id} className="relative flex gap-4 pb-5 last:pb-0">
              <span
                className={cn(
                  'relative z-10 mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold',
                  skill.corrector
                    ? 'border-ink bg-lime text-ink shadow-[0_0_0_4px_rgba(200,240,66,0.25)]'
                    : 'border-moss/40 bg-paper text-moss',
                )}
              >
                {index + 1}
              </span>
              <Card
                className={cn(
                  'flex-1 fade-up',
                  skill.corrector && 'bg-lime/25 ring-2 ring-ink',
                )}
              >
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <p className="text-xs font-semibold tracking-wide text-sage uppercase">{skill.stage}</p>
                  {skill.corrector && <Badge tone="ink">corretora</Badge>}
                </div>
                <p className="font-mono text-sm font-semibold text-ink">{skill.name}</p>
                <p className="mt-1 text-sm text-ink/75">{skill.blurb}</p>
              </Card>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
