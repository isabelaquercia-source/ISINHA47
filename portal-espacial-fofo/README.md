# Portal Espacial Fofo

Abra **index.html** no navegador. É um arquivo independente: imagens, estilos,
sons e jogos estão incorporados. Funciona sem internet, sem instalação e sem
bibliotecas externas. Para compartilhar, envie somente esse HTML.

Também pode ser servido pela raiz do repositório:

```sh
python -m http.server 8768 --bind 127.0.0.1
```

Abra `http://127.0.0.1:8768/portal-espacial-fofo/`.

## Brincadeiras

São 16 entradas no catálogo: os 12 jogos do portal original, agora em português,
mais **Ateliê das cores** (com desfazer e download PNG), **Ligue as estrelas**,
**Confeitaria Lunar** e o hub **Aventura da Dupla** em **Multiplayer**.
Perguntas e palavras foram adaptadas para crianças pequenas; um adulto pode ler
as instruções junto. Favoritos e categorias ajudam a escolher a brincadeira.

Na **Confeitaria Lunar**, escolha a massa, gire o prato arrastando ou usando
os botões de seta, e coloque o creme e os enfeites. Sirva o bolo ao Mochi
para marcar pontos; preencher todos os espaços e usar os três tipos de
enfeite rende 100 pontos. Não há cronômetro.

Em **Multiplayer → Aventura da Dupla**, vocês podem escolher Jardim dos
Segredos, Ilha das Estrelas, Cafeteria Maluca ou **Beyblade: Pião Estelar**.
No Beyblade, duas pessoas jogam na mesma tela, sem internet.
O pião rosa se move com **W A S D** e o azul com as
**setas**. Em telas de toque, cada pessoa segura as setas do seu lado.
Empurre o outro pião para fora da arena ou deixe o giro dele acabar primeiro.
Quem vencer duas rodadas ganha a partida; empates não contam. O placar vale
só para a partida atual.

A abertura animada pode ser pulada ou revista pelo rodapé. O som começa
desligado em novos navegadores; o botão no topo liga os efeitos.

Ao voltar da primeira brincadeira, uma surpresa sem texto nem botão escurece
a página suavemente: a menina aparece atrás da Lua, abraça o Mochi, solta o
amigo para uma pirueta e desaparece. Tudo volta ao normal após 6,8 segundos;
toque ou Escape encerram antes. As próximas visitas ocorrem a cada quatro
retornos, com intervalo mínimo de 90 segundos. Não existe estrelinha separada.
Mochi também flutua e faz uma pirueta ocasional na página inicial. O bichinho
original do jogo de carinho foi preservado, com respiração e piscadinhas;
Mochi não o substitui. Movimento reduzido mostra um abraço estático e breve.

Os jogos de ação usam um elenco ilustrado compartilhado: coelho astronauta,
menininha astronauta, pedrinhas lunares, estrela alada e bolinha perolada. O
Merge tem ovos, filhotes e animais desenhados, não emojis dependentes do sistema.
Os sprites são desenhados uma vez e reutilizados, assim como os cenários em
camadas. O canvas adapta a resolução ao tamanho real e à densidade da tela
(limite de escala 3 para memória); o observador de tamanho é encerrado ao sair.
Em paisagem de pouca altura, os controles ficam ao lado do jogo. As regras,
velocidades, pontuações e colisões não mudaram.

As cartas da memória usam seis ilustrações SVG leves, independentes de fontes
de emoji. O ateliê tem pincel, canetinha, borracha e carimbos; dez cores,
tamanho ajustável, papéis e desenhos-base de arco-íris/foguete, desfazer e
refazer. Trocar o papel mantém os traços. A borracha apaga só a pintura, não o
desenho-base. O histórico mantém até dez ações; os movimentos são agrupados
por quadro, e a exportação PNG de 800×700 inclui o papel escolhido.

**Para adultos** permite ocultar jogos sem apagá-los e zerar recordes mediante
confirmação. É uma organização da experiência, não um bloqueio de segurança.
O portal mantém a chave de recordes `portal_espacial_fofo_v1` da versão original,
quando aberto na mesma origem. Favoritos e seleção usam
`portal_fofo_preferences`. O navegador pode impedir o armazenamento, especialmente
em modo privado ou em arquivos locais; nesse caso o portal continua funcionando,
mas essas escolhas podem não persistir. O desenho não é salvo automaticamente:
toque em **Guardar desenho** antes de sair da atividade.

## Verificação automatizada

Requer Node 22+ e Chromium/Chrome instalado. Não instala dependências.

```sh
node portal-espacial-fofo/smoke.mjs
```

Se necessário, defina `CHROME_PATH` com o executável do navegador. O teste abre
um Chromium **headless** isolado, com servidor e perfil temporários, valida os
16 entradas do catálogo em desktop, tablet, celular, tela de 320 px e paisagem, com densidades
1/2/3, confere nitidez do canvas, imagens, ausência de rolagem horizontal, foco
e retorno da surpresa, além de erros de console. Também abre o
HTML diretamente por `file://` e faz a receita completa da Confeitaria Lunar
em cada tamanho de tela. O teste também abre os quatro jogos do hub,
joga uma partida de Beyblade pelo teclado, testa dois toques simultâneos
e lança os piões no HTML offline.
Para salvar as prévias desktop e celular, defina `CAKE_SCREENSHOT_DIR` ou
`BEYBLADE_SCREENSHOT_DIR` com um diretório existente.

## Edição

O HTML é a fonte editável e o arquivo de distribuição. O segundo bloco de CSS
contém o redesign. `META` configura nomes, descrições e categorias; `GAMES`
registra as entradas do portal; os cartões de jogos em dupla ficam em
`aventura-da-dupla.html`. O CSS compilado (Tailwind 3.4.17) e a fonte Fredoka
estão em `aventura-da-dupla-assets.css`, com suas licenças.
`ART` contém as duas imagens embutidas (menina ilustrada e
Mochi extraído do HTML fornecido); `ART.hug` contém a nova cena ilustrada do
abraço. `GameArt` centraliza os desenhos vetoriais e seus sprites/cenários
pré-renderizados; `mkCanvas` cuida da resolução adaptativa. Depois de mudar o
hub ou os seus estilos, execute `node portal-espacial-fofo/embed-dupla.mjs`
para atualizar o conteúdo embutido no `index.html`. Não há build para jogar.
