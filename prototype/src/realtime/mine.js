// mine.js — Controlador da mina de treinamento em tempo real (Fatias 1-2).
// Liga as peças: input -> simulação da mina (passo fixo) -> desenho + áudio.
// O desenho é só uma janela: a verdade do jogo vive na simulação
// (mine-sim.js). Nível 1 do tutorial: escavar até achar a saída.
// Concluir o nível 1 carrega o nível 2 (quebrar e abrir, com o
// Armando ensinando), no mesmo motor e na mesma janela.

import {
  createMineState,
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

let level = 1;
let state = createMineState(level);
// A primeira quebra do nível 2 rende uma fala do Armando — uma vez só.
let firstBreakDone = false;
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

// Nomes falados dos objetos do mapa 2: a descoberta (near-object) e
// a batida anunciam o objeto por este nome, curto — é ponto final,
// não descrição. O baú aberto continua sendo "Baú.".
const OBJECT_NAMES = {
  crate: 'Caixa.',
  barrel: 'Barril.',
  chest: 'Baú.',
  'chest-open': 'Baú.',
  breakable: 'Parede rachada.',
};
// Freio do anúncio de batida: bater dez vezes na mesma caixa não vira
// dez "Caixa." — o nome se repete só ao trocar de célula OU depois
// de 2,5s desde o último anúncio de batida.
const BUMP_ANNOUNCE_INTERVAL = 2500; // ms
let lastBumpCellKey = null;
let lastBumpAnnounceAt = 0;

// Falas do Armando no mapa 2 (roteiro da Fatia 2, parte 3 do tutorial).
const ARMANDO_OPENING =
  'Armando: Mapa dois. Aqui a sorte prega as peças dela: caixa e barril guardam o que o mundo largou — quebrar é rápido, mas o que se quebra não se desquebra. E nem tudo que reluz precisa de força: baú se abre com a mão, não com a picareta.';
const ARMANDO_FIRST_BREAK =
  'Armando: Isso. Quebrou, abriu caminho. Só não esquece: contêiner quebrado entrega o que tem — e o que não tem, fica em silêncio.';

// Troca de nível: o estado novo entra inteiro (vida e energia
// restauradas) e as bordas de tecla recomeçam limpas.
function loadLevel(next) {
  level = next;
  state = createMineState(next);
  firstBreakDone = false;
  digWasHeld = false;
  swingWasHeld = false;
  interactWasHeld = false;
  statusWasHeld = false;
  beaconTimer = 0;
  lastBumpCellKey = null;
  lastBumpAnnounceAt = 0;
  nav.reset();
}

function handleEvents(events) {
  // Um golpe gera até três eventos no mesmo passo (swing, hit-object,
  // break-object): o SOM é um só, escolhido pelo desfecho — quebrou,
  // o som da quebra; acertou, o digTick subindo com o dano; errou, o
  // golpe no ar. Tocar os três duplicaria o dig.wav no mesmo instante.
  const hitEv = events.find((e) => e.type === 'hit-object');
  const breakEv = events.find((e) => e.type === 'break-object');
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
      case 'swing':
        // Golpe no ar: se acertou ou quebrou, quem soa é o desfecho.
        if (!hitEv && !breakEv) audio.swing();
        break;
      case 'hit-object':
        // Acertou sem quebrar: a batida sobe de tom com o dano, como
        // na escavação — o objeto está cedendo.
        if (!breakEv) audio.digTick(ev.progress);
        break;
      case 'break-object': {
        audio.breakObject();
        if (ev.coins > 0) audio.collect();
        if (level === 2 && !firstBreakDone) {
          firstBreakDone = true;
          announce(ARMANDO_FIRST_BREAK, true);
        }
        // Achou, anuncia; não achou, silêncio (regra do designer).
        if (ev.coins > 0) announce(`Você achou ${ev.coins} moedas.`);
        break;
      }
      case 'chest-opened':
        audio.chestOpened();
        announce(`Você abriu o baú e achou ${ev.coins} moedas.`, true);
        break;
      case 'level-complete':
        audio.exitFound();
        if (ev.level === 2) {
          announce('Mapa dois concluído. O tatu aprova — por enquanto.', true);
        } else {
          // Fim do nível 1: o anúncio de conclusão sai e o mapa 2 já
          // entra com a fala de abertura do Armando (que o sucede no
          // aria-live, como uma cena que continua).
          announce('Nível concluído! Você achou a saída.', true);
          loadLevel(2);
          announce(ARMANDO_OPENING, true);
        }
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
      case 'near-object':
        // Aproximou de um objeto: o toque suave do material avisa
        // que tem algo ali; na PRIMEIRA vez com aquele objeto, o
        // nome dele é anunciado — depois disso, o som basta.
        audio.objectCue(ev.kind);
        if (ev.firstTime && OBJECT_NAMES[ev.kind]) announce(OBJECT_NAMES[ev.kind]);
        break;
      case 'wall-bump': {
        // Bater em objeto soa pelo MATERIAL dele (madeira, metal,
        // pedra rachada), não pela batida genérica da parede — e o
        // nome do objeto é anunciado com o freio de repetição.
        // Parede comum ('wall') fica com a batida surda de sempre.
        const kind = ev.cellType || 'wall';
        if (kind === 'crate' || kind === 'barrel') audio.bumpWood();
        else if (kind === 'chest' || kind === 'chest-open') audio.bumpMetal();
        else if (kind === 'breakable') audio.bumpStone();
        else audio.wallBump();
        if (OBJECT_NAMES[kind]) {
          const key = `${ev.col},${ev.row}`;
          const now = performance.now();
          if (key !== lastBumpCellKey || now - lastBumpAnnounceAt >= BUMP_ANNOUNCE_INTERVAL) {
            lastBumpCellKey = key;
            lastBumpAnnounceAt = now;
            announce(OBJECT_NAMES[kind]);
          }
        }
        break;
      }
    }
  }
}

// ---- Cavar (Espaço): a simulação consome a BORDA do aperto ----
// Apertar uma vez começa a escavação (e ela segue sozinha); apertar
// de novo interrompe. Segurar a tecla NÃO pode virar "cavar sem
// parar": é a borda de subida que vale, como no status (H) abaixo.
let digWasHeld = false;

// ---- Golpe (Ctrl direito) e interagir (Enter): mesma regra ----
// Um aperto, uma ação: a borda de subida, nunca a tecla segurada.
let swingWasHeld = false;
let interactWasHeld = false;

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
      else if (cell.type === 'breakable') ctx2d.fillStyle = '#8a7358';
      else if (cell.type === 'crate') ctx2d.fillStyle = '#9c6b30';
      else if (cell.type === 'barrel') ctx2d.fillStyle = '#6f4a26';
      else if (cell.type === 'chest') ctx2d.fillStyle = '#b8860b';
      else if (cell.type === 'chest-open') ctx2d.fillStyle = '#777';
      else ctx2d.fillStyle = '#222';
      ctx2d.fillRect(px, py, size, size);
      if (cell.type === 'diggable') {
        ctx2d.strokeStyle = '#c49a6c';
        ctx2d.lineWidth = 2;
        ctx2d.strokeRect(px + 1, py + 1, size - 2, size - 2);
      } else if (cell.type === 'breakable') {
        // Pedra rachada: um X escuro sobre o tom mais claro.
        ctx2d.strokeStyle = '#4c3d2a';
        ctx2d.lineWidth = 2;
        ctx2d.beginPath();
        ctx2d.moveTo(px + 4, py + 4);
        ctx2d.lineTo(px + size - 4, py + size - 4);
        ctx2d.moveTo(px + size - 4, py + 4);
        ctx2d.lineTo(px + 4, py + size - 4);
        ctx2d.stroke();
      } else if (cell.type === 'crate') {
        ctx2d.strokeStyle = '#6e4a1f';
        ctx2d.lineWidth = 3;
        ctx2d.strokeRect(px + 3, py + 3, size - 6, size - 6);
      } else if (cell.type === 'barrel') {
        // Duas faixas horizontais, como os aros do barril.
        ctx2d.strokeStyle = '#3f2a14';
        ctx2d.lineWidth = 3;
        ctx2d.beginPath();
        ctx2d.moveTo(px + 2, py + size * 0.3);
        ctx2d.lineTo(px + size - 2, py + size * 0.3);
        ctx2d.moveTo(px + 2, py + size * 0.7);
        ctx2d.lineTo(px + size - 2, py + size * 0.7);
        ctx2d.stroke();
      } else if (cell.type === 'chest' || cell.type === 'chest-open') {
        // A linha da tampa, perto do topo do baú.
        ctx2d.strokeStyle = cell.type === 'chest' ? '#7a5a06' : '#555';
        ctx2d.lineWidth = 3;
        ctx2d.beginPath();
        ctx2d.moveTo(px + 2, py + size * 0.32);
        ctx2d.lineTo(px + size - 2, py + size * 0.32);
        ctx2d.stroke();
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
  // As bordas (Espaço, Ctrl direito, Enter) valem para o PRIMEIRO
  // passo deste quadro; os demais passos do mesmo quadro recebem
  // false — um aperto nunca vira duas ações.
  let digPressed = snapshot.dig && !digWasHeld;
  digWasHeld = snapshot.dig;
  let swingPressed = snapshot.swing && !swingWasHeld;
  swingWasHeld = snapshot.swing;
  let interactPressed = snapshot.interact && !interactWasHeld;
  interactWasHeld = snapshot.interact;
  while (accumulator >= SIM_DT) {
    const simInput = {
      moveX: snapshot.moveX,
      moveY: snapshot.moveY,
      digPressed,
      swingPressed,
      interactPressed,
    };
    digPressed = false;
    swingPressed = false;
    interactPressed = false;
    handleEvents(update(state, simInput, SIM_DT));
    accumulator -= SIM_DT;
  }
  checkStatusKey(snapshot);

  audio.setListener(state.player);

  // Farol da saída: depois de revelada, um bip curto nasce na posição
  // dela a cada BEACON_INTERVAL — dá para se afastar, explorar e
  // voltar pelo ouvido. Para quando o nível conclui. SÓ para saída
  // enterrada (nível 1): a saída visível do mapa 2 não tem farol.
  if (state.exit.revealed && state.exit.buried && !state.complete) {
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

// ---- Reiniciar: recomeça o nível ATUAL ----
resetButton.addEventListener('click', async () => {
  await unlockOnce();
  loadLevel(level);
  if (level === 2) announce('Mapa dois reiniciado.', true);
  else announce('Mina reiniciada. Cave até achar a saída.', true);
});
