# NPR Ateliê

**Mais fácil:** baixe `catalogo-npr.html` e abra com dois cliques em um navegador
moderno com WebGL2 e DecompressionStream (Chrome, Edge, Firefox ou Safari atuais).
A versão autocontida inclui o Three.js e funciona sem internet ou servidor.
Tem aproximadamente 34 MB, pois inclui também o personagem animado completo.
Para regenerar após editar: `node npr-atelier/build-standalone.mjs`.

Para que os links entre o catálogo e o Arqueiro 3D funcionem sem internet,
baixe [`catalogo-npr.html`](catalogo-npr.html) e [`arqueiro.html`](arqueiro.html)
e salve os dois arquivos na mesma pasta.

Catálogo interativo em português com onze estudos originais de renderização:
cel-shading, rim light, flat shading, outline/inverted hull, cross-hatching,
halftone, hand-painted, painterly/sumi-e, HD-2D, 2.5D ilustrado e stylized PBR.

## Oficina de personagens: Lino Ponta-de-Folha

Abra [Arqueiro 3D](arqueiro.html) com dois cliques, sem servidor nem internet.
A prancha original está disponível em [SVG](assets/arqueiro-conceito.svg) e
[PNG](assets/arqueiro-conceito.png). No visualizador, gire e aproxime a câmera,
teste **Atirar flecha** e use **Exportar GLB** para baixar a escultura em cores.
O acabamento NPR e a animação do visualizador não são incluídos no GLB.

Regenere o HTML com `node npr-atelier/build-arqueiro.mjs`. O arquivo incorpora
a arte e o Three.js r180, inclusive o GLTFExporter oficial sob licença MIT.

## Heróis medievais, sem pixel art

A seção **Heróis medievais** traz paladino, arqueira e mago em ilustrações
vetoriais originais, incorporadas ao arquivo e rasterizadas em 880 × 1280.
O grupo habita um diorama 3D com portal de pedra, árvores e vegetação.
Selecione cada herói ou o grupo completo; alterne ilustração HD / pixel e
amanhecer / luar, gire o cenário e copie o prompt do visual escolhido.
A comparação pixel usa a mesma arte reduzida a 44 × 64, com filtro nearest;
não é uma animação de pixel art desenhada quadro a quadro. O estudo clássico
de HD-2D agora traz a arqueira em pixel art. Tecnicamente, a versão
sem pixels é 2.5D ilustrado, uma extensão da mistura de personagens 2D e mundo 3D.

## Oito desenhos 2D independentes

RPG ilustrado, chibi, anime de aventura, cartoon ocidental, HQ sombria,
livro de contos, recorte gráfico e fantasia em nanquim. Cada desenho tem
geometria vetorial independente, com outra pose, anatomia, figurino e
construção de linha — não são filtros ou recolorizações da mesma arte.
Cada cartão tem um personagem próprio; ao selecioná-lo, ele ocupa o
diorama sozinho, em HD ou pixel. Os retratos do elenco original voltam
ao paladino, arqueira e mago de RPG. Texturas HD são geradas só ao abrir
o desenho; não há serviço de imagens, CDN ou downloads.

## Cinco arquétipos nos estudos 3D

Cada estudo agora usa um só herói, alternando paladino, arqueira, mago,
bárbaro e cavaleiro. O paladino usa o GLB texturizado enviado por Isabela;
os demais são esculturas 3D originais de primitivas, não sprites;
cel-shading, Fresnel, inverted hull e os demais shaders continuam reais.
Os dois lados de cada comparação usam o mesmo personagem. O laboratório
usa o mago, e o herói de abertura é o paladino. A versão anterior com a
raposa foi substituída, conforme o pedido.

## Seu paladino: 70 animações e duas referências

`assets/paladin-animated.glb` é o arquivo `20261210_1107_hunyuan_collar.glb`
enviado por Isabela, preservado byte a byte: 25 juntas, textura incorporada
e 70 clips. Ele substitui o modelo estático anterior. O FBX separado não é
necessário para reproduzir esses clips. O GLTFLoader e SkeletonUtils oficiais
do Three.js r180 estão em `vendor/`, sob licença MIT. O modelo é clonado com
o esqueleto independente para cada estudo; tanto o shader principal quanto
o inverted hull deformam vértices e normais pelos mesmos ossos. Texturas de
cor e normal map, quando presentes no material, continuam suportadas.

O modelo substitui o paladino nas cenas 3D e nas comparações, mas não altera
os oito desenhos 2D. A nova seção permite ligar cel-shading, inverted hull e
rim light separadamente, mudar a luz, ver sem efeitos, restaurar e copiar o
prompt. O seletor lista os 70 nomes originais; há atalhos para guarda, combo,
soco e defesa, pausa/reprodução e velocidades de 0,5× a 2×. A seleção controla
todos os estudos do paladino, inclusive as comparações, sem recarregar o GLB.
Os movimentos repetem em loop, com deslocamento horizontal dos quadris
centralizado no pedestal; saltos e deslocamento vertical são mantidos.
A câmera se afasta automaticamente conforme a altura máxima do clip inteiro,
mantendo os ataques aéreos e o pedestal visíveis, inclusive em tela estreita.
As duas imagens enviadas ficam ao lado. A textura original permanece
presente, inclusive sua iluminação já pintada; os efeitos NPR são adicionais.
O builder comprime o GLB sem perdas com gzip e o incorpora uma única vez no
HTML, fora dos módulos base64, evitando uma segunda codificação do binário.
O navegador o descomprime em memória. Imagens e módulos também são incorporados;
não há arquivos externos. Os scripts Godot e FBX não são executados no navegador.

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
- **Pausar rotação** controla o giro de todas as cenas, independentemente das
  animações. **Pausar animação** congela os ossos sem travar o arraste ou os efeitos.
  A preferência de movimento reduzido inicia giro e animação pausados.

Um único contexto WebGL alimenta canvases 2D; somente cenas visíveis são
renderizadas, com resolução limitada. O HD-2D usa um sprite pixel art original
num diorama 3D. Textura pintada e sumi-e são estudos procedurais, identificados
como aproximações; não usam capturas dos jogos. O GLB do paladino e as duas
referências são os arquivos enviados pela usuária, não modelos gerados aqui.

Validação de dados, prompts e HTML offline:
`node --test npr-atelier/*.test.mjs`.
