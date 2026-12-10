# NPR Ateliê

**Mais fácil:** baixe `catalogo-npr.html` e abra com dois cliques em um navegador
moderno com WebGL. A versão autocontida inclui o Three.js e funciona sem internet
ou servidor. Para regenerar após editar: `node npr-atelier/build-standalone.mjs`.

Catálogo interativo em português com dez estudos originais de renderização:
cel-shading, rim light, flat shading, outline/inverted hull, cross-hatching,
halftone, hand-painted, painterly/sumi-e, HD-2D e stylized PBR.

Da raiz do repositório, sem instalar dependências:

```sh
python -m http.server 8770 --bind 127.0.0.1
```

Abra `http://localhost:8770/npr-atelier/`. É necessário servir a **raiz**:
o import map reutiliza o Three.js vendorizado em `auralis/vendor/`, sob licença
MIT. Não abra pelo protocolo `file://`. As fontes externas são opcionais:
há fontes de sistema como fallback; o 3D não depende de CDN ou APIs.

## Usar

- Arraste qualquer estudo ou use as setas do teclado quando estiver focado.
- Filtre por família e abra **Explorar** para comparar com iluminação contínua.
- No laboratório, ligue/desligue cel-shading, outline e rim light; altere a
  paleta e a direção da luz; copie o prompt da sua combinação.
- **Pausar rotação** controla todas as cenas. A preferência de movimento
  reduzido do sistema inicia a página pausada.

Um único contexto WebGL alimenta canvases 2D; somente cenas visíveis são
renderizadas, com resolução limitada. O HD-2D usa um sprite pixel art original
num diorama 3D. Textura pintada e sumi-e são estudos procedurais, identificados
como aproximações; não usam capturas dos jogos, modelos externos ou IA.

Validação de dados e prompts: `node --test npr-atelier/styles.test.mjs`.
