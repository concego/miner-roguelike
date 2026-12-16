// audio.js — Camada de áudio (Web Audio).
// O ouvinte acompanha o jogador; sons de mundo (passos do inimigo, golpe
// que acerta, aviso de alcance) saem na posição de quem os produziu, via
// PannerNode — direção e distância vêm do posicionamento, sem loop
// contínuo nem truque de velocidade.
// Sons de interface/navegação usam playUi(), com pan estéreo simples.
//
// Reaproveita os WAVs que já existem em prototype/public/audio/.

// Caminhos tentados, nesta ordem: servido pelo Vite (public/ vira raiz)
// ou abrindo a pasta prototype/ como arquivos estáticos.
const BASE_PATHS = ['audio/', 'public/audio/'];
const FILES = {
  step: 'step.wav', // passos (do jogador e do inimigo)
  swing: 'dig.wav', // golpe de picareta
  enemyHit: 'dig.wav', // mesmo som, mais agudo, na posição do inimigo
  hurt: 'trap-damage.wav', // jogador sofreu dano
  enemyDied: 'dig-treasure.wav', // inimigo derrotado
  wallKnock: 'trap-tremor.wav', // batida/aviso de parede (grave)
  pathTick: 'ui-move.wav', // tique suave de caminho livre
  rangeCue: 'rune-active.wav', // inimigo no alcance E no arco: pode golpear
  dangerCue: 'dig.wav', // grave e lento: o inimigo vai encostar no jogador
  digTick: 'dig.wav', // batida da escavação: o tom sobe conforme o bloco cede
  blockBreak: 'dig-treasure.wav', // o bloco quebrou
  confirm: 'ui-confirm.wav', // confirmação de interface (saída encontrada etc.)
};

const PAN_MAX_DISTANCE = 48; // teto do PannerNode (o dobro da arena)

export function createAudio() {
  let ctx = null;
  let buffers = {};
  let ready = false;

  async function loadBuffer(name) {
    for (const base of BASE_PATHS) {
      try {
        const res = await fetch(base + FILES[name]);
        if (res.ok) return await ctx.decodeAudioData(await res.arrayBuffer());
      } catch {
        // tenta o próximo caminho
      }
    }
    return null;
  }

  // Chamado no primeiro gesto do usuário (tecla/clique), como o navegador exige.
  async function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') await ctx.resume();
    if (!ready) {
      const names = Object.keys(FILES);
      const loaded = await Promise.all(names.map(loadBuffer));
      buffers = {};
      names.forEach((name, i) => {
        if (loaded[i]) buffers[name] = loaded[i];
      });
      ready = true;
    }
  }

  function setListener(player) {
    if (!ctx || !ready) return;
    const l = ctx.listener;
    const t = ctx.currentTime;
    // Mundo 2D (x, y) mapeado para (x, 0, y) no espaço de áudio.
    if (l.positionX) {
      l.positionX.setTargetAtTime(player.x, t, 0.03);
      l.positionY.setTargetAtTime(0, t, 0.03);
      l.positionZ.setTargetAtTime(player.y, t, 0.03);
      l.forwardX.setTargetAtTime(player.facing.x, t, 0.03);
      l.forwardY.setTargetAtTime(0, t, 0.03);
      l.forwardZ.setTargetAtTime(player.facing.y, t, 0.03);
      l.upX.value = 0;
      l.upY.value = 1;
      l.upZ.value = 0;
    } else if (l.setPosition) {
      l.setPosition(player.x, 0, player.y);
      l.setOrientation(player.facing.x, 0, player.facing.y, 0, 1, 0);
    }
  }

  function makePanner(x, y) {
    const panner = ctx.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = 1;
    panner.maxDistance = PAN_MAX_DISTANCE;
    panner.rolloffFactor = 1;
    if (panner.positionX) {
      panner.positionX.value = x;
      panner.positionY.value = 0;
      panner.positionZ.value = y;
    } else if (panner.setPosition) {
      panner.setPosition(x, 0, y);
    }
    return panner;
  }

  // Som único (one-shot) de mundo. position opcional: { x, y } no mundo;
  // sem position, toca centrado no ouvinte. gain ajusta o volume (0..1).
  // filterFreq opcional: passa-baixas nessa frequência antes do ganho —
  // abafa o som (terra, buraco) sem precisar de outro arquivo.
  function play(name, { rate = 1, gain = 1, position = null, filterFreq = null } = {}) {
    if (!ctx || !ready || !buffers[name]) return;
    const source = ctx.createBufferSource();
    source.buffer = buffers[name];
    source.playbackRate.value = rate;
    const gainNode = ctx.createGain();
    gainNode.gain.value = gain;
    let head = source;
    if (filterFreq) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq;
      source.connect(filter);
      head = filter;
    }
    if (position) {
      head.connect(gainNode).connect(makePanner(position.x, position.y)).connect(ctx.destination);
    } else {
      head.connect(gainNode).connect(ctx.destination);
    }
    source.start();
  }

  // Som único de interface/navegação, sem espacialização 3D:
  // pan estéreo simples (-1 = esquerda, 0 = centro, 1 = direita).
  function playUi(name, { rate = 1, gain = 1, pan = 0 } = {}) {
    if (!ctx || !ready || !buffers[name]) return;
    const source = ctx.createBufferSource();
    source.buffer = buffers[name];
    source.playbackRate.value = rate;
    const gainNode = ctx.createGain();
    gainNode.gain.value = gain;
    if (ctx.createStereoPanner) {
      const panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      source.connect(gainNode).connect(panner).connect(ctx.destination);
    } else {
      source.connect(gainNode).connect(ctx.destination);
    }
    source.start();
  }

  return {
    unlock,
    setListener,
    playUi,
    swing() {
      play('swing');
    },
    enemyHit(enemy) {
      play('enemyHit', { rate: 1.5, position: enemy });
    },
    hurt() {
      play('hurt');
    },
    enemyDied(enemy) {
      play('enemyDied', { position: enemy });
    },
    // Passo do inimigo: na posição dele, um pouco mais grave que o do jogador.
    enemyStep(enemy) {
      play('step', { rate: 0.9, position: enemy });
    },
    // Passo do próprio jogador: centrado e mais baixo — é o "chão" dele.
    playerStep() {
      play('step', { rate: 1.15, gain: 0.5 });
    },
    // Passo sobre terra escavável: baque surdo de terra — o próprio som
    // da escavação (dig.wav), lento e abafado por passa-baixas, para
    // soar como pisar em terra fofa, não como passo em pedra mais grave.
    earthStep() {
      play('digTick', { rate: 0.55, gain: 0.5, filterFreq: 900 });
    },
    // Passo sobre buraco já cavado: oco e fundo — passo em pedra lento
    // e bem abafado, distinto da terra por cavar.
    dugStep() {
      play('step', { rate: 0.5, gain: 0.5, filterFreq: 500 });
    },
    // Confirmação ao pisar numa célula escavável: um farfalhar curto e
    // suave de terra — "este chão cava". Diferente do passo: é o sinal
    // da célula, não do andar.
    diggableCue() {
      play('digTick', { rate: 1.3, gain: 0.25, filterFreq: 2000 });
    },
    // Batida surda ao encostar na parede.
    wallBump() {
      play('wallKnock', { rate: 0.5, gain: 0.6 });
    },
    // Aviso de que o inimigo entrou no alcance da picareta, na posição dele.
    rangeCue(enemy) {
      play('rangeCue', { position: enemy });
    },
    // Perigo: o inimigo entrou no raio de contato dele. Som grave,
    // inconfundível com o cue de ataque (decisão do Anderson, 16/12/2026:
    // um cue por significado — runa aguda = bate; grave = sai daí).
    dangerCue(enemy) {
      play('dangerCue', { rate: 0.55, position: enemy });
    },
    // Batida da escavação: o tom sobe com o progresso (0..1) — o ouvido
    // acompanha o bloco cedendo sem precisar de anúncio falado.
    digTick(progress) {
      play('digTick', { rate: 0.8 + progress * 0.5, gain: 0.7 });
    },
    // O bloco quebrou e virou caminho.
    blockBreak() {
      play('blockBreak', { rate: 0.9 });
    },
    // Saída encontrada/concluída: confirmação clara de interface.
    exitFound() {
      playUi('confirm');
    },
    // Farol da saída: sininho suave que nasce NA posição da saída
    // (espacializado pelo PannerNode, com o ouvinte no jogador), para
    // dar para se afastar, explorar e voltar pelo ouvido. O ganho cai
    // com a distância (cheio de perto, piso de 0.08 de longe) por cima
    // da atenuação do próprio panner.
    beaconCue(position, player) {
      const dist = Math.hypot(position.x - player.x, position.y - player.y);
      const gain = Math.max(0.08, Math.min(1, 1 - dist * 0.023));
      play('confirm', { rate: 1.4, gain, position });
    },
    get ready() {
      return ready;
    },
  };
}
