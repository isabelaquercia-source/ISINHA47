# Guardiã do Dragão — Ecos de Eldoria

Jogo 3D independente e completo de uma pequena aventura em mundo aberto, em português. Não depende dos outros projetos deste repositório, de conta, de chave Gemini, de Blender nem de uma conexão com a internet. Todos os modelos são construídos por código. Three.js acompanha o projeto, sob licença MIT.

## Abrir e jogar

O arquivo **Guardiã-do-Dragão.html**, gerado pelo comando abaixo, é uma versão portátil: basta abri-lo no Chrome, Edge ou Firefox com aceleração gráfica. Não exige servidor. Para editar os arquivos separados, execute na raiz do repositório:

```sh
python -m http.server 8772 --bind 0.0.0.0 --directory guardia-do-dragao
```

Abra http://localhost:8772. No celular, abra a prévia do Devin e use o joystick, os botões e o arraste da câmera. A prévia fica disponível enquanto a sessão está acordada; o HTML baixado é permanente.

## Levar para o Google AI Studio

1. Abra https://aistudio.google.com/apps e entre no modo **Build**.
2. Anexe **Guardiã-do-Dragão.html** (ou cole seu conteúdo se o campo não aceitar HTML).
3. Escreva: “Use este código completo como base. Preserve o jogo funcional em Three.js, os modelos procedurais, os controles de toque, o salvamento e as três missões. Crie o aplicativo e execute a prévia. Não substitua o código por uma explicação.”

O jogo não faz chamadas à API Gemini e não pede chaves. O AI Studio serve para executar/adaptar o código; eventuais limites do próprio serviço são independentes do jogo. A versão portátil é autocontida e funciona sem o AI Studio.

## Sua aventura

- Converse com **Elara** perto do poço; aceite a missão, recolha três flores a oeste e entregue-as.
- Encontre **Auri** na montanha ao nordeste. Ofereça as flores e faça amizade.
- Monte com **F**, voe até o castelo, desça com **Q**, pouse na torre sudeste com **F** e use **Luz estelar (3)** perto do farol dourado.
- **Borin**, o ferreiro, pede que você disperse três sombras nas ruínas a leste. Duas bolas de fogo derrotam cada uma; a mira ajuda quando você olha na direção delas.
- **Liora** pede três cristais nos caminhos da montanha. Todas as missões aparecem no diário, incluindo as duas opcionais.

| Ação | Computador |
| --- | --- |
| Andar / correr | WASD ou setas / Shift |
| Olhar / aproximar | Arrastar cenário / roda do mouse |
| Pular / subir em voo | Espaço |
| Descer em voo / levitação | Q |
| Conversar, coletar, oferecer flores | E |
| Montar / pousar Auri | F, próximo ao chão ou topo da torre |
| Bola de fogo / sopro de Auri | 1 ou clique no cenário |
| Escudo / luz / levitar | 2 / 3 / 4 |
| Diário / mapa / controles / pausa | J / M / H / Esc |

Mana se recupera, o escudo bloqueia dano e as sombras patrulham, perseguem e atacam. Ao perder toda a vida, Lyra retorna à vila sem perder missões. O rio tem correnteza: use a ponte. O progresso é salvo neste navegador; não há sincronização entre aparelhos. O jogo pausa em menus e ao trocar de aba. Dia e noite alternam a cada sete minutos; a pausa também permite alternar o horário.

## Código e versão portátil

Requer apenas Node.js para gerar o HTML ou executar os testes; não há instalação de dependências.

```sh
node guardia-do-dragao/build-portable.mjs
node --test guardia-do-dragao/core.test.mjs
```

`index.html`, `style.css`, `game.mjs` e `world.mjs` contêm a interface, o jogo e os modelos. `core.mjs` mantém as regras de missões, salvamento e magia. A geração incorpora os módulos Three.js, o código, o CSS e suas licenças num único HTML. A versão portátil gerada não é versionada para evitar duplicação de megabytes; gere-a antes de distribuí-la.

### Escopo

Um reino procedural compacto e explorável, com um capítulo concluível. Não usa GLB do Blender, NPCs generativos nem serviços online: são os equivalentes procedurais locais para funcionar no navegador e no AI Studio sem configuração. Não é um RPG comercial de escala ilimitada.
