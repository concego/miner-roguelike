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
  return { x, y, kind: 'empty', revealed: false, dug: false, tremorMarked: false, burned: false, marked: false, frozenTurns: 0, contentsCollected: false, trapTriggered: false, trapLevel: 1 };
}

export function boardSizeForDepth(depth) {
  const completedLevels = Math.max(0, Math.floor(Number(depth) || 0));
  return Math.min(SIZE, 4 + Math.floor(completedLevels / 3));
}

export function generateBoard(level = 1) {
  const currentLevel = Math.max(1, Math.floor(Number(level) || 1));
  const depth = currentLevel - 1;
  const tutorial = currentLevel === 1;
  const size = boardSizeForDepth(depth);
  const start = size === 4 ? { x: 1, y: 1 } : { x: Math.floor(size / 2), y: Math.floor(size / 2) };
  const compact = size < SIZE;
  const trapsPerType = compact ? 1 : 2;
  const coinCells = compact ? 2 : 5;
  const treasureCells = compact ? 1 : 3;
  const cells = Array.from({ length: size * size }, (_, index) => makeCell(index % size, Math.floor(index / size)));
  const startIndex = start.y * size + start.x;
  const available = shuffled(cells.map((_, index) => index).filter((index) => index !== startIndex));
  let cursor = 0;
  const place = (kind, count, extra = {}) => {
    for (let n = 0; n < count; n += 1) {
      const cell = cells[available[cursor++]];
      Object.assign(cell, { kind, ...extra });
    }
  };

  // Compact early-depth maps keep the tutorial's content counts; the standard 9x9 map uses its full composition.
  for (const trap of TRAPS) place('trap', trapsPerType, { trap, trapLevel: 1 });
  place('exit', 1);
  place('coins', coinCells);
  place('treasure', treasureCells, { rarity: null });
  for (const item of CONSUMABLES) place('consumable', 1, { item });

  for (const cell of cells) {
    if (cell.kind === 'treasure') {
      const roll = Math.random();
      cell.rarity = roll < 0.6 ? 'common' : roll < 0.9 ? 'uncommon' : 'rare';
    }
  }
  return { size, cells, start, level: currentLevel, depth, tutorial, seedLabel: Math.random().toString(36).slice(2, 8) };
}

export function isExitCell(cell) {
  return cell?.kind === 'exit';
}

export function canDigCell(cell) {
  return Boolean(cell) && !cell.dug;
}

export function canActivateExit(cell) {
  return isExitCell(cell) && Boolean(cell.dug);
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
