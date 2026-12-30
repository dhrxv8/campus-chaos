export const auraOutfits = [
  { index: 8, peak: 500, name: 'Prickly Pear', color: '#bf3168' },
  { index: 9, peak: 2000, name: 'Monsoon Sky', color: '#296c9e' },
  { index: 10, peak: 6000, name: 'Tempe After Dark', color: '#403473' },
  { index: 11, peak: 15000, name: 'Copper Sunrise', color: '#d07748' },
]
export const outfitReward = (key, i) => key === 'outfit' && auraOutfits.find((a) => a.index === i)
export const auraPeak = (p) => Math.max(0, p.aura ?? 0, p.auraLog?.peak ?? 0)
