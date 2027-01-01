// The extra final. A row is [statement, true or false] or [question, three choices, the right one].
// Everything here is about being a student anywhere. No real people, and nothing about the university
// that could be taken for a fact.
export const questions = [
  ['A syllabus can be read before week nine.', true],
  ['“I’ll start early this time” is legally binding.', false],
  ['A group project of five people contains five people doing it.', false],
  ['Reply All to 400 students is a good way to ask where the room is.', false],
  ['“Due at 11:59” and “submit at 11:58” are the same plan.', false],
  ['Office hours are free, and you are allowed to go to them.', true],
  ['Sleeping on the textbook moves the knowledge into your head.', false],
  ['A practice exam counts as practice if you only read the answers.', false],
  ['Saving the file before closing the laptop is a personality trait worth having.', true],
  ['The professor can tell that you changed the font to 12.5.', true],
  ['Free pizza is a valid reason to learn about a club.', true],
  ['Your roommate’s labelled oat milk is community property.', false],
  ['Water counts as part of a balanced diet. Iced coffee is not water.', true],
  ['You can absorb a whole semester the night before if you highlight hard enough.', false],
  ['Dry heat means your car seat cannot hurt you.', false],
  ['An 8 AM class is earlier than a 9 AM class, even emotionally.', true],
  ['“Per my last email” is a warm greeting.', false],
  ['If nobody else asked the question, nobody else had it.', false],
  ['A scooter left across the ramp is blocking somebody.', true],
  ['Backing up your essay by emailing it to yourself is beneath you.', false],
  ['“My Wi-Fi died” gets stronger the more often you use it.', false],
  ['Napping in the library is studying by proximity.', false],
  ['Attendance is optional, and so, sometimes, is passing.', true],
  ['Your advisor would like to hear from you before graduation week.', true],
  ['The group chat is muted. The deadline is also muted.', false],
  ['A cold shower in an Arizona summer is guaranteed to be cold.', false],
  ['It is 3 AM and the essay is due at 9. Best move?', ['Write a bad draft now', 'Reorganise your desktop', 'Research how owls study'], 0],
  ['The professor says “this will not be on the exam.” It will be…', ['Not on it, probably', 'The whole exam', 'Sung'], 0],
  ['Your group partner has vanished. First step?', ['Message them, then the professor', 'Write their name bigger', 'Adopt a replacement pigeon'], 0],
  ['Correct unit of measurement for a study break:', ['Minutes', 'Seasons', 'Episodes “plus one”'], 0],
  ['You printed the wrong file, 40 pages. What did you learn?', ['Check the preview', 'Printers are alive', 'Nothing, print it again'], 0],
  ['The dining hall is out of forks. You…', ['Ask for one', 'Use the protractor', 'Fight the salad'], 0],
  ['What belongs in the shared fridge without a name on it?', ['Nothing you love', 'Your birthday cake', 'Sushi from Tuesday'], 0],
  ['Best place to cry before a midterm:', ['Anywhere, then go take it', 'The front row, loudly', 'The professor’s voicemail'], 0],
  ['It is 112°F. The sensible outfit is…', ['Light colours and water', 'A leather jacket, for the aura', 'Two hoodies'], 0],
  ['Your laptop says 3% and the lecture just started.', ['Find an outlet or paper', 'Stare at it encouragingly', 'Lower your own brightness'], 0],
  ['The email says “mandatory fun.” It is…', ['Mandatory', 'Fun', 'A typo for “pizza”'], 0],
  ['You wave back at someone who was not waving at you.', ['Commit: fix your hair', 'Transfer schools', 'Bill them'], 0],
  ['A good answer to “so what’s your major?” at a party:', ['Your major', 'The full degree audit', '“Who sent you?”'], 0],
  ['You have not done the reading. The discussion starts. You…', ['Admit it and ask a question', 'Say “building on that” forever', 'Fake your own recall'], 0],
  ['The fire alarm goes off during your shower. Priority?', ['Leave, towel and all', 'Conditioner', 'Email the alarm'], 0],
  ['What is the safest speed to ride a scooter through a crowd?', ['Get off and walk', 'All of it', 'Whatever the podium is doing'], 0],
  ['You have five dollars until Friday. Smartest buy?', ['Rice and beans', 'A fourth water bottle', 'A tiny hat for your laptop'], 0],
  ['The extra final was announced by a scooter. It counts…', ['Apparently, yes', 'Double if you shout', 'Only in Nevada'], 0],
]
// The right answer sits first above, so each sitting deals the choices in its own order.
export function question(seed, round) {
  const n = questions.length, [text, answer, right] = questions[(seed + round * 13) % n]
  if (right === undefined) return { text: 'True or false: ' + text, answer }
  const turn = (seed + round) % answer.length
  return { text, choices: answer.map((_, i) => answer[(i + turn) % answer.length]), answer: (right - turn + answer.length) % answer.length }
}
