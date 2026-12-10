# Ateliê de heróis

Catálogo em português de cinco personagens 3D originais, modelados inteiramente
em código: mago, bárbaro, paladino, arqueiro e cavaleiro. A equipe aparece lado
a lado, com equipamentos, silhuetas e paletas próprios. Controles de proporção
(2 a 7 cabeças), três anatomias, três rostos, três níveis de detalhe e três espessuras de traço,
além de quatro direções prontas, mudam os modelos, não apenas as cores.

A abertura já mostra o herói de fantasia com anatomia adulta: tórax em V,
rosto alongado e mandíbula definida, olhos menores, mãos com dedos separados,
botas menores e ombreiras angulares. A anatomia pode ser trocada sem mudar a
altura, para distinguir esse redesenho de apenas esticar um boneco chibi.

Onze estudos no boneco escolhido: combinação anime, cel-shading, rim
light, flat shading, outline, hatching, halftone, textura pintada, painterly /
sumi-e, HD-2D e stylized PBR.

## Abrir

Baixe **index.html** e abra diretamente no Chrome, Edge, Firefox ou Safari
recente, com WebGL 2 disponível. Não precisa de servidor, internet ou instalar
dependências. O visualizador de anexos pode restringir WebGL e downloads;
nesse caso, abra o arquivo baixado no navegador.

- Arraste para girar; role ou use os botões para aproximar.
- Com o canvas em foco: setas esquerda/direita giram; cima/baixo e +/− dão zoom;
  Home restaura a vista.
- Explore os cartões e filtros; compare cada estudo com a iluminação suave.
- Alterne corpo inteiro / rosto, movimento e giro automático.
- Salve a imagem atual em PNG (inclui a comparação, quando ativa).
- Salve a equipe inteira em PNG ou escolha uma classe para explorar em 3D.
- No celular, deslize horizontalmente a equipe, sem alargar a página.

## Desenvolvimento

Edite `character.js`, `app.js` e `index.template.html`, não o HTML gerado.
Recompile e teste, sem instalar dependências:

```sh
node catalogo-boneco/build.mjs
node --test catalogo-boneco/catalog.test.mjs
```

O build incorpora o Three.js já versionado em `auralis/vendor`, com sua licença
MIT. Dois módulos Blob locais permitem abrir o arquivo em `file://`, sem
buscar modelos, texturas, fontes ou bibliotecas na rede. Há somente um contexto
WebGL: ele gera as miniaturas sequencialmente e depois anima a cena principal.
A animação pausa fora da tela e respeita a preferência por movimento reduzido.

## O que cada estudo demonstra

Cel-shading quantiza a iluminação; rim light usa o ângulo da normal com a
câmera; flat shading reconstrói normais por face; outline desenha uma segunda
casca pelo avesso; hatching e halftone geram padrões no fragment shader.
Textura pintada e sumi-e são **aproximações procedurais**, não texturas de um
artista. HD-2D usa um sprite de baixa resolução gerado a partir do próprio
modelo, em um cenário tridimensional. Stylized PBR usa MeshStandardMaterial,
com metalicidade e rugosidade diferentes para metal, roupa e pele.

Os títulos de jogos são referências de linguagem, não promessas de equivalência
visual nem reproduções de seus modelos ou shaders. O personagem é um estudo
procedural, não um asset de produção rigado.
