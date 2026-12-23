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

São 14 atividades: os 12 jogos do portal original, agora em português,
mais **Ateliê das cores** (com desfazer e download PNG) e **Ligue as estrelas**.
Perguntas e palavras foram adaptadas para crianças pequenas; um adulto pode ler
as instruções junto. Favoritos e categorias ajudam a escolher a brincadeira.

A abertura animada pode ser pulada ou revista pelo rodapé. O som começa
desligado em novos navegadores; o botão no topo liga os efeitos.

A estrelinha com **psiu…** abre uma surpresa: o fundo escurece, Mochi flutua
e a menina aparece abraçando o amiguinho roxo. O botão de voltar ou Escape
fecha a cena. O bichinho original do jogo de carinho foi preservado; Mochi
não o substitui. Não há mais uma chamada de “Brincar com o Mochi” na página.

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
14 jogos em desktop, tablet, celular e tela de 320 px, confere imagens, ausência
de rolagem horizontal, foco após a abertura e erros de console. Também abre o
HTML diretamente por `file://`. Não é uma simulação de partidas completas de
todos os jogos.

## Edição

O HTML é a fonte editável e o arquivo de distribuição. O segundo bloco de CSS
contém o redesign. `META` configura nomes, descrições e categorias; `GAMES`
registra os jogos. `ART` contém as duas imagens embutidas (menina ilustrada e
Mochi extraído do HTML fornecido); `ART.hug` contém a nova cena ilustrada do
abraço. Não há etapa de build.
