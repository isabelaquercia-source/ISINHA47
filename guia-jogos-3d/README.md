# Playbook — Jogos web & Google AI

Guia visual em português baseado no texto fornecido por Isabela. Sem dependências de instalação, APIs externas ou etapa de build.

## Executar

Requer Node.js 18+ (recomendado: LTS atual).

```sh
cd guia-jogos-3d
npm start
```

Abra `http://localhost:3040`. Para escolher outra porta: `PORT=3041 npm start`.
O servidor estático de produção usa apenas módulos nativos do Node e serve uma lista explícita de arquivos públicos.

```sh
npm test
```

Verificação opcional no Chrome já em execução com CDP (Node.js 22+ para o WebSocket nativo): `npm run test:browser`. O teste usa um contexto isolado e verifica navegação, filtros, comparação, cópia real para clipboard, passos, persistência e overflow em quatro larguras. Configure `APP_URL` e `CDP_URL` se necessário; por padrão usa as portas 3040 e 29229.

## Conteúdo e interações

- Nove capítulos com links diretos `#1` a `#9` e texto original integral.
- Tabelas com busca sem acentos, ordenação e comparação de até três itens: ambientes, oito estilos 2.5D, sete engines, sete pilares e recursos do Build Mode.
- Pipeline de seis etapas e meta-stack de cinco fases, com navegação passo a passo.
- Seis grupos de prompts com cópia literal; o último alterna entre Shadow Realm e Elemental Pets.
- Busca global (`Ctrl/Cmd K`), tema claro/escuro e progresso de leitura local.
- Painel didático de calibração com exportação JSON. Os dioramas SVG são estudos esquemáticos, não renderizações das engines ou exemplos de suas capacidades reais.
- Layout responsivo, diálogos nativos, navegação por teclado e respeito a movimento reduzido.
- Manifest e ícones PNG para adicionar à tela inicial. Não registra service worker e não promete cache offline.

## Origem editorial

`guia-original.txt` mantém o material recebido; `data.json` contém os capítulos, tabelas e prompts derivados dele. Nomes, versões, recursos, preços e números de performance são afirmações do guia com referência em dezembro de 2026, não resultados de pesquisa independente. A interface distingue os resumos do texto original.

Não há banco de dados, telemetria ou chamadas para serviços de IA. Tema e progresso ficam no `localStorage` do navegador, e prompts são copiados somente após ação explícita.

## Direção visual

Estilo showroom, usando o verde/grafite do `npr-atelier/style.css` e padrões de navegação de `devin-studio/styles.css` deste repositório. CSS e SVG locais; nenhuma fonte, imagem ou biblioteca carregada de CDN.
