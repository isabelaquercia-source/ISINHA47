# Devin Studio

Playground em português criado para a Isabela experimentar possibilidades em vez de ler uma página estática. Aplicação em HTML, CSS e JavaScript modular, sem dependências de instalação ou build.

## Executar

Requer Node.js 20 ou superior. Nesta pasta:

```sh
npm start
```

Abra http://localhost:5173. A porta pode ser alterada com a variável `PORT`.

```sh
npm test
```

## Experiências

- Visão geral com navegação e busca global (Ctrl/Cmd K).
- Laboratório com três templates, nome, mensagem, paleta, tema, visualização celular e exportação de HTML autocontido funcional offline.
- Três missões guiadas, marcadas como concluídas pelo usuário.
- Radar de 17 ferramentas com filtros, busca sem acentos, favoritas e comparação de até três produtos.
- Construtor de prompts com exemplos, critérios selecionáveis, cópia e exportação Markdown.
- Aparência clara/escura e rascunhos/progresso/favoritas no localStorage do navegador, quando disponível.

## Limites e fontes

O playground não chama uma API de IA, não executa agentes e não dispara tarefas ou cobranças. O laboratório usa templates editáveis, não geração por modelo. O radar reproduz as avaliações editoriais do material fornecido em 04/12/2026, sem nova verificação documental; as notas não são benchmarks. Os documentos originais com fontes estão disponíveis no app. Google Fonts é opcional: sem acesso externo, fontes do sistema são usadas.

O Browser Preview depende da sessão acordada. Publicação estável como Devin App requer uma ação de publicação disponível na plataforma e não é realizada pelo servidor local.
