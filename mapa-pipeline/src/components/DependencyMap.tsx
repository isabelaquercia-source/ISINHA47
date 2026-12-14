import { ALLOCATIONS } from '../data/mapa'
import { Badge, Card, SectionHead } from './ui'

const NODES = [
  { id: 'auralis', label: 'Auralis', x: 100, y: 110, fill: '#c8f042' },
  { id: 'npr', label: 'NPR Ateliê', x: 300, y: 70, fill: '#5eb7c9' },
  { id: 'prancha', label: 'Prancha', x: 300, y: 210, fill: '#f0b429' },
  { id: 'body', label: 'Body Lab', x: 480, y: 210, fill: '#e85d4c' },
  { id: 'future', label: 'Body Rig Lab', x: 480, y: 70, fill: '#9bc21a' },
  { id: 'sat', label: 'UI / Câmera', x: 100, y: 220, fill: '#6f8a74' },
]

export function DependencyMap() {
  return (
    <section id="mapa" className="scroll-mt-28">
      <SectionHead
        eyebrow="04 · Dependências & papéis"
        title={
          <>
            Mapa de <em className="text-lime not-italic">conexões</em>
          </>
        }
        lead="Hoje só NPR depende do Three.js do Auralis. A proposta une Prancha + Body + NPR no futuro Body Rig Lab."
      />

      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.9fr]">
        <Card className="overflow-hidden bg-ink p-0 fade-up">
          <svg viewBox="0 0 580 300" className="block h-auto w-full" role="img" aria-label="Grafo de dependências entre labs">
            <rect width="580" height="300" fill="#121612" />
            <text x="20" y="28" fill="#c8f042" fontFamily="Syne, sans-serif" fontSize="13" fontWeight="700">
              Grafo · setas sólidas = uso real · tracejado = proposta
            </text>

            <defs>
              <marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
                <path d="M0,0 L7,3 L0,6 Z" fill="#c8f042" />
              </marker>
              <marker id="arrowAmber" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
                <path d="M0,0 L7,3 L0,6 Z" fill="#f0b429" />
              </marker>
              <marker id="arrowGreen" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
                <path d="M0,0 L7,3 L0,6 Z" fill="#9bc21a" />
              </marker>
              <marker id="arrowSky" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
                <path d="M0,0 L7,3 L0,6 Z" fill="#5eb7c9" />
              </marker>
            </defs>

            <path d="M154 110 L246 78" stroke="#c8f042" strokeWidth="2.5" markerEnd="url(#arrow)" />
            <path d="M354 210 L426 210" stroke="#f0b429" strokeWidth="2" strokeDasharray="6 6" className="draw-line" markerEnd="url(#arrowAmber)" />
            <path d="M480 188 L480 92" stroke="#9bc21a" strokeWidth="2" strokeDasharray="6 6" className="draw-line" markerEnd="url(#arrowGreen)" />
            <path d="M354 78 L426 70" stroke="#5eb7c9" strokeWidth="2" strokeDasharray="6 6" className="draw-line" markerEnd="url(#arrowSky)" />

            <text x="170" y="84" fill="#c8f042" fontSize="10" fontFamily="Figtree, sans-serif">
              Three.js vendor
            </text>
            <text x="360" y="198" fill="#f0b429" fontSize="10" fontFamily="Figtree, sans-serif">
              paths → patches
            </text>
            <text x="490" y="145" fill="#9bc21a" fontSize="10" fontFamily="Figtree, sans-serif">
              núcleo
            </text>

            {NODES.map((node) => (
              <g key={node.id}>
                <rect x={node.x - 54} y={node.y - 22} width="108" height="44" rx="12" fill="#1c241e" stroke={node.fill} strokeWidth="2" />
                <circle cx={node.x - 38} cy={node.y} r="5" fill={node.fill} />
                <text x={node.x - 28} y={node.y + 4} fill="#d7e2d8" fontSize="11" fontFamily="Syne, sans-serif" fontWeight="700">
                  {node.label}
                </text>
              </g>
            ))}
          </svg>
        </Card>

        <div className="space-y-3">
          {ALLOCATIONS.map((item) => (
            <Card key={item.role} dark className="fade-up py-3">
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <Badge tone={item.lab.includes('novo') ? 'lime' : 'dark'}>{item.role}</Badge>
                <span className="text-sm font-semibold text-paper">{item.lab}</span>
              </div>
              <p className="text-sm text-mist/75">{item.duty}</p>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
