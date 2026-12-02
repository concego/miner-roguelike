export const TRAP_BASE_DAMAGE = Object.freeze({
  damage: 18,
  fire: 14,
  tremor: 10,
  poison: 6,
});

export function scaledDamage(base, level = 1) {
  const steps = Math.floor((level - 1) / 3);
  return Math.min(30, Math.ceil(base * (1 + steps * 0.15)));
}

export function effectiveDamage(base, level = 1, armorLevel = 0, currentHealth = Infinity, immune = false) {
  if (immune) return { damage: 0, prevented: true };
  const armor = Math.min(0.3, Math.max(0, armorLevel) * 0.1);
  const damage = Math.min(Math.max(0, currentHealth), Math.ceil(scaledDamage(base, level) * (1 - armor)));
  return { damage, prevented: false };
}
