// Text rules shared by chat, Yap, messages, party names and nicknames, plus the rate limiter.
// The filter works word by word, so "wish it" and "class hits" pass and "s.h.i.t" does not.
const stems = ['fuck', 'shit', 'cunt', 'bitch', 'nigger', 'nigga', 'faggot', 'asshole', 'motherfuck', 'whore', 'slut', 'tranny']
const whole = new Set(['fag', 'fags', 'kike', 'kikes', 'chink', 'chinks', 'spic', 'spics', 'wetback', 'wetbacks', 'dyke', 'dykes', 'coon', 'coons', 'rape', 'rapist', 'raping', 'kys', 'cum', 'dick', 'dicks', 'pussy', 'cock', 'cocks', 'porn', 'fuk', 'fck', 'fuq', 'sht', 'biatch', 'retard', 'retards', 'retarded'])
const fine = /shiitake|scunthorpe|mishit/g
const threats = /\b(kill|hang|hurt|shoot|stab)\s+(yo?u?r?\s*self|urself|them all|every(one|body))\b|\bshoot\s+up\b|\bbomb\s+(the|this)\b/
const swaps = { 0: 'o', 1: 'i', '!': 'i', 3: 'e', 4: 'a', '@': 'a', 5: 's', $: 's', 7: 't', 9: 'g' }
// Cyrillic, Greek and a few Latin letters that look like the plain ones.
const alike = 'а:a в:b с:c ԁ:d е:e ғ:f ɡ:g һ:h н:h і:i ı:i ј:j к:k ӏ:l м:m п:n о:o ο:o р:p ԛ:q г:r ѕ:s т:t υ:u ν:v ԝ:w х:x у:y α:a β:b ε:e ι:i κ:k ρ:p τ:t χ:x γ:y'
const twins = Object.fromEntries(alike.split(' ').map((pair) => pair.split(':')))
const odd = new RegExp('[' + Object.keys(twins).join('') + ']', 'g')
export const fold = (s) =>
  s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(odd, (c) => twins[c])
const plain = (s) => fold(s).replace(/[0-9!@$]/g, (c) => swaps[c] || c).replace(fine, '')
// Names that read as someone who runs the place. Nobody who plays gets one.
const titles = /(^|[^a-z])(admin|mod|mods|staff|system|server|official|support|operator|librarian|dispatch)([^a-z]|$)|admin($|[^a-z])|administrat|moderat/
export const staffish = (name) => {
  const base = plain(name)
  return titles.test(base) || /^(admin|moderator|campusmod(erator)?)$/.test(base.replace(/[^a-z]/g, ''))
}
// Two names are the same if they would read the same.
export const likeness = (name) => plain(name).replace(/[^\p{L}\p{N}]/gu, '')
// Letters repeated for effect. "shiiit" matches, and so does "asshole" against itself.
const stretch = (word) => new RegExp([...word].map((c) => c + '+').join(''))
const stemRules = stems.map(stretch)
export function rude(text) {
  const base = plain(text)
  if (threats.test(base)) return true
  const words = base.split(/\s+/).map((w) => w.replace(/[^a-z]/g, ''))
  // Join runs of single letters: "f u c k" becomes one word.
  const spaced = base.split(/[^a-z]+/)
  let run = ''
  for (const w of [...spaced, '']) {
    if (w.length === 1) run += w
    else {
      if (run.length > 2) words.push(run)
      run = ''
    }
  }
  for (const w of [...words, ...spaced]) if (whole.has(w) || stemRules.some((r) => r.test(w))) return true
  return false
}
export function clean(value, len = 120) {
  const text =
    typeof value === 'string'
      ? [...value.normalize('NFKC').replace(/[\p{Cc}\p{Cf}]/gu, '').trim()].slice(0, len).join('')
      : ''
  return rude(text) ? '' : text
}
// Anonymous posts are where people get doxxed, so contact details and links stay out.
export const personal = (text) =>
  /https?:|www\.|\b[a-z0-9-]+\.(com|net|org|edu|gg|io|me|co|app|link|ly)\b|\S@\S+\.\S|(?:\d[\s().-]*){7,}/i.test(text)

// [how many, per this many seconds]
export const limits = {
  loud: [6, 10], mail: [6, 10], snap: [5, 20], ballot: [8, 30], share: [5, 60],
  chat: [6, 12], yap: [2, 40], reply: [4, 20], vote: [20, 10], dm: [6, 10], crew: [6, 10],
  host: [2, 120], call: [3, 40], mom: [1, 300], announce: [1, 30], friend: [6, 30], report: [5, 60], page: [40, 10], campus: [6, 30], code: [8, 30],
}
export class Limiter {
  constructor() {
    this.hits = new Map()
  }
  allow(who, kind, now) {
    const [count, span] = limits[kind], key = kind + ':' + who
    const recent = (this.hits.get(key) || []).filter((t) => now - t < span)
    const ok = recent.length < count
    if (ok) recent.push(now)
    this.hits.set(key, recent)
    if (this.hits.size > 4000)
      for (const [k, list] of this.hits) if (!list.length || now - list.at(-1) > limits[k.slice(0, k.indexOf(':'))][1]) this.hits.delete(k)
    return ok
  }
}
