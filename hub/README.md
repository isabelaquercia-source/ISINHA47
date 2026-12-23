# Central ISINHA — Hub

Casa web do ISINHA47: painel do dia, widgets (anotar, marcar, lembretes,
atividades) e portais para cada interface já existente no repositório.

Tudo fica no `localStorage` do navegador. Sem dependências de instalação.

## Executar

Sirva a **raiz do repositório**, para os portais abrirem as pastas vizinhas:

```bash
python3 -m http.server 8790 --bind 127.0.0.1 --directory .
```

Abra http://127.0.0.1:8790/hub/

(Atalho a partir desta pasta: `npm start`.)

## Testes

```bash
node --test hub/core.test.js
```

## O que tem agora

- Painel com saudação, resumo do dia e seis widgets.
- Portais com ícone, grupo, tipo e “onde se encaixa”.
- Busca e filtro pelos dez grupos (Hub, Pages, Estúdio, Atlas, Laboratório,
  Playground, Montador, Prancha, Arena, Radar).
- Salas futuras visíveis na lateral, ainda fechadas.

Estúdio, Pages, Biblioteca, Mapa e Radar entram depois, a partir desta casca.
