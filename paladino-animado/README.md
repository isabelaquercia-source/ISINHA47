# Seu paladino em movimento

Abra `index.html` diretamente no navegador. O HTML único contém o FBX
`Zombie_Punching.fbx` enviado pela usuária, sua textura embutida, esqueleto,
animação, Three.js e carregador. Não precisa de internet, servidor ou instalação.
O arquivo original tem cerca de 25 MB; o HTML é maior por conter os dados em base64.

- Soco em repetição, pausar/reproduzir, rever, linha do tempo e quatro velocidades.
- Textura original sem iluminação extra, anime com contorno e cel-shading.
- Giro, zoom, comparação sincronizada antes/depois e PNG da pose atual.
- O contorno é uma segunda malha com o mesmo esqueleto, pesos e matrizes de bind.
- O enquadramento considera poses ao longo de todo o clipe, não apenas a pose inicial.
- A textura já tem luz/sombra pintadas. O acabamento não inventa detalhes da malha.

```sh
node paladino-animado/build.mjs
node --test paladino-animado/viewer.test.mjs
```

Fontes: `index.template.html`, `model.js`, `app.js`. O build incorpora tudo no HTML.
`assets/Zombie_Punching.fbx` é o arquivo original sem modificações. Os addons em
`vendor/` são oficiais do Three.js r180, compatíveis com `auralis/vendor/`.
Fontes: https://github.com/mrdoob/three.js/tree/r180/examples/jsm
Three.js é MIT; `fflate.module.js` inclui sua licença MIT no próprio arquivo.

Os testes carregam o FBX real e verificam deformação, sincronismo do contorno,
preservação de geometria/UVs/textura, enquadramento e integridade do HTML.
Node simula apenas a imagem (não tem decodificador DOM). A validação visual deve
abrir uma cópia nova do HTML em `file://`, com Chrome Offline, confirmar textura
e soco visíveis e testar pausa, linha do tempo, velocidade, giro e exportação.
