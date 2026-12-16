// nav-audio.js — Varredura sonora de navegação (camada de apresentação).
// A cada varredura, lança três raios a partir do jogador — frente,
// esquerda e direita relativas à direção do olhar — e mede a distância
// até as paredes da arena. Cada raio é classificado como bloqueado ou
// livre; sons só tocam quando a classificação MUDA, para não virar
// metralhadora de avisos:
// - frente ficou bloqueada  -> batida grave de parede, centrada;
// - frente ficou livre      -> tique suave centrado (caminho abriu);
// - com a frente bloqueada, um lado ficou livre -> tique suave
//   panorâmico total para aquele lado (tem caminho por ali).
//
// Não importa nada de audio.js: quem cria recebe um callback
// playCue(nome, { rate, pan }) e decide como tocar.

import { ARENA_WIDTH, ARENA_HEIGHT, PLAYER_RADIUS } from './sim.js';

export const WALL_WARN_DIST = 2.5; // distância que já conta como "parede na reta"

// Distância do jogador até a borda do mundo ao longo da direção dir.
// bounds = { width, height, radius }: por padrão, os da arena (sim.js);
// outro mundo (ex.: a mina) passa os seus próprios limites.
function rayDistance(player, dir, bounds) {
  let t = Infinity;
  if (dir.x > 0.0001) {
    t = Math.min(t, (bounds.width - bounds.radius - player.x) / dir.x);
  } else if (dir.x < -0.0001) {
    t = Math.min(t, (bounds.radius - player.x) / dir.x);
  }
  if (dir.y > 0.0001) {
    t = Math.min(t, (bounds.height - bounds.radius - player.y) / dir.y);
  } else if (dir.y < -0.0001) {
    t = Math.min(t, (bounds.radius - player.y) / dir.y);
  }
  return t;
}

export function createNavAudio(playCue, bounds = { width: ARENA_WIDTH, height: ARENA_HEIGHT, radius: PLAYER_RADIUS }) {
  let prev = null; // { front, left, right } — true = bloqueado

  return {
    scan(player) {
      const f = player.facing;
      // Na tela (y para baixo), a esquerda de quem olha ao longo de
      // (x, y) é (y, -x); a direita é (-y, x).
      const cur = {
        front: rayDistance(player, { x: f.x, y: f.y }, bounds) <= WALL_WARN_DIST,
        left: rayDistance(player, { x: f.y, y: -f.x }, bounds) <= WALL_WARN_DIST,
        right: rayDistance(player, { x: -f.y, y: f.x }, bounds) <= WALL_WARN_DIST,
      };
      if (prev) {
        if (cur.front && !prev.front) {
          playCue('wallKnock', { rate: 0.6, pan: 0 });
        } else if (!cur.front && prev.front) {
          playCue('pathTick', { rate: 1, pan: 0 });
        }
        if (cur.front) {
          if (!cur.left && prev.left) playCue('pathTick', { rate: 1.2, pan: -1 });
          if (!cur.right && prev.right) playCue('pathTick', { rate: 1.2, pan: 1 });
        }
      }
      prev = cur;
    },
    // Esquece a classificação anterior (ex.: ao reiniciar a arena),
    // para a próxima varredura não disparar avisos fantasmas.
    reset() {
      prev = null;
    },
  };
}
