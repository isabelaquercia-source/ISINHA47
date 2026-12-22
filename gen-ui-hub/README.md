# Órbita — hub pessoal de Gen UI

Web app em português para organizar ideias, atividades, estudos e repertório de interfaces. HTML, CSS e JavaScript sem dependências de instalação ou build. Fontes Google são opcionais: há fontes de sistema como fallback.

## Executar / publicar

```sh
cd gen-ui-hub
node server.js
```

Abra http://localhost:5173. O servidor escuta em `0.0.0.0` e usa `PORT` quando fornecida pela hospedagem. Publique a pasta como site estático ou execute `node server.js` como processo do app. Não precisa de secrets, banco ou instalação de pacotes. A pasta também pode ser servida por `python -m http.server 5173 --directory gen-ui-hub` a partir da raiz do repositório.

## Espaços

- **Visão geral:** atividades editáveis com desfazer da última exclusão durante a sessão, nota rápida, indicadores calculados dos dados e timer de foco.
- **Canvas:** criar, editar, excluir, organizar e arrastar cards; alças movíveis também com Tab + setas, Shift para passos maiores. Zoom e posições persistentes.
- **Mapa:** taxonomia de dez famílias de interfaces, relações entre formatos e camadas transversais. Selecione um nó para contexto, exemplos e pedido copiável.
- **Biblioteca:** busca, categorias, favoritos e pedido pronto em cada card. Referências conceituais para React, Tailwind, CSS, Gen UI, design system, MVP e mais.
- **Prompts & palavras:** criação, edição, exclusão, categorias, tags e cópia.
- **Estudos:** caderno com salvamento automático, quatro lições visíveis também no celular e envio das anotações ao canvas. Cadernos vazios ou acima de 20.000 caracteres não são transferidos: o app avisa e mantém o original completo.
- **Desconstruir:** sugestões locais e explicáveis por palavras-chave (incluindo negações simples, não compreensão completa de linguagem), histórico e pedido para recriar. **Não usa IA, não acessa URLs e não identifica stacks por imagem.**
- **Agentes & skills:** modelos de instruções copiáveis e explicação dos termos. **Não executa agentes nem instala plugins.**

## Dados e privacidade

Dados em `localStorage`, separados por origem e navegador. Sem conta ou backend. Alterações sincronizam entre abas da mesma origem no mesmo navegador, não entre dispositivos. Os primeiros conteúdos são exemplos editáveis, não dados pessoais coletados. Exporte JSON no menu para preservar e mover seu universo; importar valida o formato e exige confirmação antes de substituir. Mudança de domínio não transfere dados: exporte antes. Em navegação privada ou quando o armazenamento estiver indisponível, mantenha um backup. O timer usa o horário real durante a sessão, mas não continua após fechar/recarregar a página. Lembretes são atividades manuais, sem notificações de sistema.

## Verificação

```sh
node --test core.test.js
node --check app.js
```

Sem hooks de projeto. A interface usa HTML semântico, formulários rotulados, foco visível, diálogo nativo e movimento reduzido conforme preferência do sistema.
