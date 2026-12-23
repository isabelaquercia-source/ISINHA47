# Mundo em Peças

Uma coleção de 12 quebra-cabeças ilustrados em português do Brasil, sem
instalação e sem dependências. Escolha um tema e uma dificuldade (3 × 3, 4 × 4
ou 5 × 5). Arraste as pecinhas, ou selecione uma e toque no quadrado certo.
Com o teclado, use Tab e Enter para selecionar a peça e as setas para encontrar
o quadrado.

**Ver imagem** mostra o desenho no tabuleiro. No fim, veja as estrelas e vá para
o próximo tema. O melhor tempo e a maior pontuação de cada tema e dificuldade
ficam no navegador quando o armazenamento local está disponível.

Da raiz do repositório:

    python -m http.server 8775 --bind 127.0.0.1
    node quebra-cabeca-temas/smoke.mjs

Abra http://127.0.0.1:8775/quebra-cabeca-temas/ ou abra o arquivo
index.html diretamente. O teste usa Node 22+ e Chrome/Chromium; ajuste
CHROME_PATH se o navegador estiver em um local diferente.
