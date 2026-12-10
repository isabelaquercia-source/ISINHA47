# Seu paladino em 3D

Abra `index.html` diretamente no navegador. O único HTML já contém Three.js,
os dois GLBs enviados pela usuária e as texturas; não requer servidor ou internet.

- Paladino texturizado como padrão; segundo modelo disponível no seletor.
- Textura original sem nova iluminação, anime com contorno, cel-shading e luz suave.
- Giro, zoom, foco superior, comparação antes/depois e PNG do visor.
- Os efeitos preservam a malha/UVs e a textura. Não transformam a malha em outra
  anatomia nem removem sombras que já estão pintadas na imagem.
- Ambos os modelos são estáticos: não têm esqueleto ou clipes de animação.
- `GeradorPaladino.gd` é um gerador separado para Godot; não foi executado nem
  convertido para criar este visualizador dos GLBs.

```sh
node paladino-3d/build.mjs
node --test paladino-3d/viewer.test.mjs
```

`index.template.html`, `model.js` e `app.js` são as fontes. Refaça o build após
editá-las. Os GLBs em `assets/` são os arquivos fornecidos, sem modificações.
Os addons `GLTFLoader.js` e `BufferGeometryUtils.js` são do Three.js r180,
compatíveis com o Three.js já vendorizado em `auralis/vendor/` (licença MIT).
Fontes oficiais: https://github.com/mrdoob/three.js/tree/r180/examples/jsm

Verificação visual: use uma cópia nova do HTML em `file://` com Chrome em modo
Offline. Confirme os dois modelos, as texturas, os acabamentos e a exportação.
