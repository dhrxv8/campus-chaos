// The reply-all storm, the library's patience and helium boba. Every email is made up.
export const storms = [
  { from: 'Dana, Office of Forms', subject: 'Lost: one (1) beige sock', text: 'Hi all! If you found a beige sock near the second-floor printer, please let ME know. Sent to: all-students (48,211 people)' },
  { from: 'Facilities (Gary)', subject: 'Test', text: 'Test. Please ignore. Do not reply. Sent to: all-students (48,211 people)' },
  { from: 'Intramural Napping Club', subject: 'Practice is moved to 3 PM', text: 'Bring your own blanket. This should only go to the four of us. Sent to: all-students (48,211 people)' },
]
// What a player can send to 48,211 people on purpose. The starter's name goes on it.
export const starts = ['Whose scooter is this', 'Is this the group chat?', 'Hey did the homework post', 'I love you mom']
export const replies = ['Please stop replying all.', 'Unsubscribe', 'Who is this?', 'Congrats!!', 'Take me off this list. TAKE ME OFF.']
const early = [
  ['Tyler, sophomore', 'who is this'], ['Priya, grad school', 'I think you sent this to everyone.'],
  ['Marcus, band', 'unsubscribe'], ['Prof. Whitlock', 'Please remove me from this list. I retired in 2009.'],
  ['Kelsey, freshman', 'omg hi everyone'],
]
const middle = [
  ['Prof. Dunn', 'EVERYONE STOP REPLYING ALL.'], ['Jordan, business', 'You just replied all, Professor.'],
  ['Mei, chemistry', 'Replying all to say I will not be replying all.'], ['Office of Email', 'Reminder: please do not use Reply All. (Sent with Reply All.)'],
  ['Tyler, sophomore', 'is this going to be on the exam'], ['Brayden, undeclared', 'while i have everyone. my mixtape'],
  ['Dining Hall 2', 'Since we’re all here: the soup was not supposed to be that color.'], ['Ravi, engineering', 'I made a filter that deletes these. It replied all.'],
  ['Marcus, band', 'UNSUBSCRIBE'], ['Kelsey, freshman', 'should we all hang out??'],
]
const late = [
  ['Somebody’s Mom', 'Hi honey, how do I get out of this?'], ['The Printer', 'PC LOAD LETTER'],
  ['Prof. Whitlock', 'I am still retired.'], ['Out of Office: Everyone', 'I am away until this is over.'],
  ['Priya, grad school', 'I’m citing this thread.'], ['Unknown', 'I found the sock.'],
]
const ending = [
  ['President Max Sterling', 'Great energy on this thread! Let’s circle back. Looping in all-alumni.'],
  ['Mail Server', 'I quit.'],
]
export const script = { early, middle, late, ending }
export const snapback = ['Marcus, band', 'Prof. Dunn', 'Office of Email', 'Tyler, sophomore', 'Jordan, business']
export const snaps = ['{who} please. We were so close.', 'Not you too, {who}.', '{who}, this is why we can’t have a mailing list.', 'Adding {who} to a list. A different list.', 'thank you {who} i was starting to miss it']
export const buzzed = ['Is everybody’s phone buzzing or just mine?', 'WHO. KEEPS. REPLYING. ALL.', 'I’ve got 412 unread and they’re all “unsubscribe.”', 'My watch is telling me to breathe.', 'I’m one of the 48,211. I matter.']
export const shush = {
  first: ['Shhh.', 'Ahem. This is a silent floor.', 'Shh. The books are sleeping.'],
  second: ['SHHHHHHHHHH.', 'The whole floor just turned around. One of them stood up.', 'Someone closed their laptop. Aggressively.'],
  third: ['Out. Take the echo with you.', 'You have been returned to the outdoors.', 'We’re shelving you outside, under “Loud.”'],
  barred: 'The librarian shakes their head slowly. Give it {n} more seconds.',
}
export const boba = {
  sold: ['One helium boba, extra pearls. Hold on to something. $6.', 'Helium boba, coming up. Up. Up. It’s going up. $6.'],
  already: ['You’re already a balloon, friend. Come down first.'],
  broke: ['It’s $6. Gravity is free, though.'],
  cafe: 'They swapped your coffee for a helium boba. Say something. Anything.',
  over: 'The helium wore off. Your voice has landed.',
}
