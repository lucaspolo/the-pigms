# The Pigms

Um jogo de vida no estilo The Sims com os porquinhos da Joli Farm: crie a família, construa a casa, compre os móveis com o saldo de P$ 20.000 e cuide do dia a dia (comer, dormir, tomar banho, se divertir, conversar, trabalhar e pagar as contas).

Feito em three.js, sem servidor, para o navegador do computador e do celular.

## Rodar

```sh
npm ci
npm run dev        # servidor de desenvolvimento
npm test           # testes do núcleo
npm run build      # dist/, o que vai para o GitHub Pages
npm run check      # lint, testes e build
npm run build:previa  # dist-previa/the-pigms.html, o jogo inteiro num arquivo só
```

## Publicar no GitHub Pages

O workflow `.github/workflows/pages.yml` confere (lint, testes, build) e publica a cada push na `main`. Para ligar, no repositório: **Settings > Pages > Source: GitHub Actions**. O build usa caminhos relativos, então funciona em `usuario.github.io/the-pigms/` e num domínio próprio (um arquivo `public/CNAME` com o domínio, como o `fazendinha.lucaspolo.dev` da Joli Farm).

## Como jogar

| | Computador | Celular |
|---|---|---|
| Usar um móvel, falar com alguém | Clique nele e escolha no menu em roda | Toque |
| Andar | Clique no chão | Toque no chão |
| Câmera | Arrastar, WASD ou setas; roda do mouse; Q e E giram | Arrastar, pinça, botões |
| Velocidade | 0 a 3 e espaço | Botões do alto |
| Girar móvel | R | Botão Girar |

Os modos Comprar e Construir param o tempo. O plano do jogo está em [`docs/PLANO.md`](docs/PLANO.md).
