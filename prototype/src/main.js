import BoardScene from './game-scene.js';
import { generateBoard, cellAt, isExitCell, canDigCell, canActivateExit, threeAheadCells, areaCells, trapDamage, treasureValue } from './board.js';
import { salvageHalfLoot } from './economy.js';
import { TRAP_BASE_DAMAGE, effectiveDamage } from './combat.js';
import { strings } from './i18n.js';
import { GUILD_CONSUMABLES, GUILD_CHARACTERS, buyConsumable } from './guild-commerce.js';
import { createCharacterPortrait } from './character-art.js';
import './style.css';

const SAVE_KEY = 'miner-roguelike.preferences.v1';
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const savedPrefs = (() => { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); } catch { return {}; } })();
const prefs = { language: savedPrefs.language || null, musicVolume: Number.isFinite(savedPrefs.musicVolume) ? savedPrefs.musicVolume : 35, sfxVolume: Number.isFinite(savedPrefs.sfxVolume) ? savedPrefs.sfxVolume : 70 };
let lang = prefs.language || 'pt-BR';
let state = null;
let previousScreen = 'menu';
let returnAfterOptions = 'menu';
let inventorySelection = 0;
let menuSelection = 0;
let currentTrack = null;
let audioUnlocked = false;
let usedRunes = 0;
let cellElements = [];
let inventoryModalReturn = 'game';
let lastPoisonSourceAction = 0;
let boardScene;
let lastFocusedControl = null;
let guildPage = 'menu';
let avatarChoice = 'fox';
let genderChoice = 'female';

const AVATAR_IDS = ['fox','human','dwarf','canary'];
const screens = ['language','menu','character-creation','options','options-language','options-audio','credits','game','exit','guild','pause','inventory','equipment'];
const t = (key) => strings[lang]?.[key] ?? strings['pt-BR'][key] ?? key;
function persistPrefs() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(prefs)); } catch {} }
function speak(message) {
  if (!message) return;
  $('#live-announcer').textContent = '';
  window.setTimeout(() => { $('#live-announcer').textContent = message; }, 25);
  $('#game-message').textContent = message;
}
function showScreen(name) {
  for (const screen of screens) $(`#screen-${screen}`).hidden = screen !== name;
  if (name === 'game') window.setTimeout(() => $('#cell-grid').focus(), 50);
}
function playSound(name) {
  if (!audioUnlocked) return;
  const audio = new Audio(new URL(`audio/${name}.wav`, document.baseURI).href);
  audio.volume = Math.max(0, Math.min(1, prefs.sfxVolume / 100));
  audio.play().catch(() => {});
}
function stopTrack() {
  if (currentTrack) { currentTrack.pause(); currentTrack.currentTime = 0; currentTrack = null; }
}
function playLevelTrack() {
  if (!audioUnlocked || prefs.musicVolume <= 0) return;
  if (!currentTrack) {
    currentTrack = new Audio(new URL('audio/level-theme.wav', document.baseURI).href);
    currentTrack.loop = true;
  }
  currentTrack.volume = Math.max(0, Math.min(1, prefs.musicVolume / 100));
  if (currentTrack.paused) currentTrack.play().catch(() => {});
}
function updateVolumes() {
  if (currentTrack) currentTrack.volume = Math.max(0, Math.min(1, prefs.musicVolume / 100));
  if (prefs.musicVolume > 0 && state && !state.paused && !state.over) playLevelTrack();
}
function unlockAudio() { audioUnlocked = true; if (state && !state.paused && !state.over) playLevelTrack(); }

function facingName() { return t(`compass${state.facing[0].toUpperCase()}${state.facing.slice(1)}`); }
function coord(x, y) { return `${y + 1}, ${x + 1}`; }
function itemLabel(key) { return t(`item${key[0].toUpperCase()}${key.slice(1)}`); }
function visibleContents(cell) {
  if (cell.burned) return t('cellBurned');
  if (cell.kind === 'trap') return t(`trapName${cell.trap[0].toUpperCase()}${cell.trap.slice(1)}`) || t('cellTrap');
  if (cell.kind === 'coins') return t('cellCoins');
  if (cell.kind === 'treasure') return `${t('cellTreasure')} ${t(`rarity${cell.rarity[0].toUpperCase()}${cell.rarity.slice(1)}`)}`;
  if (cell.kind === 'consumable') return itemLabel(cell.item);
  if (cell.kind === 'exit') return t('cellExit');
  return t('cellEmpty');
}
function cellHasActiveTrapMark(cell) {
  return cell.frozenTurns > 0 || state.poisonZones.some((zone) => Math.abs(zone.x - cell.x) + Math.abs(zone.y - cell.y) <= zone.radius);
}
function cellDescription(cell) {
  const parts = [`${lang === 'en' ? 'Row' : 'Linha'} ${cell.y + 1}, ${lang === 'en' ? 'column' : 'coluna'} ${cell.x + 1}`];
  if (cell.x === state.player.x && cell.y === state.player.y) parts.push(t('playerHere'));
  if (cell.revealed || cell.marked) parts.push(visibleContents(cell));
  else parts.push(t('cellNotDug'));
  if (cell.dug) parts.push(t('cellDug'));
  if (cell.tremorMarked) parts.push(t('cellTremorMarked'));
  if (cell.frozenTurns > 0) parts.push(t('cellFrozen'));
  else if (cellHasActiveTrapMark(cell)) parts.push(t('cellActiveTrapArea'));
  if (cell.clueDanger) parts.push(t('clueDanger'));
  return parts.join(', ');
}
function renderGrid() {
  if (!state) return;
  const grid = $('#cell-grid');
  const size = state.board.size;
  grid.setAttribute('aria-rowcount', String(size)); grid.setAttribute('aria-colcount', String(size));
  grid.style.gridTemplateRows = `repeat(${size}, minmax(0, 1fr))`;
  if (cellElements.length !== state.board.cells.length) {
    grid.replaceChildren(); cellElements = [];
    for (let y = 0; y < size; y++) {
      const row = document.createElement('div'); row.className = 'cell-row'; row.style.gridTemplateColumns = `repeat(${size}, minmax(0, 1fr))`; row.setAttribute('role', 'row'); row.setAttribute('aria-label', `${lang === 'en' ? 'Row' : 'Linha'} ${y + 1}`); grid.append(row);
      for (let x = 0; x < size; x++) {
        const cell = state.board.cells[y * size + x];
        const el = document.createElement('div');
        el.id = `cell-${cell.y}-${cell.x}`; el.className = 'cell-hit'; el.setAttribute('role', 'gridcell'); el.tabIndex = -1;
        row.append(el); cellElements.push(el);
      }
    }
  }
  for (const cell of state.board.cells) {
    const el = cellElements[cell.y * state.board.size + cell.x];
    el.setAttribute('aria-label', cellDescription(cell));
    el.setAttribute('aria-selected', String(state.cursor.x === cell.x && state.cursor.y === cell.y));
    el.className = `cell-hit${cell.revealed ? ' revealed' : ''}${cell.dug ? ' dug' : ''}${cell.tremorMarked ? ' tremor-marked' : ''}${cell.marked ? ' marked' : ''}${cellHasActiveTrapMark(cell) ? ' active-trap-area' : ''}${cell.frozenTurns ? ' frozen-cell' : ''}${cell.clueDanger ? ' danger-clue' : ''}${state.player.x === cell.x && state.player.y === cell.y ? ' player-cell' : ''}${state.mode === 'view' && state.cursor.x === cell.x && state.cursor.y === cell.y ? ' cursor-cell' : ''}`;
  }
  const cursorCell = cellAt(state.board, state.cursor.x, state.cursor.y);
  grid.setAttribute('aria-activedescendant', cursorCell ? `cell-${cursorCell.y}-${cursorCell.x}` : '');
  grid.setAttribute('aria-label', `${state.board.tutorial ? t('tutorialLevel') : t('boardTitle')}, ${size} by ${size}. ${state.mode === 'view' ? t('viewMode') : t('exploreMode')}`);
  boardScene?.drawBoard(state);
}
function renderPlayerProfile() {
  const profile=$('#player-profile');
  profile.replaceChildren();
  if(!state?.character)return;
  profile.append(createCharacterPortrait(state.character.avatar,{gender:state.character.gender,size:42}));
  const text=document.createElement('span');
  text.textContent=`${state.character.name} — ${t(`avatarName${cap(state.character.avatar)}`)}`;
  profile.append(text);
  profile.setAttribute('aria-label',`${t('playerCharacter')}: ${state.character.name}, ${t(`gender${cap(state.character.gender)}`)}, ${t(`avatarName${cap(state.character.avatar)}`)}.`);
}
function cap(value){return value[0].toUpperCase()+value.slice(1);}
function renderGame() {
  if (!state) return;
  $('#game-heading').textContent = `${t('level')} ${state.level}`;
  renderPlayerProfile();
  $('#hp-label').textContent = t('hp'); $('#hp-value').textContent = `${state.hp}/${state.maxHp}`;
  $('#stamina-label').textContent = t('stamina'); $('#stamina-value').textContent = `${state.stamina}/${state.maxStamina}`;
  $('#gold-label').textContent = t('gold'); $('#gold-value').textContent = `${state.gold}`;
  $('#level-label').textContent = t('levelLabel'); $('#level-value').textContent = state.board.tutorial ? t('tutorialLevel') : `${state.level}`;
  $('#tools-title').textContent = t('tools'); $('#status-title').textContent = t('status'); $('#messages-title').textContent = t('messages');
  $('#board-title').textContent = state.board.tutorial ? t('tutorialLevel') : t('boardTitle'); $('#board-help').textContent = t('boardHelp');
  $('#cell-grid').setAttribute('aria-rowcount', String(state.board.size)); $('#cell-grid').setAttribute('aria-colcount', String(state.board.size));
  $('#facing-readout').textContent = `${t('facing')}: ${facingName()}`;
  $('#rune-readout').textContent = `${t('rune')}: ${Math.max(0, state.runeUses)}`;
  $('#compass-readout').textContent = state.hasCompass ? `${t('compass')}: ${state.compassLevel ? '↑'.repeat(state.compassLevel) : '≈'}` : t('compassUnavailable');
  $('#coordinate-readout').textContent = `${t('coordinates')}: ${coord(state.player.x, state.player.y)}`;
  const treasures = state.inventory.filter((item) => item.kind === 'treasure');
  $('#loot-readout').textContent = `${t('loot')}: ${state.gold} / ${treasures.length} (${treasures.reduce((sum,item)=>sum+item.value,0)})`;
  const consumables = state.inventory.filter((item) => item.kind === 'consumable').length;
  $('#inventory-readout').textContent = `${t('inventory')}: ${consumables} / ${5 + state.backpackLevel * 2}`;
  $('#view-toggle-button').textContent = state.mode === 'view' ? t('exploreMode') : t('viewMode');
  $('#rune-button').textContent = t('activeRune'); $('#rune-button').disabled = state.runeUses <= 0;
  $('#compass-button').textContent = t('checkCompass'); $('#compass-button').hidden = !state.hasCompass; $('#compass-button').disabled = state.mode !== 'view';
  $('#inventory-button').disabled = state.mode === 'view';
  $('#screen-game').classList.toggle('mode-view', state.mode === 'view');
  renderGrid();
}
function renderBoardLegend() {
  const list = $('#board-legend-list');
  if (!list || !boardScene) return;
  const entries = [
    {kind:'empty',label:'cellEmpty'}, {kind:'coins',label:'cellCoins'}, {kind:'treasure',label:'cellTreasure'},
    {kind:'consumable',label:'cellConsumable'}, {kind:'exit',label:'cellExit'},
    {kind:'trap',trap:'damage',label:'trapNameDamage'}, {kind:'trap',trap:'ice',label:'trapNameIce'},
    {kind:'trap',trap:'poison',label:'trapNamePoison'}, {kind:'trap',trap:'fire',label:'trapNameFire'}, {kind:'trap',trap:'tremor',label:'trapNameTremor'},
  ];
  list.replaceChildren();
  for (const entry of entries) {
    const item = document.createElement('li'); item.append(boardScene.createLegendIcon(entry));
    const label = document.createElement('span'); label.textContent = t(entry.label); item.append(label); list.append(item);
  }
}
function applyStrings() {
  document.documentElement.lang = lang;
  $('#language-prompt').textContent = t('languagePrompt'); $('#menu-subtitle').textContent = t('menuSubtitle');
  $('#main-menu').setAttribute('aria-label', t('mainMenuLabel'));
  $('#options-categories').setAttribute('aria-label', t('optionsCategories'));
  $('.status-strip').setAttribute('aria-label', t('playerStatus'));
  const labels = { 'character-creation-title':'characterCreationTitle', 'character-creation-intro':'characterCreationIntro', 'character-name-label':'characterNameLabel', 'gender-legend':'genderLabel', 'gender-female-label':'genderFemale', 'gender-male-label':'genderMale', 'avatar-selection-title':'avatarSelectionTitle', 'avatar-selection-help':'avatarSelectionHelp', 'character-creation-cancel':'back', 'character-creation-submit':'beginAdventure', 'menu-new':'newGame', 'menu-load':'loadGame', 'menu-options':'options', 'menu-credits':'credits', 'menu-quit':'quit', 'options-title':'optionsTitle', 'board-legend-title':'boardLegend', 'options-language-button':'languageCategory', 'options-audio-button':'audioCategory', 'language-category-title':'languageCategory', 'language-option-title':'language', 'audio-category-title':'audioCategory', 'music-volume-label':'musicVolume', 'sfx-volume-label':'sfxVolume', 'options-back':'back', 'language-category-back':'back', 'audio-category-back':'back', 'credits-title':'creditsTitle', 'credits-team':'creditsTeam', 'credits-genny':'creditsGenny', 'credits-arcadelux':'creditsArcadelux', 'credits-back':'back', 'pause-button':'pause', 'pause-title':'menuPause', 'pause-options':'pauseOptions', 'pause-resume':'resume', 'pause-quit':'pauseQuit', 'inventory-title':'inventoryTitle', 'inventory-help':'descriptionHint', 'inventory-back':'close', 'equipment-title':'equipmentTitle', 'equipment-help':'descriptionHint', 'equipment-back':'back', 'guild-title':'guildTitle', 'guild-continue':'guildContinue', 'guild-menu':'guildMenu', 'exit-title':'exitTitle', 'exit-copy':'exitCopy', 'exit-back':'back' };
  for (const [id, key] of Object.entries(labels)) { const el = document.getElementById(id); if (el) el.textContent = t(key); }
  $('#character-name-input').placeholder=t('characterNamePlaceholder');
  $('#avatar-options').setAttribute('aria-label',t('avatarOptionsLabel'));
  renderAvatarOptions();
  renderBoardLegend();
  $('#music-volume').value = String(prefs.musicVolume); $('#sfx-volume').value = String(prefs.sfxVolume);
  renderGame();
}
function setLanguage(value) { lang = value; prefs.language = value; persistPrefs(); applyStrings(); }

function showCharacterCreation() {
  avatarChoice='fox';genderChoice='female';
  $('#character-name-input').value='';
  $('input[name="characterGender"][value="female"]').checked=true;
  renderAvatarOptions();
  showScreen('character-creation');
  $('#character-name-input').focus();
}
function renderAvatarOptions() {
  const wrap=$('#avatar-options');
  if(!wrap)return;
  wrap.replaceChildren();
  wrap.setAttribute('aria-label',t('avatarOptionsLabel'));
  for(const avatar of AVATAR_IDS){
    const button=document.createElement('button');button.type='button';button.className='avatar-option';button.dataset.avatar=avatar;
    button.setAttribute('aria-pressed',String(avatarChoice===avatar));
    button.setAttribute('aria-label',`${t(`avatarName${cap(avatar)}`)}. ${t(`avatarDescription${cap(avatar)}`)}${avatarChoice===avatar?`. ${t('avatarSelected')}`:''}`);
    button.append(createCharacterPortrait(avatar,{gender:genderChoice,size:106}));
    const name=document.createElement('strong');name.textContent=t(`avatarName${cap(avatar)}`);button.append(name);
    const desc=document.createElement('span');desc.textContent=t(`avatarDescription${cap(avatar)}`);button.append(desc);
    button.addEventListener('click',()=>{avatarChoice=avatar;renderAvatarOptions();$('#avatar-options [data-avatar="'+avatar+'"]').focus();});
    wrap.append(button);
  }
  $('#selected-avatar-description').textContent=`${t('avatarName'+cap(avatarChoice))}. ${t('avatarDescription'+cap(avatarChoice))} ${t(`avatarGenderNote${cap(genderChoice)}`)}`;
}
function beginCharacterRun(event) {
  event.preventDefault();
  const name=$('#character-name-input').value.trim();
  if(!name){$('#character-name-input').focus();speak(t('characterNameRequired'));return;}
  createNewRun(1,{name,gender:genderChoice,avatar:avatarChoice});
}
function createNewRun(level = 1, playerCharacter = null) {
  unlockAudio();
  const continuing = level > 1 ? state : null;
  const board = generateBoard(level);
  state = {
    board, level, character: continuing?.character ?? playerCharacter ?? {name:t('defaultPlayerName'),gender:'female',avatar:'fox'}, player: { ...board.start }, cursor: { ...board.start }, facing: 'north',
    hp: continuing?.hp ?? 50, maxHp: continuing?.maxHp ?? 50, stamina: continuing?.maxStamina ?? 50, maxStamina: continuing?.maxStamina ?? 50,
    gold: continuing?.gold ?? 0, inventory: continuing?.inventory ?? [], runeUses: 1, mode: 'explore', turns: 0, paused: false, over: false,
    levelLootGoldStart: continuing?.gold ?? 0,
    levelLootTreasureRefs: new Set((continuing?.inventory ?? []).filter((item) => item.kind === 'treasure')),
    hasCompass: continuing?.hasCompass ?? false, compassLevel: continuing?.compassLevel ?? 0,
    armorLevel: continuing?.armorLevel ?? 0, backpackLevel: continuing?.backpackLevel ?? 0, pickaxeLevel: continuing?.pickaxeLevel ?? 0, runeLevel: continuing?.runeLevel ?? 0,
    immunity: { fire: 0, poison: 0 }, poisonZones: [], currentClue: false, digs: 0,
  };
  cellElements = []; usedRunes = 0; lastPoisonSourceAction = 0;
  showScreen('game'); renderGame(); playLevelTrack();
  speak(level === 1 ? `${t('tutorialIntro')} ${t('coordinates')}: ${coord(state.player.x,state.player.y)}.` : t('levelComplete'));
}
function actionCost(type) {
  if (type === 'dig' && state.pickaxeLevel > 0) {
    const interval = [5, 4, 3][Math.min(state.pickaxeLevel - 1, 2)];
    const digs = state.digs || 0;
    if ((digs + 1) % interval === 0) return 0;
  }
  return 1;
}
function consumeCost(type) {
  const cost = actionCost(type);
  if (state.stamina < cost) {
    if (state.stamina <= 0) rescueToGuild();
    else speak(t('staminaZero'));
    return false;
  }
  state.stamina -= cost;
  if (type === 'dig') state.digs = (state.digs || 0) + 1;
  return true;
}
function levelLoot() {
  const priorTreasures = state.levelLootTreasureRefs ?? new Set();
  const newTreasures = state.inventory.filter((item) => item.kind === 'treasure' && !priorTreasures.has(item));
  return {
    gold: Math.max(0, state.gold - (state.levelLootGoldStart ?? state.gold)),
    treasures: newTreasures.length,
    treasureValue: newTreasures.reduce((sum, item) => sum + item.value, 0),
    items: newTreasures,
  };
}
function rescueToGuild() {
  if (!state || state.over) return;
  const loot = levelLoot();
  const salvaged = salvageHalfLoot(loot.gold, loot.items);
  const savedTreasures = new Map(loot.items.map((item, index) => [item, salvaged.treasures[index]]));
  state.inventory = state.inventory.map((item) => savedTreasures.get(item) ?? item);
  state.gold = (state.levelLootGoldStart ?? state.gold) + salvaged.gold;
  state.paused = true;
  state.mode = 'explore';
  enterGuild();
  speak(`${t('staminaRescued')} ${t('gold')}: ${keptGold}. ${t('cellTreasure')}: ${loot.treasures}, ${t('treasureValue')}: ${keptTreasureValue}.`);
}
function directionFromDelta(dx, dy) {
  if (dx < 0) return 'west'; if (dx > 0) return 'east'; if (dy < 0) return 'north'; return 'south';
}
function trapInCells(cells) { return cells.some((cell) => cell.kind === 'trap' && !cell.burned); }
function passiveClue() {
  const cells = threeAheadCells(state.board, state.player, state.facing);
  const dangerous = cells.filter((cell) => cell.kind === 'trap' && !cell.burned);
  const danger = dangerous.length > 0;
  for (const cell of state.board.cells) cell.clueDanger = false;
  state.currentClue = danger;
  state.currentDangerCount = dangerous.length;
  return state.runeLevel > 0 && lang === 'en'
    ? `${danger ? t('clueDanger') : t('clueSafe')} ${dangerous.length} / 3.`
    : state.runeLevel > 0 && lang !== 'en'
      ? `${danger ? t('clueDanger') : t('clueSafe')} ${dangerous.length} / 3.`
      : danger ? t('clueDanger') : t('clueSafe');
}
function revealCell(cell, marked = false) { if (!cell) return; if (marked) cell.marked = true; else cell.revealed = true; }
function tickTurn(skipFrozen = new Set()) {
  state.turns += 1;
  for (const cell of state.board.cells) {
    if (cell.frozenTurns > 0 && !skipFrozen.has(cell)) cell.frozenTurns = Math.max(0, cell.frozenTurns - 1);
  }
  let report = '';
  const inPoison = state.poisonZones.some((zone) => Math.abs(zone.x - state.player.x) + Math.abs(zone.y - state.player.y) <= zone.radius);
  if (inPoison && state.immunity.poison <= 0) {
    const damage = applyDamage(TRAP_BASE_DAMAGE.poison, 'poison');
    report = `${t('trapPoison')} ${damageReport(damage)} ${t('hp')}: ${state.hp}.`;
  }
  for (const type of ['fire','poison']) if (state.immunity[type] > 0) state.immunity[type] -= 1;
  return report;
}
function applyDamage(base, type = null) {
  const result = effectiveDamage(base, state.level, state.armorLevel, state.hp, Boolean(type && state.immunity[type] > 0));
  state.hp = Math.max(0, state.hp - result.damage);
  if (state.hp <= 0) endRun();
  return result.damage;
}
function damageReport(amount) {
  return amount > 0 ? t('damageTaken').replace('{damage}', amount) : t('damagePrevented');
}
function burnContents(cell) {
  if (cell.kind !== 'empty' && cell.kind !== 'exit') {
    cell.burned = true; cell.contentsCollected = true; cell.trapTriggered = true;
  }
}
function collectCell(cell) {
  if (cell.contentsCollected || cell.burned) return '';
  const capacity = 5 + state.backpackLevel * 2;
  if (cell.kind === 'coins') {
    const amount = Math.floor((3 + Math.floor(Math.random() * 6)) * (1 + .1 * (state.level - 1)));
    state.gold += amount; cell.contentsCollected = true; playSound('dig-coins'); return `${t('coinsFound')} +${amount}.`;
  }
  if (cell.kind === 'treasure') {
    if (state.inventory.length >= capacity) { speak(t('inventoryFull')); return t('inventoryFull'); }
    const value = Math.floor(treasureValue(cell.rarity) * (1 + 0.1 * (state.level - 1)));
    state.inventory.push({ kind: 'treasure', rarity: cell.rarity, value }); cell.contentsCollected = true; playSound('dig-treasure');
    return `${t('treasureFound')} ${t(`rarity${cell.rarity[0].toUpperCase()}${cell.rarity.slice(1)}`)}.`;
  }
  if (cell.kind === 'consumable') {
    if (state.inventory.length >= capacity) { speak(t('inventoryFull')); return t('inventoryFull'); }
    state.inventory.push({ kind: 'consumable', item: cell.item }); cell.contentsCollected = true; playSound('dig-item'); return `${t('itemFound')} ${itemLabel(cell.item)}.`;
  }
  return '';
}
function triggerTrap(cell) {
  if (cell.trapTriggered || cell.burned) return '';
  cell.trapTriggered = true;
  const near = areaCells(state.board, cell, 1, cell.trap === 'tremor');
  let message = '';
  if (cell.trap === 'damage') {
    const damage = applyDamage(TRAP_BASE_DAMAGE.damage); playSound('trap-damage'); message = `${t('trapDamage')} ${damageReport(damage)} ${t('hp')}: ${state.hp}.`;
  } else if (cell.trap === 'ice') {
    const skip = new Set(near); for (const target of near) target.frozenTurns = 2;
    state._newFrozen = skip; playSound('trap-ice'); message = t('trapIce');
  } else if (cell.trap === 'poison') {
    state.poisonZones.push({ x: cell.x, y: cell.y, radius: 1 }); playSound('trap-poison'); message = t('trapPoison');
  } else if (cell.trap === 'fire') {
    const damage = applyDamage(TRAP_BASE_DAMAGE.fire, 'fire'); playSound('trap-fire');
    for (const target of near) { revealCell(target); burnContents(target); }
    message = `${t('trapFire')} ${damageReport(damage)} ${t('hp')}: ${state.hp}.`;
  } else if (cell.trap === 'tremor') {
    const damage = applyDamage(TRAP_BASE_DAMAGE.tremor); playSound('trap-tremor');
    for (const target of near) { revealCell(target); target.tremorMarked = true; }
    message = `${t('trapTremor')} ${damageReport(damage)} ${t('hp')}: ${state.hp}.`;
  }
  return message;
}
function digCurrent() {
  if (!state || state.paused || state.over) return;
  if (state.mode !== 'explore') { speak(lang === 'en' ? 'Viewing mode only allows map observation and information queries.' : 'No modo de visualização, só é possível observar o mapa e consultar informações.'); return; }
  const cell = cellAt(state.board, state.player.x, state.player.y);
  if (!cell) return;
  if (!canDigCell(cell)) {
    if (canActivateExit(cell)) {
      speak(t('exitFound'));
      showExitChoice({ restoreResources: false });
    } else speak(t('cellAlreadyDug'));
    return;
  }
  if (cell.frozenTurns > 0) { speak(lang === 'en' ? 'This cell is frozen. Use the bear elixir to dig it.' : 'Esta célula está congelada. Use o Elixir do urso para escavá-la.'); return; }
  if (!consumeCost('dig')) return;
  const foundExitThisDig = isExitCell(cell);
  cell.revealed = true; cell.dug = true; cell.marked = false; playSound('dig');
  let result = `${t('dig')} ${coord(cell.x, cell.y)}. `;
  if (cell.kind === 'trap') result += `${triggerTrap(cell)} `;
  else if (foundExitThisDig) { playSound('dig-exit'); result += t('foundExit'); }
  else if (cell.kind === 'empty') { playSound('dig-empty'); result += t('emptyCell'); }
  else result += collectCell(cell);
  if (state.over) { renderGame(); speak(result); return; }
  result += ` ${passiveClue()}`;
  const turnEffect = state._newFrozen ? tickTurn(state._newFrozen) : tickTurn();
  delete state._newFrozen;
  if (turnEffect) result += ` ${turnEffect}`;
  renderGame();
  if (state.over) { speak(result); return; }
  if (foundExitThisDig) { speak(result); showExitChoice(); }
  else if (state.stamina <= 0) rescueToGuild();
  else speak(result);
}
function move(dx, dy) {
  if (!state || state.paused || state.over || state.mode !== 'explore') return;
  const nx = state.player.x + dx, ny = state.player.y + dy;
  if (nx < 0 || ny < 0 || nx >= state.board.size || ny >= state.board.size) { speak(lang === 'en' ? 'Edge of the map.' : 'Limite do mapa.'); return; }
  if (!consumeCost('move')) return;
  state.player = { x: nx, y: ny }; state.cursor = { x: nx, y: ny }; state.facing = directionFromDelta(dx, dy);
  playSound('step'); const turnEffect = tickTurn(); renderGame();
  const moveReport = `${t('move')} ${coord(nx,ny)}. ${t('facing')}: ${facingName()}.${turnEffect ? ` ${turnEffect}` : ''}`;
  if (state.over) { speak(moveReport); return; }
  if (state.stamina <= 0) rescueToGuild();
  else speak(moveReport);
}
function moveCursor(dx, dy) {
  const x = Math.max(0, Math.min(state.board.size - 1, state.cursor.x + dx));
  const y = Math.max(0, Math.min(state.board.size - 1, state.cursor.y + dy));
  state.cursor = { x, y }; renderGrid();
  const cell = cellAt(state.board, x, y); speak(cellDescription(cell));
}
function activeRune() {
  if (!state || state.paused || state.over) return;
  if (state.runeUses <= 0) { speak(t('runeEmptyUse')); return; }
  state.runeUses -= 1;
  playSound('rune-active');
  const cells = threeAheadCells(state.board, state.player, state.facing);
  for (const cell of cells) cell.marked = true;
  renderGame(); speak(t('runeResult') + ' ' + cells.map((cell) => `${coord(cell.x,cell.y)}: ${visibleContents(cell)}.`).join(' '));
}
function showCompass() {
  if (!state?.hasCompass) { speak(t('noCompass')); return; }
  if (state.mode !== 'view') { speak(lang === 'en' ? 'Switch to viewing mode to check the compass.' : 'Alterne para o modo de visualização para consultar a bússola.'); return; }
  const exit = state.board.cells.find((cell) => cell.kind === 'exit');
  const dx = exit.x - state.player.x, dy = exit.y - state.player.y;
  let direction = Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'east' : 'west') : (dy >= 0 ? 'south' : 'north');
  if (state.compassLevel === 0 && Math.random() < 0.3) direction = ({ east:'north', west:'south', north:'west', south:'east' })[direction];
  speak(`${t('compassDirection')} ${t(`compass${direction[0].toUpperCase()}${direction.slice(1)}`)}.`);
}
function toggleMode() {
  if (!state || state.paused || state.over) return;
  state.mode = state.mode === 'explore' ? 'view' : 'explore';
  if (state.mode === 'explore') state.cursor = { ...state.player };
  renderGame(); speak(state.mode === 'view' ? t('viewMode') : t('exploreMode'));
  $('#cell-grid').focus();
}
function endRun() {
  if (state.over) return;
  state.over = true; state.paused = true; stopTrack();
  showDialog(t('gameOver'), [{ label: t('returnMenu'), action: () => { showScreen('menu'); } }]);
}
function showDialog(message, buttons) {
  const layer = $('#dialog-layer'); layer.replaceChildren(); layer.hidden = false;
  const card = document.createElement('section'); card.className = 'dialog-card'; card.setAttribute('role','dialog'); card.setAttribute('aria-modal','true');
  const h = document.createElement('h2'); h.textContent = message; card.append(h);
  const row = document.createElement('div'); row.className = 'button-row';
  for (const item of buttons) { const b = document.createElement('button'); b.type='button'; b.textContent=item.label; b.addEventListener('click', () => { playSound('ui-confirm'); layer.hidden = true; layer.replaceChildren(); item.action(); }); row.append(b); }
  card.append(row); layer.append(card); row.querySelector('button')?.focus();
}
function showExitChoice({ restoreResources = true } = {}) {
  if (restoreResources) {
    state.stamina = state.maxStamina;
    state.runeUses = 1;
  }
  state.paused = true; if (currentTrack) currentTrack.pause();
  showDialog(t('exitFound'), [
    { label: t('returnGuild'), action: () => { state.paused = false; enterGuild(); } },
    { label: t('continueLevel'), action: () => { state.paused = false; createNewRun(state.level + 1); } },
    { label: t('stayLevel'), action: () => { state.paused = false; playLevelTrack(); } },
  ]);
}
function enterGuild() {
  stopTrack(); guildPage = 'menu'; showScreen('guild');
  renderGuild();
}
function updateGuildSummary() {
  const treasureCount = state.inventory.filter((item)=>item.kind==='treasure').length;
  $('#guild-summary').textContent = `${t('gold')}: ${state.gold}. ${t('loot')}: ${treasureCount}. ${t('hp')}: ${state.hp}/${state.maxHp}. ${t('stamina')}: ${state.stamina}/${state.maxStamina}.`;
}
function upgradeCost(nextLevel) { return [40,80,140][Math.min(nextLevel - 1,2)]; }
function guildUpgradeDefinitions(character) {
  const equipment = [
    { id:'backpackLevel', item:'equipmentBackpack', desc: lang==='en' ? '+2 inventory slots' : '+2 espaços no inventário', limit:Infinity, apply:()=>{state.backpackLevel+=1;} },
    { id:'armorLevel', item:'equipmentSuit', desc: lang==='en' ? '+10% trap damage reduction' : '+10% de redução do dano de armadilha', limit:3, apply:()=>{state.armorLevel+=1;} },
    { id:'pickaxeLevel', item:'equipmentPickaxe', desc: lang==='en' ? 'Next dig discount tier' : 'Próximo nível de economia de estamina ao escavar', limit:3, apply:()=>{state.pickaxeLevel+=1;} },
    { id:'maxHp', item:'hp', desc: lang==='en' ? '+10 maximum health' : '+10 de saúde máxima', limit:Infinity, apply:()=>{state.maxHp+=10;state.hp+=10;} },
    { id:'maxStamina', item:'stamina', desc: lang==='en' ? '+10 maximum stamina' : '+10 de estamina máxima', limit:Infinity, apply:()=>{state.maxStamina+=10;state.stamina+=10;} },
  ];
  const magic = [
    { id:'runeLevel', item:'equipmentRune', desc: lang==='en' ? 'Passive clue reports danger count' : 'Pista passiva passa a informar a quantidade de perigos', limit:1, apply:()=>{state.runeLevel+=1;} },
    { id:'compassLevel', item:'equipmentCompass', desc: lang==='en' ? 'Acquire / improve exit direction accuracy' : 'Adquirir / melhorar a precisão da direção da saída', limit:Infinity, apply:()=>{state.hasCompass=true; state.compassLevel+=1;} },
  ];
  return character === 'blake' ? equipment : magic;
}
function renderGuild() {
  updateGuildSummary();
  const menu = $('#guild-characters');
  const service = $('#guild-service');
  menu.hidden = guildPage !== 'menu';
  service.hidden = guildPage === 'menu';
  if (guildPage === 'menu') {
    menu.setAttribute('aria-label',t('guildCharacterMenuLabel'));
    menu.replaceChildren();
    for (const character of GUILD_CHARACTERS) {
      const button = document.createElement('button'); button.type='button'; button.className='guild-character'; button.dataset.guildCharacter=character;
      const name=t(`guildCharacter${cap(character)}`);const role=t(`guildRole${cap(character)}`);const appearance=t(`guildAppearance${cap(character)}`);
      button.setAttribute('aria-label',`${name} — ${role}. ${appearance}`);
      button.append(createCharacterPortrait(character,{gender:character==='wanda'||character==='karha'?'female':'male',size:86}));
      const text=document.createElement('span');text.className='guild-character-text';
      const heading=document.createElement('strong');heading.textContent=`${name} — ${role}`;
      const description=document.createElement('span');description.textContent=appearance;
      text.append(heading,description);button.append(text);menu.append(button);
    }
    $('#guild-continue').hidden = false; $('#guild-menu').hidden = false;
    menu.querySelector('button')?.focus();
    return;
  }
  const character = guildPage;
  $('#guild-character-title').textContent = t(`guildCharacter${cap(character)}`);
  $('#guild-service-portrait').setAttribute('aria-label',t(`guildAppearance${cap(character)}`));
  $('#guild-appearance').textContent = t(`guildAppearance${cap(character)}`);
  $('#guild-service-portrait').replaceChildren(createCharacterPortrait(character,{gender:character==='wanda'||character==='karha'?'female':'male',size:156,label:`${t(`guildCharacter${cap(character)}`)}. ${t(`guildAppearance${cap(character)}`)}`}));
  $('#guild-dialogue').textContent = t(`guildDialogue${cap(character)}`);
  $('#guild-services-title').textContent = t(`guildServiceTitle${character[0].toUpperCase()}${character.slice(1)}`);
  const wrap = $('#guild-service-list'); wrap.replaceChildren();
  if (character === 'wanda') renderWandaStock(wrap);
  else if (character === 'blake' || character === 'felix') renderGuildUpgrades(wrap, character);
  else renderKarhaService(wrap);
  $('#guild-continue').hidden = true; $('#guild-menu').hidden = true;
  $('#guild-service-back').textContent=t('guildBackToCharacters');
  const firstService=$('#guild-service-list button');
  (firstService || $('#guild-service-back')).focus();
}
function makeGuildButton({ text, action, effectName, effectDescription, disabled = false }) {
  const button=document.createElement('button'); button.type='button'; button.className='upgrade-card'; button.textContent=text;
  button.dataset.guildAction=action; button.setAttribute('aria-disabled',String(disabled));
  if(effectName) button.dataset.effectName=effectName;
  if(effectDescription) button.dataset.effectDescription=effectDescription;
  return button;
}
function renderWandaStock(wrap) {
  for (const product of GUILD_CONSUMABLES) {
    const name=itemLabel(product.id);
    const description=describeItem({kind:'consumable',item:product.id}) || t('guildConsumableDescription');
    const full=state.inventory.length >= 5 + state.backpackLevel * 2;
    const button=makeGuildButton({text:`${name}: ${description} — ${product.price} ${t('gold')}`,action:`buy:${product.id}`,effectName:name,effectDescription:description,disabled:full || state.gold < product.price});
    wrap.append(button);
  }
}
function renderGuildUpgrades(wrap, character) {
  const definitions=guildUpgradeDefinitions(character);
  const equipment=document.createElement('p');
  if(character==='blake') equipment.textContent=`${t('equipmentBackpack')}: ${5+state.backpackLevel*2}; ${t('equipmentSuit')}: ${Math.min(30,state.armorLevel*10)}%; ${t('equipmentPickaxe')}: ${state.pickaxeLevel}.`;
  else equipment.textContent=`${t('equipmentRune')}: ${state.runeLevel}; ${t('equipmentCompass')}: ${state.hasCompass ? t('compass') : t('compassUnavailable')}.`;
  equipment.className='guild-current-status';wrap.append(equipment);
  for(const def of definitions){
    const level=state[def.id]||0;if(level>=def.limit)continue;
    const cost=upgradeCost(level+1);const text=`${t(def.item)} ${level} → ${level+1}: ${def.desc} — ${cost} ${t('gold')}`;
    wrap.append(makeGuildButton({text,action:`upgrade:${character}:${def.id}`,effectName:t(def.item),effectDescription:def.desc,disabled:state.gold<cost}));
  }
}
function renderKarhaService(wrap) {
  const treasures=state.inventory.filter(item=>item.kind==='treasure');
  const sellTotal=treasures.reduce((sum,item)=>sum+item.value,0);
  const summary=document.createElement('p');summary.textContent=`${t('guildTreasureCount')}: ${treasures.length}. ${t('guildTreasureValue')}: ${sellTotal} ${t('gold')}.`;wrap.append(summary);
  if(treasures.length===0){const empty=document.createElement('p');empty.textContent=t('guildNoTreasures');wrap.append(empty);return;}
  wrap.append(makeGuildButton({text:`${t('sellTreasures')} — ${sellTotal} ${t('gold')}`,action:'sell-treasures'}));
}
function purchaseFromWanda(itemId) {
  const capacity=5+state.backpackLevel*2;
  const result=buyConsumable(state,itemId,capacity);
  if(!result.ok){
    speak(result.reason==='not-enough-gold'?t('notEnoughGold'):result.reason==='inventory-full'?t('inventoryFull'):t('actionBlocked'));
    return;
  }
  playSound('collect');speak(`${t('guildPurchaseConfirmed').replace('{item}',itemLabel(itemId)).replace('{price}',result.price)} ${t('gold')}.`);renderGuild();
}
function performGuildUpgrade(character, upgradeId) {
  const def=guildUpgradeDefinitions(character).find(item=>item.id===upgradeId);
  if(!def)return;
  const level=state[def.id]||0;if(level>=def.limit)return;
  const cost=upgradeCost(level+1);
  if(state.gold<cost){speak(t('notEnoughGold'));return;}
  state.gold-=cost;def.apply();playSound('collect');speak(`${t(def.item)}: ${def.desc}. ${t('gold')}: ${state.gold}.`);renderGuild();
}
function sellTreasures() {
  let total = 0; state.inventory = state.inventory.filter((item) => { if (item.kind === 'treasure') { total += item.value; return false; } return true; }); state.gold += total;
  playSound('collect');speak(`${t('sellTreasures')}: ${total} ${t('gold')}.`);renderGuild();
}
function openGuildCharacter(character) {
  if (!GUILD_CHARACTERS.includes(character)) return;
  guildPage = character;
  renderGuild();
  speak($('#guild-dialogue').textContent);
}
function handleGuildAction(action) {
  if(action.startsWith('buy:')){purchaseFromWanda(action.slice(4));return;}
  if(action==='sell-treasures'){sellTreasures();return;}
  if(action.startsWith('upgrade:')){const [,character,id]=action.split(':');performGuildUpgrade(character,id);}
}
function openInventory() {
  if (!state) return;
  inventoryModalReturn = 'game'; renderInventory(); showScreen('inventory');
}
function renderInventory() {
  $('#inventory-title').textContent = t('inventoryTitle');
  $('#inventory-capacity').textContent = `${t('inventoryCapacity')}: ${state.inventory.length}/${5 + state.backpackLevel * 2}`;
  const list = $('#inventory-list'); list.replaceChildren();
  const usableItems = state.inventory.map((item, index) => ({item,index})).filter((entry) => entry.item.kind === 'consumable');
  if (!usableItems.length) { const p = document.createElement('p'); p.textContent = t('inventoryEmpty'); list.append(p); return; }
  usableItems.forEach(({item,index}, visibleIndex) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'inventory-entry';
    b.textContent = itemLabel(item.item);
    b.dataset.inventoryIndex = String(index);
    b.setAttribute('aria-current', String(visibleIndex === inventorySelection)); b.addEventListener('focus', () => { inventorySelection = visibleIndex; });
    b.addEventListener('click', () => { inventorySelection = visibleIndex; useInventoryItem(index); }); list.append(b);
  });
  const buttons = list.querySelectorAll('button');
  buttons[Math.min(inventorySelection, buttons.length - 1)]?.focus();
}
function useInventoryItem(index) {
  const item = state?.inventory[index]; if (!item || item.kind !== 'consumable') { speak(t('actionBlocked')); return; }
  if (item.item === 'healthPotion') {
    if (state.hp >= state.maxHp) { speak(t('healthAlreadyFull')); return; }
    state.hp = Math.min(state.maxHp, state.hp + 20); state.inventory.splice(index,1); speak(t('healthPotionUsed'));
  } else if (item.item === 'staminaPotion') {
    if (state.stamina >= state.maxStamina) { speak(lang === 'en' ? 'Stamina is already full.' : 'A estamina já está cheia.'); return; }
    state.stamina = Math.min(state.maxStamina, state.stamina + 20); state.inventory.splice(index,1); speak(t('staminaUsed'));
  } else if (item.item === 'salamander') { state.immunity.fire = 3; state.inventory.splice(index,1); speak(t('salamanderUsed')); }
  else if (item.item === 'horse') { state.immunity.poison = 3; state.inventory.splice(index,1); speak(t('horseUsed')); }
  else if (item.item === 'bear') {
    const cell = cellAt(state.board,state.player.x,state.player.y);
    if (!cell.frozenTurns) { speak(t('noFrozenCell')); return; }
    cell.frozenTurns = 0; state.inventory.splice(index,1); showScreen('game'); digCurrent(); speak(t('bearUsed'));
  }
  playSound('collect'); renderGame();
  if ($('#screen-inventory').hidden === false) renderInventory();
  else showScreen(inventoryModalReturn);
}
function describeItem(item) {
  const descriptions = {
    healthPotion: 'descriptionHealthPotion', staminaPotion: 'descriptionStamina', salamander: 'descriptionSalamander',
    bear: 'descriptionBear', horse: 'descriptionHorse',
  };
  return item?.kind === 'consumable' ? t(descriptions[item.item] || 'actionBlocked') : null;
}
function describeFocusedEffect() {
  if (currentScreen() === 'inventory') {
    const index = Number(document.activeElement?.dataset?.inventoryIndex);
    const item = Number.isInteger(index) ? state.inventory[index] : null;
    if (item?.kind === 'consumable') { speak(`${itemLabel(item.item)}. ${describeItem(item)}`); return; }
  }
  const focused = document.activeElement?.closest?.('[data-effect-description]');
  if (focused) { speak(`${focused.dataset.effectName || focused.textContent}. ${focused.dataset.effectDescription}`); return; }
  speak(t('descriptionHint'));
}
function openEquipment() {
  const backpack = 5 + state.backpackLevel * 2;
  const armor = Math.min(30, state.armorLevel * 10);
  const interval = state.pickaxeLevel ? [5,4,3][Math.min(state.pickaxeLevel - 1, 2)] : 0;
  const entries = [
    ['equipmentBackpack', `${backpack} ${t('inventorySlots')}`, t('descriptionBackpack').replace('{slots}',backpack)],
    ['equipmentSuit', `${armor}%`, t('descriptionSuit').replace('{percent}',armor)],
    ['equipmentPickaxe', interval ? `${t('every')} ${interval}` : '1 / 1', interval ? t('descriptionPickaxeActive').replace('{interval}',interval) : t('descriptionPickaxe')],
    ['equipmentRune', `${state.runeLevel}`, state.runeLevel ? t('descriptionRuneImproved') : t('descriptionRune')],
    ['equipmentCompass', state.hasCompass ? t('compass') : t('compassUnavailable'), state.hasCompass ? (state.compassLevel ? t('descriptionCompassImproved') : t('descriptionCompass')) : t('descriptionCompassMissing')],
    ['hp', `${state.maxHp}`, t('descriptionHealth').replace('{value}',state.maxHp)],
    ['stamina', `${state.maxStamina}`, t('descriptionStaminaMax').replace('{value}',state.maxStamina)],
  ];
  $('#equipment-title').textContent = t('equipmentTitle'); $('#equipment-list').replaceChildren();
  for (const [name,value,description] of entries) {
    const button = document.createElement('button'); button.type='button'; button.className='equipment-entry';
    button.textContent=`${t(name)}: ${value}`; button.dataset.effectName=t(name); button.dataset.effectDescription=description;
    button.addEventListener('click',()=>speak(`${t(name)}. ${description}`));
    $('#equipment-list').append(button);
  }
  showScreen('equipment'); $('#equipment-list button')?.focus();
}
function openOptions(from = 'menu') { returnAfterOptions = from; showScreen('options'); $('#options-language-button').focus(); }
function backFromModal() {
  if (!$('#dialog-layer').hidden) { $('#dialog-layer').hidden = true; $('#dialog-layer').replaceChildren(); state.paused = false; playLevelTrack(); return; }
  if (!$('#screen-inventory').hidden) { showScreen(inventoryModalReturn); renderGame(); return; }
  if (!$('#screen-equipment').hidden) { showScreen('game'); renderGame(); return; }
  if (!$('#screen-character-creation').hidden) { showScreen('menu'); $('#menu-new').focus(); return; }
  if (!$('#screen-options-language').hidden || !$('#screen-options-audio').hidden) { showScreen('options'); $('#options-language-button').focus(); return; }
  if (!$('#screen-options').hidden) { showScreen(returnAfterOptions); if (returnAfterOptions === 'game') renderGame(); return; }
  if (!$('#screen-guild').hidden && guildPage !== 'menu') { guildPage='menu'; renderGuild(); $('#guild-characters button')?.focus(); return; }
  if (!$('#screen-credits').hidden || !$('#screen-exit').hidden || !$('#screen-guild').hidden) { showScreen('menu'); return; }
  if (!$('#screen-pause').hidden) { showScreen('game'); state.paused = false; playLevelTrack(); return; }
  if (!$('#screen-game').hidden) openPause();
}
function openPause() { if (!state || state.over) return; state.paused = true; if (currentTrack) currentTrack.pause(); showScreen('pause'); $('#pause-resume').focus(); }
function resumeGame() { state.paused = false; showScreen('game'); playLevelTrack(); renderGame(); $('#cell-grid').focus(); }
function leaveRun() { stopTrack(); state = null; showScreen('menu'); speak(t('returnMenu')); }
function quit() { stopTrack(); showScreen('exit'); $('#exit-back').focus(); }
function beginOptions() { openOptions('menu'); }
function handleAction(action) {
  unlockAudio();
  playSound(['back','options-category-back','return-menu','quit-run'].includes(action) ? 'ui-cancel' : 'ui-confirm');
  switch (action) {
    case 'new-game': showCharacterCreation(); break;
    case 'cancel-creation': showScreen('menu'); $('#menu-new').focus(); break;
    case 'load-game': speak(t('noSave')); break;
    case 'options': beginOptions(); break;
    case 'options-language': showScreen('options-language'); document.querySelector('[data-set-language="pt-BR"]').focus(); break;
    case 'options-audio': showScreen('options-audio'); $('#music-volume').focus(); break;
    case 'options-category-back': showScreen('options'); $('#options-language-button').focus(); break;
    case 'credits': showScreen('credits'); $('#credits-back').focus(); break;
    case 'quit': quit(); break;
    case 'back': backFromModal(); break;
    case 'pause': openPause(); break;
    case 'resume': resumeGame(); break;
    case 'pause-options': openOptions('pause'); break;
    case 'quit-run': leaveRun(); break;
    case 'inventory': openInventory(); break;
    case 'close-inventory': showScreen(inventoryModalReturn); renderGame(); break;
    case 'equipment': openEquipment(); break;
    case 'close-equipment': showScreen('game'); renderGame(); break;
    case 'view-toggle': toggleMode(); break;
    case 'rune': activeRune(); break;
    case 'compass': showCompass(); break;
    case 'continue-level': createNewRun(state.level + 1); break;
    case 'return-menu': showScreen('menu'); break;
    case 'sell-treasures': sellTreasures(); break;
  }
}

function currentScreen() { return screens.find((name) => !$(`#screen-${name}`).hidden) || 'menu'; }
function focusMenu(delta) {
  const screen = currentScreen();
  const container = screen === 'pause' ? $('#screen-pause') : screen === 'inventory' ? $('#inventory-list') : screen === 'game' ? null : $(`#screen-${screen}`);
  if (!container) return;
  const buttons = [...container.querySelectorAll('button:not(:disabled)')];
  if (!buttons.length) return;
  const index = buttons.indexOf(document.activeElement);
  const next = (index + delta + buttons.length) % buttons.length; buttons[next].focus();
}
function handleKeyDown(event) {
  const screen = currentScreen();
  const key = event.key.toLowerCase();
  if (key === 'escape') { event.preventDefault(); unlockAudio(); playSound('ui-cancel'); backFromModal(); return; }
  if (event.target instanceof HTMLInputElement) return;
  if (screen === 'game' && state) {
    if (key === 'tab') { event.preventDefault(); toggleMode(); return; }
    if (key === 'arrowup' || key === 'arrowdown' || key === 'arrowleft' || key === 'arrowright') {
      event.preventDefault();
      const delta = { arrowup:[0,-1], arrowdown:[0,1], arrowleft:[-1,0], arrowright:[1,0] }[key];
      if (state.mode === 'explore') move(delta[0],delta[1]); else moveCursor(delta[0],delta[1]);
      return;
    }
    if (key === ' ' || key === 'spacebar') { event.preventDefault(); digCurrent(); return; }
    if (key === 'p') { event.preventDefault(); activeRune(); return; }
    if (key === 'n') { event.preventDefault(); showCompass(); return; }
    if (key === 'i') { event.preventDefault(); if (state.mode === 'view') speak(lang === 'en' ? 'Inventory is available in exploration mode.' : 'O inventário fica disponível no modo de exploração.'); else openInventory(); return; }
    if (key === 'e') { event.preventDefault(); openEquipment(); return; }
    if (key === 'd') { event.preventDefault(); describeFocusedEffect(); return; }
    if (key === 'c') { speak(`${t('coordinates')}: ${coord(state.player.x,state.player.y)}.`); return; }
    if (key === 'g') { const loot=levelLoot(); speak(`${t('levelLoot')}: ${t('gold')}: ${loot.gold}. ${t('cellTreasure')}: ${loot.treasures}, ${t('treasureValue')}: ${loot.treasureValue}.`); return; }
    if (key === 'h') { speak(`${t('hp')}: ${state.hp}/${state.maxHp}. ${t('stamina')}: ${state.stamina}/${state.maxStamina}.`); return; }
    if (key === 'l') { speak(`${t('level')}: ${state.level}.`); return; }
    return;
  }
  if (key === 'arrowup') { event.preventDefault(); focusMenu(-1); return; }
  if (key === 'arrowdown') { event.preventDefault(); focusMenu(1); return; }
  if (key === 'd' && state && ['inventory','equipment','guild'].includes(screen)) { event.preventDefault(); describeFocusedEffect(); return; }
  if (key === 'enter' && screen === 'inventory') { event.preventDefault(); const visible = [...$('#inventory-list').querySelectorAll('button')]; visible[Math.min(inventorySelection, visible.length - 1)]?.click(); return; }
  if (key === 'enter' && screen === 'game') { return; }
}

function startApp() {
  for (const screen of screens) $(`#screen-${screen}`).hidden = true;
  boardScene = new BoardScene($('#board-illustration'));
  document.addEventListener('pointerdown', () => { audioUnlocked = true; }, { capture: true });
  document.addEventListener('keydown', (event) => { if (!event.ctrlKey && !event.altKey && !event.metaKey) audioUnlocked = true; }, { capture: true });
  $('#app').addEventListener('focusin', (event) => {
    const button = event.target.closest('button, input[type="range"]');
    if (!button || button === lastFocusedControl) return;
    lastFocusedControl = button;
    if (audioUnlocked && !$('#screen-game').hidden) return;
    if (audioUnlocked) playSound('ui-move');
  });
  $('#character-creation-form').addEventListener('submit',beginCharacterRun);
  $$('input[name="characterGender"]').forEach((input)=>input.addEventListener('change',()=>{if(!input.checked)return;genderChoice=input.value;renderAvatarOptions();}));
  $('#screen-guild').addEventListener('click', (event) => { if (event.target.id === 'guild-summary') return; });
  $('#music-volume').addEventListener('input', (event) => { prefs.musicVolume = Number(event.target.value); persistPrefs(); updateVolumes(); });
  $('#sfx-volume').addEventListener('input', (event) => { prefs.sfxVolume = Number(event.target.value); persistPrefs(); });
  $$('[data-language-choice]').forEach((button) => button.addEventListener('click', () => { unlockAudio(); playSound('ui-confirm'); setLanguage(button.dataset.languageChoice); showScreen('menu'); $('#menu-new').focus(); }));
  $$('[data-set-language]').forEach((button) => button.addEventListener('click', () => { unlockAudio(); playSound('ui-confirm'); setLanguage(button.dataset.setLanguage); speak(t('savedLanguage')); }));
  $$('[data-action]').forEach((button) => button.addEventListener('click', () => handleAction(button.dataset.action)));
  document.addEventListener('keydown', handleKeyDown);
  $('#cell-grid').addEventListener('click', () => $('#cell-grid').focus());
  $('#screen-guild').addEventListener('click', (event) => {
    const characterButton=event.target.closest('[data-guild-character]');
    if(characterButton){openGuildCharacter(characterButton.dataset.guildCharacter);return;}
    const actionButton=event.target.closest('[data-guild-action]');
    if(actionButton){handleGuildAction(actionButton.dataset.guildAction);return;}
    if(event.target.closest('#guild-service-back')){guildPage='menu';renderGuild();$('#guild-characters button')?.focus();}
  });
  applyStrings();
  $('#menu-new').addEventListener('focus', () => { menuSelection = 0; });
  if (!prefs.language) { showScreen('language'); $('#screen-language button')?.focus(); } else { showScreen('menu'); $('#menu-new').focus(); }
}
startApp();
