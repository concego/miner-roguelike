// mine-sim.js — Simulação pura da mina em tempo real (Fatia 1 da integração).
// Sem DOM, sem áudio, sem relógio: só dados e regras.
// O nível é uma grade de células: quase tudo começa sólido e escavável;
// cavar (segurar a ação) desgasta a dureza da célula à frente até ela
// quebrar e virar caminho. Uma célula guarda a saída: quebrá-la a revela,
// e pisar nela conclui o nível. O estado é um objeto simples (plain data)
// e update() avança um passo fixo, devolvendo os eventos do passo.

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

// Área de nascimento: 2x2 células já abertas no canto sudoeste interior.
const SPAWN_CELLS = [
  { col: 1, row: 9 },
  { col: 2, row: 9 },
  { col: 1, row: 10 },
  { col: 2, row: 10 },
];
// A saída mora longe do nascimento, no canto nordeste interior.
const EXIT_CELL = { col: 13, row: 2 };

// ---- Criação do estado ----

function createCell(col, row) {
  const isBorder = col === 0 || row === 0 || col === COLS - 1 || row === ROWS - 1;
  return {
    solid: true,
    diggable: !isBorder, // a borda é o limite duro do mundo: não cava
    hardness: HARDNESS,
    isExit: col === EXIT_CELL.col && row === EXIT_CELL.row,
    revealed: false, // só a saída usa: quebrada = revelada e pisável
  };
}

export function createState() {
  const grid = [];
  for (let row = 0; row < ROWS; row++) {
    const line = [];
    for (let col = 0; col < COLS; col++) line.push(createCell(col, row));
    grid.push(line);
  }
  for (const { col, row } of SPAWN_CELLS) {
    grid[row][col].solid = false;
    grid[row][col].hardness = 0;
  }
  // O jogador nasce no centro da área 2x2, olhando para o norte (a mina).
  return {
    time: 0,
    complete: false,
    grid,
    exit: { col: EXIT_CELL.col, row: EXIT_CELL.row, revealed: false },
    player: {
      x: ((1 + 3) * CELL) / 2, // centro das células das colunas 1 e 2
      y: ((9 + 11) * CELL) / 2, // centro das células das linhas 9 e 10
      hp: PLAYER_MAX_HP,
      energy: ENERGY_MAX,
      exhausted: false,
      facing: { x: 0, y: -1 }, // começa olhando para o norte
      stepAccum: 0, // distância acumulada rumo ao próximo passo
      bumpTimer: 0, // tempo restante até poder avisar outra batida
      sinceSpend: REGEN_DELAY, // tempo desde o último gasto de energia
      digCell: null, // célula sendo cavada agora ({ col, row })
      digAccum: 0, // tempo acumulado cavando a célula atual (para os ticks)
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
  return !cell || cell.solid; // fora da grade conta como sólido
}

// O círculo do jogador encosta numa célula sólida?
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

// ---- Passo de simulação ----
// input: { moveX, moveY, dig } — eixos em -1..1, dig = segurar cavar.
// Retorna a lista de eventos gerados neste passo.
export function update(state, input, dt) {
  const events = [];
  const { player, grid } = state;
  if (state.complete) return events; // nível concluído: o mundo para.
  state.time += dt;

  if (player.bumpTimer > 0) player.bumpTimer -= dt;
  player.sinceSpend += dt;

  // --- Movimento contínuo, eixo a eixo contra as células sólidas ---
  const len = Math.hypot(input.moveX, input.moveY);
  if (len > 0) {
    const nx = input.moveX / len;
    const ny = input.moveY / len;
    const speed = player.exhausted ? PLAYER_SPEED_EXHAUSTED : PLAYER_SPEED;
    const prevX = player.x;
    const prevY = player.y;

    const tryX = player.x + nx * speed * dt;
    if (!circleHitsSolid(grid, tryX, player.y, PLAYER_RADIUS)) player.x = tryX;
    const tryY = player.y + ny * speed * dt;
    if (!circleHitsSolid(grid, player.x, tryY, PLAYER_RADIUS)) player.y = tryY;

    player.facing = { x: nx, y: ny }; // encara a última direção de movimento

    // Batida: tentou andar num eixo e a célula sólida segurou a posição.
    const bumpedX = nx !== 0 && player.x === prevX;
    const bumpedY = ny !== 0 && player.y === prevY;
    if ((bumpedX || bumpedY) && player.bumpTimer <= 0) {
      player.bumpTimer = WALL_BUMP_COOLDOWN;
      events.push({ type: 'wall-bump' });
    }

    // Passos do jogador: um a cada PLAYER_STEP_DISTANCE de fato percorrida.
    player.stepAccum += Math.hypot(player.x - prevX, player.y - prevY);
    while (player.stepAccum >= PLAYER_STEP_DISTANCE) {
      player.stepAccum -= PLAYER_STEP_DISTANCE;
      events.push({ type: 'player-step' });
    }
  }

  // --- Escavação: segurar cavar contra a célula sólida à frente ---
  // O ponto mirado fica a (raio + 0,6) à frente do jogador, na direção
  // do olhar; a célula que contém esse ponto é o alvo da picareta.
  let digging = false;
  if (input.dig && !player.exhausted && player.energy > 0) {
    const aimX = player.x + player.facing.x * (PLAYER_RADIUS + 0.6);
    const aimY = player.y + player.facing.y * (PLAYER_RADIUS + 0.6);
    const { col, row } = cellOf(aimX, aimY);
    const cell = cellAt(grid, col, row);
    if (cell && cell.solid && cell.diggable) {
      digging = true;
      if (!player.digCell || player.digCell.col !== col || player.digCell.row !== row) {
        player.digCell = { col, row };
        player.digAccum = 0;
      }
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
        cell.solid = false;
        cell.hardness = 0;
        player.digCell = null;
        player.digAccum = 0;
        events.push({ type: 'block-break', cell: { col, row }, wasExit: cell.isExit });
        if (cell.isExit) {
          cell.revealed = true;
          state.exit.revealed = true;
          events.push({ type: 'exit-revealed' });
        }
      }
      if (player.energy <= 0 && !player.exhausted) {
        player.exhausted = true;
        events.push({ type: 'exhausted' });
      }
    }
  }
  if (!digging) {
    player.digCell = null;
    player.digAccum = 0;
  }

  // --- Energia: descansa, volta; exausto só sai do chão aos 30 ---
  if (!digging && player.sinceSpend >= REGEN_DELAY && player.energy < ENERGY_MAX) {
    player.energy = Math.min(ENERGY_MAX, player.energy + ENERGY_REGEN * dt);
    if (player.exhausted && player.energy >= EXHAUSTED_RECOVER) {
      player.exhausted = false;
      events.push({ type: 'recovered' });
    }
  }

  // --- Saída: pisar na célula revelada conclui o nível ---
  if (state.exit.revealed) {
    const here = cellOf(player.x, player.y);
    if (here.col === state.exit.col && here.row === state.exit.row) {
      state.complete = true;
      events.push({ type: 'level-complete' });
    }
  }

  return events;
}
