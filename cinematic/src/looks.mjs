// Columns A and C audition alternate looks. B is the shipped default.
// Quiet outfits use the same styling switch as background students.
export const day = [
  { hair: 1, outfit: 6, pack: 0, extra: 0 },
  { hair: 3, outfit: 4, pack: 3, extra: 0 },
  { hair: 1, outfit: 1, pack: 4, extra: 0 },
  { hair: 7, outfit: 2, pack: 2, extra: 0 },
  { hair: 4, outfit: 7, pack: 0, extra: 0 },
  { hair: 4, outfit: 3, pack: 1, extra: 0 }
]
export const night = [
  { hair: 0, outfit: 4, pack: 4, hat: 1, extra: 0, shoes: 1 },
  { hair: 0, outfit: 0, pack: 4, hat: 1, extra: 0, shoes: 0 },
  { hair: 3, outfit: 6, pack: 0, extra: 0, shoes: 1 },
  { hair: 6, outfit: 0, pack: 4, extra: 2, shoes: 3 },
  { hair: 5, outfit: 0, pack: 4, extra: 2, shoes: 0 },
  { hair: 7, outfit: 6, pack: 4, hat: 3, extra: 2, shoes: 1 }
]
export const looks = i => [{...day[i],npc:true,id:'npc'+i}, {}, night[i]]
