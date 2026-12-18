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
  stepEarth: 'step-earth.wav', // passo sobre terra escavável (Genny: areia)
  stepDug: 'step-dug.wav', // passo sobre buraco já cavado (Genny: cascalho abafado)
  diggableCue: 'diggable-cue.wav', // farfalhar de terra: célula escavável sob os pés
  exitFound: 'exit-found.wav', // bip duplo: saída encontrada
  exitBeacon: 'exit-beacon.wav', // bip curto do farol da saída
  collect: 'collect.wav', // moedas recolhidas de um contêiner quebrado
  confirm: 'ui-confirm.wav', // baú aberto com a mão (Enter)
  bumpWood: 'bump-wood.wav', // toque em madeira: caixa e barril (Genny: knock wood)
  bumpMetal: 'bump-metal.wav', // toque em metal: o baú (Genny: knock metal)
  bumpStone: 'bump-stone.wav', // baque de pedra abafado: parede rachada (Genny: hit + lowpass)
  breakCrash: 'break-crash.wav', // a QUEBRA em si: madeira/pedra cedendo de vez (Genny: wood_crack grande)
  chestOpen: 'chest-open.wav', // o baú abrindo: rangido + baque da tampa (Genny: creak + knock)
  passageBeep: 'passage-beep.wav', // bip curto do scanner de passagens (Genny: blip 620 Hz)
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
      // Diagnóstico: arquivo que não carregou é som que some em
      // silêncio no jogo — deixar o rastro no console para o próximo
      // relato de "não tocou" ser depurável em um minuto.
      const failed = names.filter((name) => !buffers[name]);
      if (failed.length) console.warn('[audio] buffers que falharam:', failed);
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
  function play(name, { rate = 1, gain = 1, position = null } = {}) {
    if (!ctx || !ready || !buffers[name]) return;
    const source = ctx.createBufferSource();
    source.buffer = buffers[name];
    source.playbackRate.value = rate;
    const gainNode = ctx.createGain();
    gainNode.gain.value = gain;
    if (position) {
      source.connect(gainNode).connect(makePanner(position.x, position.y)).connect(ctx.destination);
    } else {
      source.connect(gainNode).connect(ctx.destination);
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
    // Passo sobre terra escavável: arquivo próprio gerado no Genny
    // (passo em areia) — pisar em terra fofa, não passo em pedra.
    earthStep() {
      play('stepEarth', { gain: 0.5 });
    },
    // Passo sobre buraco já cavado: arquivo próprio do Genny (cascalho
    // abafado na receita) — oco e fundo, distinto da terra por cavar.
    dugStep() {
      play('stepDug', { gain: 0.5 });
    },
    // Confirmação ao pisar numa célula escavável: farfalhar curto de
    // terra, arquivo próprio do Genny — "este chão cava". Não é bip:
    // é textura de terra. Diferente do passo: é o sinal da célula.
    diggableCue() {
      play('diggableCue', { gain: 0.8 });
    },
    // Batida surda ao encostar na parede.
    wallBump() {
      play('wallKnock', { rate: 0.5, gain: 0.6 });
    },
    // Toques de MATERIAL: bater num objeto não soa como bater na
    // parede — cada material tem o seu arquivo, gerado no Genny para
    // isso. São eles que dizem, sem palavra nenhuma, se o que barrou
    // o passo foi caixa, baú ou pedra rachada.
    bumpWood() {
      play('bumpWood');
    },
    bumpMetal() {
      play('bumpMetal');
    },
    bumpStone() {
      play('bumpStone');
    },
    // Aviso de proximidade: o MESMO toque do material, baixinho —
    // "tem algo de madeira/metal/pedra aqui do lado". Quem anuncia o
    // nome na primeira vez é o controlador; o som só marca presença.
    objectCue(kind) {
      if (kind === 'crate' || kind === 'barrel') play('bumpWood', { gain: 0.3 });
      else if (kind === 'chest' || kind === 'chest-open') play('bumpMetal', { gain: 0.3 });
      else if (kind === 'breakable') play('bumpStone', { gain: 0.3 });
    },
    // Bip repetido dos objetos em vista: enquanto um objeto
    // interativo está dentro do campo de visão (VIEW_RADIUS = 6.0 em
    // mine-sim.js), ele reemite o toque do PRÓPRIO material de tempos
    // em tempos, espacializado na posição dele — o jogador ouve de
    // onde vem e pode ir até o objeto ou desviar dele, como no mod
    // de PoE2. Mais baixo que o toque de descoberta (objectCue) e com
    // o ganho caindo pela distância dentro do campo de visão: 0.45
    // encostado, 0.08 na borda das 6 unidades — por cima da
    // atenuação do próprio panner. Quem agenda as repetições é o
    // controlador; aqui só nasce o som, uma vez por chamada.
    objectBeacon(kind, position, player) {
      const dist = Math.hypot(position.x - player.x, position.y - player.y);
      const t = Math.min(1, dist / 6.0);
      const gain = Math.max(0.08, 0.45 + (0.08 - 0.45) * t);
      if (kind === 'crate' || kind === 'barrel') play('bumpWood', { gain, position });
      else if (kind === 'chest' || kind === 'chest-open') play('bumpMetal', { gain, position });
      else if (kind === 'breakable') play('bumpStone', { gain, position });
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
    // O objeto quebrou e virou chão: som PRÓPRIO da quebra — o
    // estrondo de madeira/pedra cedendo de vez, gerado no Genny
    // para este momento. (Antes era o dig.wav de novo, igual ao
    // golpe e às batidas: a quebra não tinha identidade sonora.
    // O golpe que acerta mas não quebra usa o digTick(progresso),
    // o mesmo sobe-o-tom da escavação: o ouvido já conhece a língua.)
    breakObject() {
      play('breakCrash');
    },
    // Moedas recolhidas: o som de coleta que o jogo já tinha.
    collect() {
      play('collect');
    },
    // Baú aberto com o Enter: som PRÓPRIO do baú — o rangido da
    // tampa abrindo e o baque dela, gerado no Genny para este
    // momento (antes era a confirmação genérica da interface).
    // Toca como som de mundo, direto, sem a camada de UI.
    chestOpened() {
      play('chestOpen');
    },
    // Bip do scanner de passagens: um blip curto que nasce a 3
    // unidades do jogador, na direção varrida (quem calcula o ponto
    // é o controlador) — o PannerNode faz o trabalho espacial e o
    // ouvinte ouve a abertura NA direção dela. Ganho fixo por
    // decisão de design: o que informa é a direção, não o volume.
    passageBeep(position, player) {
      play('passageBeep', { gain: 0.5, position });
    },
    // Saída encontrada/concluída: bip duplo do Genny (880 → 1174 Hz),
    // confirmação clara de interface, inconfundível com o farol.
    exitFound() {
      playUi('exitFound');
    },
    // Farol da saída: bip curto que nasce NA posição da saída
    // (espacializado pelo PannerNode, com o ouvinte no jogador), para
    // dar para se afastar, explorar e voltar pelo ouvido. O ganho cai
    // com a distância (cheio de perto, piso de 0.08 de longe) por cima
    // da atenuação do próprio panner.
    beaconCue(position, player) {
      const dist = Math.hypot(position.x - player.x, position.y - player.y);
      const gain = Math.max(0.08, Math.min(1, 1 - dist * 0.023));
      play('exitBeacon', { gain, position });
    },
    get ready() {
      return ready;
    },
  };
}
