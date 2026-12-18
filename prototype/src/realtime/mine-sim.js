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
// Tipos sólidos para o movimento (a mesma regra tudo-ou-nada da Fatia 1):
const SOLID_TYPES = new Set(['wall', 'breakable', 'crate', 'barrel', 'chest', 'chest-open']);
// Tipos que o golpe da picareta danifica (o baú está fora de propósito):
const BREAKABLE_TYPES = new Set(['breakable', 'crate', 'barrel']);
// Tipos INTERATIVOS que se anunciam por proximidade (evento
// 'near-object'): ficar ao lado de um deles merece um toque do
// material e, na primeira vez, o nome. Baú ABERTO está fora — já foi
// descoberto e esvaziado; parede comum também — ela se anuncia pela
// batida, como sempre.
const INTERACTIVE_TYPES = new Set(['breakable', 'crate', 'barrel', 'chest']);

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
    // Proximidade de objetos (Fatia 2): vizinhança interativa do passo
    // anterior e o que já foi descoberto nesta corrida do nível —
    // mapas de chaves "col,row" (o conjunto descoberto usa
    // "nível:col,row" para nunca vazar entre níveis).
    nearObjects: {},
    discoveredObjects: {},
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
    // buried = false: o farol sonoro é só para saída enterrada/revelada.
    exit: { col: LEVEL2.exit.col, row: LEVEL2.exit.row, revealed: true, armed: true, buried: false },
    player: createPlayer(LEVEL2.spawn, LEVEL2.facing),
    nearObjects: {},
    discoveredObjects: {},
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

function isSolid(grid, col, row) {
  const cell = cellAt(grid, col, row);
  return !cell || SOLID_TYPES.has(cell.type); // fora da grade conta como parede
}

// A célula diretamente à frente do jogador: o ponto a (raio + 0,6) na
// direção do olhar — o mesmo alcance da mira de escavação original.
// É nela que o golpe acerta e com ela que o Enter interage.
function cellAhead(grid, player) {
  const px = player.x + player.facing.x * (PLAYER_RADIUS + 0.6);
  const py = player.y + player.facing.y * (PLAYER_RADIUS + 0.6);
  const { col, row } = cellOf(px, py);
  return { col, row, cell: cellAt(grid, col, row) };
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
  // Um aperto, um golpe na célula diretamente à frente. Acertar
  // parede quebrável, caixa ou barril tira SWING_DAMAGE do HP do
  // objeto; zerar o HP destrói a célula e ela vira chão aberto, com
  // o conteúdo (se houver) recolhido na hora. O BAÚ NÃO QUEBRA:
  // golpe nele é golpe no vazio, de propósito — baú se abre com a
  // mão (Enter, abaixo). Golpe no vazio também custa energia: a
  // picareta pesa de todo jeito. Intervalo entre golpes e exaustão
  // seguem as mesmas regras da escavação (zerou, só volta aos 30).
  // Com uma escavação em andamento o golpe nem sai: quem está
  // cavando não está golpeando.
  if (input.swingPressed && !player.digging) {
    if (player.swingTimer <= 0 && !player.exhausted && player.energy > 0) {
      player.swingTimer = SWING_COOLDOWN;
      player.energy = Math.max(0, player.energy - SWING_COST);
      player.sinceSpend = 0;
      events.push({ type: 'swing' });
      const { col, row, cell } = cellAhead(grid, player);
      if (cell && BREAKABLE_TYPES.has(cell.type)) {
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
  // Enter na frente de um baú fechado o abre, uma vez só, e o
  // conteúdo é recolhido. Baú aberto, chão comum ou longe demais:
  // nada acontece (nem som, nem custo).
  if (input.interactPressed) {
    const { col, row, cell } = cellAhead(grid, player);
    if (cell && cell.type === 'chest') {
      const coins = cell.coins;
      cell.type = 'chest-open';
      cell.coins = 0;
      state.coins += coins;
      events.push({ type: 'chest-opened', coins, cell: { col, row } });
    }
  }

  // --- Movimento contínuo, TUDO OU NADA contra as paredes ---
  // Regra do designer: "bateu na parede, vira e segue". Calcula o
  // deslocamento pretendido; se o círculo no destino encostar em
  // qualquer parede (ou sair do mundo), o passo INTEIRO é cancelado —
  // nada de deslizar pela parede aproveitando o outro eixo. Andar
  // paralelo à parede continua livre: não gera interseção.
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

      const destX = player.x + nx * speed * dt;
      const destY = player.y + ny * speed * dt;
      const outOfWorld =
        destX - PLAYER_RADIUS < 0 ||
        destY - PLAYER_RADIUS < 0 ||
        destX + PLAYER_RADIUS > WORLD_WIDTH ||
        destY + PLAYER_RADIUS > WORLD_HEIGHT;
      if (outOfWorld || circleHitsSolid(grid, destX, destY, PLAYER_RADIUS)) {
        if (player.bumpTimer <= 0) {
          player.bumpTimer = WALL_BUMP_COOLDOWN;
          // A batida diz EM QUÊ bateu: o tipo da célula que barrou o
          // passo (e onde ela está) — o controlador escolhe o som do
          // material e, para objetos, anuncia o nome. Sair do mundo
          // conta como parede, como sempre.
          const blocked = outOfWorld
            ? { type: 'wall', col: -1, row: -1 }
            : blockingCell(grid, destX, destY, PLAYER_RADIUS);
          events.push({ type: 'wall-bump', cellType: blocked.type, col: blocked.col, row: blocked.row });
        }
      } else {
        const moved = Math.hypot(destX - player.x, destY - player.y);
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

  // --- Entrada em célula escavável: um aviso por entrada ---
  // Cavar é só sob os pés (intencional), então pisar numa célula que
  // cava merece confirmação própria: o evento dispara UMA vez quando o
  // jogador muda para uma célula 'diggable' — andar dentro da mesma
  // célula não repete; sair e voltar dispara de novo.
  {
    const nowCell = cellOf(player.x, player.y);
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

  // --- Proximidade de objeto interativo: um aviso por aproximação ---
  // A mesma língua da célula escavável (que se confirma ao entrar),
  // agora para os objetos do mapa 2: ficar AO LADO (vizinhança de 4)
  // de caixa, barril, baú fechado ou parede rachada dispara
  // 'near-object' — mas só quando aquele objeto ENTRA na vizinhança;
  // continuar ao lado dele não repete. Sair de perto e voltar dispara
  // de novo, com firstTime false: o nome só se anuncia na descoberta.
  {
    const { col, row } = cellOf(player.x, player.y);
    const around = [
      { col: col + 1, row },
      { col: col - 1, row },
      { col, row: row + 1 },
      { col, row: row - 1 },
    ];
    const nowNear = {};
    for (const pos of around) {
      const cell = cellAt(grid, pos.col, pos.row);
      if (!cell || !INTERACTIVE_TYPES.has(cell.type)) continue;
      const key = `${pos.col},${pos.row}`;
      nowNear[key] = true;
      if (!state.nearObjects[key]) {
        const dKey = `${state.level}:${key}`;
        const firstTime = !state.discoveredObjects[dKey];
        state.discoveredObjects[dKey] = true;
        events.push({ type: 'near-object', kind: cell.type, col: pos.col, row: pos.row, firstTime });
      }
    }
    state.nearObjects = nowNear;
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
