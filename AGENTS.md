# Agent notes — ISINHA47

## HTML demos / jogos no celular

Quando entregar um HTML jogável ou visualizável:

1. **Sempre** incluir na primeira resposta um **link markdown azul clicável** (texto tipo “JOGAR …”), não só URL dentro de bloco de código — no Cursor mobile o code fence corta a URL.
2. Preferir nesta ordem:
   - `https://isabelaquercia-source.github.io/ISINHA47/<pasta>/` (se Pages estiver ativo)
   - senão `https://htmlpreview.github.io/?https://raw.githubusercontent.com/isabelaquercia-source/ISINHA47/<branch>/<pasta>/index.html`
3. **Nunca** apresentar `github.com/.../blob/.../index.html` ou Raw/Download como forma de “abrir o jogo”.
4. Não dependa de `http://127.0.0.1` como único jeito — isso não funciona no iPhone.
5. Jogos Three.js devem vendorizar a lib na pasta do jogo (`vendor/three.min.js`). htmlpreview costuma bloquear CDN externo (`THREE is not defined`).
6. Hub principal: `hub/` (Central ISINHA). Atalho simples de demos no celular: `hub.html` via htmlpreview.
