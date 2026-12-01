import Phaser from 'phaser';

const COLORS = { empty: 0x243949, emptyDug: 0x172934, player: 0xffd36e, trap: 0xff8879, ice: 0x79d9ff, poison: 0xb4ec76, fire: 0xffa64d, tremor: 0xc295ff, treasure: 0xffd36e, coins: 0xffe98a, exit: 0x6af0c8, consumable: 0x89baff, burned: 0x4b3b32 };
const GLYPHS = { damage: '!', ice: '*', poison: '~', fire: '^', tremor: '#', coins: '$', treasure: '◆', exit: '↗', consumable: '+' };

export default class BoardScene extends Phaser.Scene {
  constructor() { super('BoardScene'); this.model = null; }
  create() {
    this.paint = this.add.graphics();
    this.labels = this.add.container();
    this.scale.on('resize', () => this.drawBoard());
    this.game.events.on('model-updated', (model) => { this.model = model; this.drawBoard(); });
    this.drawBoard();
  }
  drawBoard() {
    const g = this.paint;
    if (!g || !this.model?.board) return;
    const { width, height } = this.scale;
    const size = this.model.board.size;
    const gap = Math.max(3, Math.min(width, height) * 0.008);
    const tile = (Math.min(width, height) - gap * (size - 1)) / size;
    const ox = (width - (tile * size + gap * (size - 1))) / 2;
    const oy = (height - (tile * size + gap * (size - 1))) / 2;
    g.clear(); g.fillStyle(0x101922, 1); g.fillRect(0, 0, width, height);
    this.labels.removeAll(true);
    for (const cell of this.model.board.cells) {
      const x = ox + cell.x * (tile + gap), y = oy + cell.y * (tile + gap);
      const shown = cell.revealed || cell.marked;
      const color = cell.burned ? COLORS.burned : cell.frozenTurns > 0 ? 0x295267 : (shown ? (cell.kind === 'trap' ? COLORS[cell.trap] : COLORS[cell.kind] || COLORS.emptyDug) : COLORS.empty);
      g.fillStyle(0x070c11, 0.68); g.fillRoundedRect(x + 1, y + 3, tile - 1, tile - 1, 5);
      g.fillStyle(color, cell.burned ? 0.9 : 1); g.fillRoundedRect(x, y, tile - 2, tile - 2, 5);
      g.lineStyle(1.5, shown ? 0x7b9eae : 0x49687a, 0.9); g.strokeRoundedRect(x + 0.75, y + 0.75, tile - 3.5, tile - 3.5, 5);
      if (shown && cell.kind !== 'empty' && !cell.burned) {
        const glyph = cell.kind === 'trap' ? GLYPHS[cell.trap] : GLYPHS[cell.kind];
        const txt = this.add.text(x + tile / 2 - 1, y + tile / 2 - 1, glyph || '?', { fontFamily: 'Oxanium, monospace', fontSize: `${Math.max(13, tile * 0.43)}px`, color: '#f1fbff', fontStyle: '700' }).setOrigin(0.5);
        this.labels.add(txt);
      } else if (cell.burned) {
        g.lineStyle(3, 0xffa15f, 0.8); g.lineBetween(x + tile * .3, y + tile * .3, x + tile * .68, y + tile * .68); g.lineBetween(x + tile * .68, y + tile * .3, x + tile * .3, y + tile * .68);
      } else if (cell.frozenTurns > 0) {
        g.fillStyle(0xa9edff, 0.65); g.fillCircle(x + tile * .72, y + tile * .28, Math.max(2, tile * .055));
      }
      if (cell.clueDanger) { g.lineStyle(3, 0xff8173, .95); g.strokeRoundedRect(x + 3, y + 3, tile - 8, tile - 8, 4); }
      if (this.model.cursor?.x === cell.x && this.model.cursor?.y === cell.y && this.model.mode === 'view') { g.lineStyle(2, 0x69e9c2, 1); g.strokeRoundedRect(x + 2, y + 2, tile - 6, tile - 6, 4); }
    }
    const { x: px, y: py } = this.model.player;
    const cx = ox + px * (tile + gap) + tile / 2 - 1, cy = oy + py * (tile + gap) + tile / 2 - 1;
    const r = tile * 0.23;
    g.fillStyle(0x0c1116, 0.8); g.fillCircle(cx + 1, cy + 2, r + 2);
    g.fillStyle(COLORS.player, 1); g.fillCircle(cx, cy, r);
    g.lineStyle(2, 0x412c06, 0.95); g.strokeCircle(cx, cy, r);
    const vectors = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] };
    const [dx, dy] = vectors[this.model.facing];
    g.fillStyle(0x101820, 1); g.fillTriangle(cx + dx * r * .78, cy + dy * r * .78, cx - dy * r * .42, cy + dx * r * .42, cx + dy * r * .42, cy - dx * r * .42);
  }
}
