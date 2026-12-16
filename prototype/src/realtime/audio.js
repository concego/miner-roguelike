// audio.js — Camada de áudio espacial (Web Audio).
// O ouvinte acompanha o jogador; o inimigo tem um som de alerta em loop
// cuja posição (PannerNode) e velocidade denunciam direção e distância:
// alerta lento = inimigo longe, alerta rápido = inimigo perto.
// (Padrão que o Anderson valoriza no mod de acessibilidade do PoE2.)
//
// Reaproveita os WAVs que já existem em prototype/public/audio/.

// Caminhos tentados, nesta ordem: servido pelo Vite (public/ vira raiz)
// ou abrindo a pasta prototype/ como arquivos estáticos.
const BASE_PATHS = ['audio/', 'public/audio/'];
const FILES = {
  tick: 'step.wav', // loop de alerta do inimigo e passos
  swing: 'dig.wav', // golpe de picareta
  enemyHit: 'dig.wav', // mesmo som, mais agudo, na posição do inimigo
  hurt: 'trap-damage.wav', // jogador sofreu dano
  enemyDied: 'dig-treasure.wav', // inimigo derrotado
};

// Distância de referência pro mapeamento da velocidade do alerta.
const ALERT_MAX_DIST = 24;
const ALERT_RATE_NEAR = 1.8; // colado no jogador: tique rápido
const ALERT_RATE_FAR = 0.5; // longe: tique lento

export function createAudio() {
  let ctx = null;
  let buffers = {};
  let ready = false;
  let enemyNodes = null; // { source, gain, panner } do loop do inimigo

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
    panner.maxDistance = ALERT_MAX_DIST * 2;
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

  // Loop de alerta do inimigo: cria uma vez, atualiza a cada quadro.
  function updateEnemy(enemy, player) {
    if (!ctx || !ready || !buffers.tick) return;
    if (!enemy || !enemy.alive) {
      stopEnemy();
      return;
    }
    if (!enemyNodes) {
      const source = ctx.createBufferSource();
      source.buffer = buffers.tick;
      source.loop = true;
      const gain = ctx.createGain();
      gain.gain.value = 0.9;
      const panner = makePanner(enemy.x, enemy.y);
      source.connect(gain).connect(panner).connect(ctx.destination);
      source.start();
      enemyNodes = { source, gain, panner };
    }
    const t = ctx.currentTime;
    const p = enemyNodes.panner;
    if (p.positionX) {
      p.positionX.setTargetAtTime(enemy.x, t, 0.03);
      p.positionZ.setTargetAtTime(enemy.y, t, 0.03);
    } else if (p.setPosition) {
      p.setPosition(enemy.x, 0, enemy.y);
    }
    // Distância -> velocidade do tique (perto = rápido, longe = lento).
    const dist = Math.hypot(enemy.x - player.x, enemy.y - player.y);
    const frac = Math.min(1, dist / ALERT_MAX_DIST);
    const rate = ALERT_RATE_NEAR + (ALERT_RATE_FAR - ALERT_RATE_NEAR) * frac;
    enemyNodes.source.playbackRate.setTargetAtTime(rate, t, 0.05);
  }

  function stopEnemy() {
    if (!enemyNodes) return;
    try {
      enemyNodes.source.stop();
    } catch {
      // já parado
    }
    enemyNodes = null;
  }

  // Som único (one-shot). position opcional: { x, y } no mundo.
  function play(name, { rate = 1, position = null } = {}) {
    if (!ctx || !ready || !buffers[name]) return;
    const source = ctx.createBufferSource();
    source.buffer = buffers[name];
    source.playbackRate.value = rate;
    if (position) {
      source.connect(makePanner(position.x, position.y)).connect(ctx.destination);
    } else {
      source.connect(ctx.destination);
    }
    source.start();
  }

  return {
    unlock,
    setListener,
    updateEnemy,
    stopEnemy,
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
      stopEnemy();
      play('enemyDied', { position: enemy });
    },
    get ready() {
      return ready;
    },
  };
}
