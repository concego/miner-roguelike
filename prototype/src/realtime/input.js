// input.js — Estado do teclado, e só isso.
// Guarda quais teclas estão seguradas e expõe um retrato (snapshot)
// no formato que a simulação consome. Nenhuma regra de jogo aqui.

// Mapa de teclas da arena (decisão do Anderson, 15/12/2026):
// - Movimento: WASD e setas (as setas são o movimento do jogo principal).
// - Ctrl direito = ataque com a picareta: mão esquerda anda no WASD e o
//   ataque cai no Ctrl direito, sem cruzar as ações.
// - Espaço = cavar, a ação dele no jogo principal: fica reservado aqui
//   e a simulação da arena ainda não o consome (nada para cavar nela).
// - L = descrever: no jogo principal descrever é o D, mas o D virou
//   movimento no WASD; o L assume o descrever neste mapa (decisão do
//   Anderson, 15/12/2026). Também reservado por enquanto: a arena
//   ainda não tem o que descrever. No jogo principal o L hoje anuncia
//   o nível; na integração, essa consulta muda para dentro do H
//   (status), que já anuncia HP e estamina — aprovado pelo Anderson
//   em 15/12/2026. O H também fica reservado neste mapa.
const MOVE_KEYS = {
  ArrowLeft: { x: -1, y: 0 },
  KeyA: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  KeyD: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  KeyW: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  KeyS: { x: 0, y: 1 },
};
const SWING_KEY = 'ControlRight';
const DIG_KEY = 'Space';
const DESCRIBE_KEY = 'KeyL';
const STATUS_KEY = 'KeyH';

export function createInput(target = window) {
  const held = new Set();

  function onKeyDown(event) {
    if (MOVE_KEYS[event.code] || event.code === SWING_KEY || event.code === DIG_KEY || event.code === DESCRIBE_KEY || event.code === STATUS_KEY) {
      // Evita rolar a página com setas/espaço enquanto joga.
      event.preventDefault();
      held.add(event.code);
    }
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onBlur() {
    held.clear(); // janela perdeu o foco: solta tudo, evita tecla "presa"
  }

  target.addEventListener('keydown', onKeyDown);
  target.addEventListener('keyup', onKeyUp);
  target.addEventListener('blur', onBlur);

  return {
    // Retrato atual: eixos somados das teclas seguradas + golpe.
    snapshot() {
      let moveX = 0;
      let moveY = 0;
      for (const code of held) {
        const dir = MOVE_KEYS[code];
        if (dir) {
          moveX += dir.x;
          moveY += dir.y;
        }
      }
      return {
        moveX: Math.max(-1, Math.min(1, moveX)),
        moveY: Math.max(-1, Math.min(1, moveY)),
        swing: held.has(SWING_KEY),
        dig: held.has(DIG_KEY),
        describe: held.has(DESCRIBE_KEY),
        status: held.has(STATUS_KEY),
      };
    },
    destroy() {
      target.removeEventListener('keydown', onKeyDown);
      target.removeEventListener('keyup', onKeyUp);
      target.removeEventListener('blur', onBlur);
    },
  };
}
