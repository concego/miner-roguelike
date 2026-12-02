const SVG = 'http://www.w3.org/2000/svg';
const COLORS = {
  empty: '#263b48', emptyDug: '#192832', player: '#ffe08a', damage: '#ff8d80',
  ice: '#8be2ff', poison: '#b9ee83', fire: '#ffad62', tremor: '#d0a4ff',
  treasure: '#ffe08a', coins: '#ffe98a', exit: '#69f0cf', consumable: '#92bdff', burned: '#705042',
};
const make = (name, attrs = {}) => {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  return node;
};

// All illustration is generated as SVG markup at runtime; DOM grid remains the accessible interaction layer.
export default class BoardScene {
  constructor(container) {
    this.container = container;
    this.svg = make('svg', { viewBox: '0 0 900 900', role: 'img', 'aria-hidden': 'true', focusable: 'false', class: 'board-svg' });
    this.defs = make('defs');
    const gradient = make('linearGradient', { id: 'cavern-tile', x1: '0', y1: '0', x2: '0.85', y2: '1' });
    gradient.append(make('stop', { offset: '0', 'stop-color': '#334c5b' }), make('stop', { offset: '1', 'stop-color': '#172630' }));
    const glow = make('radialGradient', { id: 'miner-glow' });
    glow.append(make('stop', { offset: '0', 'stop-color': '#fff4c2', 'stop-opacity': '.36' }), make('stop', { offset: '1', 'stop-color': '#ffd36e', 'stop-opacity': '0' }));
    this.defs.append(gradient, glow);
    this.svg.append(this.defs);
    this.backdrop = make('rect', { x: 0, y: 0, width: 900, height: 900, rx: 26, fill: '#0d1820' });
    this.svg.append(this.backdrop);
    this.tiles = make('g', { class: 'svg-tiles' });
    this.details = make('g', { class: 'svg-details' });
    this.marker = make('g', { class: 'svg-player' });
    this.svg.append(this.tiles, this.details, this.marker);
    container.replaceChildren(this.svg);
  }
  createLegendIcon(cell) {
    const icon = make('svg', { viewBox: '0 0 100 100', 'aria-hidden': 'true', focusable: 'false', class: 'legend-icon' });
    if (cell.kind === 'empty') {
      icon.append(make('rect', { x: 12, y: 12, width: 76, height: 76, rx: 14, fill: '#263b48', stroke: '#7894a0', 'stroke-width': 4 }));
    } else {
      const group = make('g');
      this.addSymbol(group, cell, 20, 20, 60);
      icon.append(group);
    }
    return icon;
  }
  drawBoard(model) {
    if (!model?.board) return;
    const cells = model.board.cells;
    const size = model.board.size;
    const margin = 8;
    const gap = 4;
    const tile = (900 - margin * 2 - gap * (size - 1)) / size;
    this.tiles.replaceChildren(); this.details.replaceChildren();
    for (const cell of cells) {
      const x = margin + cell.x * (tile + gap), y = margin + cell.y * (tile + gap);
      const shown = cell.revealed || cell.marked;
      const inPoisonZone = (model.poisonZones || []).some((zone) => Math.abs(zone.x - cell.x) + Math.abs(zone.y - cell.y) <= zone.radius);
      const activeTrapArea = cell.frozenTurns > 0 || inPoisonZone;
      const type = cell.kind === 'trap' ? cell.trap : cell.kind;
      const color = cell.burned ? COLORS.burned : cell.frozenTurns > 0 ? '#2a6176' : shown ? (cell.kind === 'empty' ? COLORS.emptyDug : COLORS[type] || COLORS.emptyDug) : 'url(#cavern-tile)';
      const tileGroup = make('g', { class: `svg-cell${shown ? ' is-revealed' : ''}${cell.dug ? ' is-dug' : ''}${cell.tremorMarked ? ' is-tremor-marked' : ''}${activeTrapArea ? ' is-active-trap-area' : ''}${inPoisonZone ? ' is-poisoned' : ''}${cell.frozenTurns ? ' is-frozen' : ''}${cell.marked ? ' is-marked' : ''}` });
      tileGroup.append(make('rect', { x: x + 2, y: y + 7, width: tile - 5, height: tile - 5, rx: 13, fill: '#050b10', opacity: '.72' }));
      tileGroup.append(make('rect', { x, y, width: tile - 5, height: tile - 5, rx: 13, fill: color, stroke: shown ? '#9fc3d1' : '#456474', 'stroke-width': shown ? 3 : 2 }));
      if (!shown && !cell.frozenTurns) {
        tileGroup.append(make('path', { d: `M${x+13} ${y+22} Q${x+tile*.42} ${y+5} ${x+tile-18} ${y+20}`, fill: 'none', stroke: '#b2ced5', 'stroke-opacity': '.15', 'stroke-width': '3' }));
      }
      if (shown && cell.kind !== 'empty' && !cell.burned) this.addSymbol(tileGroup, cell, x, y, tile);
      if (cell.burned) tileGroup.append(make('path', { d: `M${x+tile*.3} ${y+tile*.3} L${x+tile*.68} ${y+tile*.68} M${x+tile*.68} ${y+tile*.3} L${x+tile*.3} ${y+tile*.68}`, fill: 'none', stroke: '#ffb17d', 'stroke-width': 9, 'stroke-linecap': 'round' }));
      if (cell.frozenTurns) {
        const cx=x+tile*.75, cy=y+tile*.25;
        tileGroup.append(make('path', { d:`M${cx} ${cy-16} L${cx} ${cy+16} M${cx-14} ${cy-8} L${cx+14} ${cy+8} M${cx-14} ${cy+8} L${cx+14} ${cy-8}`, stroke:'#b8f0ff', 'stroke-width':5, 'stroke-linecap':'round' }));
      }
      if (cell.clueDanger) tileGroup.append(make('rect', { x:x+5,y:y+5,width:tile-15,height:tile-15,rx:10,fill:'none',stroke:'#ff8173','stroke-width':7 }));
      if (activeTrapArea) {
        const hazardColor = cell.frozenTurns > 0 ? '#a9efff' : '#c9f58b';
        tileGroup.append(make('rect', { x:x+8,y:y+8,width:tile-21,height:tile-21,rx:11,fill:'none',stroke:hazardColor,'stroke-width':7,'stroke-dasharray':'14 9' }));
      }
      if (cell.tremorMarked) tileGroup.append(make('rect', { x:x+11,y:y+11,width:tile-27,height:tile-27,rx:9,fill:'none',stroke:COLORS.tremor,'stroke-width':7,'stroke-dasharray':'5 7' }));
      if (cell.dug) {
        const bx=x+tile*.78, by=y+tile*.22;
        tileGroup.append(make('circle',{cx:bx,cy:by,r:tile*.095,fill:'#10221f',stroke:'#b7f0d9','stroke-width':3}));
        tileGroup.append(make('path',{d:`M${bx-tile*.045} ${by} L${bx-tile*.01} ${by+tile*.035} L${bx+tile*.055} ${by-tile*.045}`,fill:'none',stroke:'#d5ffeb','stroke-width':4,'stroke-linecap':'round','stroke-linejoin':'round'}));
      }
      if (model.cursor?.x===cell.x && model.cursor?.y===cell.y && model.mode==='view') tileGroup.append(make('rect',{x:x+5,y:y+5,width:tile-15,height:tile-15,rx:10,fill:'none',stroke:'#69e9c2','stroke-width':6,'stroke-dasharray':'12 8'}));
      this.tiles.append(tileGroup);
    }
    this.drawPlayer(model.player, model.facing, margin, tile, gap);
  }
  addSymbol(group, cell, x, y, tile) {
    const cx=x+(tile-5)/2, cy=y+(tile-5)/2, r=tile*.25;
    const color = cell.kind==='trap' ? COLORS[cell.trap] : COLORS[cell.kind] || '#edf7fa';
    group.append(make('circle',{cx,cy,r:r+7,fill:color,opacity:'.16'}));
    const kind=cell.kind==='trap'?cell.trap:cell.kind;
    const common={fill:'none',stroke:color,'stroke-width':9,'stroke-linecap':'round','stroke-linejoin':'round'};
    let shape;
    if(kind==='coins') {
      shape=make('g',common); shape.append(make('ellipse',{cx:cx-8,cy:cy+2,rx:17,ry:23}),make('ellipse',{cx:cx+9,cy:cy-4,rx:17,ry:23}),make('path',{d:`M${cx-3} ${cy-14} Q${cx+17} ${cy-22} ${cx+18} ${cy-8} Q${cx+18} ${cy} ${cx+1} ${cy+3} Q${cx-13} ${cy+7} ${cx-6} ${cy+17} Q${cx} ${cy+26} ${cx+14} ${cy+15}`}));
    } else if(kind==='treasure') {
      shape=make('g',common); shape.append(make('path',{d:`M${cx-r} ${cy-r*.6} L${cx+r} ${cy-r*.6} L${cx+r*.8} ${cy+r*.65} L${cx} ${cy+r} L${cx-r*.8} ${cy+r*.65} Z`}),make('path',{d:`M${cx-r} ${cy-r*.6} L${cx-r*.35} ${cy+r*.1} L${cx} ${cy-r*.6} L${cx+r*.35} ${cy+r*.1} L${cx+r} ${cy-r*.6} M${cx-r*.35} ${cy+r*.1} L${cx} ${cy+r} L${cx+r*.35} ${cy+r*.1}`}));
    } else if(kind==='consumable') {
      shape=make('g',common); shape.append(make('path',{d:`M${cx-12} ${cy-r} L${cx+12} ${cy-r} L${cx+12} ${cy-r*.55} L${cx+r*.72} ${cy-r*.2} L${cx+r*.72} ${cy+r*.82} Q${cx+r*.72} ${cy+r} ${cx+r*.5} ${cy+r} L${cx-r*.5} ${cy+r} Q${cx-r*.72} ${cy+r} ${cx-r*.72} ${cy+r*.82} L${cx-r*.72} ${cy-r*.2} L${cx-12} ${cy-r*.55} Z`}),make('path',{d:`M${cx-r*.45} ${cy+4} L${cx+r*.45} ${cy+4}`}));
    } else if(kind==='exit') {
      shape=make('g',common); shape.append(make('path',{d:`M${cx-r} ${cy+r} L${cx-r} ${cy-r} L${cx+r*.5} ${cy-r} M${cx} ${cy-r*.5} L${cx+r} ${cy-r*.5} L${cx+r} ${cy+r*.55} M${cx+r*.15} ${cy-r*.85} L${cx+r} ${cy-r*.5} L${cx+r*.15} ${cy-r*.15}`}));
    } else if(kind==='damage') {
      shape=make('path',{d:`M${cx} ${cy-r} L${cx} ${cy+r*.25} M${cx} ${cy+r*.78} L${cx} ${cy+r*.8}`,...common});
    } else if(kind==='ice') {
      shape=make('g',common); for(let i=0;i<6;i++){const a=Math.PI*i/3; shape.append(make('path',{d:`M${cx} ${cy} L${cx+Math.cos(a)*r} ${cy+Math.sin(a)*r} M${cx+Math.cos(a)*r*.65} ${cy+Math.sin(a)*r*.65} L${cx+Math.cos(a+0.23)*r*.47} ${cy+Math.sin(a+0.23)*r*.47} M${cx+Math.cos(a)*r*.65} ${cy+Math.sin(a)*r*.65} L${cx+Math.cos(a-0.23)*r*.47} ${cy+Math.sin(a-0.23)*r*.47}`}));}
    } else if(kind==='poison') {
      shape=make('g',common); shape.append(make('path',{d:`M${cx-r} ${cy+8} Q${cx-r*.5} ${cy-r} ${cx} ${cy+8} Q${cx+r*.5} ${cy+r} ${cx+r} ${cy-6}`})); shape.append(make('circle',{cx:cx-r*.52,cy:cy-r*.5,r:5,fill:color,stroke:'none'}),make('circle',{cx:cx+r*.42,cy:cy-r*.7,r:5,fill:color,stroke:'none'}));
    } else if(kind==='fire') {
      shape=make('path',{d:`M${cx} ${cy-r} Q${cx+r*.1} ${cy-r*.25} ${cx+r*.62} ${cy-r*.35} Q${cx+r*.9} ${cy+r*.55} ${cx} ${cy+r} Q${cx-r*.95} ${cy+r*.6} ${cx-r*.7} ${cy-r*.25} Q${cx-r*.35} ${cy+r*.05} ${cx-r*.12} ${cy-r*.25} Z`,fill:color,stroke:'#ffe2ad','stroke-width':4,'stroke-linejoin':'round'});
    } else if(kind==='tremor') {
      shape=make('path',{d:`M${cx-r} ${cy-r*.45} L${cx-r*.35} ${cy-r*.45} L${cx-r*.05} ${cy+r*.45} L${cx+r*.25} ${cy-r*.65} L${cx+r*.48} ${cy+r*.1} L${cx+r} ${cy+r*.1}`,...common});
    } else {
      shape=make('circle',{cx,cy,r:r*.45,fill:color});
    }
    group.append(shape);
  }
  drawPlayer(player, facing, margin, tile, gap) {
    this.marker.replaceChildren();
    const cx=margin+player.x*(tile+gap)+(tile-5)/2, cy=margin+player.y*(tile+gap)+(tile-5)/2;
    this.marker.append(make('circle',{cx,cy,r:tile*.46,fill:'url(#miner-glow)'}));
    this.marker.append(make('circle',{cx,cy,r:tile*.39,fill:'#ffd36e',opacity:'.35',stroke:'#fff1bd','stroke-width':5,class:'miner-token'}));
    const d={north:[0,-1],east:[1,0],south:[0,1],west:[-1,0]}[facing]||[0,-1];
    this.marker.append(make('path',{d:`M${cx+d[0]*tile*.18} ${cy+d[1]*tile*.18} L${cx-d[1]*tile*.14+d[0]*tile*.18} ${cy+d[0]*tile*.14+d[1]*tile*.18} L${cx+d[1]*tile*.14+d[0]*tile*.18} ${cy-d[0]*tile*.14+d[1]*tile*.18} Z`,fill:'#17232c'}));
  }
}
