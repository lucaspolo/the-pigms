// Os números do jogo: o lote, o que se constrói, os móveis, as necessidades, as ações, os empregos e as contas.
// Puro (sem DOM nem three.js), para os testes do núcleo.

export const VERSAO = 1;
export const CHAVE_SAVE = 'thePigms.v1';

/** o lote: os ladrilhos em que se constrói; a calçada fica nas linhas logo abaixo (z = H e H + 1), e a rua depois dela */
export const LOTE = { w: 20, h: 16, calcada: 2 };
/** o saldo da família no começo, em pigreais (P$) */
export const SALDO_INICIAL = 20000;
export const MOEDA = 'P$';

/** a altura da parede alta e da baixa, a da porta e a faixa da janela, em ladrilhos */
export const PAREDE = { alta: 1.55, baixa: 0.22, esp: 0.12, porta: 1.18, janela: [0.55, 1.15] };

/** o que custa construir (demolir devolve tudo) */
export const OBRA = { parede: 25, porta: 150, janela: 100 };
export const PISOS = {
  madeira: { nome: 'Madeira', preco: 12, cor: 0xc9935a, cor2: 0xb07d4a },
  ceramica: { nome: 'Cerâmica', preco: 15, cor: 0xece6da, cor2: 0xd8d0c0 },
  carpete: { nome: 'Carpete', preco: 10, cor: 0x9fb7d9, cor2: 0x93abcf },
  xadrez: { nome: 'Ladrilho xadrez', preco: 18, cor: 0xf4efe6, cor2: 0x3b3b46 },
  rosa: { nome: 'Carpete rosa', preco: 10, cor: 0xf3b6c8, cor2: 0xeaa6bb },
  pedra: { nome: 'Pedra', preco: 8, cor: 0xb8b2a6, cor2: 0x9e978a },
  grama: { nome: 'Grama (tirar o piso)', preco: 0 },
};

// As necessidades, de 0 a 100: o nome, quanto cai por hora acordado, o peso no humor e o balão de quando está baixa.
export const NECESSIDADES = {
  fome: { nome: 'Fome', cai: 7, peso: 1.2, icone: '🍎', reclama: ['Tô com fome!', 'Minha barriga roncou...', 'Hora de comer!'] },
  energia: { nome: 'Energia', cai: 4.5, peso: 1.1, icone: '💤', reclama: ['Que sono...', 'Preciso de uma soneca.', 'Bocejo!'] },
  conforto: { nome: 'Conforto', cai: 5, peso: 0.7, icone: '🛋️', reclama: ['Minhas patinhas doem.', 'Queria sentar um pouco.'] },
  higiene: { nome: 'Higiene', cai: 4, peso: 0.9, icone: '🫧', reclama: ['Tô precisando de um banho.', 'Que cheirinho...'] },
  bexiga: { nome: 'Bexiga', cai: 7, peso: 1.1, icone: '🚽', reclama: ['Preciso ir ao banheiro!', 'Ai, ai, ai!'] },
  diversao: { nome: 'Diversão', cai: 6, peso: 0.9, icone: '🎈', reclama: ['Que tédio...', 'Bora fazer algo legal?'] },
  social: { nome: 'Social', cai: 4.5, peso: 0.8, icone: '💬', reclama: ['Queria conversar com alguém.', 'Tô me sentindo sozinho.'] },
};
export const LISTA_NEC = Object.keys(NECESSIDADES);
/** dormindo, a fome e a bexiga caem mais devagar */
export const DORMINDO = { fome: 0.5, bexiga: 0.5, higiene: 0.6, diversao: 0, social: 0.3 };
/** abaixo disso o porquinho reclama num balão */
export const RECLAMA = 20;

export const HABILIDADES = {
  culinaria: { nome: 'Culinária', icone: '🍳' },
  logica: { nome: 'Lógica', icone: '♟️' },
  carisma: { nome: 'Carisma', icone: '✨' },
};
/** horas de treino para passar do nível n ao n + 1 */
export const horasDoNivel = n => 2 + n * 1.5;
export const HAB_MAX = 10;

// Os móveis. w × d são os ladrilhos (d é a profundidade; a frente olha para +z antes do giro), alto a altura do desenho,
// acoes o que o menu oferece, q a qualidade (multiplica o que as ações dão), assento a altura em que se senta (o alto da
// almofada no desenho de moveis.js, em ladrilhos: 7 cubinhos são 7 / 16).
// As vagas: onde o porquinho fica para usar (p, no desenho sem giro, em ladrilhos a partir do canto), de que ladrilhos ele
// chega nela (acesso), para onde olha (olha: 'frente' é +z, 'tras' é -z, 'esq' e 'dir') e como (modo: pe, senta, deita).
// encosto, no assento: onde fica a face do encosto (ou da caixa da privada) no eixo para onde ele olha. O porquinho senta com
// as costas nela, mais para a frente quanto mais gordinho; sem encosto, o meio dele fica em p.
const FRENTE = (w = 1) => Array.from({ length: w }, (_, i) => ({ p: [i + 0.5, 1.22], acesso: [[i, 1]], olha: 'tras', modo: 'pe' }));
export const CATEGORIAS = {
  cozinha: { nome: 'Cozinha', icone: '🍳' },
  banheiro: { nome: 'Banheiro', icone: '🛁' },
  quarto: { nome: 'Quarto', icone: '🛏️' },
  sala: { nome: 'Sala', icone: '🛋️' },
  lazer: { nome: 'Lazer e estudo', icone: '🎮' },
  decoracao: { nome: 'Decoração', icone: '🪴' },
};
export const CATALOGO = {
  geladeira: { nome: 'Geladeira Fresquinha', cat: 'cozinha', preco: 600, w: 1, d: 1, alto: 1.3, acoes: ['lanche', 'refeicao'], vagas: FRENTE(), sobre: 'Lanches e os ingredientes das refeições.' },
  fogao: { nome: 'Fogão Panelinha', cat: 'cozinha', preco: 400, w: 1, d: 1, alto: 0.62, acoes: ['refeicao'], vagas: FRENTE(), sobre: 'Para preparar refeições de verdade.' },
  bancada: { nome: 'Bancada de Azulejo', cat: 'cozinha', preco: 150, w: 1, d: 1, alto: 0.62, acoes: [], vagas: [], sobre: 'Combina com a cozinha. Só enfeita, por enquanto.' },
  mesa: { nome: 'Mesa da Família', cat: 'cozinha', preco: 220, w: 2, d: 1, alto: 0.48, acoes: [], vagas: [], sobre: 'Ponha cadeiras viradas para ela e o almoço é sentado.' },
  cadeira: { nome: 'Cadeira de Madeira', cat: 'cozinha', preco: 80, w: 1, d: 1, alto: 0.7, assento: 6 / 16, conforto: 25, acoes: ['sentar'], vagas: [{ p: [0.5, 0.48], acesso: [[0, 1], [-1, 0], [1, 0]], olha: 'frente', modo: 'senta', encosto: 4 / 16 }], sobre: 'Com uma mesa na frente, o lugar do almoço.' },

  privada: { nome: 'Privada Ploft', cat: 'banheiro', preco: 300, w: 1, d: 1, alto: 0.6, assento: 5 / 16, acoes: ['privada'], vagas: [{ p: [0.5, 0.55], acesso: [[0, 1]], olha: 'frente', modo: 'senta', encosto: 7 / 16 }], sobre: 'Indispensável.' },
  chuveiro: { nome: 'Chuveiro Chuá', cat: 'banheiro', preco: 500, w: 1, d: 1, alto: 1.5, acoes: ['banho'], vagas: [{ p: [0.5, 0.5], acesso: [[0, 1]], olha: 'frente', modo: 'pe' }], sobre: 'Banho rápido.' },
  banheira: { nome: 'Banheira de Espuma', cat: 'banheiro', preco: 900, w: 2, d: 1, alto: 0.5, q: 1.2, acoes: ['banheira'], vagas: [{ p: [1, 0.5], acesso: [[0, 1], [1, 1]], olha: 'dir', modo: 'deita', altura: 0.18 }], sobre: 'Banho demorado, que também descansa.' },
  pia: { nome: 'Pia com Espelhinho', cat: 'banheiro', preco: 150, w: 1, d: 1, alto: 1.1, acoes: ['lavarMaos'], vagas: FRENTE(), sobre: 'Lavar as mãos depois do banheiro.' },

  cama: { nome: 'Cama Soninho', cat: 'quarto', preco: 450, w: 1, d: 2, alto: 0.6, assento: 0.36, q: 1, acoes: ['dormir', 'cochilar'], vagas: [{ p: [0.5, 1.0], acesso: [[-1, 0], [-1, 1], [1, 0], [1, 1], [0, 2]], olha: 'frente', modo: 'deita', altura: 0.36 }], sobre: 'Uma cama de solteiro honesta.' },
  camaCasal: { nome: 'Cama Nuvem de Casal', cat: 'quarto', preco: 1200, w: 2, d: 2, alto: 0.7, assento: 0.38, q: 1.35, acoes: ['dormir', 'cochilar'],
    vagas: [{ p: [0.5, 1.0], acesso: [[-1, 0], [-1, 1], [0, 2]], olha: 'frente', modo: 'deita', altura: 0.38 }, { p: [1.5, 1.0], acesso: [[2, 0], [2, 1], [1, 2]], olha: 'frente', modo: 'deita', altura: 0.38 }], sobre: 'Dorme dois, e descansa mais rápido.' },
  guardaRoupa: { nome: 'Guarda-Roupa', cat: 'quarto', preco: 300, w: 1, d: 1, alto: 1.45, acoes: ['visual'], vagas: FRENTE(), sobre: 'Mudar a cor do macacão.' },
  espelho: { nome: 'Espelho de Pé', cat: 'quarto', preco: 200, w: 1, d: 1, alto: 1.2, acoes: ['discurso'], vagas: FRENTE(), sobre: 'Ensaiar discursos treina o Carisma.' },

  sofa: { nome: 'Sofá Fofinho', cat: 'sala', preco: 700, w: 2, d: 1, alto: 0.7, assento: 7 / 16, conforto: 55, acoes: ['sentar', 'cochilarSofa'],
    vagas: [{ p: [0.5, 0.45], acesso: [[0, 1], [-1, 0]], olha: 'frente', modo: 'senta', encosto: 5 / 16 }, { p: [1.5, 0.45], acesso: [[1, 1], [2, 0]], olha: 'frente', modo: 'senta', encosto: 5 / 16 }], sobre: 'O melhor lugar para ver TV.' },
  poltrona: { nome: 'Poltrona do Vovô', cat: 'sala', preco: 350, w: 1, d: 1, alto: 0.75, assento: 7 / 16, conforto: 45, acoes: ['sentar'], vagas: [{ p: [0.5, 0.45], acesso: [[0, 1]], olha: 'frente', modo: 'senta', encosto: 6 / 16 }], sobre: 'Confortável e com cheirinho de bolo.' },
  tv: { nome: 'TV de Tubo Joli', cat: 'sala', preco: 500, w: 1, d: 1, alto: 0.95, q: 1, acoes: ['tv'], vagas: [{ p: [0.5, 2.3], acesso: [[0, 2]], olha: 'tras', modo: 'pe' }], sobre: 'Diversão para o sofá. Assiste de pé se não houver assento virado para ela.' },
  som: { nome: 'Rádio Dançante', cat: 'sala', preco: 300, w: 1, d: 1, alto: 0.6, acoes: ['dancar'], vagas: [{ p: [0.5, 1.5], acesso: [[0, 1]], olha: 'tras', modo: 'pe' }], sobre: 'Para dançar.' },
  telefone: { nome: 'Telefone de Mesinha', cat: 'sala', preco: 100, w: 1, d: 1, alto: 0.75, acoes: ['ligar', 'pizza'], vagas: FRENTE(), sobre: 'Ligar para os amigos e pedir pizza.' },

  computador: { nome: 'Computador Porquinet', cat: 'lazer', preco: 900, w: 1, d: 2, alto: 0.95, assento: 7 / 16, conforto: 25, acoes: ['jogarPc', 'emprego', 'estudarLogica'], vagas: [{ p: [0.5, 1.4], acesso: [[0, 2], [-1, 1], [1, 1]], olha: 'tras', modo: 'senta', encosto: 27 / 16 }], sobre: 'Jogar, procurar emprego e estudar.' },
  xadrez: { nome: 'Mesa de Xadrez', cat: 'lazer', preco: 400, w: 1, d: 1, alto: 0.55, acoes: ['xadrez'], vagas: [{ p: [0.5, 1.2], acesso: [[0, 1]], olha: 'tras', modo: 'pe' }, { p: [0.5, -0.2], acesso: [[0, -1]], olha: 'frente', modo: 'pe' }], sobre: 'Treina a Lógica. Melhor a dois.' },
  estante: { nome: 'Estante de Livros', cat: 'lazer', preco: 250, w: 1, d: 1, alto: 1.4, acoes: ['ler', 'estudarCulinaria'], vagas: FRENTE(), sobre: 'Livros de histórias e de receitas.' },

  planta: { nome: 'Vaso de Samambaia', cat: 'decoracao', preco: 60, w: 1, d: 1, alto: 0.8, acoes: [], vagas: [], sobre: 'Verdinho.' },
  luminaria: { nome: 'Luminária de Pé', cat: 'decoracao', preco: 120, w: 1, d: 1, alto: 1.3, acoes: [], vagas: [], sobre: 'Acende de noite.' },
  estatua: { nome: 'Estátua do Porquinho', cat: 'decoracao', preco: 300, w: 1, d: 1, alto: 1.0, acoes: [], vagas: [], sobre: 'Uma homenagem de pedra.' },
  vasoFlor: { nome: 'Vaso de Flores', cat: 'decoracao', preco: 80, w: 1, d: 1, alto: 0.6, acoes: [], vagas: [], sobre: 'Flores cor-de-rosa.' },

  // fixos: não estão no catálogo, não se vendem
  caixaCorreio: { nome: 'Caixa de Correio', fixo: true, preco: 0, w: 1, d: 1, alto: 1.0, acoes: ['jornal', 'contas'], vagas: [{ p: [0.5, 1.22], acesso: [[0, 1]], olha: 'tras', modo: 'pe' }, { p: [0.5, -0.22], acesso: [[0, -1]], olha: 'frente', modo: 'pe' }] },
  poca: { nome: 'Poça', fixo: true, passavel: true, preco: 0, w: 1, d: 1, alto: 0.02, acoes: ['limpar'], vagas: [{ p: [0.5, 1.15], acesso: [[0, 1]], olha: 'tras', modo: 'pe' }, { p: [0.5, -0.15], acesso: [[0, -1]], olha: 'frente', modo: 'pe' }, { p: [1.15, 0.5], acesso: [[1, 0]], olha: 'esq', modo: 'pe' }, { p: [-0.15, 0.5], acesso: [[-1, 0]], olha: 'dir', modo: 'pe' }] },
};
for (const [k, M] of Object.entries(CATALOGO)) M.tipo = k;

// As ações. ef: o que muda por hora enquanto acontece (as necessidades e a habilidade, em horas de treino por hora);
// anuncio: o que ela promete, para o livre-arbítrio; dur em minutos do jogo (ate: até a necessidade encher);
// custo em P$; pose: o gesto; precisa: o motivo de não dar (uma função do contexto, em viver.js).
export const ACOES = {
  lanche: { nome: 'Fazer um lanche', custo: 5, dur: 15, pose: 'comer', ef: { fome: 100, bexiga: -16 }, anuncio: { fome: 25 } },
  refeicao: { nome: 'Preparar uma refeição', custo: 15, anuncio: { fome: 65 }, ef: { fome: 180, bexiga: -20 } },
  sentar: { nome: 'Sentar', dur: 45, pose: 'sentado', ef: {}, anuncio: { conforto: 40 } },
  dormir: { nome: 'Dormir', ate: 'energia', dur: 600, pose: 'dormindo', ef: { energia: 13, conforto: 20 }, anuncio: { energia: 80, conforto: 15 } },
  cochilar: { nome: 'Cochilar', dur: 60, pose: 'dormindo', ef: { energia: 13, conforto: 20 }, anuncio: { energia: 18, conforto: 10 } },
  cochilarSofa: { nome: 'Cochilar', dur: 60, pose: 'cochilo', ef: { energia: 9 }, anuncio: { energia: 12, conforto: 10 } },
  privada: { nome: 'Usar o banheiro', dur: 8, pose: 'sentado', ef: { bexiga: 800 }, anuncio: { bexiga: 90 } },
  banho: { nome: 'Tomar banho', dur: 20, pose: 'banho', ef: { higiene: 260 }, anuncio: { higiene: 75 } },
  banheira: { nome: 'Tomar banho de espuma', dur: 40, pose: 'banheira', ef: { higiene: 140, conforto: 80 }, anuncio: { higiene: 80, conforto: 40 } },
  lavarMaos: { nome: 'Lavar as mãos', dur: 3, pose: 'pia', ef: { higiene: 220 }, anuncio: { higiene: 10 } },
  tv: { nome: 'Assistir TV', dur: 120, ate: 'diversao', pose: 'tv', ef: { diversao: 34 }, anuncio: { diversao: 40, conforto: 10 } },
  dancar: { nome: 'Dançar', dur: 90, ate: 'diversao', pose: 'dancar', ef: { diversao: 50, energia: -8 }, anuncio: { diversao: 45 } },
  ligar: { nome: 'Ligar para um amigo', dur: 30, pose: 'telefone', ef: { social: 70, diversao: 10 }, anuncio: { social: 35 } },
  pizza: { nome: 'Pedir pizza', custo: 40, dur: 3, pose: 'telefone', ef: {}, anuncio: { fome: 45 } },
  comerPizza: { nome: 'Comer pizza', dur: 25, pose: 'comer', ef: { fome: 150, bexiga: -15 }, anuncio: { fome: 60 } },
  jogarPc: { nome: 'Jogar no computador', dur: 90, ate: 'diversao', pose: 'digitar', ef: { diversao: 48 }, anuncio: { diversao: 45, conforto: 10 } },
  emprego: { nome: 'Procurar emprego', dur: 20, pose: 'digitar', ef: {}, anuncio: {} },
  estudarLogica: { nome: 'Estudar programação', dur: 90, pose: 'digitar', ef: { diversao: -6, logica: 1 }, anuncio: {} },
  xadrez: { nome: 'Jogar xadrez', dur: 60, pose: 'xadrez', ef: { diversao: 22, logica: 0.8 }, anuncio: { diversao: 25 } },
  ler: { nome: 'Ler um livro', dur: 60, pose: 'ler', ef: { diversao: 28 }, anuncio: { diversao: 22 } },
  estudarCulinaria: { nome: 'Estudar culinária', dur: 90, pose: 'ler', ef: { diversao: -5, culinaria: 1 }, anuncio: {} },
  discurso: { nome: 'Ensaiar discurso', dur: 60, pose: 'discurso', ef: { diversao: -4, carisma: 1 }, anuncio: {} },
  visual: { nome: 'Mudar o visual', dur: 5, pose: 'pia', ef: {}, anuncio: {} },
  jornal: { nome: 'Ler o jornal (empregos)', dur: 10, pose: 'ler', ef: { diversao: 10 }, anuncio: {} },
  contas: { nome: 'Pagar as contas', dur: 5, pose: 'ler', ef: {}, anuncio: {} },
  limpar: { nome: 'Limpar a poça', dur: 8, pose: 'limpar', ef: { higiene: -20 }, anuncio: {} },
  ir: { nome: 'Ir até aqui' },
};

/** as ações entre dois porquinhos (o que cada um ganha por hora, e a amizade no fim) */
export const SOCIAIS = {
  conversar: { nome: 'Conversar', dur: 20, ef: { social: 110, diversao: 15 }, amizade: [2, 5], anuncio: { social: 40 } },
  piada: { nome: 'Contar piada', dur: 10, ef: { social: 90, diversao: 120 }, amizade: [-2, 6], anuncio: { social: 20, diversao: 25 } },
  abracar: { nome: 'Abraçar', dur: 6, ef: { social: 300 }, amizade: [3, 7], precisa: 20, anuncio: { social: 35 } },
  cocegas: { nome: 'Fazer cócegas', dur: 8, ef: { social: 120, diversao: 160 }, amizade: [-3, 6], precisa: 10, anuncio: { social: 15, diversao: 25 } },
};
export const AMIGOS_DE_FORA = ['o Beto', 'o Jaca', 'a Picoça', 'o Pelúcio', 'a Lúcia', 'o Milton', 'a Luma'];

// Os empregos: um por negócio da família da Joli. Cada cargo: o nome, a hora de entrada e de saída, o salário do dia
// e o nível da habilidade que a promoção para ele pede.
export const CARREIRAS = {
  market: { nome: 'Joli Market', dono: 'do Beto', hab: 'carisma', icone: '🛒', cargos: [
    { nome: 'Repositor', de: 8, ate: 14, salario: 120, pede: 0 },
    { nome: 'Caixa', de: 8, ate: 15, salario: 180, pede: 1 },
    { nome: 'Subgerente', de: 9, ate: 16, salario: 260, pede: 3 },
    { nome: 'Gerente', de: 9, ate: 17, salario: 380, pede: 5 },
    { nome: 'Sócio do Beto', de: 10, ate: 16, salario: 520, pede: 7 },
  ] },
  coffee: { nome: 'Joli Coffee', dono: 'do Pelúcio', hab: 'culinaria', icone: '☕', cargos: [
    { nome: 'Atendente', de: 7, ate: 13, salario: 110, pede: 0 },
    { nome: 'Barista', de: 7, ate: 14, salario: 170, pede: 1 },
    { nome: 'Torrador', de: 8, ate: 15, salario: 250, pede: 3 },
    { nome: 'Chef de cafés', de: 8, ate: 16, salario: 360, pede: 5 },
    { nome: 'Sócio do Pelúcio', de: 9, ate: 15, salario: 500, pede: 7 },
  ] },
  maurinho: { nome: 'Escritório do Maurinho', dono: 'o arquiteto', hab: 'logica', icone: '📐', cargos: [
    { nome: 'Estagiário', de: 9, ate: 15, salario: 130, pede: 0 },
    { nome: 'Desenhista', de: 9, ate: 16, salario: 200, pede: 1 },
    { nome: 'Projetista', de: 9, ate: 17, salario: 290, pede: 3 },
    { nome: 'Arquiteto', de: 10, ate: 17, salario: 420, pede: 5 },
    { nome: 'Sócio do Maurinho', de: 10, ate: 16, salario: 580, pede: 7 },
  ] },
};
/** o que o dia de trabalho tira de cada necessidade (e o Social que sobe com os colegas) */
export const TRABALHO = { fome: -30, energia: -28, higiene: -22, diversao: -20, conforto: -15, social: 15, bexiga: -40, aviso: 60 };
export const DIAS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
export const diaDaSemana = dia => (dia - 1) % 7;
export const diaDeTrabalho = dia => diaDaSemana(dia) < 5;

/** as contas: de quantos em quantos dias, a que horas chegam, o fixo, a parte do valor da casa e os dias até a cobrança */
export const CONTAS = { cada: 3, hora: 9, fixo: 50, parte: 0.012, prazo: 3 };
/** vender um móvel devolve isto do preço */
export const REVENDA = 0.8;
/** as velocidades: minutos do jogo por segundo de verdade */
export const VELOCIDADES = [0, 1, 3, 10];
/** a fila de ações de cada porquinho */
export const FILA_MAX = 6;
/** a pizza demora isto para chegar (minutos do jogo) */
export const PIZZA = { espera: 45 };
/** o porquinho anda isto por minuto do jogo, em ladrilhos */
export const PASSO = 1.7;
