// The one place to change what a location is called in the game. Keys are the stable
// site ids from tempe.js, so missions, saves and multiplayer do not care about names.
// Chapter houses use invented names. No real fraternity or sorority is depicted.
export const names = {
  GLV01: 'Theta Thigh Day', GLV02: 'Alpha Chai Latte', GLV03: 'Delta Snooza', GLV04: 'Alpha Omega Fry',
  GLV05: 'Alpha Sigma Flop', GLV06: 'Sigma Brew', GLV07: 'Delta Taco Delta', GLV08: 'Delta Zzz',
  GLV09: 'Zeta Beta Bro', GLV10: 'Alpha Delta Pie', GLV11: 'Phi Kappa Nap', GLV12: 'Phi Kappa Sigh',
  GLV13: 'Kappa Cappa Chino', GLV14: 'Chi Oh Mega', GLV15: 'Cactus House', GLV16: 'House 16',
  GLV17: 'Pi Rolla Phi', GLV18: 'Pi Beta Fry', GLV19: 'Lambda Lambda Llama', GLV20: 'Alpha Flip Flop',
  GLV21: 'Sigma Tau Gamer', GLV22: 'Kappa Karaoke', GLV23: 'Sigma Snacka', GLV24: 'Sigma Pie',
  GLV25: 'Kappa Kappa Kazoo', GLV26: 'Kappa Deadline', GLV27: 'Phi Kappa Theatre',
  GLVA: 'Greek Village · Building A', GLVB: 'Greek Village · Building B', GLVC: 'Greek Village · Building C',
  GLVD: 'Greek Village · Building D', GLVCC: 'Greek Village Community Center',
  w28740161: 'Palm Walk Bridge',
}
export const nameOf = (id, name) => names[id] || name
