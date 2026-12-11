# The Pigms: plano

Um jogo de vida no estilo The Sims com os porquinhos da Joli Farm. O jogador cria a família, constrói a casa num lote vazio, compra os móveis com o saldo da família e cuida do dia a dia dos porquinhos: comer, dormir, tomar banho, se divertir, conversar, trabalhar e pagar as contas.

Roda no navegador (three.js, sem servidor), publicado no GitHub Pages, no computador e no celular.

## 1. Pilares

1. **A casa é do jogador.** Paredes, cômodos, portas, janelas e pisos desenhados com o mouse ou o dedo, como no modo Construir do The Sims.
2. **Os porquinhos têm vontade própria.** Cada um tem necessidades que caem com o tempo e, sem ordem do jogador, escolhe sozinho o que fazer (o livre-arbítrio), mas o jogador pode mandar e enfileirar ações.
3. **O dinheiro aperta.** O saldo inicial dá para uma casinha e o básico; o resto vem do emprego, e as contas chegam de três em três dias.
4. **A família é a da Joli.** Os modelos são os mesmos da Joli Farm (Ed, Beto, Dani, Hud, Pelúcio, Milton, Patrinho, Maurinho, Popo, Popi), e os empregos são nos negócios deles: o Joli Market do Beto, a Joli Coffee do Pelúcio e o escritório do Maurinho.

## 2. O protótipo (v0.1)

O que esta primeira versão entrega, de ponta a ponta:

| Sistema | No protótipo |
|---|---|
| Tela inicial | Criar a família (1 a 4 porquinhos, dos modelos da Joli ou um novo com a cor do macacão), nome da família, terreno vazio ou casinha pronta; continuar o jogo salvo |
| Saldo | P$ 20.000 no começo (os pigreais). Construir, comprar, comida e contas descontam; o salário entra |
| Lote | 20 × 16 ladrilhos, com calçada e rua na frente e a caixa de correio fixa |
| Construir | Cômodo (retângulo de paredes), parede (linha reta), porta, janela, piso (madeira, cerâmica, carpete, ladrilho xadrez, pedra), demolir com reembolso |
| Comprar | 25 móveis em voxel, em 7 categorias, com preço, giro em quatro direções, mover e vender (de volta 80%) |
| Viver | 7 necessidades, humor, menu de ações em roda, fila de até 6 ações, livre-arbítrio, rota com A* desviando de paredes e móveis |
| Tempo | Relógio com dia da semana, pausa e três velocidades; dia e noite na luz; acelera sozinho com todo mundo dormindo ou no trabalho |
| Emprego | 3 carreiras com 5 cargos cada, horário, salário, desempenho pelo humor, promoção pela habilidade, demissão |
| Habilidades | Culinária, Lógica e Carisma (0 a 10), treinadas nos móveis |
| Social | Conversar, contar piada, abraçar e fazer cócegas entre os porquinhos da casa; amizade de -100 a 100; telefone para os amigos de fora |
| Contas | De 3 em 3 dias, pelo valor da casa; pagas na caixa de correio; atrasadas, um móvel é levado |
| Paredes | Altas, recortadas (as da frente baixam, como no The Sims) e baixas; câmera gira de 90 em 90 graus |
| Save | No aparelho (localStorage), salvando sozinho |

Fica para depois (seção 5): visitas, Ambiente, incêndio e reparos, carros dos empregos, crianças, segundo andar, fotos.

## 3. Os sistemas e os números

### 3.1 Tempo

- 1 minuto do jogo por segundo de verdade na velocidade 1 (como o The Sims). Velocidades: pausa, 1 (1 min/s), 2 (3 min/s), 3 (10 min/s).
- Com todo mundo dormindo ou no trabalho, o jogo vai sozinho para a velocidade 3 (dá para desligar no menu).
- O dia começa na segunda, às 8h. Os modos Construir e Comprar pausam o tempo.
- A luz acompanha a hora: manhã dourada, meio-dia branco, fim de tarde laranja, noite azul. As luminárias acendem de noite (brilho desenhado, sem luz nova do three.js, pela lição de desempenho da Joli Farm).

### 3.2 Necessidades (0 a 100)

| Necessidade | Cai por hora (acordado) | Sobe com |
|---|---|---|
| Fome | 6 (3 dormindo) | Lanche, refeição, pizza |
| Energia | 4 | Dormir, cochilar |
| Conforto | 5 em pé, sobe sentado | Sofá, poltrona, cadeira, cama, banheira |
| Higiene | 3,5 | Chuveiro, banheira, pia |
| Bexiga | 7 (sobe mais depressa depois de comer) | Privada |
| Diversão | 5 | TV, som, computador, xadrez, livro, piada |
| Social | 3,5 | Conversar, abraçar, piada, telefone |

**Humor** é a média ponderada (-100 a 100). O losango em cima do porquinho escolhido muda de verde para amarelo e vermelho com ele.

**No zero** (sem morte, são pelúcias): bexiga, um acidente (uma poça para limpar e a higiene despenca); energia, dorme no chão; fome, desmaia e acorda fraco. Abaixo de 20, o porquinho reclama num balão.

### 3.3 Livre-arbítrio

Sem nada na fila, cada porquinho dá uma nota a toda ação possível na casa:

nota = Σ (o que a ação promete para a necessidade × urgência dela) ÷ (1 + distância ÷ 12)

A urgência cresce rápido conforme a necessidade cai (quadrática, e dobra abaixo de 25). Ele escolhe entre as três melhores, com sorte proporcional à nota. A ordem do jogador sempre passa na frente da escolha dele, e a ação que ele escolheu sozinho é largada quando o jogador manda outra.

### 3.4 Ações (as principais)

| Móvel | Ações | Duração (min do jogo) |
|---|---|---|
| Geladeira | Fazer um lanche (P$ 5), Preparar uma refeição (P$ 15, precisa do fogão, treina Culinária) | 15 / 60 |
| Fogão | Usado pela refeição | |
| Mesa e cadeira | Comer sentado (+Conforto), Sentar | |
| Cama | Dormir (até a energia encher), Cochilar | 480 / 60 |
| Privada | Usar | 8 |
| Chuveiro / Banheira | Tomar banho | 20 / 40 |
| Pia | Lavar as mãos | 3 |
| Sofá / Poltrona | Sentar, Cochilar | |
| TV | Assistir (sentado se houver assento virado para ela) | até 120 |
| Som | Dançar | até 90 |
| Computador | Jogar, Procurar emprego, Estudar (Lógica) | |
| Xadrez | Jogar xadrez (Lógica) | 60 |
| Estante | Ler um livro, Estudar culinária | 60 |
| Espelho | Ensaiar discurso (Carisma) | 60 |
| Telefone | Ligar para um amigo (Social), Pedir pizza (P$ 40) | 30 / 45 |
| Guarda-roupa | Mudar o visual (a cor do macacão) | 5 |
| Caixa de correio | Ler o jornal (empregos), Pagar as contas | 10 / 5 |
| Outro porquinho | Conversar, Contar piada, Abraçar (amizade 20+), Fazer cócegas | 15 a 30 |

### 3.5 Emprego

Três carreiras, uma por negócio da família. Cada cargo tem horário, salário por dia e a habilidade que a promoção pede.

| Cargo | Joli Market (Beto) | Joli Coffee (Pelúcio) | Escritório do Maurinho |
|---|---|---|---|
| 1 | Repositor, 8h-14h, P$ 120 | Atendente, 7h-13h, P$ 110 | Estagiário, 9h-15h, P$ 130 |
| 2 | Caixa, Carisma 1, P$ 180 | Barista, Culinária 1, P$ 170 | Desenhista, Lógica 1, P$ 200 |
| 3 | Subgerente, Carisma 3, P$ 260 | Torrador, Culinária 3, P$ 250 | Projetista, Lógica 3, P$ 290 |
| 4 | Gerente, Carisma 5, P$ 380 | Chef de cafés, Culinária 5, P$ 360 | Arquiteto, Lógica 5, P$ 420 |
| 5 | Sócio do Beto, Carisma 7, P$ 520 | Sócio do Pelúcio, Culinária 7, P$ 500 | Sócio do Maurinho, Lógica 7, P$ 580 |

- Trabalha de segunda a sexta. Uma hora antes, um aviso; na hora, o porquinho larga o que faz e sai pela calçada.
- O desempenho do dia vem do humor na saída (e cai muito com falta). Com 100 e a habilidade pedida, é promovido; com -100, é demitido.
- Volta cansado, com fome e precisando de banho, e o salário entra.

### 3.6 Habilidades

Culinária, Lógica e Carisma, de 0 a 10. Cada nível leva mais tempo que o anterior (2 h + 1,5 h por nível). A Culinária deixa a refeição mais forte.

### 3.7 Dinheiro e contas

- Saldo inicial P$ 20.000 por família.
- Construir: parede P$ 25 por trecho, porta P$ 150, janela P$ 100, piso de P$ 8 a P$ 20 o ladrilho. Demolir devolve tudo.
- Móveis de P$ 60 a P$ 1.500; vender devolve 80%.
- Contas de 3 em 3 dias, às 9h: P$ 50 + 1,2% do valor da casa (obras e móveis). Chegam na caixa de correio (a bandeirinha sobe). Com três dias de atraso, a cobrança leva o móvel mais caro que cubra a conta.
- A casinha pronta custa uns P$ 9.000 do saldo inicial.

### 3.8 Social

Amizade de -100 a 100 entre cada par da casa. Conversar e piada sobem; abraço com pouca amizade é recusado e desce. O telefone liga para os amigos de fora (o Beto, o Jaca, a Picoça...), que só sobem o Social.

## 4. Controles

| | Computador | Celular |
|---|---|---|
| Escolher, usar | Clique | Toque |
| Mover a câmera | Arrastar o chão, WASD, setas | Arrastar com um dedo (dois dedos no Construir) |
| Zoom | Roda do mouse | Pinça |
| Girar a câmera | Q e E, botões | Botões |
| Girar o móvel | R, botão | Botão |
| Velocidade | 0, 1, 2, 3 e espaço | Botões |

O menu de ações abre em roda em volta do clique, com as ações que não dá para fazer apagadas e o motivo.

## 5. Roteiro depois do protótipo

**v0.2: a casa viva.** Ambiente (a 8ª necessidade: janelas, plantas, quadros, luz e sujeira por cômodo), papel de parede por lado da parede, tapetes, quadros na parede, desfazer no Construir, cerca e jardim.

**v0.3: a vizinhança.** Visitas tocando a campainha (o Beto, o Jaca, a Picoça, a Lúcia), convidar quem passa na calçada, o caminhão do Joli Market, a van da Joli Coffee e a motinha do Maurinho buscando para o trabalho (modelos da Joli Farm).

**v0.4: o que dá errado.** Incêndio no fogão com pouca Culinária, móveis que quebram e reparo, louça suja e lixo, a Luma que faz bagunça.

**v0.5: a família cresce.** Romance e casamento, bebês e crianças (o Hud como criança), escola, aniversários e envelhecimento.

**v0.6: a casa cresce.** Segundo andar com escada, telhado, mais lotes e um bairro.

**v1.0:** sons e música (o Som da Joli Farm), fotos para o álbum, conquistas, PWA para instalar no celular e jogar sem internet, como a Joli Farm.

## 6. Perguntas para o Lucas

1. O nome do dinheiro: P$ (pigreais) está bom, ou prefere outro (pigoleões, porcoins)?
2. A família da Joli entra como está (nomes e roupas fixos) ou o jogador deve poder criar porquinhos livres desde o começo? O protótipo faz os dois.
3. Repositório próprio (lucaspolo/the-pigms, com domínio como o fazendinha.lucaspolo.dev) ou uma página no slop?
4. ~~Morte e tristeza ficam de fora (são pelúcias), ou quer algum castigo mais forte para necessidade zerada?~~ Decidido: sem castigo forte. Necessidade zerada fica no que está na seção 3.2 (o acidente, dormir no chão, o desmaio).
