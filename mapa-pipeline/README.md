# Mapa Pipeline

Interface interativa do levantamento de ilustração do monorepo ISINHA47:
inventário dos laboratórios, pipeline com etapas e setas, estilos de render,
grafo de dependências, lacunas e skills (incluindo a corretora).

## Rodar

```bash
cd mapa-pipeline
npm install
npm run dev
```

Abra http://127.0.0.1:5174.

Build de produção:

```bash
npm run build
npm run preview
```

Stack: React + TypeScript + Vite + Tailwind CSS v4 + Lucide-ready (clsx).
Sem backend. Conteúdo embutido a partir de `docs/mapa-do-projeto.md` do projeto.
