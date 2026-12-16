// arena.js — Controlador da página de teste da arena em tempo real.
// Liga as peças: input -> simulação (passo fixo) -> desenho + áudio.
// O desenho é só uma janela: a verdade do jogo vive na simulação (sim.js).

import {
  createState,
  update,
  ARENA_WIDTH,
  ARENA_HEIGHT,
  PLAYER_MAX_HP,
  VISION_RANGE,
  SWING_RANGE,
  SWING_ARC_DOT,
  ENEMY_RADIUS,
  PLAYER_RADIUS,
} from './sim.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createNavAudio } from './nav-audio.js';

const SIM_DT = 1 / 60; // passo fixo da simulação (segundos)
const MAX_FRAME = 0.1; // trava picos de tempo entre quadros
const ANNOUNCE_MIN_INTERVAL = 350; // ms entre anúncios não urgentes

const canvas = document.getElementById('view');
const ctx2d = canvas.getContext('2d');
const announcer = document.getElementById('announcer');
const resetButton = document.getElementById('reset');

const SCALE = canvas.width / ARENA_WIDTH; // mundo -> pixels

let state = createState();
const input = createInput(window);
const audio = createAudio();
// Varredura de navegação: a camada de áudio só sabe tocar o que pedem.
const nav = createNavAudio((name, opts) => audio.playUi(name, opts));

// Áudio só pode começar após gesto do usuário: destrava na 1ª tecla/clique.
let audioUnlocked = false;
async function unlockOnce() {
  if (audioUnlocked) return;
  audioUnlocked = true;
  await audio.unlock();
}
window.addEventListener('keydown', unlockOnce);
window.addEventListener('pointerdown', unlockOnce);

// ---- Anunciador (aria-live), com freio para não virar metralhadora ----
let lastAnnounceAt = 0;
let announceTimer = null;
function announce(text, urgent = false) {
  const now = performance.now();
  const wait = lastAnnounceAt + ANNOUNCE_MIN_INTERVAL - now;
  if (!urgent && wait > 0) {
    clearTimeout(announceTimer);
    announceTimer = setTimeout(() => announce(text, urgent), wait);
    return;
  }
  lastAnnounceAt = now;
  announcer.textContent = '';
  // Reatribuir em seguida garante que textos repetidos sejam relidos.
  requestAnimationFrame(() => {
    announcer.textContent = text;
  });
}

function handleEvents(events) {
  for (const ev of events) {
    switch (ev.type) {
      case 'swing':
        audio.swing();
        break;
      case 'enemy-hit':
        audio.enemyHit(state.enemy);
        announce(
          ev.enemyHp > 0
            ? `Inimigo atingido. Restam ${ev.enemyHp} golpes.`
            : 'Inimigo atingido.'
        );
        break;
      case 'enemy-died':
        audio.enemyDied(state.enemy);
        announce('Inimigo derrotado!', true);
        break;
      case 'player-hurt':
        audio.hurt();
        announce(`Você sofreu dano. HP: ${ev.playerHp} de ${PLAYER_MAX_HP}.`);
        break;
      case 'player-died':
        // Sem som de inimigo para parar: não há loop. E como a simulação
        // congela o mundo com o jogador morto, nenhum passo novo chega.
        audio.hurt();
        announce(
          'Você morreu. O inimigo parou. Aperte o botão Reiniciar para tentar de novo.',
          true
        );
        break;
      case 'enemy-step':
        audio.enemyStep(state.enemy);
        break;
      case 'player-step':
        audio.playerStep();
        break;
      case 'wall-bump':
        audio.wallBump();
        break;
    }
  }
}

// ---- Apresentação do inimigo e aviso de alcance (apresentação) ----
// Direção em 8 ventos a partir do delta inimigo-jogador. Na tela o y
// cresce para baixo: dy negativo é norte.
const DIRECTION_PHRASES = [
  'a leste',
  'a sudeste',
  'ao sul',
  'a sudoeste',
  'a oeste',
  'a noroeste',
  'ao norte',
  'a nordeste',
];
function directionPhrase(dx, dy) {
  const idx = ((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) % 8) + 8) % 8;
  return DIRECTION_PHRASES[idx];
}

const ENEMY_DISPLAY_NAME = 'Slime';
const DANGER_MARGIN = 0.5; // além do raio de contato: o "ele vai te pegar"
let enemyInVision = false;
let enemyInRange = false;
let enemyInDanger = false;

// Roda uma vez por quadro, depois da simulação. Só anuncia/alerta nas
// transições (entrou/saiu), nunca em fluxo contínuo.
function checkEnemyPresence() {
  const { player, enemy } = state;
  if (!player.alive || !enemy.alive) return;
  const d = Math.hypot(enemy.x - player.x, enemy.y - player.y);

  if (d <= VISION_RANGE) {
    if (!enemyInVision) {
      enemyInVision = true;
      announce(
        `${ENEMY_DISPLAY_NAME} ${directionPhrase(enemy.x - player.x, enemy.y - player.y)}.`,
        true
      );
    }
  } else {
    enemyInVision = false;
  }

  // Cue de ATAQUE: alcance E arco à frente — a condição exata de
  // "bate agora que pega". Distância sozinha dava falso positivo
  // (inimigo atrás também disparava) e significado ambíguo.
  const inArc =
    d > 0 &&
    ((enemy.x - player.x) / d) * player.facing.x +
      ((enemy.y - player.y) / d) * player.facing.y >=
      SWING_ARC_DOT;
  if (d <= SWING_RANGE + ENEMY_RADIUS && inArc) {
    if (!enemyInRange) {
      enemyInRange = true;
      audio.rangeCue(enemy);
    }
  } else {
    enemyInRange = false;
  }

  // Cue de PERIGO: ele entrou no raio de contato dele (mais a margem),
  // de qualquer direção — significa uma coisa só: vai te encostar.
  if (d <= PLAYER_RADIUS + ENEMY_RADIUS + DANGER_MARGIN) {
    if (!enemyInDanger) {
      enemyInDanger = true;
      audio.dangerCue(enemy);
    }
  } else {
    enemyInDanger = false;
  }
}

// ---- Desenho mínimo (não é a fonte da verdade) ----
function render() {
  const { player, enemy } = state;
  ctx2d.clearRect(0, 0, canvas.width, canvas.height);

  // Paredes da arena
  ctx2d.strokeStyle = '#888';
  ctx2d.lineWidth = 4;
  ctx2d.strokeRect(0, 0, canvas.width, canvas.height);

  // Inimigo (slime)
  if (enemy.alive) {
    ctx2d.fillStyle = '#4caf50';
    ctx2d.beginPath();
    ctx2d.arc(enemy.x * SCALE, enemy.y * SCALE, 0.45 * SCALE, 0, Math.PI * 2);
    ctx2d.fill();
  }

  // Jogador + direção do olhar
  ctx2d.fillStyle = player.alive ? '#2196f3' : '#666';
  ctx2d.beginPath();
  ctx2d.arc(player.x * SCALE, player.y * SCALE, 0.4 * SCALE, 0, Math.PI * 2);
  ctx2d.fill();
  ctx2d.strokeStyle = '#fff';
  ctx2d.lineWidth = 3;
  ctx2d.beginPath();
  ctx2d.moveTo(player.x * SCALE, player.y * SCALE);
  ctx2d.lineTo(
    (player.x + player.facing.x * 0.9) * SCALE,
    (player.y + player.facing.y * 0.9) * SCALE
  );
  ctx2d.stroke();
}

// ---- Laço principal: acumula tempo real, consome em passos fixos ----
const NAV_SCAN_INTERVAL = 0.4; // segundos entre varreduras de navegação
let lastTime = performance.now();
let accumulator = 0;
let navTimer = 0;
let lastFacing = { x: 1, y: 0 };
function frame(now) {
  // Agenda o próximo quadro ANTES de qualquer trabalho: se algo no corpo
  // abaixo lançar um erro, o laço sobrevive em vez de congelar em silêncio.
  requestAnimationFrame(frame);

  let delta = (now - lastTime) / 1000;
  lastTime = now;
  if (delta > MAX_FRAME) delta = MAX_FRAME;
  accumulator += delta;

  const snapshot = input.snapshot();
  while (accumulator >= SIM_DT) {
    handleEvents(update(state, snapshot, SIM_DT));
    accumulator -= SIM_DT;
  }

  audio.setListener(state.player);

  // Anúncio de apresentação e aviso de alcance só depois do primeiro
  // gesto (é também quando o áudio destrava): nada de falar sozinho
  // com a página recém-aberta.
  if (audioUnlocked) checkEnemyPresence();

  // Varredura de navegação: a cada intervalo ou quando o olhar muda.
  navTimer += delta;
  const f = state.player.facing;
  if (navTimer >= NAV_SCAN_INTERVAL || f.x !== lastFacing.x || f.y !== lastFacing.y) {
    navTimer = 0;
    lastFacing = { x: f.x, y: f.y };
    if (state.player.alive) nav.scan(state.player);
  }

  render();
}
requestAnimationFrame(frame);

// ---- Reiniciar ----
resetButton.addEventListener('click', async () => {
  await unlockOnce();
  state = createState();
  enemyInVision = false;
  enemyInRange = false;
  enemyInDanger = false;
  nav.reset();
  announce('Arena reiniciada. Jogador e inimigo de volta ao início.', true);
});
