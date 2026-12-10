# Comparação de ferramentas de IA para programar

**Pesquisa documental: 4 de dezembro de 2026.** Para trabalhar em um repositório, compare **Codex, Claude Code e VS Code + Copilot**; para delegar uma tarefa até a proposta de PR, experimente **Devin Cloud**; para criar um app sem começar pelo código, compare **Base44, Bolt.new e Google AI Studio**. ChatGPT, Claude, Gemini, Grok e Qwen, quando usados como chats, servem melhor para aprender, esboçar e revisar do que para assumir a manutenção de um projeto.

**Como ler:** as informações de produto e preço vêm das fontes oficiais indicadas. A coluna “Melhor para”, as notas e as recomendações são **avaliações**, não medições. Não gerei nem executei a mesma tarefa nas 17 ferramentas, portanto as notas não são resultados de testes nem comprovam superioridade de um modelo. Valores de referência em USD, normalmente antes de impostos; o preço no Brasil, a disponibilidade e as cotas podem variar. Assinatura, inferência via API, créditos de agente e hospedagem são cobranças diferentes.

## 1. Tabela-resumo

| Ferramenta | Tipo e modelo de referência | Onde roda | O que o agente faz | Entrada | Melhor para (avaliação) |
|---|---|---|---|---|---|
| **OpenAI Codex** [1] | Agente; GPT-6 Luna no grátis; GPT-6.2 Sol/Astra em clientes e planos elegíveis | App, terminal (CLI), extensão e web/nuvem conforme plano | Lê/edita repositórios, testa e delega tarefas remotas | Grátis limitado no desktop, em implantação; Plus US$ 20/mês para CLI e recursos de nuvem na assinatura; API é outra opção | Implementação, correções e revisão em repositórios |
| **Claude Code** [2] | Agente; Claude Sonnet/Opus, conforme seleção e plano | CLI, IDE, desktop e web conforme acesso | Edita arquivos, chama ferramentas, roda testes e trabalha com Git | Claude Pro US$ 20/mês no mensal ou API por uso; Claude Free não inclui Claude Code | Depuração, refatorações e mudanças em vários arquivos |
| **Devin (Cognition)** [3] | IDE com agente + agente de nuvem; SWE-2.1/Fusion são exemplos no Desktop | Devin Desktop/CLI e Devin Cloud | Edição assistida no Desktop; delegação e PR no Cloud | Desktop grátis limitado; Pro US$ 20/mês com acesso ao Cloud na oferta de produto | Delegar tarefas assíncronas e revisar os resultados |
| **VS Code + GitHub Copilot** [4] | Editor + assistente/agente; opções GPT, Claude, Gemini e Grok conforme plano | IDE local com serviços remotos; o agente de nuvem é separado do modo agente do IDE | Autocompleta, revisa, edita e executa tarefas; agente remoto conforme plano | VS Code e Copilot Free grátis; Copilot Pro US$ 10/mês | Evoluir no próprio editor, de sugestões a tarefas de agente |
| **Google Antigravity** [5] | Plataforma de agentes; Gemini 4 Hydrogen no grátis, Carbon/Neon e outros em planos elegíveis | App, CLI, extensões de IDE e SDK Python | Trabalha em paralelo, usa navegador e pode agendar tarefas | Grátis com cota semanal; Google AI Pro US$ 19,99/mês nos EUA | Trabalhar com agentes em múltiplas etapas e conferir resultados no navegador |
| **Google AI Studio** [6] | Ambiente web de API e criador de apps; Gemini 4 Hydrogen/Carbon são exemplos de modelos anunciados para Build | Navegador; app gerado pode usar Google Cloud/Firebase | Build gera e itera sobre apps web full-stack e Android | Teste grátis; API tem camada grátis em modelos elegíveis ou cobrança por uso; hospedagem à parte | Prototipar um app que usa Gemini e exportar o código |
| **Bolt.new** [7] | Criador de apps; Standard/Max, seleção de modelo gerenciada pelo Bolt | Navegador e hospedagem gerenciada opcional | Gera código, mostra prévia e conecta dados/hospedagem | Grátis limitado; Pro anunciado a US$ 25/mês | MVP web rápido com código sincronizável com GitHub |
| **Z.ai** [8] | Provedor de modelos; GLM-5.4, GLM-5.3 e GLM-5.3-Flash no Coding Plan | Nuvem via API/plano, conectado a um agente compatível | O cliente, não o plano por si só, edita e executa | Coding Plan desde US$ 18/mês; API avulsa por uso | Usar GLM com um agente já conhecido |
| **Base44** [9] | Criador visual de apps; Auto nos planos iniciais; Base 1 é uma opção documentada | Navegador e infraestrutura Base44 | Monta interface, banco, autenticação e publicação | Grátis; Starter equivalente a US$ 16/mês no anual (US$ 20 no mensal) | Ferramentas internas e CRUD sem configurar infraestrutura |
| **Qwen (chat)** [10] | Chat; família Qwen, com Qwen4-Max como topo da linha anunciado | Web e aplicativos | Responde, gera trechos e usa recursos como Web Dev/Artifacts; não é o CLI | Grátis com limites | Aprender, comparar soluções e rascunhar |
| **Qwen Code** [11] | Agente de código aberto; Qwen4-Max é uma opção documentada, seleção depende do provedor | Terminal e integrações; inferência via API ou servidor local compatível | Navega, edita, executa e pode isolar trabalhos em Git worktrees | CLI grátis; custo conforme provedor ou infraestrutura própria. Um exemplo de assinatura é Alibaba Model Studio Pro, US$ 50/mês, não o mínimo obrigatório | Personalizar custo e provedor em um fluxo de terminal |
| **Grok (chat)** [12] | Chat; Grok 4.7 é o principal modelo anunciado, acesso conforme plano | Web e apps | Conversa, pesquisa e explica/gera código; não equivale a trabalhar no repo | Grátis limitado; Plus US$ 8/mês | Tirar dúvidas e consultar informações recentes |
| **Grok Build** [12] | Agente e editor, sucessor da marca Cursor; Grok/Composer e modelos de terceiros conforme acesso | App para Windows/macOS/Linux, terminal e agentes de nuvem conforme plano | Edita e testa código, delega e revisa; recursos de nuvem variam | Grátis limitado; Plus US$ 8/mês; Premium US$ 30/mês anuncia agentes de nuvem | Usar o fluxo Cursor/Grok para desenvolver em repositórios |
| **ChatGPT (chat)** [13] | Chat; GPT-5.6 Luna no grátis, GPT-6.2 em planos elegíveis | Web, desktop e mobile | Explica, gera e revisa trechos; dispõe de Canvas; Codex é um modo de trabalho distinto | Grátis; Plus US$ 20/mês (há também Go, conforme mercado) | Aprender, depurar com exemplos e especificar tarefas |
| **Claude (chat)** [2] | Chat; Claude Sonnet/Haiku e Opus em planos elegíveis | Web, desktop e mobile | Examina arquivos, explica código e cria Artifacts; não é o fluxo Claude Code | Grátis; Pro US$ 20/mês no mensal | Revisar e discutir código e arquitetura |
| **Gemini (app / Gemini CLI)** [14] | Chat no app; modelos Gemini 4 conforme plano. Gemini CLI é a ferramenta de terminal anterior | App web/mobile; CLI local com serviço Gemini remoto | App explica e prototipa no Canvas; CLI pode editar e executar código | App grátis. No CLI, login individual gratuito/Pro/Ultra descontinuado; opções elegíveis de API paga e licenças organizacionais continuam | Aprender com o app; para terminal com conta pessoal, escolher Antigravity CLI |
| **Mistral Vibe** [15] | Agente CLI aberto; Mistral Large 4 é recomendado atualmente, Devstral 2 é a família original do CLI | Terminal/integrações; API ou endpoint próprio compatível | Explora, altera e executa sobre o projeto; fluxo configurável | Grátis limitado; Pro US$ 14,99/mês; API/infraestrutura à parte | Terminal configurável e experimentação com modelos de pesos abertos |

## 2. Notas de 1 a 5 (avaliação editorial)

**1** = pouco adequado; **3** = adequado com ressalvas; **5** = muito adequado para o critério. Usei a capacidade do produto completo, não do modelo isolado nem exclusivamente do plano grátis. **Código** = expectativa de produzir mudanças corretas e revisáveis em um projeto real, considerando contexto, diffs e capacidade de teste; **autonomia** = concluir etapas com menos intervenção; **iniciantes** = facilidade para quem começa a programar; **custo-benefício** = o que se obtém no grátis ou plano de entrada, considerando cotas e configuração; **full-stack** = caminho para entregar interface, backend e dados. As notas não pressupõem que um resultado gerado esteja pronto para produção.

| Ferramenta | Código | Autonomia | Iniciantes | Custo-benefício | Full-stack |
|---|---:|---:|---:|---:|---:|
| Codex | 5 | 5 | 3 | 4 | 4 |
| Claude Code | 5 | 4 | 3 | 4 | 4 |
| Devin (Desktop + Cloud) | 5 | 5 | 3 | 3 | 4 |
| VS Code + Copilot | 5 | 4 | 4 | 5 | 4 |
| Google Antigravity | 5 | 5 | 3 | 5 | 4 |
| Google AI Studio | 4 | 4 | 5 | 4 | 5 |
| Bolt.new | 4 | 4 | 5 | 4 | 5 |
| Z.ai + agente compatível | 4 | 4 | 3 | 4 | 4 |
| Base44 | 3 | 4 | 5 | 4 | 5 |
| Qwen (chat) | 3 | 2 | 5 | 5 | 2 |
| Qwen Code | 4 | 4 | 3 | 4 | 4 |
| Grok (chat) | 3 | 2 | 5 | 4 | 2 |
| Grok Build | 5 | 5 | 3 | 4 | 4 |
| ChatGPT (chat) | 4 | 2 | 5 | 5 | 3 |
| Claude (chat) | 4 | 2 | 5 | 4 | 3 |
| Gemini (app; CLI à parte) | 4 | 2 | 5 | 5 | 3 |
| Mistral Vibe | 4 | 4 | 3 | 4 | 4 |

Um **5 em full-stack** premia a prévia, os serviços integrados e a publicação, não a arquitetura do código. Um chat pode sugerir código tão útil quanto um agente em uma função isolada; a diferença aumenta quando é preciso localizar arquivos, rodar testes e iterar no repo. Na linha Gemini, as notas são do **app**, pois o CLI legado não atende ao acesso pessoal padrão; a alternativa atual de terminal está na linha Antigravity.

## 3. Pontos fortes e limitações

### OpenAI Codex
- **Fato:** o CLI trabalha no projeto local; tarefas de nuvem e integrações dependem da forma de acesso. Chave de API não habilita as integrações de nuvem da assinatura.
- **Avaliação:** excelente para dar ao agente uma mudança bem delimitada com testes. Compare a cota real usando seus próprios repositórios antes de contratar um plano maior.

### Claude Code
- **Fato:** aceita login de plano compatível ou da Claude Console; o plano Free do chat não dá acesso ao Code.
- **Avaliação:** boa opção para investigar uma base existente e revisar mudanças complexas. Uso intenso de modelos mais caros, contextos longos e sessões paralelas pode acelerar o consumo.

### Devin (Cognition, ex-Windsurf no Desktop)
- **Fato:** a Cognition anunciou a aquisição do Windsurf em 2025; em **2/6/2026, Windsurf passou a se chamar Devin Desktop**. O nome antigo vale para o **IDE**, não para o **Devin de nuvem**, que já existia e hoje é integrado ao Desktop.
- **Avaliação:** faz sentido para delegar tarefas com critérios claros e revisar o PR depois. Não dispense revisão; a modalidade de nuvem e os créditos pesam mais em tarefas longas.

### VS Code + GitHub Copilot
- **Fato:** VS Code é o editor, não o modelo. Copilot oferece completions, chat e modos de agente, com acesso a modelos/créditos conforme plano.
- **Avaliação:** bom primeiro investimento para quem já usa VS Code. Se o projeto pede delegação totalmente assíncrona, compare os limites do agente remoto, não apenas a experiência do editor.

### Google Antigravity
- **Fato:** o plano grátis oferece Gemini 4 Hydrogen e cota semanal; o catálogo e as cotas mudam com o plano. Conta Workspace exige verificar a oferta aplicável.
- **Avaliação:** a automação com navegador ajuda em trabalhos que exigem verificação visual e iteração. Paralelizar sem separar o escopo pode aumentar retrabalho e consumo de cota.

### Google AI Studio
- **Fato:** Build gera apps full-stack, sincroniza com GitHub e oferece publicação no Cloud Run. O acesso grátis ao Studio não torna gratuitas todas as chamadas ao Gemini nem a infraestrutura do app publicado.
- **Avaliação:** melhor escolha entre os criadores se o app depende de Gemini, Firebase ou serviços Google. Estime custo e revise autenticação/dados antes de abrir a terceiros.

### Bolt.new
- **Fato:** “BOLT, NEW” foi interpretado como **Bolt.new**. Standard é documentado para o plano grátis; o produto gerencia modelos por trás dos agentes e integra com GitHub.
- **Avaliação:** forte para MVP web quando se quer inspecionar e versionar o código. Verifique dependências, testes e consumo de tokens à medida que o projeto cresce.

### Z.ai
- **Fato:** Z.ai fornece modelos GLM e um plano compatível com clientes como Claude Code, ZCode e Cline. Usar o cliente Claude Code com o plano GLM não significa usar um modelo Claude.
- **Avaliação:** bom para comparar o custo de um modelo em um fluxo que você já domina; a autonomia e a ergonomia dependem do cliente.

### Base44
- **Fato:** combina criação visual, autenticação, banco e hospedagem. Seleção manual de modelo exige Builder ou superior; há caminho oficial de integração com GitHub.
- **Avaliação:** é o ponto de partida mais direto para um CRUD interno sem código. Não presuma que sincronizar o código migra também o banco, a autenticação e as integrações; teste a saída antes de adotar.

### Qwen (chat)
- **Fato:** a interface oferece acesso grátis à família Qwen e inclui Web Dev e Artifacts.
- **Avaliação:** bom para pedir duas implementações de uma função e discutir seus trade-offs; rode os resultados no seu ambiente antes de adotar.

### Qwen Code
- **Fato:** o CLI aberto aceita API, provedores compatíveis e endpoints personalizados. O OAuth gratuito antigo terminou em **15/4/2026**; a autenticação Qwen por assinatura é uma opção distinta.
- **Avaliação:** boa alternativa para quem quer trocar o modelo, testar inferência local ou controlar o gasto por provedor. Compare a capacidade de chamadas de ferramentas do modelo escolhido, não só o preço.

### Grok (chat)
- **Fato:** chat e Build são produtos distintos da mesma família, e planos pagos podem compartilhar uma cota. Grok 4.7 é o modelo principal anunciado, não garantia de acesso no grátis.
- **Avaliação:** use para dúvidas, pesquisa e esboços; confirme as fontes e as versões das bibliotecas antes de copiar respostas.

### Grok Build
- **Fato:** em **30/11/2026**, Cursor e os produtos de código do Grok foram reunidos sob a marca **Grok Build**. A documentação distingue app desktop/Agents Window, terminal e recursos de nuvem; planos antigos do Cursor/Grok Build podem permanecer legados.
- **Avaliação:** compare com Copilot e Antigravity pelo fluxo de edição e com Devin pelo fluxo de delegação. Não escolha o plano só pelo nome do modelo: os recursos e limites variam.

### ChatGPT (chat)
- **Fato:** oferece chat, análise e Canvas; recursos de Codex podem estar na mesma assinatura, mas não são o chat em si.
- **Avaliação:** bom para gerar uma função com testes exemplificados, explicar um erro ou montar a especificação. Se a mudança abrange vários arquivos e exige execução, use um agente ligado ao repo.

### Claude (chat)
- **Fato:** oferece anexos, execução de código e Artifacts; o acesso ao Claude Code começa no Pro ou via faturamento compatível.
- **Avaliação:** bom para pedir revisão argumentada de um diff, alternativas de arquitetura e casos-limite; uma explicação convincente ainda precisa ser validada no projeto.

### Gemini (app / Gemini CLI)
- **Fato:** o app inclui Canvas. Desde **18/6/2026**, Gemini CLI deixou de atender contas individuais no grátis e nos níveis Google AI Pro/Ultra; licenças Gemini Code Assist Standard/Enterprise e chaves de API pagas elegíveis permanecem, segundo o Google.
- **Avaliação:** use o app para aprender ou explorar uma ideia; use **Antigravity CLI** se quer um agente Google no terminal com conta pessoal.

### Mistral Vibe
- **Fato:** Vibe CLI é aberto (Apache 2.0). Devstral Small 2 tem licença Apache 2.0, enquanto Devstral 2 usa MIT modificada; consulte os termos antes de distribuir ou hospedar comercialmente.
- **Avaliação:** boa opção para testar controle local e um fluxo de terminal. Rodar a CLI localmente não significa que o modelo é local; self-hosting exige servidor compatível e hardware adequado.

## 4. Recomendações por perfil

| Perfil | Começaria por | Quando trocar |
|---|---|---|
| **Iniciante, sem código** | **Base44** para um cadastro interno com login e banco; **Bolt.new** se quer publicar um MVP web e levar o código ao GitHub | **AI Studio** se Gemini, Firebase ou Android é parte central da ideia |
| **Dev profissional** | **VS Code + Copilot** para o fluxo diário; teste **Codex** e **Claude Code** na mesma tarefa real de refatoração e testes | **Devin Cloud** para delegar e revisar PRs depois; **Antigravity** ou **Grok Build** se quer um ambiente centrado em agentes |
| **Orçamento baixo/grátis** | **Copilot Free** para começar no IDE, **Antigravity grátis** para testar agente e **Qwen/ChatGPT/Gemini grátis** para aprender | Compare cota e custo por tarefa concluída; **Copilot Pro** é um primeiro upgrade de US$ 10/mês se o IDE for seu fluxo principal |
| **Código aberto / inferência local** | **Qwen Code** com endpoint próprio e pesos Qwen compatíveis, ou **Mistral Vibe CLI** com endpoint próprio e Devstral Small 2 | Valide licença, RAM/VRAM, velocidade e chamadas de ferramenta. Confirme que o provedor está apontado ao servidor local se a meta for não enviar código à nuvem |

**Como comparar o código na prática:** em um repo de teste, dê a mesma tarefa aos agentes (por exemplo, adicionar paginação e testes a uma API existente); use a mesma revisão inicial, requisitos e limite de orçamento. Compare testes que passam, mudanças fora do escopo, legibilidade, tempo de revisão humana e custo até concluir, não só a primeira resposta. Para os criadores, compare um app de tarefas com login e isolamento entre usuários: verifique persistência, permissões, exportação e custo de hospedagem. Para chats, entregue o mesmo trecho e peça um patch e os casos-limite; aplique e teste você mesmo.

## 5. Fontes oficiais consultadas

1. **OpenAI Codex:** [modelos](https://developers.openai.com/codex/models) · [planos, cotas e API](https://developers.openai.com/codex/pricing).
2. **Anthropic:** [planos do Claude e acesso ao Code](https://claude.com/pricing) · [Claude Code](https://claude.com/product/claude-code) · [custos e seleção de modelo](https://code.claude.com/docs/en/costs).
3. **Cognition:** [aquisição do Windsurf](https://cognition.ai/blog/windsurf) · [Windsurf virou Devin Desktop](https://devin.ai/blog/windsurf-is-now-devin-desktop) · [Devin Cloud no IDE](https://docs.devin.ai/desktop/devin) · [preços](https://devin.ai/pricing) · [modelos do Desktop](https://docs.devin.ai/desktop/models).
4. **VS Code e GitHub:** [agentes no VS Code](https://code.visualstudio.com/docs/copilot/agents/overview) · [planos e modelos do Copilot](https://docs.github.com/en/copilot/get-started/plans) · [créditos de IA](https://docs.github.com/en/copilot/concepts/billing-and-usage/individuals/billing).
5. **Google Antigravity:** [preços](https://antigravity.google/pricing/) · [modelos](https://antigravity.google/docs/models/) · [planos Google One](https://one.google.com/about/google-ai-plans/).
6. **Google AI Studio:** [Build](https://ai.google.dev/gemini-api/docs/aistudio-build-mode) · [preços da API](https://ai.google.dev/gemini-api/docs/pricing) · [Build Android com Gemini 4](https://developers.googleblog.com/build-full-stack-android-apps-with-gemini-in-google-ai-studio/).
7. **Bolt.new:** [planos](https://bolt.new/pricing) · [agentes](https://support.bolt.new/building/agents) · [GitHub](https://support.bolt.new/integrations/git).
8. **Z.ai:** [visão geral do Coding Plan](https://docs.z.ai/devpack/overview) · [modelos do plano](https://docs.z.ai/devpack/faq) · [preços da API](https://docs.z.ai/guides/overview/pricing).
9. **Base44:** [planos](https://base44.com/pricing) · [escolha de modelo](https://docs.base44.com/Building-your-app/AI-chat-modes) · [GitHub](https://docs.base44.com/developers/app-code/local-development/github).
10. **Qwen:** [Qwen Chat](https://qwen.ai/home) · [anúncio do Qwen4-Max](https://www.alibabagroup.com/en-US/document-2060139246777270272).
11. **Qwen Code:** [autenticação e provedores](https://qwenlm.github.io/qwen-code-docs/en/users/configuration/auth/) · [fim do OAuth gratuito](https://github.com/QwenLM/qwen-code/pull/3291) · [Qwen4-Max e worktrees](https://qwenlm.github.io/qwen-code-docs/en/blog/updates/weekly-update-2026-11-19/) · [planos Model Studio e respectivos modelos](https://www.alibabacloud.com/help/en/model-studio/coding-plan).
12. **Grok:** [modelo 4.7](https://grok.com/model) · [planos unificados](https://grok.com/pricing) · [o que cada plano de Build inclui](https://grok.com/help/account-and-billing/pricing) · [Cursor virou Grok Build](https://grok.com/news/cursor-is-now-grok-build) · [instalação](https://docs.grok.com/build/agents-window/help/getting-started/install).
13. **ChatGPT:** [planos](https://chatgpt.com/pricing/) · [modelos no chat](https://help.openai.com/en/articles/20001354-gpt-6-and-other-models-in-chatgpt) · [preço do Plus](https://help.openai.com/en/articles/6950777-what-is-chatgpt-plus).
14. **Gemini:** [planos do app](https://gemini.google/subscriptions/) · [fim do acesso via login pessoal no Gemini CLI](https://developers.google.com/gemini-code-assist/docs/deprecations/code-assist-individuals) · [migração para Antigravity CLI e acessos mantidos](https://developers.googleblog.com/en/an-important-update-transitioning-gemini-cli-to-antigravity-cli/).
15. **Mistral:** [preços e modelo recomendado](https://mistral.ai/pricing/) · [Vibe CLI e licenças Devstral](https://mistral.ai/news/devstral-2-vibe-cli/) · [inferência local](https://docs.mistral.ai/vibe/code/cli/offline-models) · [código do CLI](https://github.com/mistralai/mistral-vibe).
