// mine-sim.js — Simulação pura da mina em tempo real (Fatia 1 da integração).
// Sem DOM, sem áudio, sem relógio: só dados e regras.
// O nível é um espaço ABERTO com ÁREAS ESCAVÁVEIS no chão: manchas de
// terra onde o Buscador pode cavar o chão sob os próprios pés (aperta o
// Espaço uma vez e a escavação segue sozinha até abrir o buraco). A
// saída está enterrada numa dessas áreas:
// cavar a célula dela a revela, e pisar nela (depois de sair e voltar)
// conclui o nível. O estado é um objeto simples (plain data) e update()
// avança um passo fixo, devolvendo os eventos do passo.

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

// Tipos de célula:
// 'wall'     — parede sólida (a borda do mundo); bloqueia o movimento.
// 'floor'    — chão aberto, pisável, não escavável.
// 'diggable' — terra escavável: pisável, e cavar em cima abre um buraco.
// 'dug'      — buraco já aberto: pisável, não cava de novo.
// 'exit'     — a saída, depois de revelada pela escavação.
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

// ---- Criação do estado ----

function createCell(col, row) {
  const isBorder = col === 0 || row === 0 || col === COLS - 1 || row === ROWS - 1;
  if (isBorder) return { type: 'wall', hardness: 0, isExit: false };
  return { type: 'floor', hardness: 0, isExit: false };
}

export function createState() {
  const grid = [];
  for (let row = 0; row < ROWS; row++) {
    const line = [];
    for (let col = 0; col < COLS; col++) line.push(createCell(col, row));
    grid.push(line);
  }
  for (const { col, row } of DIGGABLE_PATCHES) {
    grid[row][col].type = 'diggable';
    grid[row][col].hardness = HARDNESS;
  }
  const exitCell = grid[EXIT_CELL.row][EXIT_CELL.col];
  exitCell.isExit = true; // nasce 'diggable' como as vizinhas; cavar a revela

  return {
    time: 0,
    complete: false,
    grid,
    exit: { col: EXIT_CELL.col, row: EXIT_CELL.row, revealed: false, armed: false },
    player: {
      x: SPAWN.x,
      y: SPAWN.y,
      hp: PLAYER_MAX_HP,
      energy: ENERGY_MAX,
      exhausted: false,
      facing: { x: 0, y: -1 }, // começa olhando para o norte
      stepAccum: 0, // distância acumulada rumo ao próximo passo
      bumpTimer: 0, // tempo restante até poder avisar outra batida
      sinceSpend: REGEN_DELAY, // tempo desde o último gasto de energia
      digging: null, // escavação em andamento ({ col, row }) ou null
      digAccum: 0, // tempo acumulado cavando a célula atual (para os ticks)
      cell: cellOf(SPAWN.x, SPAWN.y), // célula ocupada (para detectar entradas)
    },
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
  return !cell || cell.type === 'wall'; // fora da grade conta como parede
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
// input: { moveX, moveY, digPressed } — eixos em -1..1; digPressed é a
// BORDA do aperto do Espaço (true só no passo do aperto).
// Retorna a lista de eventos gerados neste passo.
export function update(state, input, dt) {
  const events = [];
  const { player, grid } = state;
  if (state.complete) return events; // nível concluído: o mundo para.
  state.time += dt;

  if (player.bumpTimer > 0) player.bumpTimer -= dt;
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
          events.push({ type: 'wall-bump' });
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
      events.push({ type: 'level-complete' });
    }
  }

  return events;
}
