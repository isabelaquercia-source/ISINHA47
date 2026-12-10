# Guia prático para extrair o máximo da Devin

Este guia reúne onde a Devin se destaca, o papel de cada funcionalidade, o que você deve trazer pronto versus o que construir aqui dentro, e dicas práticas para Skills, Bots, Automações e Devin Apps.

---

## 1. Onde a Devin se destaca e trabalha melhor

A Devin foi desenhada para **execução autônoma de ponta a ponta em engenharia e fluxos recorrentes**, e não apenas para autocompletar linhas no editor.

- **Máquina própria na nuvem:** cada sessão roda em uma VM dedicada com terminal, editor, desktop e navegador. Ela continua trabalhando mesmo com o seu computador fechado.
- **Execução completa até o PR:** lê o repositório, investiga o problema, altera múltiplos arquivos, roda testes, corrige erros de CI, testa a interface no navegador e entrega o PR pronto para revisão.
- **Testes de UI e gravações:** consegue abrir a aplicação no navegador, testar fluxos como um usuário real e entregar gravações com capítulos para você validar visualmente sem precisar rodar nada na sua máquina.
- **Devin Review e Auto-Fix:** analisa pull requests com contexto do repositório e pode corrigir automaticamente apontamentos elegíveis.
- **Paralelismo real:** você pode rodar várias sessões independentes ao mesmo tempo (por exemplo, 5 correções, 3 pesquisas ou migrações em vários repositórios) e voltar só para revisar os resultados.
- **Bots persistentes + Automações:** em vez de começar do zero toda vez, um Bot guarda memória entre sessões, coordena subagentes em paralelo, configura automações de monitoramento e fala com você no web app, Slack ou iMessage.

---

## 2. Mapa das funcionalidades e o que fazer em cada uma

| Funcionalidade | O que é | Quando usar |
|---|---|---|
| **Ask Devin** | Busca avançada e conversa sobre o código sem editar arquivos | Explorar um repo novo, entender arquitetura, investigar dúvidas e montar um escopo claro antes de implementar |
| **Devin Cloud** | Sessões autônomas em VM própria na nuvem | Delegar bugs, features, refatorações, migrações, testes e tarefas que podem rodar em paralelo ou em segundo plano |
| **Devin Desktop** (antigo Windsurf) | IDE local com agente integrado ao Devin Cloud | Quando você quer programar junto no editor local com feedback instantâneo e previews lado a lado |
| **Devin CLI + Local Hands** | Terminal local (`devin`) e ponte segura para a máquina local (`devin connect`) | Trabalhar direto no terminal (`devin` ou `devin --cloud`) ou permitir que uma sessão na nuvem execute comandos aprovados na sua máquina local |
| **Browser Previews + Visual Editing** | Link privado do app rodando na sessão com edição visual | Validar mudanças de interface ao vivo e apontar ajustes visuais direto na página |
| **Devin Apps** | Hospedagem com URL estável e controle de compartilhamento | Publicar ferramentas internas, dashboards e protótipos que você ou o time vão continuar usando depois da sessão |
| **Devin Review + Auto-Fix** | Interface de revisão de PRs com correção automática | Revisar código com foco em bugs reais e deixar o Devin corrigir sozinho os apontamentos elegíveis |
| **Bots (robôs)** | Agentes persistentes com memória, quadro interno e time de subagentes | Delegar áreas ou fluxos contínuos (ex.: triagem de bugs, manutenção de um app, revisão semanal do time, suporte/operações) |
| **Skills** (`Customize > Skills`) | Instruções reutilizáveis em `SKILL.md` (substituíram os antigos Playbooks) | Padronizar tarefas repetitivas com passos claros, checklist e critérios de pronto (`@skills:<nome>` ou `!macro`) |
| **Knowledge / Memory** | Regras, convenções e fatos lembrados entre sessões | Guardar padrões do time, decisões de produto e preferências suas para não repetir em todo prompt |
| **Automações** | Gatilhos por agenda, Slack, Git, Jira/Linear ou webhook | Disparar trabalho ou acordar um Bot automaticamente quando algo acontece ou em horários fixos |
| **Integrações, MCPs, Plugins e Secrets** | Conexões externas e credenciais seguras | Dar acesso ao GitHub, Slack, Linear, Jira, Notion, bancos ou APIs sem nunca colar senhas no chat |

---

## 3. O que trazer pronto vs. o que fazer aqui

### O que vale trazer pronto (antes de delegar)
1. **O resultado esperado e o critério de pronto:** diga o que precisa mudar para o usuário final e como validar que funcionou (ex.: "o filtro salva na URL e o teste E2E passa").
2. **Repositórios e acessos configurados:** conecte GitHub/GitLab, permissões de escrita e integrações necessárias (Slack, Linear, Jira, MCPs).
3. **Secrets no lugar certo:** cadastre tokens e chaves em Secrets, nunca colados em texto na conversa.
4. **Contexto que não está no código:** prints de bugs, regras de negócio, decisões de design, restrições de prazo ou preferências visuais.
5. **Exemplos concretos:** quando o padrão importa (tom de texto, estilo de tela, formato de relatório), um exemplo real vale mais que três parágrafos de explicação.

### O que fazer aqui dentro da Devin (em cada etapa)
1. **Antes de codar (descoberta e escopo):** use o **Ask Devin** para mapear arquivos, entender impactos e gerar um plano ou prompt detalhado.
2. **Durante a execução (delegação):** abra sessões no **Devin Cloud** (ou peça a um **Bot** para dividir o trabalho em paralelo). Deixe tarefas independentes em sessões separadas.
3. **Na validação visual:** peça **Browser Preview** e **gravação de teste** no navegador; use **Visual Editing** para ajustes finos de UI.
4. **Na revisão de código:** use o **Devin Review** e ative o **Auto-Fix** para que a própria sessão corrija apontamentos antes da sua revisão final.
5. **Depois que funcionou bem:** transforme o passo a passo que deu certo em uma **Skill**, salve decisões recorrentes em **Memory/Knowledge** e automatize o que se repete com **Bots + Automações**.

---

## 4. Como criar Skills (habilidades) realmente úteis

Desde outubro de 2026, **Playbooks migraram para Skills**. Você não precisa de um repositório para criar uma Skill: basta abrir **Customize > Skills**, escolher o escopo (**Myself**, sua **Organização** ou **Enterprise**) e clicar em **+ (New skill)**.

### Quando vale criar uma Skill
- Uma tarefa que você ou o time executam com frequência (mais de 2 vezes) e tem um padrão claro.
- Exemplos fortes: checklist de deploy, padrão de criação de componentes do seu design system, triagem de bug reports, preparação de release notes, auditoria de acessibilidade ou revisão de PR com critérios específicos do time.
- **Quando NÃO criar Skill:** preferências curtas de 1 linha (coloque em Memory/Knowledge) ou tarefas únicas que não vão se repetir (coloque direto no prompt).

### Como escrever uma boa Skill (`SKILL.md`)
1. **Frontmatter claro:**
   - `name`: identificador curto em minúsculas com hífen (ex.: `deploy-staging`, `triagem-bug`). É assim que você chama com `@skills:triagem-bug`.
   - `description`: uma frase direta dizendo **quando** essa skill deve ser usada.
   - `argument-hint`: opcional, mostra os parâmetros esperados (ex.: `<ambiente>`).
   - `triggers: ["user"]`: use sempre em skills sensíveis (como deploy ou envio externo) para garantir que ela só rode quando você pedir explicitamente.
2. **Passos objetivos e verificáveis:** descreva a ordem exata das etapas e o que checar em cada uma, evitando instruções genéricas como "faça bem feito".
3. **Critério de pronto e evidência:** diga qual prova o Devin precisa trazer (ex.: testes passando, print da tela, link do PR, resposta HTTP 200).
4. **Limites e guardrails:** deixe explícito o que precisa de aprovação humana antes de executar (ex.: rodar migração em produção, publicar release).

### Modelo pronto de `SKILL.md`

```markdown
---
name: triagem-bug-ui
description: Reproduz um bug de interface no navegador, identifica a causa raiz e propõe correção com gravação.
argument-hint: <url-ou-fluxo>
triggers: ["user"]
---

## Passos
1. Reproduza o problema descrito em $ARGUMENTS no navegador e capture uma gravação curta do erro.
2. Localize a causa raiz no repositório antes de editar qualquer arquivo.
3. Implemente a correção mínima necessária e adicione ou atualize um teste automatizado.

## Verificação
1. Rode a suíte de testes relevante e confirme que tudo passa.
2. Repita o fluxo no navegador e grave a confirmação de que o bug sumiu.
3. Entregue o link do PR com resumo da causa raiz e as duas gravações (antes e depois).
```

---

## 5. Dicas para usar Bots (os robôs)

Um Bot não é uma sessão comum: ele é um coordenador persistente que mantém memória, orquestra sessões filhas em paralelo e trabalha nos bastidores.

- **Dê um papel contínuo, não uma tarefa avulsa:** em vez de "conserte esse erro", diga "cuide da triagem de bugs do app X" ou "mantenha a documentação sincronizada com os PRs".
- **Separe por responsabilidade:** quando você tiver mais de uma frente recorrente (ex.: um fluxo de produto, um de suporte e um de revisão semanal), prefira criar **Bots especializados** em vez de acumular tudo no mesmo Bot.
- **Fale pelo canal mais prático:** conecte o Bot no **Slack** (ele pode ter app próprio para @-mention e DM) ou no **iMessage** para aprovar coisas e receber avisos direto do celular.
- **Ensine regras uma única vez:** quando você corrige o Bot ("sempre me avise só quando o CI ficar verde", "prefiro relatórios curtos em português"), diga que isso vale para as próximas vezes. Ele salva na memória compartilhada e todas as sessões filhas passam a seguir.
- **Deixe o Bot paralelizar:** se você precisa de 3 tarefas independentes (ex.: testar 3 fluxos ou atualizar 3 módulos), peça tudo de uma vez; o Bot abre uma sessão filha para cada parte e consolida o resultado.
- **Use para trabalho além de código:** Bots também funcionam muito bem para pesquisa recorrente, operações, suporte, documentação e acompanhamento de entregas.

---

## 6. Dicas para Automações

Automações evitam que você tenha que lembrar de acionar a Devin manualmente.

1. **Execute manualmente uma vez antes de automatizar:** valide o prompt, as permissões e o formato da resposta na primeira execução; só depois transforme em automação.
2. **Prefira Automação acordando um Bot:** em vez de disparar sessões soltas que não lembram do que aconteceu ontem, aponte a automação para um Bot. Assim ele mantém histórico, evita trabalho duplicado e só te chama quando realmente precisa.
3. **Escolha o gatilho certo:**
   - **Agenda recorrente:** relatórios semanais, checagem de dependências, revisão de sessões do time.
   - **Eventos (Slack, Git, Linear/Jira, webhook):** reagir a um emoji de incidente no Slack, triar um bug recém-aberto ou verificar PRs parados.
4. **Filtre antes de rodar para não gastar à toa:**
   - Use **condições do gatilho** quando o próprio evento já traz o campo (canal, label, autor).
   - Use **preflight por script (`script_check`)** quando precisa consultar uma API HTTP e guardar estado/cursor do que já foi visto.
   - Use **preflight por LLM (`llm_check`)** quando o filtro depende de significado (ex.: "apenas mensagens pedindo ajuda sobre pagamentos" em canais movimentados).
5. **Defina a regra de notificação:** decida com clareza se você quer ouvir sobre toda execução (ex.: resumo toda segunda às 9h) ou **só quando houver algo que precise de você** (ex.: alertas de falha ou PR pronto).

---

## 7. Como criar e evoluir Devin Apps

**Devin Apps** são aplicações hospedadas com URL estável e controle de acesso para você e seu time usarem continuamente (ferramentas internas, dashboards, protótipos interativos, trackers).

### Como criar
- **Pelo menu Apps:** abra **Apps** na barra lateral, descreva o que o app deve fazer (ou comece de um template) e envie. A Devin tira eventuais dúvidas, constrói o app e já gera a URL enquanto aparece o status **Building**.
- **De dentro de qualquer sessão:** basta pedir "construa isso como um Devin App" ou, se você já estiver vendo um **Browser Preview**, pedir "publique esse preview como um Devin App".

### Preview vs. Devin App
- **Browser Preview:** ideal durante a construção e revisão de mudanças, ligado a uma sessão específica.
- **Devin App:** ideal quando o app vai continuar vivo e sendo usado depois que a sessão termina, com URL fixa e configurações próprias de compartilhamento.

### Boas práticas para criar Apps melhores
1. **Comece pelo fluxo principal funcionando:** descreva quem vai usar, qual problema resolve e as 2 ou 3 telas/ações essenciais.
2. **Itere visualmente:** abra o preview, teste como usuário real e use **Visual Editing** (ou prints anotados) para ajustar layout, textos e cores rápido.
3. **Peça testes reais antes de fechar:** peça para a Devin testar todos os fluxos no navegador e gravar o vídeo, verificando estados vazios, erros e responsividade.
4. **Conecte dados e rotinas se o app for vivo:** se o app depende de entradas recorrentes (pagamentos, métricas, formulários), combine com um Bot ou Automação para manter os dados atualizados.
