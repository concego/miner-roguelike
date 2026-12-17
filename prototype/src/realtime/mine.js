// mine.js — Controlador da mina de treinamento em tempo real (Fatia 1).
// Liga as peças: input -> simulação da mina (passo fixo) -> desenho + áudio.
// O desenho é só uma janela: a verdade do jogo vive na simulação
// (mine-sim.js). É o nível 1 do tutorial: só escavar até achar a saída.

import {
  createState,
  update,
  COLS,
  ROWS,
  CELL,
  WORLD_WIDTH,
  WORLD_HEIGHT,
  PLAYER_RADIUS,
} from './mine-sim.js';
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

const SCALE = canvas.width / WORLD_WIDTH; // mundo -> pixels

let state = createState();
const input = createInput(window);
const audio = createAudio();
// Varredura de navegação com os limites do mundo da mina (32x24).
const nav = createNavAudio((name, opts) => audio.playUi(name, opts), {
  width: WORLD_WIDTH,
  height: WORLD_HEIGHT,
  radius: PLAYER_RADIUS,
});

// Áudio só pode começar após gesto do usuário: destrava na 1ª tecla/clique.
let audioUnlocked = false;
async function unlockOnce() {
  if (audioUnlocked) return;
  audioUnlocked = true;
  await audio.unlock();
  announce('Mina de treinamento. Cave até achar a saída.', true);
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
      case 'dig-tick':
        audio.digTick(ev.progress);
        break;
      case 'dig-canceled':
        // Interromper a escavação não anuncia nada: os ticks param e o
        // silêncio é o sinal. Anunciar cada parada viraria ruído.
        break;
      case 'block-break':
        audio.blockBreak();
        if (!ev.wasExit) announce('Buraco aberto.');
        break;
      case 'exit-revealed':
        audio.exitFound();
        announce('Você encontrou a saída!', true);
        break;
      case 'level-complete':
        audio.exitFound();
        announce('Nível concluído! Você achou a saída.', true);
        break;
      case 'exhausted':
        announce('Você está exausto. Pare para recuperar o fôlego.', true);
        break;
      case 'recovered':
        announce('Você recuperou o fôlego.');
        break;
      case 'player-step':
        // O terreno sob os pés muda o passo: pedra seca, terra por
        // cavar com baque de terra, buraco já aberto oco e fundo.
        if (ev.terrain === 'earth') audio.earthStep();
        else if (ev.terrain === 'dug') audio.dugStep();
        else audio.playerStep();
        break;
      case 'enter-diggable':
        // Confirmação da célula: este chão cava (uma vez por entrada).
        audio.diggableCue();
        break;
      case 'wall-bump':
        audio.wallBump();
        break;
    }
  }
}

// ---- Cavar (Espaço): a simulação consome a BORDA do aperto ----
// Apertar uma vez começa a escavação (e ela segue sozinha); apertar
// de novo interrompe. Segurar a tecla NÃO pode virar "cavar sem
// parar": é a borda de subida que vale, como no status (H) abaixo.
let digWasHeld = false;

// ---- Status (tecla H): anuncia na borda de subida, uma vez por aperto ----
let statusWasHeld = false;
function checkStatusKey(snapshot) {
  if (snapshot.status && !statusWasHeld) {
    const { player } = state;
    let text = `Vida ${Math.round(player.hp)}. Energia ${Math.round(player.energy)}.`;
    if (player.exhausted) text += ' Você está exausto.';
    if (state.complete) text += ' Nível concluído.';
    announce(text, true);
  }
  statusWasHeld = snapshot.status;
}

// ---- Desenho mínimo (não é a fonte da verdade) ----
function render() {
  const { player } = state;
  ctx2d.clearRect(0, 0, canvas.width, canvas.height);

  // Células por tipo: parede em marrom-acinzentado, chão aberto escuro;
  // terra escavável em marrom-claro terroso com borda mais clara
  // (destaque visual da área que cava); buraco aberto bem escuro;
  // a saída, depois de revelada, é verde.
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const cell = state.grid[row][col];
      const px = col * CELL * SCALE;
      const py = row * CELL * SCALE;
      const size = CELL * SCALE;
      if (cell.type === 'exit') ctx2d.fillStyle = '#2e7d32';
      else if (cell.type === 'wall') ctx2d.fillStyle = '#6e5a44';
      else if (cell.type === 'diggable') ctx2d.fillStyle = '#a67c52';
      else if (cell.type === 'dug') ctx2d.fillStyle = '#17100a';
      else ctx2d.fillStyle = '#222';
      ctx2d.fillRect(px, py, size, size);
      if (cell.type === 'diggable') {
        ctx2d.strokeStyle = '#c49a6c';
        ctx2d.lineWidth = 2;
        ctx2d.strokeRect(px + 1, py + 1, size - 2, size - 2);
      }
    }
  }

  // Jogador + direção do olhar
  ctx2d.fillStyle = '#2196f3';
  ctx2d.beginPath();
  ctx2d.arc(player.x * SCALE, player.y * SCALE, PLAYER_RADIUS * SCALE, 0, Math.PI * 2);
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
const BEACON_INTERVAL = 1.2; // segundos entre bips do farol da saída
let lastTime = performance.now();
let accumulator = 0;
let navTimer = 0;
let beaconTimer = 0;
let lastFacing = { x: 0, y: -1 };
function frame(now) {
  // Agenda o próximo quadro ANTES de qualquer trabalho: se algo no corpo
  // abaixo lançar um erro, o laço sobrevive em vez de congelar em silêncio.
  requestAnimationFrame(frame);

  let delta = (now - lastTime) / 1000;
  lastTime = now;
  if (delta > MAX_FRAME) delta = MAX_FRAME;
  accumulator += delta;

  const snapshot = input.snapshot();
  // A borda do Espaço vale para o PRIMEIRO passo deste quadro; os
  // demais passos do mesmo quadro recebem digPressed = false.
  let digPressed = snapshot.dig && !digWasHeld;
  digWasHeld = snapshot.dig;
  while (accumulator >= SIM_DT) {
    const simInput = {
      moveX: snapshot.moveX,
      moveY: snapshot.moveY,
      digPressed,
    };
    digPressed = false;
    handleEvents(update(state, simInput, SIM_DT));
    accumulator -= SIM_DT;
  }
  checkStatusKey(snapshot);

  audio.setListener(state.player);

  // Farol da saída: depois de revelada, um bip curto nasce na posição
  // dela a cada BEACON_INTERVAL — dá para se afastar, explorar e
  // voltar pelo ouvido. Para quando o nível conclui.
  if (state.exit.revealed && !state.complete) {
    beaconTimer += delta;
    if (beaconTimer >= BEACON_INTERVAL) {
      beaconTimer = 0;
      audio.beaconCue(
        { x: (state.exit.col + 0.5) * CELL, y: (state.exit.row + 0.5) * CELL },
        state.player
      );
    }
  } else {
    beaconTimer = 0;
  }

  // Varredura de navegação: a cada intervalo ou quando o olhar muda.
  navTimer += delta;
  const f = state.player.facing;
  if (navTimer >= NAV_SCAN_INTERVAL || f.x !== lastFacing.x || f.y !== lastFacing.y) {
    navTimer = 0;
    lastFacing = { x: f.x, y: f.y };
    if (!state.complete) nav.scan(state.player);
  }

  render();
}
requestAnimationFrame(frame);

// ---- Reiniciar ----
resetButton.addEventListener('click', async () => {
  await unlockOnce();
  state = createState();
  statusWasHeld = false;
  digWasHeld = false;
  beaconTimer = 0;
  nav.reset();
  announce('Mina reiniciada. Cave até achar a saída.', true);
});
