export const SIZE = 9;
export const CENTER = { x: 4, y: 4 };

const TRAPS = ['damage', 'ice', 'poison', 'fire', 'tremor'];
const CONSUMABLES = ['staminaPotion', 'salamander', 'bear', 'horse'];

function shuffled(items) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function makeCell(x, y) {
  return { x, y, kind: 'empty', revealed: false, burned: false, marked: false, frozenTurns: 0, contentsCollected: false, trapTriggered: false, trapLevel: 1 };
}

export function generateBoard(level = 1) {
  const cells = Array.from({ length: SIZE * SIZE }, (_, index) => makeCell(index % SIZE, Math.floor(index / SIZE)));
  const startIndex = CENTER.y * SIZE + CENTER.x;
  const available = shuffled(cells.map((_, index) => index).filter((index) => index !== startIndex));
  let cursor = 0;
  const place = (kind, count, extra = {}) => {
    for (let n = 0; n < count; n += 1) {
      const cell = cells[available[cursor++]];
      Object.assign(cell, { kind, ...extra });
    }
  };

  // Every run shuffles the available positions; the approved first-test counts stay fixed.
  for (const trap of TRAPS) place('trap', 2, { trap, trapLevel: 1 });
  place('exit', 1);
  place('coins', 5);
  place('treasure', 3, { rarity: null });
  for (const item of CONSUMABLES) place('consumable', 1, { item });

  for (const cell of cells) {
    if (cell.kind === 'treasure') {
      const roll = Math.random();
      cell.rarity = roll < 0.6 ? 'common' : roll < 0.9 ? 'uncommon' : 'rare';
    }
  }
  return { size: SIZE, cells, start: { ...CENTER }, level, seedLabel: Math.random().toString(36).slice(2, 8) };
}

export function cellAt(board, x, y) {
  if (x < 0 || y < 0 || x >= board.size || y >= board.size) return null;
  return board.cells[y * board.size + x];
}

export function facingOffsets(facing) {
  const vectors = { north: { x: 0, y: -1 }, east: { x: 1, y: 0 }, south: { x: 0, y: 1 }, west: { x: -1, y: 0 } };
  const forward = vectors[facing];
  const right = { x: -forward.y, y: forward.x };
  const left = { x: forward.y, y: -forward.x };
  return [forward, right, left];
}

export function threeAheadCells(board, position, facing) {
  return facingOffsets(facing).map((offset) => cellAt(board, position.x + offset.x, position.y + offset.y)).filter(Boolean);
}

export function areaCells(board, center, radius = 1, circle = false) {
  const cells = [];
  for (let y = center.y - radius; y <= center.y + radius; y += 1) {
    for (let x = center.x - radius; x <= center.x + radius; x += 1) {
      if (x === center.x && y === center.y) continue;
      const dx = Math.abs(x - center.x);
      const dy = Math.abs(y - center.y);
      if (circle ? Math.hypot(dx, dy) <= radius + 0.01 : dx + dy <= radius) {
        const cell = cellAt(board, x, y);
        if (cell) cells.push(cell);
      }
    }
  }
  return cells;
}

export function trapDamage(base, level) {
  const steps = Math.floor((level - 1) / 3);
  return Math.min(30, Math.ceil(base * (1 + steps * 0.15)));
}

export function treasureValue(rarity) {
  if (rarity === 'uncommon') return 25 + Math.floor(Math.random() * 11);
  if (rarity === 'rare') return 60 + Math.floor(Math.random() * 21);
  return 10 + Math.floor(Math.random() * 6);
}
