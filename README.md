# ISINHA47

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

## Escápula Viva

Prancha anatômica interativa das costas (trapézio, elevador da escápula, romboides e serrátil anterior): mexe a escápula, mostra quem encurta e quem estica e o efeito na respiração.

```bash
python3 -m http.server 8768 --bind 127.0.0.1 --directory escapula-viva
```

Depois acesse `http://127.0.0.1:8768`.

## Caderno Escápula Viva

Quatro demonstrações no desenho anatômico (levantar o braço, peito aberto à força, ombro alto, empurrar): como dá errado, como fica bom, onde se sente e o que fazer.

```bash
python3 -m http.server 8769 --bind 127.0.0.1 --directory escapula-ideias
```

## Escápula Viva 3D

Prancha anatômica 3D das costas, feita para ficar o mais parecida possível com um render de atlas: esqueleto, elevador da escápula, romboides e serrátil anterior sobre um corpo translúcido. Gira com o dedo ou o mouse, move a escápula (atalhos e controles), mostra quem encurta e quem alonga e liga a respiração.

O código fica em `escapula-3d/src/` (biblioteca `core.js`, cena `app.js`, página `shell.html` e `ui.js`, uma peça por arquivo em `parts/`). O `index.html` é gerado a partir dele:

```bash
cd escapula-3d && node build.js
python3 -m http.server 8770 --bind 127.0.0.1 --directory escapula-3d
```

Depois acesse `http://127.0.0.1:8770`. A página carrega o Three.js r128 do cdnjs, então precisa de internet.
