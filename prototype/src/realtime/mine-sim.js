// mine-sim.js — Simulação pura da mina em tempo real (Fatias 1 e 2 da
// integração). Sem DOM, sem áudio, sem relógio: só dados e regras.
// NÍVEL 1 (Fatia 1): espaço ABERTO com ÁREAS ESCAVÁVEIS no chão —
// manchas de terra onde o Buscador pode cavar o chão sob os próprios
// pés (aperta o Espaço uma vez e a escavação segue sozinha até abrir
// o buraco). A saída está enterrada numa dessas áreas: cavar a célula
// dela a revela, e pisar nela (depois de sair e voltar) conclui.
// NÍVEL 2 (Fatia 2): salas e corredores com os verbos novos — QUEBRAR
// (Ctrl direito) parede quebrável, caixas e barris (contêineres:
// quebrou, o conteúdo cai; vazio fica em silêncio) e ABRIR (Enter) o
// baú, que não quebra. A saída do mapa 2 é visível desde o começo.
// O estado é um objeto simples (plain data) e update() avança um
// passo fixo, devolvendo os eventos do passo.

// ---- Constantes de teste (valores v1 do documento de design) ----
export const COLS = 16; // células no eixo X
export const ROWS = 12; // células no eixo Y
export const CELL = 2; // unidades de mundo por célula
export const WORLD_WIDTH = COLS * CELL; // 32 unidades
export const WORLD_HEIGHT = ROWS * CELL; // 24 unidades

export const HARDNESS = 40; // dureza de cada célula escavável
export const DIG_POWER = 10; // dureza removida por segundo cavando
export const DIG_DRAIN = 5; // energia por segundo enquanto cava
export const DIG_TICK_INTERVAL = 0.25; // segundos de escavação por "batida" sonora

export const PLAYER_MAX_HP = 100;
export const ENERGY_MAX = 100;
export const ENERGY_REGEN = 12; // energia por segundo descansando
export const REGEN_DELAY = 1.5; // segundos sem gastar até a energia voltar
export const EXHAUSTED_RECOVER = 30; // energia mínima para sair da exaustão
export const PLAYER_SPEED = 6; // unidades por segundo
export const PLAYER_SPEED_EXHAUSTED = 3; // exausto anda pela metade
export const PLAYER_RADIUS = 0.35;
export const PLAYER_STEP_DISTANCE = 1.1; // distância percorrida por passo
export const WALL_BUMP_COOLDOWN = 0.35; // segundos entre avisos de batida

// Golpe da picareta (Fatia 2; números v1 do documento de design):
export const SWING_DAMAGE = 10; // dano por golpe que acerta um objeto
export const SWING_COOLDOWN = 0.35; // segundos entre golpes
export const SWING_COST = 4; // energia por golpe (acertando ou não)
export const BREAKABLE_HP = 30; // parede quebrável: 3 golpes
export const CONTAINER_HP = 10; // caixa e barril: 1 golpe

// Tipos de célula:
// 'wall'       — parede sólida (a borda do mundo); bloqueia o movimento.
// 'floor'      — chão aberto, pisável, não escavável.
// 'diggable'   — terra escavável: pisável, e cavar em cima abre um buraco.
// 'dug'        — buraco já aberto: pisável, não cava de novo.
// 'exit'       — a saída (enterrada no nível 1; visível no nível 2).
// 'breakable'  — parede quebrável (nível 2): sólida, tem HP, vira chão.
// 'crate'      — caixa (nível 2): contêiner quebrável, sólida, tem HP.
// 'barrel'     — barril (nível 2): contêiner quebrável, sólido, tem HP.
// 'chest'      — baú (nível 2): sólido, NÃO quebra; abre com Enter.
// 'chest-open' — baú já aberto: continua sólido, não abre de novo.
// Tipos sólidos para o movimento (encostou, o círculo para tocando):
const SOLID_TYPES = new Set(['wall', 'breakable', 'crate', 'barrel', 'chest', 'chest-open']);
// Tipos que o golpe da picareta danifica (o baú está fora de propósito):
const BREAKABLE_TYPES = new Set(['breakable', 'crate', 'barrel']);
// Tipos INTERATIVOS que se anunciam por proximidade (evento
// 'near-object'): entrar no CAMPO DE VISÃO do Buscador com um deles
// merece um toque do material e, na primeira vez, o nome. Baú
// ABERTO está fora — já foi descoberto e esvaziado; parede comum
// também — ela se anuncia pela batida, como sempre.
const INTERACTIVE_TYPES = new Set(['breakable', 'crate', 'barrel', 'chest']);
// Tipos que disparam 'object-touch' ao encostar: os interativos e
// também o baú já aberto (continua sendo um objeto no caminho).
const TOUCH_TYPES = new Set([...INTERACTIVE_TYPES, 'chest-open']);
// Campo de visão do Buscador: distância do centro do jogador ao
// centro da célula do objeto (unidades de mundo). É o modelo do mod
// de PoE2 que o designer aprovou: tudo que é interativo se anuncia
// na BORDA do campo de visão — o jogador pode ir até o objeto ou
// desviar dele, sabendo que ele está lá. Dentro desse raio, a
// simulação também mantém state.objectsInView (a lista viva dos
// objetos visíveis), que o controlador usa para os bips repetidos.
export const VIEW_RADIUS = 6.0;
// Alcance do Enter para o baú: baú é GRANDE — estando a até esta
// distância do centro dele, o Enter abre, de qualquer direção.
export const CHEST_REACH = 1.9;
// Alcance do golpe contra OBJETOS: a picareta procura o objeto
// quebrável mais próximo dentro deste raio — nada de exigir a
// célula exata na mira para quebrar uma caixa (o baú continua fora:
// baú não quebra, e golpe nele é golpe no vazio).
export const OBJECT_REACH = 1.9;

const DIGGABLE_PATCHES = [
  // Manchas de terra escavável (col, row), em quatro cantos do nível.
  { col: 2, row: 9 }, { col: 3, row: 9 }, { col: 2, row: 10 }, { col: 3, row: 10 }, // A: ensino, perto do nascimento
  { col: 6, row: 5 }, { col: 7, row: 5 }, { col: 8, row: 5 }, { col: 6, row: 6 }, { col: 7, row: 6 }, { col: 8, row: 6 }, // B
  { col: 11, row: 7 }, { col: 12, row: 7 }, { col: 13, row: 7 }, { col: 11, row: 8 }, { col: 12, row: 8 }, { col: 13, row: 8 }, { col: 11, row: 9 }, { col: 12, row: 9 }, { col: 13, row: 9 }, // C
  { col: 12, row: 2 }, { col: 13, row: 2 }, { col: 14, row: 2 }, { col: 12, row: 3 }, { col: 13, row: 3 }, { col: 14, row: 3 }, // D: guarda a saída
];
// A saída está enterrada na célula (13, 2), dentro da mancha D.
const EXIT_CELL = { col: 13, row: 2 };
// Nascimento: chão aberto na coluna 1 (x = 3), ao lado da mancha A.
const SPAWN = { x: 3, y: 20 };

// ---- Nível 2: salas, corredores e contêineres (mapa em dados) ----
// Três salas separadas por dois muros verticais (colunas 5 e 10):
// - Muro A (coluna 5): a PAREDE QUEBRÁVEL na linha 2 é o atalho entre
//   o nascimento e a sala do meio; a passagem aberta fica no sul
//   (linha 9) — quebrar é rápido, rodear é o caminho longo.
// - Muro B (coluna 10): passagem aberta no norte (linha 1).
// Conteúdos FIXOS do mapa (decisão da fatia): caixa A = 12 moedas,
// barril A = 15 moedas, baú = 30 moedas; os outros três contêineres
// estão vazios (e vazio, pela regra do designer, fica em silêncio).
const LEVEL2 = {
  spawn: { x: 3, y: 5 }, // sala oeste, olhando para o leste
  facing: { x: 1, y: 0 },
  exit: { col: 14, row: 6 }, // visível desde o começo, no fim da sala leste
  walls: [
    // Muro A (coluna 5), exceto a quebrável (linha 2) e a passagem (linha 9):
    { col: 5, row: 1 }, { col: 5, row: 3 }, { col: 5, row: 4 }, { col: 5, row: 5 },
    { col: 5, row: 6 }, { col: 5, row: 7 }, { col: 5, row: 8 }, { col: 5, row: 10 },
    // Muro B (coluna 10), exceto a passagem no norte (linha 1):
    { col: 10, row: 2 }, { col: 10, row: 3 }, { col: 10, row: 4 }, { col: 10, row: 5 },
    { col: 10, row: 6 }, { col: 10, row: 7 }, { col: 10, row: 8 }, { col: 10, row: 9 },
    { col: 10, row: 10 },
    // O recanto do baú, no canto sul da sala do meio:
    { col: 8, row: 9 }, { col: 9, row: 9 },
  ],
  breakables: [{ col: 5, row: 2 }],
  crates: [
    { col: 7, row: 3, coins: 12 }, // caixa A — sala do meio
    { col: 2, row: 9, coins: 0 }, // caixa B — sala oeste, vazia
    { col: 8, row: 7, coins: 0 }, // caixa C — sala do meio, vazia
  ],
  barrels: [
    { col: 12, row: 3, coins: 15 }, // barril A — sala leste
    { col: 3, row: 4, coins: 0 }, // barril B — sala oeste, vazio
  ],
  chest: { col: 9, row: 10, coins: 30 },
  diggable: [
    { col: 12, row: 9 }, { col: 13, row: 9 }, { col: 12, row: 10 }, { col: 13, row: 10 },
  ],
};

// ---- Criação do estado ----

function createCell(col, row) {
  // hp: resistência dos objetos quebráveis; coins: conteúdo dos contêineres.
  const isBorder = col === 0 || row === 0 || col === COLS - 1 || row === ROWS - 1;
  if (isBorder) return { type: 'wall', hardness: 0, hp: 0, coins: 0, isExit: false };
  return { type: 'floor', hardness: 0, hp: 0, coins: 0, isExit: false };
}

function createPlayer(spawn, facing) {
  return {
    x: spawn.x,
    y: spawn.y,
    hp: PLAYER_MAX_HP,
    energy: ENERGY_MAX,
    exhausted: false,
    facing: { x: facing.x, y: facing.y },
    stepAccum: 0, // distância acumulada rumo ao próximo passo
    bumpTimer: 0, // tempo restante até poder avisar outra batida
    sinceSpend: REGEN_DELAY, // tempo desde o último gasto de energia
    digging: null, // escavação em andamento ({ col, row }) ou null
    digAccum: 0, // tempo acumulado cavando a célula atual (para os ticks)
    swingTimer: 0, // tempo restante do intervalo entre golpes
    touchKey: null, // célula de objeto em contato ("col,row") ou null
    cell: cellOf(spawn.x, spawn.y), // célula ocupada (para detectar entradas)
  };
}

function emptyGrid() {
  const grid = [];
  for (let row = 0; row < ROWS; row++) {
    const line = [];
    for (let col = 0; col < COLS; col++) line.push(createCell(col, row));
    grid.push(line);
  }
  return grid;
}

// Cria o estado de um nível do tutorial: 1 = a mina escavável da
// Fatia 1 (layout intocado); 2 = o mapa de quebrar e abrir da Fatia 2.
export function createMineState(level = 1) {
  if (level === 2) return createLevel2State();
  const grid = emptyGrid();
  for (const { col, row } of DIGGABLE_PATCHES) {
    grid[row][col].type = 'diggable';
    grid[row][col].hardness = HARDNESS;
  }
  const exitCell = grid[EXIT_CELL.row][EXIT_CELL.col];
  exitCell.isExit = true; // nasce 'diggable' como as vizinhas; cavar a revela

  return {
    level: 1,
    time: 0,
    complete: false,
    coins: 0, // moedas recolhidas no nível
    grid,
    exit: { col: EXIT_CELL.col, row: EXIT_CELL.row, revealed: false, armed: false, buried: true },
    player: createPlayer(SPAWN, { x: 0, y: -1 }), // nasce olhando para o norte
    // Descoberta de objetos (Fatia 2): o que já foi descoberto nesta
    // corrida do nível — chaves "nível:col,row", para nunca vazar
    // entre níveis.
    discoveredObjects: {},
    // Objetos interativos dentro do campo de visão NESTE passo:
    // [{ kind, col, row, x, y }] — recalculado a cada update(); o
    // controlador o lê para os bips repetidos de proximidade.
    objectsInView: [],
    // Células onde o Buscador já esteve ("col,row"): nascem com a
    // célula do nascimento e crescem a cada passo. É a memória do
    // mapa que o scanner de passagens consulta — caminho que só
    // leva aonde você já foi não é possibilidade, é volta.
    visited: new Set([cellKeyOf(SPAWN.x, SPAWN.y)]),
  };
}

// Compatibilidade com a Fatia 1: createState() é o nível 1.
export function createState() {
  return createMineState(1);
}

function createLevel2State() {
  const grid = emptyGrid();
  for (const { col, row } of LEVEL2.walls) grid[row][col].type = 'wall';
  for (const { col, row } of LEVEL2.breakables) {
    grid[row][col].type = 'breakable';
    grid[row][col].hp = BREAKABLE_HP;
  }
  for (const { col, row, coins } of LEVEL2.crates) {
    grid[row][col].type = 'crate';
    grid[row][col].hp = CONTAINER_HP;
    grid[row][col].coins = coins;
  }
  for (const { col, row, coins } of LEVEL2.barrels) {
    grid[row][col].type = 'barrel';
    grid[row][col].hp = CONTAINER_HP;
    grid[row][col].coins = coins;
  }
  const chest = grid[LEVEL2.chest.row][LEVEL2.chest.col];
  chest.type = 'chest';
  chest.coins = LEVEL2.chest.coins;
  for (const { col, row } of LEVEL2.diggable) {
    grid[row][col].type = 'diggable';
    grid[row][col].hardness = HARDNESS;
  }
  const exitCell = grid[LEVEL2.exit.row][LEVEL2.exit.col];
  exitCell.type = 'exit';
  exitCell.isExit = true;

  return {
    level: 2,
    time: 0,
    complete: false,
    coins: 0,
    grid,
    // Saída visível desde o começo: revelada e armada — pisar conclui.
    // Como nasce REVELADA (conhecida), o farol sonoro dela toca desde
    // o começo: o farol segue o "revealed", não o "buried" — saída
    // conhecida tem farol, esteja ela enterrada ou à vista.
    exit: { col: LEVEL2.exit.col, row: LEVEL2.exit.row, revealed: true, armed: true, buried: false },
    player: createPlayer(LEVEL2.spawn, LEVEL2.facing),
    discoveredObjects: {},
    objectsInView: [],
    visited: new Set([cellKeyOf(LEVEL2.spawn.x, LEVEL2.spawn.y)]),
  };
}

// ---- Utilidades internas ----

function cellAt(grid, col, row) {
  if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return null;
  return grid[row][col];
}

function cellOf(x, y) {
  return { col: Math.floor(x / CELL), row: Math.floor(y / CELL) };
}

// Chave "col,row" de uma posição do mundo — o formato das células
// visitadas (state.visited) e das demais memórias por célula.
function cellKeyOf(x, y) {
  const { col, row } = cellOf(x, y);
  return `${col},${row}`;
}

function isSolid(grid, col, row) {
  const cell = cellAt(grid, col, row);
  return !cell || SOLID_TYPES.has(cell.type); // fora da grade conta como parede
}

// O círculo do jogador encosta numa célula de parede?
function circleHitsSolid(grid, x, y, radius) {
  const minCol = Math.floor((x - radius) / CELL);
  const maxCol = Math.floor((x + radius) / CELL);
  const minRow = Math.floor((y - radius) / CELL);
  const maxRow = Math.floor((y + radius) / CELL);
  for (let row = minRow; row <= maxRow; row++) {
    for (let col = minCol; col <= maxCol; col++) {
      if (!isSolid(grid, col, row)) continue;
      // Ponto da célula mais próximo do centro do círculo.
      const nearX = Math.max(col * CELL, Math.min(x, col * CELL + CELL));
      const nearY = Math.max(row * CELL, Math.min(y, row * CELL + CELL));
      if (Math.hypot(x - nearX, y - nearY) < radius) return true;
    }
  }
  return false;
}

// Qual célula sólida barra o círculo nesta posição? Devolve
// { type, col, row } da célula sólida MAIS PERTO que o círculo
// encostaria — é ela que dá nome e material à batida (madeira da
// caixa não soa como a pedra da parede). Fora da grade, a célula é
// nula e o tipo é 'wall': o mundo acaba em parede.
function blockingCell(grid, x, y, radius) {
  const minCol = Math.floor((x - radius) / CELL);
  const maxCol = Math.floor((x + radius) / CELL);
  const minRow = Math.floor((y - radius) / CELL);
  const maxRow = Math.floor((y + radius) / CELL);
  let best = null;
  let bestDist = Infinity;
  for (let row = minRow; row <= maxRow; row++) {
    for (let col = minCol; col <= maxCol; col++) {
      if (!isSolid(grid, col, row)) continue;
      const nearX = Math.max(col * CELL, Math.min(x, col * CELL + CELL));
      const nearY = Math.max(row * CELL, Math.min(y, row * CELL + CELL));
      const d = Math.hypot(x - nearX, y - nearY);
      if (d < radius && d < bestDist) {
        bestDist = d;
        const cell = cellAt(grid, col, row);
        best = { type: cell ? cell.type : 'wall', col, row };
      }
    }
  }
  return best || { type: 'wall', col: -1, row: -1 };
}

// O terreno sob os pés, para o som do passo, em três valores:
// 'earth' — terra escavável por cavar; 'dug' — buraco já aberto;
// 'stone' — qualquer outro chão. Cada um tem um passo próprio.
function terrainAt(grid, x, y) {
  const { col, row } = cellOf(x, y);
  const cell = cellAt(grid, col, row);
  if (cell && cell.type === 'diggable') return 'earth';
  if (cell && cell.type === 'dug') return 'dug';
  return 'stone';
}

// ---- Passo de simulação ----
// input: { moveX, moveY, digPressed, swingPressed, interactPressed } —
// eixos em -1..1; os três *Pressed são a BORDA do aperto (true só no
// passo do aperto): Espaço = cavar (toggle), Ctrl direito = golpear,
// Enter = interagir. Retorna a lista de eventos gerados neste passo.
export function update(state, input, dt) {
  const events = [];
  const { player, grid } = state;
  if (state.complete) return events; // nível concluído: o mundo para.
  state.time += dt;

  if (player.bumpTimer > 0) player.bumpTimer -= dt;
  if (player.swingTimer > 0) player.swingTimer -= dt;
  player.sinceSpend += dt;

  // --- Escavação: aperta para começar, aperta para parar (toggle) ---
  // Decisão do designer por acessibilidade: segurar o Espaço inunda o
  // leitor de tela de repetições da tecla e o anúncio do resultado se
  // perde. Então: UM aperto começa a escavação do chão sob os pés e o
  // processo segue sozinho, sem segurar nada; apertar de novo — ou
  // tentar andar — interrompe. A dureza já removida FICA na célula:
  // buraco cavado pela metade continua pela metade, e recomeçar na
  // mesma célula retoma de onde parou. Regra que continua valendo:
  // "quer andar, para de cavar; quer cavar, para de andar" — enquanto
  // a escavação roda, o movimento fica suspenso (ver abaixo).
  const here = cellOf(player.x, player.y);
  const hereCell = cellAt(grid, here.col, here.row);
  const wantsMove = Math.hypot(input.moveX, input.moveY) > 0;

  // Interromper: aperto de novo, ou tentar andar. O cancelamento não
  // apaga o progresso: a dureza restante está guardada na célula.
  let canceledDig = false;
  if (player.digging && (input.digPressed || wantsMove)) {
    player.digging = null;
    player.digAccum = 0;
    canceledDig = true;
    events.push({ type: 'dig-canceled' });
  }

  // Começar: um aperto, parado sobre terra por cavar, com energia e
  // sem exaustão. (Se o aperto serviu para cancelar, não recomeça no
  // mesmo passo.)
  if (!player.digging && !canceledDig && input.digPressed) {
    if (
      !player.exhausted &&
      player.energy > 0 &&
      hereCell &&
      hereCell.type === 'diggable'
    ) {
      player.digging = { col: here.col, row: here.row };
      player.digAccum = 0;
      events.push({ type: 'dig-started', cell: { col: here.col, row: here.row } });
    }
  }

  // Progresso: roda sozinho enquanto a escavação estiver ativa.
  let digging = false;
  if (player.digging) {
    digging = true;
    const { col, row } = player.digging;
    const cell = cellAt(grid, col, row);
    cell.hardness -= DIG_POWER * dt;
    player.energy = Math.max(0, player.energy - DIG_DRAIN * dt);
    player.sinceSpend = 0;
    player.digAccum += dt;
    while (player.digAccum >= DIG_TICK_INTERVAL) {
      player.digAccum -= DIG_TICK_INTERVAL;
      events.push({
        type: 'dig-tick',
        progress: 1 - Math.max(0, cell.hardness) / HARDNESS,
        cell: { col, row },
      });
    }
    if (cell.hardness <= 0) {
      cell.hardness = 0;
      player.digging = null;
      player.digAccum = 0;
      const wasExit = cell.isExit;
      cell.type = wasExit ? 'exit' : 'dug';
      events.push({ type: 'block-break', cell: { col, row }, wasExit });
      if (wasExit) {
        state.exit.revealed = true;
        state.exit.armed = false; // só arma depois que o jogador sair dela
        events.push({ type: 'exit-revealed' });
      }
    }
    if (player.energy <= 0 && !player.exhausted) {
      player.exhausted = true;
      player.digging = null;
      player.digAccum = 0;
      events.push({ type: 'exhausted' });
    }
  }

  // --- Golpe da picareta (Ctrl direito): QUEBRAR, o verbo rápido ---
  // Um aperto, um golpe — e o golpe PROCURA o alvo: o objeto
  // quebrável MAIS PRÓXIMO dentro de OBJECT_REACH leva a pancada,
  // esteja o Buscador olhando para ele ou não. (A mira exata de
  // célula punia quem joga pelo ouvido: encostou na caixa, tentou
  // bater e errava porque já tinha passado dela.) Acertar parede
  // quebrável, caixa ou barril tira SWING_DAMAGE do HP do objeto;
  // zerar o HP destrói a célula e ela vira chão aberto, com o
  // conteúdo (se houver) recolhido na hora. O BAÚ NÃO QUEBRA e nem
  // entra na procura: golpe perto dele, sem outro objeto no alcance,
  // é golpe no vazio — baú se abre com a mão (Enter, abaixo). Golpe
  // no vazio também custa energia: a picareta pesa de todo jeito.
  // Intervalo entre golpes e exaustão seguem as mesmas regras da
  // escavação (zerou, só volta aos 30). Com uma escavação em
  // andamento o golpe nem sai: quem está cavando não está golpeando.
  if (input.swingPressed && !player.digging) {
    if (player.swingTimer <= 0 && !player.exhausted && player.energy > 0) {
      player.swingTimer = SWING_COOLDOWN;
      player.energy = Math.max(0, player.energy - SWING_COST);
      player.sinceSpend = 0;
      events.push({ type: 'swing' });
      // Procura do alvo: o quebrável de centro mais próximo dentro
      // do alcance. Empate impossível de importar aqui: o primeiro
      // mais próximo na varredura fica.
      let target = null;
      let targetDist = Infinity;
      for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
          const cell = grid[row][col];
          if (!BREAKABLE_TYPES.has(cell.type)) continue;
          const d = Math.hypot(player.x - (col + 0.5) * CELL, player.y - (row + 0.5) * CELL);
          if (d <= OBJECT_REACH && d < targetDist) {
            targetDist = d;
            target = { col, row, cell };
          }
        }
      }
      if (target) {
        const { col, row, cell } = target;
        const kind = cell.type;
        const maxHp = kind === 'breakable' ? BREAKABLE_HP : CONTAINER_HP;
        cell.hp -= SWING_DAMAGE;
        events.push({
          type: 'hit-object',
          kind,
          progress: 1 - Math.max(0, cell.hp) / maxHp, // 0 = inteiro, 1 = quebrou
          cell: { col, row },
        });
        if (cell.hp <= 0) {
          const coins = cell.coins;
          cell.type = 'floor';
          cell.hp = 0;
          cell.coins = 0;
          state.coins += coins;
          events.push({ type: 'break-object', kind, coins, cell: { col, row } });
        }
      }
      if (player.energy <= 0 && !player.exhausted) {
        player.exhausted = true;
        events.push({ type: 'exhausted' });
      }
    }
  }

  // --- Interagir (Enter): ABRIR, o verbo cuidadoso ---
  // O baú é GRANDE: não faz sentido exigir a célula exata na mira
  // para abri-lo. Estando a até CHEST_REACH do centro de um baú
  // fechado — de frente, de lado ou na diagonal — o Enter abre o
  // mais próximo, uma vez só, e o conteúdo é recolhido. Baú aberto
  // ou longe demais: nada acontece (nem som, nem custo).
  if (input.interactPressed) {
    let best = null;
    let bestDist = Infinity;
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const cell = grid[row][col];
        if (cell.type !== 'chest') continue;
        const d = Math.hypot(player.x - (col + 0.5) * CELL, player.y - (row + 0.5) * CELL);
        if (d <= CHEST_REACH && d < bestDist) {
          bestDist = d;
          best = { col, row, cell };
        }
      }
    }
    if (best) {
      const coins = best.cell.coins;
      best.cell.type = 'chest-open';
      best.cell.coins = 0;
      state.coins += coins;
      events.push({ type: 'chest-opened', coins, cell: { col: best.col, row: best.row } });
    }
  }

  // --- Movimento contínuo: ANDA ATÉ ENCOSTAR ---
  // Regra do designer: "bateu na parede, vira e segue" — sem deslize.
  // Se o destino pretendido faria o círculo cruzar uma célula sólida
  // (ou sair do mundo), o deslocamento é ENCURTADO ao longo do MESMO
  // vetor (busca binária na fração livre) até o círculo parar
  // exatamente TOCANDO o bloqueio: a direção nunca muda, só a
  // distância — nada de aproveitar o outro eixo para escorregar pela
  // parede, e nada de atravessar o objeto e errar o golpe depois.
  // Andar paralelo à parede continua livre: não gera interseção.
  // Com uma escavação em andamento, o movimento nem é tentado:
  // deslocamento zero (tentar andar cancela a escavação, acima, e aí
  // o movimento deste passo acontece normalmente).
  if (!player.digging) {
    const len = Math.hypot(input.moveX, input.moveY);
    if (len > 0) {
      const nx = input.moveX / len;
      const ny = input.moveY / len;
      const speed = player.exhausted ? PLAYER_SPEED_EXHAUSTED : PLAYER_SPEED;
      player.facing = { x: nx, y: ny }; // encara a última direção de movimento

      const stepX = nx * speed * dt;
      const stepY = ny * speed * dt;
      const fullX = player.x + stepX;
      const fullY = player.y + stepY;
      const blockedAt = (x, y) =>
        x - PLAYER_RADIUS < 0 ||
        y - PLAYER_RADIUS < 0 ||
        x + PLAYER_RADIUS > WORLD_WIDTH ||
        y + PLAYER_RADIUS > WORLD_HEIGHT ||
        circleHitsSolid(grid, x, y, PLAYER_RADIUS);

      let frac = 1;
      if (blockedAt(fullX, fullY)) {
        // Maior fração do vetor que continua livre: o círculo para
        // tocando o bloqueio, sem deslizar e sem tunelar.
        let lo = 0;
        let hi = 1;
        for (let i = 0; i < 6; i++) {
          const mid = (lo + hi) / 2;
          if (blockedAt(player.x + stepX * mid, player.y + stepY * mid)) hi = mid;
          else lo = mid;
        }
        frac = lo;
        if (player.bumpTimer <= 0) {
          player.bumpTimer = WALL_BUMP_COOLDOWN;
          // A batida diz EM QUÊ bateu: o tipo da célula que barrou o
          // passo (e onde ela está) — o controlador escolhe o som do
          // material e, para objetos, anuncia o nome. Sair do mundo
          // conta como parede, como sempre.
          const outOfWorld =
            fullX - PLAYER_RADIUS < 0 ||
            fullY - PLAYER_RADIUS < 0 ||
            fullX + PLAYER_RADIUS > WORLD_WIDTH ||
            fullY + PLAYER_RADIUS > WORLD_HEIGHT;
          const blocked = outOfWorld
            ? { type: 'wall', col: -1, row: -1 }
            : blockingCell(grid, fullX, fullY, PLAYER_RADIUS);
          events.push({ type: 'wall-bump', cellType: blocked.type, col: blocked.col, row: blocked.row });
        }
      }

      const destX = player.x + stepX * frac;
      const destY = player.y + stepY * frac;
      const moved = Math.hypot(destX - player.x, destY - player.y);
      if (moved > 1e-9) {
        player.x = destX;
        player.y = destY;
        // Passos do jogador: um a cada PLAYER_STEP_DISTANCE percorrida,
        // com o terreno sob os pés (terra soa diferente de pedra).
        player.stepAccum += moved;
        while (player.stepAccum >= PLAYER_STEP_DISTANCE) {
          player.stepAccum -= PLAYER_STEP_DISTANCE;
          events.push({ type: 'player-step', terrain: terrainAt(grid, player.x, player.y) });
        }
      }
    }
  }

  // --- Contato com objeto: encostou, o objeto se faz presente ---
  // 'object-touch' dispara UMA vez quando o círculo passa a tocar
  // uma célula de objeto (quebrável, caixa, barril, baú fechado ou
  // aberto) e só rearma depois que o jogador SAI do contato com
  // aquela célula — ficar empurrando não repete. É o par físico do
  // 'wall-bump': a batida é o impacto, o toque é a presença.
  {
    const contact = blockingCell(grid, player.x, player.y, PLAYER_RADIUS + 0.03);
    if (contact && TOUCH_TYPES.has(contact.type)) {
      const key = `${contact.col},${contact.row}`;
      if (player.touchKey !== key) {
        player.touchKey = key;
        events.push({ type: 'object-touch', kind: contact.type, col: contact.col, row: contact.row });
      }
    } else {
      player.touchKey = null;
    }
  }

  // --- Entrada em célula escavável: um aviso por entrada ---
  // Cavar é só sob os pés (intencional), então pisar numa célula que
  // cava merece confirmação própria: o evento dispara UMA vez quando o
  // jogador muda para uma célula 'diggable' — andar dentro da mesma
  // célula não repete; sair e voltar dispara de novo.
  // No mesmo passo, a célula atual entra para a MEMÓRIA do mapa
  // (state.visited): é ela que o scanner de passagens usa para
  // distinguir possibilidade (leva aonde você não foi) de volta
  // (só leva aonde você já esteve).
  {
    const nowCell = cellOf(player.x, player.y);
    state.visited.add(`${nowCell.col},${nowCell.row}`);
    if (nowCell.col !== player.cell.col || nowCell.row !== player.cell.row) {
      player.cell = nowCell;
      const entered = cellAt(grid, nowCell.col, nowCell.row);
      if (entered && entered.type === 'diggable') {
        events.push({ type: 'enter-diggable', cell: { col: nowCell.col, row: nowCell.row } });
      }
    }
  }

  // --- Energia: descansa, volta; exausto só sai do chão aos 30 ---
  if (!digging && player.sinceSpend >= REGEN_DELAY && player.energy < ENERGY_MAX) {
    player.energy = Math.min(ENERGY_MAX, player.energy + ENERGY_REGEN * dt);
    if (player.exhausted && player.energy >= EXHAUSTED_RECOVER) {
      player.exhausted = false;
      events.push({ type: 'recovered' });
    }
  }

  // --- Campo de visão: o que é interativo se anuncia de LONGE ---
  // O modelo é o do mod de PoE2 do designer: tudo que é interativo
  // emite aviso para o jogador poder ir até ele OU desviar. Quando o
  // centro do jogador entra a VIEW_RADIUS do centro de uma célula
  // interativa ainda não descoberta (caixa, barril, baú fechado,
  // parede rachada), 'near-object' dispara com firstTime true — o
  // controlador toca o material e anuncia o nome. Objeto já
  // descoberto NÃO dispara 'near-object' de novo ao reaproximar: a
  // identidade dele se reobtém encostando ('object-touch'), batendo
  // ('wall-bump') ou ouvindo o bip repetido dele (abaixo).
  // A MESMA varredura mantém state.objectsInView: a lista viva de
  // TODOS os interativos dentro do campo de visão neste passo
  // (descobertos ou não), com a posição do centro da célula — é ela
  // que alimenta os bips repetidos de proximidade no controlador.
  // Objeto destruído ou baú aberto muda de tipo e sai da lista
  // sozinho no passo seguinte.
  {
    const inView = [];
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const cell = grid[row][col];
        if (!INTERACTIVE_TYPES.has(cell.type)) continue;
        const cx = (col + 0.5) * CELL;
        const cy = (row + 0.5) * CELL;
        const d = Math.hypot(player.x - cx, player.y - cy);
        if (d > VIEW_RADIUS) continue;
        inView.push({ kind: cell.type, col, row, x: cx, y: cy });
        const dKey = `${state.level}:${col},${row}`;
        if (!state.discoveredObjects[dKey]) {
          state.discoveredObjects[dKey] = true;
          events.push({ type: 'near-object', kind: cell.type, col, row, firstTime: true });
        }
      }
    }
    state.objectsInView = inView;
  }

  // --- Saída: revelada ao cavar; conclui ao SAIR dela e pisar de novo ---
  // Quem cava a saída está em cima dela na revelação, então ela só
  // "arma" depois que o jogador sai da célula uma vez.
  if (state.exit.revealed) {
    const here = cellOf(player.x, player.y);
    const onExit = here.col === state.exit.col && here.row === state.exit.row;
    if (!onExit) {
      state.exit.armed = true;
    } else if (state.exit.armed) {
      state.complete = true;
      events.push({ type: 'level-complete', level: state.level });
    }
  }

  return events;
}

// ---- Scanner de passagens: para onde dá para ir daqui? ----
// Peça de fundação para as dungeons com paredes e obstáculos que vêm
// depois: em vez de sondar só a frente e os lados do olhar, o scanner
// mede as OITO direções ao redor do Buscador contra a grade REAL do
// nível — parede comum, objeto sólido e a borda do mundo bloqueiam
// do mesmo jeito.
//
// CONVENÇÃO DAS DIREÇÕES (índices 0..7): o mundo usa o eixo Y para
// BAIXO (como na tela: norte é y menor). O índice 0 é o LESTE e os
// índices crescem no sentido ANTI-HORÁRIO VISTO NA TELA:
//   0 = L  ( 1,  0)    1 = NE ( √½, -√½)
//   2 = N  ( 0, -1)    3 = NO (-√½, -√½)
//   4 = O  (-1,  0)    5 = SO (-√½,  √½)
//   6 = S  ( 0,  1)    7 = SE ( √½,  √½)
// (Anti-horário na tela = anti-horário no "mapa-múndi" do mundo,
// porque o norte fica para cima nos dois.)
const SQRT1_2 = Math.SQRT1_2;
export const PASSAGE_DIRS = [
  { x: 1, y: 0 }, // 0 — leste
  { x: SQRT1_2, y: -SQRT1_2 }, // 1 — nordeste
  { x: 0, y: -1 }, // 2 — norte
  { x: -SQRT1_2, y: -SQRT1_2 }, // 3 — noroeste
  { x: -1, y: 0 }, // 4 — oeste
  { x: -SQRT1_2, y: SQRT1_2 }, // 5 — sudoeste
  { x: 0, y: 1 }, // 6 — sul
  { x: SQRT1_2, y: SQRT1_2 }, // 7 — sudeste
];
// Distância mínima que um raio precisa correr LIVRE para a direção
// contar como PASSAGEM (menos que isso é beco/parede na cara).
export const PASSAGE_MIN = 2.5;
// Passo de amostragem dos raios (unidades de mundo).
const PASSAGE_STEP = 0.25;

// Varre as 8 direções a partir da posição do jogador e devolve os
// índices das que são PASSAGEM ANUNCIÁVEL — e "anunciável" tem dois
// critérios, os dois da regra do designer:
//   (1) GEOMETRIA: o raio corre pelo menos PASSAGE_MIN antes de
//       bater numa célula sólida ou sair do mundo (sair do mundo
//       conta como bater: isSolid trata fora da grade como parede).
//       O alcance da varredura é o campo de visão (VIEW_RADIUS).
//   (2) NOVIDADE: pelo menos uma célula livre amostrada ao longo do
//       raio NÃO está em state.visited. Bip significa "apresenta-se
//       uma rota que você ainda não pegou": direção que só atravessa
//       células já visitadas é o caminho de volta — e voltar pelo
//       caminho de onde você veio não é possibilidade, é retorno.
//       Fica em silêncio.
// Função pura: lê o estado (a memória de visitadas vem dentro dele),
// não muda nada — quem agenda os bips é o controlador, comparando o
// conjunto anunciável com o do passo anterior.
export function scanPassages(state) {
  const { player, grid } = state;
  const visited = state.visited || new Set();
  const passages = [];
  for (let dir = 0; dir < 8; dir++) {
    const { x: dx, y: dy } = PASSAGE_DIRS[dir];
    let free = 0;
    let leadsSomewhereNew = false;
    for (let t = PASSAGE_STEP; t <= VIEW_RADIUS + 1e-9; t += PASSAGE_STEP) {
      const px = player.x + dx * t;
      const py = player.y + dy * t;
      const { col, row } = cellOf(px, py);
      if (isSolid(grid, col, row)) break;
      free = t;
      if (!visited.has(`${col},${row}`)) leadsSomewhereNew = true;
    }
    if (free >= PASSAGE_MIN && leadsSomewhereNew) passages.push(dir);
  }
  return passages;
}
