// Stamina rescue preserves half of this level's currency and each recovered treasure's sale value.
export function salvageHalfLoot(gold, treasures) {
  const keptGold = Math.floor(Math.max(0, gold) / 2);
  const keptTreasures = treasures.map((item) => ({ ...item, value: Math.floor(Math.max(0, item.value) / 2) }));
  return {
    gold: keptGold,
    treasures: keptTreasures,
    treasureValue: keptTreasures.reduce((sum, item) => sum + item.value, 0),
  };
}
