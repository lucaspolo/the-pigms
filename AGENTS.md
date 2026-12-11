# The Pigms

Um jogo de vida no estilo The Sims com os porquinhos da Joli Farm (`lucaspolo/joli-farm`): a família mora num lote de 20 × 16 ladrilhos, o jogador constrói a casa (paredes nas arestas dos ladrilhos, portas, janelas, pisos), compra os móveis e cuida das necessidades dos porquinhos, que também fazem coisas sozinhos (o livre-arbítrio). O plano, com os números e o roteiro das próximas versões, está em `docs/PLANO.md`.

## Stack

| Peça | O quê |
|---|---|
| Build | Vite 8, com `base: './'` (GitHub Pages em qualquer pasta) |
| 3D | three.js 0.187, com a luz e a cor da r128 (`src/render/luz-r128.js`, copiado da Joli Farm) |
| Fontes | Bagel Fat One e Rubik (@fontsource, só o latino) |
| Testes | Vitest (núcleo, no node) |
| Publicação | `.github/workflows/pages.yml` |

## Como o código está montado

```
src/
  main.js              # a tela inicial (criar a família, continuar), o J (o jogo vivo) e o laço
  nucleo/              # puro (sem DOM nem three.js), com teste
    dados.js           #   os números: lote, obras, pisos, móveis (CATALOGO), necessidades, ações, sociais, carreiras, contas
    lote.js            #   as arestas, o giro dos móveis, as vagas, o Mapa (quem ocupa cada ladrilho), dentro de casa, podeColocar
    rota.js            #   o A* em oito direções, sem atravessar parede, janela, móvel nem canto
    necessidades.js    #   o que cai por hora, o humor, a urgência e a nota do livre-arbítrio, o treino das habilidades
    estado.js          #   o save: novoJogo (com a casinha pronta), carregar (com conserto), salvar
  render/
    voxels.js, luz-r128.js  # copiados da Joli Farm
    porquinhos.js      #   o vPorco e os modelos da família da Joli (FAMILIA_JOLI), copiados de src/render/modelos.js de lá
    moveis.js          #   os móveis em cubinhos, 16 por ladrilho, com a frente para +z
  jogo/
    cena.js            #   renderizador, câmera isométrica que gira de 90 em 90 graus, luz do dia, tela para chão
    mundo.js           #   o desenho do lote: chão, calçada, rua, árvores, pisos, paredes recortadas, portas que abrem, móveis, fantasmas
    porco.js           #   o boneco (a classe Porco da Joli Farm) com andar, sentar, deitar, os gestos e o losango
    viver.js           #   o modo Viver: relógio, necessidades, fila, ações (geradores), livre-arbítrio, social, emprego, contas, pizza
    construir.js       #   cômodo, parede, porta, janela, piso, demolir
    comprar.js         #   catálogo, fantasma, girar, mudar de lugar, vender
    interface.js       #   HUD, painel da família, fila, menu em roda, janelas, avisos, balões e emojis
    entrada.js         #   toque, mouse, pinça, teclado
    retratos.js        #   o rosto de cada modelo, desenhado uma vez num palco à parte
tests/unit/            # Vitest
scripts/previa.js      # junta o build num arquivo só (npm run build:previa)
```

## Modelo de dados

```
S (o save, localStorage "thePigms.v1")
├── versao, familia, dinheiro, min (minutos do jogo desde a meia-noite do dia 1)
├── paredes { "hX,Z" | "vX,Z": { t: parede | porta | janela } }
├── pisos { "x,z": tipo }
├── objetos [{ id, tipo, x, z, rot }]          (x, z: o canto de cima, à esquerda, da pegada já girada)
├── porcos [{ id, nome, modelo, cor, pos, ang, nec{7}, hab{3}, habP{3}, emprego?, amizade{id: n} }]
├── contas [{ valor, chegou }], proxContas, pizzas [{ chega, porco }]
├── opcoes { autonomia, acelerar, paredes }
└── stats { gasto, ganho, dicas }, proxId
```

- ⚠️ `carregar` (`estado.js`) só deixa passar os campos que conhece. Campo novo no save sem entrar ali some ao abrir.
- ⚠️ O giro é o do three.js (`rotation.y = rot · 90°`): a frente (+z) vira +x com rot 1. `paraMundo`, `vagasNoMundo` e o desenho (`mundo.js`) usam a mesma conta; o teste "o giro leva a frente do móvel para o lado certo" pega.
- A aresta horizontal "hX,Z" fica entre o ladrilho (X, Z - 1) e o (X, Z); a vertical "vX,Z" entre (X - 1, Z) e (X, Z).

## Como uma ação funciona

Cada ação é um gerador (`function*` em `viver.js`) que entrega ordens ao laço: `{ ir: ladrilhos }` (rota até o mais perto, devolve false sem caminho), `{ andar: [x, z] }` (reto, para entrar na vaga), `{ fazer: { dur, ate, ef, gesto, ... } }` (os efeitos por hora) e `{ minutos }`. A vaga do móvel é reservada em `pegarVaga` e solta em `soltar`, que também levanta o porquinho e tira ele de dentro do móvel. Cancelar é o `return()` do gerador; quem precisa limpar algo usa `try/finally` (o social solta o outro porquinho assim).

- A ação mandada pelo jogador passa na frente da que o porquinho escolheu sozinho (`mandar`). A `fixa` (trabalho, desmaio, a espera do social) não é largada pelo livre-arbítrio.
- Ação nova de móvel: uma linha em `ACOES` (com o `anuncio`, se o livre-arbítrio deve escolher ela), o nome dela no `acoes` do móvel em `CATALOGO`, e um gerador em `defDe` se ela não for a simples (`usar`).

## O que toda mudança confere

As mesmas quatro conferências da Joli Farm:

1. **Colisão:** ninguém anda nem para dentro de parede ou móvel. Quem anda vai pela `rota`; a casa que muda chama `J.viver.casaMudou()`, que tira quem ficou preso.
2. **Computador e celular:** toda janela, menu e painel novo cabe em 1280 × 800, 360 × 780 e 780 × 360.
3. **O jogo abre:** o save velho ou estragado é consertado pelo `carregar` (o teste "salva e carrega igual, e conserta o save estragado").
4. **Desempenho:** nada de luz nova do three.js (a luminária e as telas brilham com material sem sombreamento), geometria repetida vem do cache (`geo` em `voxels.js`).

## Armadilhas

- Os modelos dos porquinhos são cópias da Joli Farm. Mudou um desenho lá, traga para cá.
- O tempo para no Comprar, no Construir e com uma janela aberta (`quadro` em `main.js`).
- A TV procura um assento virado para ela e com visão livre (`seVe` em `viver.js`): sem isso, o porquinho assistia sentado na privada do outro lado da parede.
- Assento novo (ou desenho de assento mudado): o `assento` é o alto da almofada e o `encosto` a face do encosto, medidos no desenho de `moveis.js`. O teste `tests/unit/assentos.test.js` mede os dois no desenho; sem eles certos, o porquinho afunda na almofada ou senta com as costas dentro do móvel.
- A ação que o jogador manda dura o tempo dela; a que o porquinho escolhe sozinho acaba quando a necessidade enche (`ateDe`).

## Comandos

```sh
npm ci
npm run dev
npm run lint
npm test
npm run build
npm run check          # lint, testes e build
npm run build:previa   # dist-previa/the-pigms.html, tudo num arquivo
```

Para os testes no navegador: `?leve` abre o jogo com o desenho mais simples, e `window.__pigms` é o jogo vivo (`__pigms.viver.passo(minutos, segundos)` anda o tempo sem esperar).
