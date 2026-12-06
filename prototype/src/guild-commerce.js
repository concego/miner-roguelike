export const GUILD_CONSUMABLES = Object.freeze([
  { id: 'healthPotion', price: 20 },
  { id: 'staminaPotion', price: 20 },
  { id: 'salamander', price: 15 },
  { id: 'horse', price: 15 },
  { id: 'bear', price: 10 },
]);

export const GUILD_CHARACTERS = Object.freeze(['wanda', 'blake', 'felix', 'karha']);

export function buyConsumable(state, itemId, capacity) {
  const product = GUILD_CONSUMABLES.find((item) => item.id === itemId);
  if (!product) return { ok: false, reason: 'unknown-item' };
  if (state.gold < product.price) return { ok: false, reason: 'not-enough-gold', price: product.price };
  if (state.inventory.length >= capacity) return { ok: false, reason: 'inventory-full', price: product.price };
  state.gold -= product.price;
  state.inventory.push({ kind: 'consumable', item: itemId });
  return { ok: true, price: product.price, item: itemId };
}
