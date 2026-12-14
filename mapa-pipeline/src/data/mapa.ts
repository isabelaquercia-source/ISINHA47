export type Tech = 'SVG' | 'Canvas' | 'WebGL' | 'HTML/CSS' | 'Markdown'
export type Maturity = 'protótipo' | 'playground' | 'avançado' | 'quase-produto' | 'ausente' | 'docs'
export type Relevance = 'alta' | 'baixa' | 'nula' | '—'

export type Lab = {
  id: string
  name: string
  blurb: string
  maturity: Maturity
  tech: Tech[]
  relevance: Relevance
  role: string
}

export type Stage = {
  id: string
  name: string
  blurb: string
  status: 'existe' | 'parcial' | 'falta'
  labs: string[]
}

export type StyleKind = {
  id: string
  name: string
  home: string
  reach: number
  reachLabel: string
  tone: 'simple' | 'npr' | 'hybrid' | 'game' | 'gap'
}

export type Skill = {
  id: string
  stage: string
  name: string
  blurb: string
  corrector?: boolean
}

export const SECTIONS = [
  { id: 'inventario', label: 'Inventário' },
  { id: 'pipeline', label: 'Pipeline' },
  { id: 'estilos', label: 'Estilos' },
  { id: 'mapa', label: 'Mapa & papéis' },
  { id: 'lacunas', label: 'Lacunas & skills' },
] as const

export const LABS: Lab[] = [
  {
    id: 'prancha',
    name: 'Prancha de pontos',
    blurb: 'Editor imagem → pontos → paths exportáveis.',
    maturity: 'playground',
    tech: ['SVG', 'Canvas'],
    relevance: 'alta',
    role: 'Traço / captura',
  },
  {
    id: 'body',
    name: 'Body Lab',
    blurb: 'Dez UIs de treino e anatomia com figuras de corpo.',
    maturity: 'protótipo',
    tech: ['SVG', 'HTML/CSS'],
    relevance: 'alta',
    role: 'Corpo / anatomia UI',
  },
  {
    id: 'npr',
    name: 'NPR Ateliê',
    blurb: 'Catálogo de acabamentos 3D/2D/2.5D e paladino animado.',
    maturity: 'avançado',
    tech: ['WebGL', 'SVG', 'Canvas'],
    relevance: 'alta',
    role: 'Acabamento + 2.5D',
  },
  {
    id: 'auralis',
    name: 'Auralis',
    blurb: 'Jogo 3D em terceira pessoa: classes, mundo e combate.',
    maturity: 'quase-produto',
    tech: ['WebGL', 'Canvas', 'HTML/CSS'],
    relevance: 'alta',
    role: 'Runtime / rig 3D',
  },
  {
    id: 'camera',
    name: 'Câmera Distante',
    blurb: 'Seis skins mobile para treinar música.',
    maturity: 'playground',
    tech: ['Canvas', 'HTML/CSS'],
    relevance: 'nula',
    role: 'UX satélite',
  },
  {
    id: 'ui',
    name: 'Queen UI Lab',
    blurb: 'Hub de UX: estudo, jogo, foco e veredito.',
    maturity: 'protótipo',
    tech: ['HTML/CSS', 'SVG'],
    relevance: 'baixa',
    role: 'UX satélite',
  },
  {
    id: 'devin',
    name: 'Devin Studio',
    blurb: 'Templates, missões, radar de ferramentas e prompts.',
    maturity: 'playground',
    tech: ['HTML/CSS', 'SVG'],
    relevance: 'baixa',
    role: 'Orquestração / prompts',
  },
  {
    id: 'readme',
    name: 'README',
    blurb: 'Índice de como servir cada laboratório.',
    maturity: 'docs',
    tech: ['Markdown'],
    relevance: '—',
    role: 'Documentação',
  },
  {
    id: 'artifacts',
    name: 'artifacts',
    blurb: 'Pasta ausente no repositório (vazia só no store).',
    maturity: 'ausente',
    tech: [],
    relevance: '—',
    role: '—',
  },
]

export const BERCOS = [
  {
    id: 'svg',
    name: 'SVG',
    nature: 'Vetor editável, hierarquia de nós, escala sem perda.',
    role: 'Corpos fitness, traços da Prancha, heróis NPR.',
    color: '#5eb7c9',
  },
  {
    id: 'canvas',
    name: 'Canvas 2D',
    nature: 'Raster imediato, imperativo — prévia e texturas.',
    role: 'Prévia da Prancha, highway musical, painted NPR.',
    color: '#f0b429',
  },
  {
    id: 'webgl',
    name: 'WebGL',
    nature: 'Malha + luz + GPU; anima ossos e shaders.',
    role: 'Auralis e NPR (estudos, 2.5D, paladino skinned).',
    color: '#c8f042',
  },
]

export const STAGES: Stage[] = [
  { id: 'ref', name: 'Referência', blurb: 'Imagem ou pose-guia atrás do trabalho.', status: 'existe', labs: ['prancha', 'body'] },
  { id: 'regua', name: 'Régua', blurb: 'Grade e medidas para alinhar o traço.', status: 'parcial', labs: ['prancha'] },
  { id: 'pontos', name: 'Pontos', blurb: 'Vértices marcados e arrastáveis.', status: 'existe', labs: ['prancha'] },
  { id: 'paths', name: 'Paths', blurb: 'Ligação em retas ou curvas.', status: 'existe', labs: ['prancha'] },
  { id: 'patches', name: 'Patches', blurb: 'Regiões do corpo com hierarquia.', status: 'falta', labs: [] },
  { id: 'camadas', name: 'Camadas', blurb: 'Referência / traços / pontos (e pele / músculo).', status: 'parcial', labs: ['prancha'] },
  { id: 'anatomia', name: 'Anatomia', blurb: 'Labels de grupos musculares.', status: 'parcial', labs: ['body'] },
  { id: 'acabamento', name: 'Acabamento', blurb: 'Silhueta, NPR, PBR estilizado.', status: 'existe', labs: ['npr', 'body'] },
  { id: 'sprite', name: 'Sprite / 2.5D', blurb: 'Raster no diorama 3D.', status: 'existe', labs: ['npr'] },
  { id: 'rig', name: 'Rigging', blurb: 'Articulações 2D/3D — hoje só 3D.', status: 'parcial', labs: ['npr', 'auralis'] },
  { id: 'anim', name: 'Animação', blurb: 'Clips, mixer ou ciclo de caminhada.', status: 'existe', labs: ['npr', 'auralis'] },
  { id: 'export', name: 'Exportação', blurb: 'SVG, Canvas, JSON, HTML, save.', status: 'existe', labs: ['prancha', 'npr', 'auralis'] },
  { id: 'opt', name: 'Otimização', blurb: 'Culling, gzip, fallbacks, um contexto WebGL.', status: 'existe', labs: ['npr'] },
]

export const STYLES: StyleKind[] = [
  { id: 'silhueta', name: 'Simples / silhueta', home: 'Body Lab', reach: 25, reachLabel: 'Forma cheia, sem articulação', tone: 'simple' },
  { id: 'blueprint', name: 'Traço / blueprint', home: 'Body Lab', reach: 30, reachLabel: 'Contorno estático', tone: 'simple' },
  { id: 'anatomia', name: 'Anatomia de app', home: 'Body Lab', reach: 35, reachLabel: 'Labels clicáveis, sem volume', tone: 'simple' },
  { id: 'vetor', name: 'Vetor livre', home: 'Prancha', reach: 40, reachLabel: 'Path genérico, sem semântica', tone: 'simple' },
  { id: '2d', name: 'Estilos 2D de personagem', home: 'NPR', reach: 55, reachLabel: 'Chibi → nanquim, pose fixa', tone: 'npr' },
  { id: 'npr3d', name: 'NPR sobre 3D', home: 'NPR', reach: 70, reachLabel: '11 estudos de acabamento', tone: 'npr' },
  { id: '25d', name: '2.5D ilustrado', home: 'NPR', reach: 65, reachLabel: 'Billboard HD rígido', tone: 'hybrid' },
  { id: 'hd2d', name: 'HD-2D pixel', home: 'NPR', reach: 60, reachLabel: 'Sprite low-res no diorama', tone: 'hybrid' },
  { id: 'lowpoly', name: 'Low-poly jogável', home: 'Auralis', reach: 50, reachLabel: 'Peão + rig leve', tone: 'game' },
  { id: 'skinned', name: 'Skinned 3D', home: 'NPR', reach: 80, reachLabel: '25 juntas, 70 clips — sem músculo', tone: 'game' },
  { id: 'muscular', name: 'Realista muscular 2.5D', home: '—', reach: 5, reachLabel: 'Lacuna — ainda não existe', tone: 'gap' },
]

export const ALLOCATIONS = [
  { role: 'Traço / captura', lab: 'Prancha de pontos', duty: 'Nascimento SVG/Canvas; régua, pontos, paths, camadas' },
  { role: 'Corpo / anatomia UI', lab: 'Body Lab', duty: 'Semântica muscular e poses fitness' },
  { role: 'Acabamento + 2.5D', lab: 'NPR Ateliê', duty: 'Estilos, billboard, preview no diorama' },
  { role: 'Runtime / rig 3D', lab: 'Auralis', duty: 'Personagem em cena e animação jogável' },
  { role: 'Orquestração', lab: 'Devin Studio', duty: 'Receitas e comparação de ferramentas' },
  { role: 'UX satélite', lab: 'UI Lab + Câmera Distante', duty: 'Fora do pipeline do boneco' },
  { role: 'Núcleo futuro', lab: 'Body Rig Lab (novo)', duty: 'Patches + ossos 2D + músculos + export' },
]

export const GAPS = [
  'Patches musculares com parenting',
  'Esqueleto 2D (FK/IK) ligando patches',
  'Deformação de volume sob a pele',
  'Pipeline unificado Prancha → Body → NPR',
  'Export de personagem (SVG hierárquico / spritesheet / GLTF)',
  'Estética “não-cara-de-SVG” no corpo fitness',
]

export const SKILLS: Skill[] = [
  { id: 's1', stage: 'Referência + régua', name: 'skill-referencia-proporcao', blurb: 'Importar guia e calibrar medidas do corpo.' },
  { id: 's2', stage: 'Pontos + paths', name: 'skill-prancha-paths', blurb: 'Converter imagem em geometria exportável.' },
  { id: 's3', stage: 'Patches + camadas', name: 'skill-patches-corpo', blurb: 'Separar pele, músculo e roupa com hierarquia.' },
  { id: 's4', stage: 'Anatomia', name: 'skill-mapa-muscular', blurb: 'Nomear e validar grupos musculares nas patches.' },
  { id: 's5', stage: 'Acabamento 2.5D', name: 'skill-render-25d', blurb: 'Rasterizar e colocar no diorama sem cara de SVG.' },
  { id: 's6', stage: 'Rigging', name: 'skill-rig-2d3d', blurb: 'Ossos, weights e compatibilidade com game rig.' },
  { id: 's7', stage: 'Animação', name: 'skill-clips-poses', blurb: 'Ciclos, poses de treino e clips de gameplay.' },
  { id: 's8', stage: 'Export', name: 'skill-export-personagem', blurb: 'Pacote único SVG/JSON/GLB leve para web.' },
  {
    id: 's9',
    stage: 'Correção (gate)',
    name: 'skill-corretora',
    blurb: 'Revisa proporção, weights e coerência visual em cada marco.',
    corrector: true,
  },
]

export const MATURITY_LABEL: Record<Maturity, string> = {
  protótipo: 'Protótipo',
  playground: 'Playground',
  avançado: 'Avançado',
  'quase-produto': 'Quase produto',
  ausente: 'Ausente',
  docs: 'Docs',
}

export function labById(id: string) {
  return LABS.find((lab) => lab.id === id)
}
