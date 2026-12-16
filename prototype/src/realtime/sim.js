// sim.js — Simulação pura da arena em tempo real.
// Sem DOM, sem áudio, sem relógio: só dados e regras.
// O estado é um objeto simples (plain data) e update() avança um passo fixo.

// ---- Constantes de teste (valores provisórios, fáceis de balancear) ----
export const ARENA_WIDTH = 20; // unidades de mundo, eixo X
export const ARENA_HEIGHT = 14; // unidades de mundo, eixo Y

export const PLAYER_MAX_HP = 50;
export const PLAYER_SPEED = 6; // unidades por segundo
export const PLAYER_RADIUS = 0.4;

export const SWING_COOLDOWN = 0.35; // segundos entre golpes
export const SWING_RANGE = 1.7; // alcance da picareta
export const SWING_ARC_DOT = 0.3; // cosseno mínimo: golpe só acerta à frente

export const ENEMY_MAX_HP = 3; // em golpes de picareta
export const ENEMY_SPEED = 2.4; // unidades por segundo ao avançar
export const ENEMY_RADIUS = 0.45;
export const ENEMY_PAUSE_TIME = 0.7; // segundos parado antes de avançar
export const ENEMY_MOVE_TIME = 0.6; // segundos avançando (o "pulo" do slime)
export const CONTACT_DAMAGE = 6; // dano ao jogador por toque
export const CONTACT_COOLDOWN = 0.8; // segundos entre danos de contato

export const VISION_RANGE = 9; // distância em que o inimigo é "avistado"
export const ENEMY_STEP_DISTANCE = 0.9; // distância percorrida por passo do inimigo
export const PLAYER_STEP_DISTANCE = 1.1; // distância percorrida por passo do jogador
export const WALL_BUMP_COOLDOWN = 0.35; // segundos entre avisos de batida na parede

// ---- Criação do estado ----

export function createState() {
  return {
    time: 0,
    player: {
      x: ARENA_WIDTH / 2,
      y: ARENA_HEIGHT / 2,
      hp: PLAYER_MAX_HP,
      alive: true,
      facing: { x: 1, y: 0 }, // começa olhando para a direita
      swingTimer: 0, // tempo restante de cooldown do golpe
      stepAccum: 0, // distância acumulada rumo ao próximo passo
      bumpTimer: 0, // tempo restante até poder avisar outra batida na parede
    },
    enemy: {
      x: 3,
      y: 3,
      hp: ENEMY_MAX_HP,
      alive: true,
      // comportamento: alterna 'pause' (parado) e 'move' (avança ao jogador)
      phase: 'pause',
      phaseTimer: ENEMY_PAUSE_TIME,
      contactTimer: 0, // tempo restante até poder causar dano de novo
      stepAccum: 0, // distância acumulada rumo ao próximo passo
    },
  };
}

// ---- Utilidades internas ----

function clampToArena(entity, radius) {
  entity.x = Math.min(ARENA_WIDTH - radius, Math.max(radius, entity.x));
  entity.y = Math.min(ARENA_HEIGHT - radius, Math.max(radius, entity.y));
}

function distance(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

// ---- Passo de simulação ----
// input: { moveX, moveY, swing } — eixos em -1..1, swing booleano.
// Retorna a lista de eventos gerados neste passo (strings simples),
// para a camada de apresentação/áudio reagir sem a sim saber como.
export function update(state, input, dt) {
  const events = [];
  const { player, enemy } = state;
  state.time += dt;

  // Cooldowns sempre contam, mesmo com alguém morto.
  if (player.swingTimer > 0) player.swingTimer -= dt;
  if (player.bumpTimer > 0) player.bumpTimer -= dt;
  if (enemy.contactTimer > 0) enemy.contactTimer -= dt;

  if (!player.alive) return events; // jogador morto: o mundo para.

  // --- Movimento contínuo do jogador ---
  const len = Math.hypot(input.moveX, input.moveY);
  if (len > 0) {
    const nx = input.moveX / len;
    const ny = input.moveY / len;
    const prevX = player.x;
    const prevY = player.y;
    player.x += nx * PLAYER_SPEED * dt;
    player.y += ny * PLAYER_SPEED * dt;
    player.facing = { x: nx, y: ny }; // encara a última direção de movimento
    clampToArena(player, PLAYER_RADIUS);

    // Batida na parede: tentou andar num eixo e o clamp segurou a posição.
    const bumpedX = nx !== 0 && player.x === prevX;
    const bumpedY = ny !== 0 && player.y === prevY;
    if ((bumpedX || bumpedY) && player.bumpTimer <= 0) {
      player.bumpTimer = WALL_BUMP_COOLDOWN;
      events.push({ type: 'wall-bump' });
    }

    // Passos do jogador: um a cada PLAYER_STEP_DISTANCE de fato percorrida.
    player.stepAccum += distance(prevX, prevY, player.x, player.y);
    while (player.stepAccum >= PLAYER_STEP_DISTANCE) {
      player.stepAccum -= PLAYER_STEP_DISTANCE;
      events.push({ type: 'player-step' });
    }
  }

  // --- Golpe de picareta ---
  if (input.swing && player.swingTimer <= 0) {
    player.swingTimer = SWING_COOLDOWN;
    events.push({ type: 'swing' });
    if (enemy.alive) {
      const d = distance(player.x, player.y, enemy.x, enemy.y);
      if (d <= SWING_RANGE + ENEMY_RADIUS) {
        // Produto escalar: o inimigo precisa estar no arco à frente.
        const dot =
          ((enemy.x - player.x) / (d || 1)) * player.facing.x +
          ((enemy.y - player.y) / (d || 1)) * player.facing.y;
        if (dot >= SWING_ARC_DOT) {
          enemy.hp -= 1;
          events.push({ type: 'enemy-hit', enemyHp: enemy.hp });
          if (enemy.hp <= 0) {
            enemy.alive = false;
            events.push({ type: 'enemy-died' });
          }
        }
      }
    }
  }

  // --- Comportamento do inimigo: pausa, depois avança ao jogador ---
  if (enemy.alive) {
    enemy.phaseTimer -= dt;
    if (enemy.phaseTimer <= 0) {
      if (enemy.phase === 'pause') {
        enemy.phase = 'move';
        enemy.phaseTimer = ENEMY_MOVE_TIME;
      } else {
        enemy.phase = 'pause';
        enemy.phaseTimer = ENEMY_PAUSE_TIME;
      }
    }
    if (enemy.phase === 'move') {
      const d = distance(enemy.x, enemy.y, player.x, player.y);
      if (d > 0.001) {
        const prevX = enemy.x;
        const prevY = enemy.y;
        enemy.x += ((player.x - enemy.x) / d) * ENEMY_SPEED * dt;
        enemy.y += ((player.y - enemy.y) / d) * ENEMY_SPEED * dt;
        clampToArena(enemy, ENEMY_RADIUS);
        // Passos do inimigo: um a cada ENEMY_STEP_DISTANCE de fato percorrida.
        enemy.stepAccum += distance(prevX, prevY, enemy.x, enemy.y);
        while (enemy.stepAccum >= ENEMY_STEP_DISTANCE) {
          enemy.stepAccum -= ENEMY_STEP_DISTANCE;
          events.push({ type: 'enemy-step' });
        }
      }
    }

    // --- Dano de contato ---
    const d = distance(player.x, player.y, enemy.x, enemy.y);
    if (d <= PLAYER_RADIUS + ENEMY_RADIUS && enemy.contactTimer <= 0) {
      enemy.contactTimer = CONTACT_COOLDOWN;
      player.hp -= CONTACT_DAMAGE;
      events.push({ type: 'player-hurt', playerHp: Math.max(0, player.hp) });
      if (player.hp <= 0) {
        player.hp = 0;
        player.alive = false;
        events.push({ type: 'player-died' });
      }
    }
  }

  return events;
}
