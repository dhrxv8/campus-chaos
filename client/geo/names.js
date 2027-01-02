// The one place to change what a location is called in the game. Keys are the stable
// site ids from tempe.js, so missions, saves and multiplayer do not care about names.
// Chapter houses use invented names. No real fraternity or sorority is depicted.
export const names = {
  190: 'Tempe District Utility Plant', HLMK: 'Paul C. Helmick Center',
  GLV01: 'Theta Thigh Day', GLV02: 'Alpha Chai Latte', GLV03: 'Delta Snooza', GLV04: 'Alpha Omega Fry',
  GLV05: 'Alpha Sigma Flop', GLV06: 'Sigma Brew', GLV07: 'Delta Taco Delta', GLV08: 'Delta Airfryer',
  GLV09: 'Zeta Beta Bro', GLV10: 'Alpha Delta Pie', GLV11: 'Phi Kappa Nap', GLV12: 'Phi Kappa Sigh',
  GLV13: 'Kappa Cappa Chino', GLV14: 'Chi Oh Mango', GLV15: 'Saguaro Sigma Sigh', GLV16: 'Omicron Mom Called',
  GLV17: 'Pi Rolla Coaster', GLV18: 'Beta Test Phi', GLV19: 'Lambda Lambda Llama', GLV20: 'Alpha Flip Flop',
  GLV21: 'Sigma Tau Gamer', GLV22: 'Kappa Karaoke', GLV23: 'Sigma Snacka', GLV24: 'Sigma Pie',
  GLV25: 'Kappa Kappa Kazoo', GLV26: 'Kappa Deadline', GLV27: 'Phi Kappa Theatre',
  GLVA: 'Greek Village · Building A', GLVB: 'Greek Village · Building B', GLVC: 'Greek Village · Building C',
  GLVD: 'Greek Village · Building D', GLVCC: 'Greek Village Community Center',
  w28740161: 'Palm Walk Bridge',
  // Shops and bars on Mill Avenue. Invented names: no real business name or logo goes on a sign.
  pizza: 'Cheesy Excuses Pizza', taco: 'Nacho Professor', bar: 'Redshirt Tavern',
  n2391078492: 'Burger Extension', n2391078487: 'Brain Freeze Slushies', n9669616460: 'Crust Issues Pies',
  n2391080287: 'Brunch O’Clock', n1698683461: 'Off Key Piano Bar', n1698683411: 'Scratch & Sink Billiards',
  n1698683429: 'Thin Crust Fund',
}
// The short sign over each chapter's door. A Greek capital or two plus a plain word, so that
// no mark can be read as the letters of a real chapter.
export const marks = {
  GLV01: 'Θ THIGH DAY', GLV02: 'Α CHAI', GLV03: 'Δ SNOOZE', GLV04: 'ΑΩ FRIES', GLV05: 'Σ FLOP', GLV06: 'Σ BREW',
  GLV07: 'Δ TACO Δ', GLV08: 'Δ AIRFRY', GLV09: 'Ζ BRO', GLV10: 'Δ PIE', GLV11: 'Φ NAP', GLV12: 'Φ SIGH',
  GLV13: 'Κ CHINO', GLV14: 'Χ MANGO', GLV15: 'Σ CACTUS', GLV16: 'Ο MOM', GLV17: 'Π COASTER', GLV18: 'Β TEST',
  GLV19: 'ΛΛ LLAMA', GLV20: 'Α FLIPFLOP', GLV21: 'Σ GAMER', GLV22: 'Κ KARAOKE', GLV23: 'Σ SNACK', GLV24: 'Σ PIZZA',
  GLV25: 'ΚΚ KAZOO', GLV26: 'Κ DUE 11:59', GLV27: 'Φ THEATRE',
}
export const nameOf = (id, name) => names[id] || name
// The coffee shop at the Memorial Union and at W. P. Carey. The name is invented; change it here.
export const coffeeShop = { name: 'Bean There, Failed That', menu: ['Iced Regret', 'All-Nighter Latte', 'Group Project (4 shots)', '8 AM Espresso', 'Decaf (why)', 'Extra Credit Foam'] }
