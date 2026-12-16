// arena.js — Controlador da página de teste da arena em tempo real.
// Liga as peças: input -> simulação (passo fixo) -> desenho + áudio.
// O desenho é só uma janela: a verdade do jogo vive na simulação (sim.js).

import {
  createState,
  update,
  ARENA_WIDTH,
  ARENA_HEIGHT,
  PLAYER_MAX_HP,
} from './sim.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';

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
        audio.hurt();
        audio.stopEnemy();
        announce(
          'Você morreu. O inimigo parou. Aperte o botão Reiniciar para tentar de novo.',
          true
        );
        break;
    }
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
let lastTime = performance.now();
let accumulator = 0;
function frame(now) {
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
  audio.updateEnemy(state.enemy, state.player);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---- Reiniciar ----
resetButton.addEventListener('click', async () => {
  await unlockOnce();
  audio.stopEnemy();
  state = createState();
  announce('Arena reiniciada. Jogador e inimigo de volta ao início.', true);
});
