# ISINHA47

## Garra Mágica — Clube dos Ursinhos

Máquina de garra 3D com nove ursinhos de pelúcia colecionáveis e rodadas de três
minutos. Use as **setas**, **WASD** ou os botões para mirar e **Espaço** para
capturar. No modo opcional de câmera, mova a mão aberta e feche o punho para
baixar a garra. A câmera requer HTTPS ou localhost; o rastreamento roda no
navegador e não envia o vídeo. Three.js e MediaPipe são carregados por CDN.

```bash
python -m http.server 8775 --bind 127.0.0.1 --directory garra-magica
node --test garra-magica/core.test.mjs
```

Abra http://127.0.0.1:8775/. Não é necessário instalar dependências.

## Vale dos Bichinhos

Cuide de três bichinhos mágicos, cresça a dragãozinha Lilás e explore o vale
voando nas costas dela. O **Livro de DIY** reúne cinco invenções ilustradas para
fazer fora da tela. O progresso fica no navegador. Sem instalação; o mundo 3D
usa o Three.js local do repositório e requer WebGL.

```bash
python -m http.server 8774 --bind 127.0.0.1
node --test vale-dos-bichinhos/core.test.mjs
```

Abra http://127.0.0.1:8774/vale-dos-bichinhos/. Para testar o voo direto, avance
Lilás até a fase adulta com **Testar crescimento** e clique em **Montar**. Use
**WASD** ou as **setas** para avançar, recuar e virar; **Espaço** para subir
e **Shift** para descer. No toque, segure os botões na tela. Pouse antes de desmontar.

## Central ISINHA — Hub

Casa web do repositório: painel do dia, widgets (anotar, marcar, lembretes,
atividades) e portais para cada interface. Sirva a raiz para os links abrirem.

```bash
python3 -m http.server 8790 --bind 127.0.0.1 --directory .
```

Abra http://127.0.0.1:8790/hub/. Testes: `node --test hub/core.test.js`.

## CORPO · Ombro

Protótipo interativo da escápula direita (vista posterior): Atlas editorial,
Relevo 2,5D e Estudo técnico, com dados locais imutáveis e medição em unidades
da prancha. Sem dependências externas.

```bash
python3 -m http.server 8780 --bind 127.0.0.1 --directory corpo-ombro
```

Abra http://127.0.0.1:8780. Testes: `node --test corpo-ombro/core.test.js`.

## Manual do corpo

Consulta de renderização do corpo humano em SVG e Canvas: marcos, paths,
cúbicas, parábolas e profundidade, da linha de fora ao osso. Sem dependências.

```bash
python3 -m http.server 8770 --bind 127.0.0.1 --directory manual-anatomico
```

Abra http://127.0.0.1:8770. Testes: `node --test manual-anatomico/atlas.test.js`.

## Devin Studio

Playground interativo em português com laboratório visual e exportação de HTML,
missões guiadas, radar de 17 ferramentas e construtor de prompts.

```bash
cd devin-studio
npm start
```

Abra http://localhost:5173. Sem instalação de dependências. Detalhes e testes em
[`devin-studio/README.md`](devin-studio/README.md).

## AURALIS — A Arena dos Escolhidos

Jogo 3D em terceira pessoa, com cinco classes, a Academia Auralis, uma arena
de treino e a Vila de Pedrafria. O progresso fica salvo no navegador.
O Three.js está incluído no projeto; não há dependências a instalar.

```bash
python -m http.server 8769 --bind 127.0.0.1
```

Abra [AURALIS](http://127.0.0.1:8769/auralis/). No computador, use **WASD** para
mover, arraste para girar a câmera, clique ou **E** para interagir; **F**
ataca, **Q** lança magia, **R** usa a suprema e **T** prepara a armadilha do
Arqueiro. No celular, use o joystick, arraste o cenário e toque nos botões.

Testes: `node --test auralis/core.test.mjs`.

## Prancha de pontos

Editor de paths a partir de imagens, ampliado do HTML de referência: importe uma
imagem, marque e arraste pontos e crie vários traçados nomeados no mesmo desenho.
Cada path pode usar retas ou curvas suaves, ser aberto ou fechado e ter cores e
espessura próprias. As coordenadas também podem ser editadas numericamente.

Abra `prancha-de-pontos/index.html` diretamente no navegador, ou use:

```bash
python -m http.server 8768 --bind 127.0.0.1 --directory prancha-de-pontos
```

Depois acesse `http://127.0.0.1:8768`.

- **Minha imagem:** PNG, JPEG, GIF, WebP, SVG, AVIF ou BMP de até 10 MB. A prancha
  adota a proporção da imagem (até 10000 unidades por lado) e redimensiona os
  pontos existentes. Ao aplicar um tamanho manual, a imagem e os pontos são
  redimensionados juntos, inclusive se mudar a proporção. Metrônomo e palheta
  continuam disponíveis como referências.
- **Paths:** use `+ Novo`, selecione um path na lista e marque os pontos. Clique
  em um ponto para selecioná-lo; arraste, edite X/Y ou exclua-o. `Desfazer` e
  `Refazer` recuperam edições, inclusive limpeza, exclusão e troca de projeto.
- **Código:** escolha todos os paths ou somente o selecionado. Copie o SVG, os
  pontos JSON ou a função Canvas `desenharPrancha(ctx, x, y, escala)`. O SVG
  baixado contém os traçados, não a imagem de referência. A prévia Canvas usa a
  mesma geometria exportada. Pontos de controle de curvas suaves são automáticos.
- **Projetos:** `Salvar projeto` baixa um JSON com paths, dimensões, estilos e a
  imagem incorporada; `Abrir projeto` permite continuar em outro momento.
  Nada é enviado a um servidor nem salvo automaticamente: baixe o projeto antes
  de fechar a página. Imagens vetoriais com recursos externos precisam ser
  autocontidas para funcionar offline.

Sem dependências de instalação. Testes de geometria, exportação e projetos:

```bash
node --test prancha-de-pontos/core.test.js
```

## Queen UI Lab

Lab interativo para testar UIs: hub, torre de projeto, estudo, jogo, foco e veredito.

Abra a pasta `ui-lab/`:

```bash
python3 -m http.server 8765 --bind 127.0.0.1 --directory ui-lab
```

Depois acesse `http://127.0.0.1:8765`.

## Body Lab

10 protótipos de interface para consulta de exercício (treino, anatomia, teleconsulta e catálogo), com corpos SVG em acabamentos distintos.

```bash
python3 -m http.server 8766 --bind 127.0.0.1 --directory body-lab
```

Depois acesse `http://127.0.0.1:8766`.

## Câmera Distante

6 ideias visuais pra treinar música no celular (highway + letra + play).

```bash
python3 -m http.server 8767 --bind 127.0.0.1 --directory camera-distante
```

Depois acesse `http://127.0.0.1:8767`.

## Crônicas da Arena (JRPG 3D)

Jogo completo em um único HTML + Three.js, inspirado em Dragon Quest Heroes:
seleção de classe (Paladino, Arqueiro, Mago), mapa aberto, combate e Arena
central com ondas de inimigos.

```bash
python3 -m http.server 8769 --bind 127.0.0.1 --directory dq-heroes-jrpg
```

Depois acesse `http://127.0.0.1:8769`.

## Criador de Games

Estúdio de jogos de plataforma em português, sem instalação ou dependências.
Abra `criador-de-games/index.html` ou sirva a pasta com:

```bash
python -m http.server 8173 --bind 127.0.0.1 --directory criador-de-games
```

Escolha um dos três mundos, desenhe plataformas, estrelas e espinhos, posicione
o herói e a chegada e teste com setas/A/D e espaço. Há controles de toque,
desfazer/refazer, pausa, dificuldade e personalização. O rascunho e a coleção
ficam apenas no armazenamento do navegador (até 40 versões na coleção).
“Baixar jogo” exporta um HTML independente, que funciona offline.
No celular, alterne entre Rolar (sem pintar) e Desenhar. Um segundo dedo
cancela o traço; “Ampliar cenário” facilita acertar as células pequenas.
Os saltos têm tolerância ao sair da plataforma e ao apertar pouco antes de
aterrissar. Segure o botão de pulo para saltar mais alto.
As fontes do estúdio usam Google Fonts, com alternativas locais automáticas.

Testes de modelos, validação, física e condições de vitória/derrota:

```bash
node --test criador-de-games/engine.test.js criador-de-games/editor.test.js criador-de-games/export.test.js
```
