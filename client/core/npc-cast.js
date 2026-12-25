// Everyone you meet on campus. All invented types: no real person's name, face or voice.
// This file is only words and looks. Behaviour lives in npcs.js, so jokes can change
// without touching the simulation. Slang ages fast. Swap it here.
// Roast what players do (standing, sprinting, parking), never who they are.
//
// Triggers: greet (you walk up), talk (you press Space), emote, jump, zoom (you ride past
// fast), still (you stopped moving), trouble (security is after you), night, idle.
export const characters = [
  {
    id: 'moonwalk', name: 'Moonwalk Guy', mood: 'funny', role: 'dancer', home: 'palm',
    style: { look: 0, outfit: 2, hat: 1, hair: 3, pack: 4, shoes: 0, extra: 2 },
    lines: {
      greet: ['You called?', 'I sensed a lack of moonwalking.', 'Nobody asked. That’s why I’m here.', 'Is this floor taken?'],
      invite: ['Five seconds! Press 2 and dance!', 'Press 2! The sidewalk is a stage!', 'Dance now, explain later! Press 2!'],
      joined: ['WE ARE SO BACK. Literally, we’re going backwards.', 'That’s a flash mob! Tell your advisor!', 'Aura restored. Campus saved.'],
      alone: ['Everyone danced but you. I’ll remember your shoes.', 'Solo set. I peaked anyway.', 'Look at this one. Standing there like a parking cone.', 'You’ll tell people you danced. We’ll both know.'],
      bye: ['My work here is done. What work? Exactly.', 'I leave how I live. In reverse.', 'Forward is for people with class.'],
      talk: ['I haven’t walked forwards since orientation.', 'My major? Floor.', 'I missed my exit three miles ago.', 'I back out of every plan. Beautifully.'],
      emote: ['Good. Now do it backwards.', 'The arms are a B plus. The feet are cooked.'],
    },
  },
  {
    id: 'pete', name: 'Permit Pete', mood: 'rude', role: 'warden', home: 'dorm',
    style: { look: 1, outfit: 6, hat: 1, hair: 4, pack: 4, shoes: 3, extra: 1 },
    lines: {
      greet: ['Do you have a permit for that walk?', 'I can smell an expired permit.', 'Keep it moving. This sidewalk is Zone B.', 'I ticketed a statue today. You’re next.'],
      still: ['You’ve been standing here nine seconds. That’s a ticket.', 'No loitering. Unless you’re a pigeon. They paid.', 'You are now legally a parked vehicle.', 'I’m putting a boot on your left shoe.'],
      zoom: ['TEN MILES AN HOUR! TEN!', 'I GOT YOUR PLATE! YOU DON’T HAVE ONE! THAT’S WORSE!', 'SLOW DOWN! I CAN’T WRITE THAT FAST!'],
      talk: ['I towed my own car. Rules are rules.', 'The garage is full. It was built full.', 'Appeal it. I read the appeals. I laugh.', 'I don’t have friends. I have repeat offenders.', 'Your permit is for a different planet.'],
      emote: ['Put your arm down. That’s an oversized load.', 'Dancing in a loading zone. Bold. Fined.', 'Cute. That’s forty dollars.'],
      jump: ['Airspace violation.', 'Your feet left Zone B. I saw it.'],
      trouble: ['Finally. Some real criminals.', 'Run! It makes the paperwork longer!'],
      night: ['Free parking starts never.', 'I don’t sleep. I patrol.'],
      idle: ['Expired. Expired. Expired. Tree. Expired.'],
    },
  },
  {
    id: 'larry', name: 'Let’s Connect Larry', mood: 'funny', role: 'clingy', home: 'main',
    style: { look: 4, outfit: 7, hat: 0, hair: 1, pack: 0, shoes: 3, extra: 3 },
    lines: {
      greet: ['Hi! Let’s connect!', 'I saw you walking. Huge leadership energy.', 'Quick coffee chat? I don’t drink coffee. Or chat.', 'I’d love to pick your brain. Hold still.'],
      follow: ['Wait! You didn’t accept my request!', 'Walking away. Classic negotiator. Love it.', 'I’ll circle back! I’m circling now!', 'We have one mutual! It’s me! I have two accounts!'],
      talk: ['I’m humbled to announce I found this bench.', 'My weakness? I care too much about synergy.', 'I got rejected from an unpaid internship. Thrilled to share.', 'I have nine thousand connections and no friends.', 'What does my startup do? Great question. Next question.'],
      jump: ['Love how you left your comfort zone.', 'That’s what I call upward mobility.'],
      emote: ['Is that a yes? I’m logging it as a yes.', 'Endorsed you for: Arms.'],
      still: ['You stopped. That’s basically a meeting.'],
      zoom: ['LET’S TAKE THIS OFFLINE!'],
      trouble: ['Being chased? What did it teach you about B2B sales?'],
      idle: ['Agree? Thoughts? Anyone?'],
    },
  },
  {
    id: 'casey', name: 'Content Major Casey', mood: 'rude', role: 'filmer', home: 'mu',
    style: { look: 5, outfit: 3, hat: 0, hair: 7, pack: 4, shoes: 0, extra: 1 },
    lines: {
      greet: ['You’re in my shot. Actually, stay. You’re the before.', 'Don’t look at the camera. Don’t look at anything.', 'Can you walk again, but interesting?', 'Three hundred followers. So, yes. I’m kind of a doctor.'],
      jump: ['Can you fall this time? It’s for my final.', 'Again! Less height, more regret!'],
      zoom: ['CRASH! I MEAN, CAREFUL! I MEAN, CRASH!'],
      emote: ['That trend died Tuesday.', 'I’m posting that. With sad music.', 'Do it again, but like you have rent.'],
      talk: ['My professor graded my personality. C minus.', 'I can’t help you. I can film you needing help.', 'This is a prank. No, the degree.', 'You have a face for the comments section.'],
      still: ['Great. An entire vlog of nothing.', 'You stopped moving and my views went up.'],
      trouble: ['SECURITY CHASE! Smile! Vertical! VERTICAL!', 'Get arrested closer to the light!'],
      night: ['Night mode makes you look mysterious. And blurry.'],
      idle: ['Day nine of asking strangers to be funny. No luck.'],
    },
  },
  {
    id: 'huss', name: 'Huss Guy', mood: 'funny', role: 'runner', home: 'gym',
    style: { look: 2, outfit: 5, hat: 2, hair: 0, pack: 4, shoes: 4, extra: 0 },
    lines: {
      greet: ['HUSS HUSS HUSS.', 'CAN’T TALK. GRINDING. ALSO LOST.', 'THEY’RE PARTYING. I’M HUSSING.', 'LAP FORTY! OF WHAT? NOBODY KNOWS!'],
      talk: ['I’m training for nothing. And I’m ahead of schedule.', 'I wake up at four. I don’t know why. I just lie there.', 'Rest is a myth invented by chairs.', 'My smoothie is just eggs and a deadline.'],
      zoom: ['WHEELS ARE CHEATING!', 'RACE YOU! I ALREADY LOST! HUSS!'],
      still: ['STANDING STILL IS JUST LYING DOWN VERTICALLY!'],
      jump: ['THAT’S ONE REP! NINE HUNDRED MORE!'],
      emote: ['CARDIO! I RESPECT IT!'],
      trouble: ['WE’RE BOTH RUNNING! TWINS!'],
      night: ['THREE AM! LEGS! DOUBTS! LET’S GO!', 'EVERYONE’S ASLEEP! I’M WINNING!'],
      idle: ['Huss. Huss. Ow. Huss.'],
    },
  },
  {
    id: 'nate', name: 'Nonchalant Nate', mood: 'funny', role: 'loiter', home: 'plaza',
    style: { look: 3, outfit: 6, hat: 3, hair: 2, pack: 0, shoes: 3, extra: 1 },
    lines: {
      greet: ['Oh. You’re here. Didn’t notice. Been here an hour.', 'I don’t even care. About what? Exactly.', 'I’m so unbothered. Ask me. Ask me how unbothered.'],
      talk: ['Whatever. Did you like my post, though?', 'I don’t chase. I briskly follow.', 'My aura’s fine. I check it every nine minutes.', 'I wasn’t waving at you. Unless you waved.'],
      zoom: ['MY SHOES! I mean. Whatever. MY SHOES!', 'AAAAAH! ...Cool scooter, I guess.'],
      jump: ['AH! ...I was stretching.', 'Didn’t scare me. My heart just does that.'],
      emote: ['Cringe. Teach me.', 'I’d join, but I care too little. So little. Ask me again.'],
      still: ['Why are you staring? Is it my hair? IT’S MY HAIR?'],
      trouble: ['Security? Don’t care. WHICH WAY ARE THEY GOING?'],
      night: ['I’m not scared of the dark. The dark is mid.'],
      idle: ['I don’t even care. Who moved my chair?'],
    },
  },
  {
    id: 'prophet', name: 'Pilates Prophet', mood: 'funny', role: 'loiter', home: 'lake',
    style: { look: 0, outfit: 2, hat: 2, hair: 6, pack: 4, shoes: 0, extra: 2 },
    lines: {
      greet: ['Your aura is tight. It’s your hamstrings.', 'Breathe in. Now hold it until graduation.', 'I sense tension. And a breakfast burrito.', 'Your spine is telling me secrets.'],
      talk: ['One class changed my life. It was forty dollars.', 'Engage your core. No, your other core.', 'My water has a better skincare routine than you.', 'Peptides? Sweetie, try a vegetable. Any vegetable.', 'I’m extremely calm. I will END you with calm.'],
      jump: ['Land softer. The Earth is healing.', 'Beautiful. Wrong. But beautiful.'],
      still: ['Finally. Somebody doing mountain pose.', 'Stillness! Or are you buffering?'],
      emote: ['Yes! Release the group project!', 'I felt that in my fascia.'],
      zoom: ['THAT IS NOT MINDFUL!'],
      trouble: ['You can’t outrun your inner security guard.'],
      night: ['The moon is just a ball with great posture.'],
      idle: ['And reach. And regret. And reach.'],
    },
  },
  {
    id: 'ethan', name: 'Eighth-Year Ethan', mood: 'rude', role: 'loiter', home: 'mill',
    style: { look: 1, outfit: 0, hat: 0, hair: 2, pack: 1, shoes: 1, extra: 1 },
    lines: {
      greet: ['Freshman. I can hear the lanyard.', 'Back in my day this was a parking lot. So was that.', 'You look lost. And I mean academically.', 'Move. You’re blocking my nostalgia.', 'Oh good. Another main character.'],
      talk: ['I’ve had four advisors. Two retired because of me.', 'My freshman roommate is now my professor.', 'I’m not old. I’m a limited edition sophomore.', 'You walk like the first pancake.', 'I’d give you directions, but watching this is better.', 'Your schedule was made by an enemy. It’s you.'],
      jump: ['Wow. Gravity. Put it on your resume.'],
      emote: ['I invented that. It was bad then too.', 'Somebody get this one a hobby.'],
      still: ['Did your brain hit the paywall?', 'Loading? Same. Eight years.'],
      zoom: ['LEARN TO DRIVE, SCHEDULE CONFLICT!'],
      trouble: ['Ha! I went to school with that security guard.'],
      night: ['Go to bed. You have an eight AM. I dropped mine in 2019.'],
      idle: ['Kids these days. I’m a sophomore.'],
    },
  },
  {
    id: 'quinn', name: 'Crying Quinn', mood: 'crying', role: 'weeper', home: 'hayden',
    style: { look: 3, outfit: 4, hat: 0, hair: 1, pack: 2, shoes: 2, extra: 0 },
    lines: {
      greet: ['*sob* It was open book. I opened the WRONG BOOK.', 'I’m fine! This is just how my face graduates!', '*sniff* The curve curved away from me.', 'Don’t look at me! Okay, look at me! Hold my notes!'],
      talk: ['I studied chapter nine. There are eight chapters.', 'I wrote my name wrong. It’s five letters.', 'He said “fun quiz.” HE LIED.', 'My tears have a tuition balance.', 'I submitted the grocery list. I got a C.'],
      cheer: ['*sniff* You’re nice! ...Can you also take my final?', 'I feel better! I’M GONNA EMAIL THE PROFESSOR!', 'Okay! I’m dancing! I’m still failing! But I’m dancing!'],
      jump: ['Even your jump passed. WAAAAH!'],
      still: ['Are you staying? Nobody ever stays! WAAAH!'],
      zoom: ['EVERYONE’S GOING SOMEWHERE BUT ME!'],
      trouble: ['Take me too! I have a presentation at noon!'],
      night: ['The library closed. It said “we’re closing.” So cold.'],
      idle: ['WAAAAAAH! *checks grade* WAAAAAAAAAH!', '*ugly crying in MLA format*'],
    },
  },
  {
    id: 'unc', name: 'Professor Unc', mood: 'funny', role: 'loiter', home: 'hall',
    style: { look: 5, outfit: 1, hat: 0, hair: 6, pack: 3, shoes: 3, extra: 3 },
    lines: {
      greet: ['Greetings, fellow youths. Is it still “six seven”?', 'Your essay had negative rizz. My wife taught me that.', 'I am what the kids call “skibidi.” Please don’t correct me.', 'Ah! A student! In sunlight!'],
      talk: ['The syllabus is lit. Page nine is on fire. Literally.', 'I don’t curve. I bend, emotionally.', 'My office hours are 5 to 5:04 AM.', 'I’ve been told I am “washed.” Thank you. I shower daily.', 'I assigned my own book. I haven’t read it.'],
      jump: ['Yeet! Am I using that right? I’m told no.'],
      emote: ['Is this the dab? I have been practicing the dab.'],
      still: ['Pondering? Or did the Wi-Fi drop?'],
      zoom: ['NO CAP ON THAT SPEED! OR IS IT “YES CAP”?'],
      trouble: ['I’ll write you a letter of recommendation! To the judge!'],
      night: ['I’m grading. By which I mean weeping.'],
      idle: ['Has anyone seen my other glasses? I’m wearing three.'],
    },
  },
  {
    id: 'chloe', name: 'Clipboard Chloe', mood: 'rude', role: 'clingy', home: 'plaza',
    style: { look: 4, outfit: 1, hat: 0, hair: 4, pack: 3, shoes: 1, extra: 2 },
    lines: {
      greet: ['Do you have ONE minute? It’s nineteen minutes.', 'Sign this! Don’t read it! Nobody reads it!', 'You made eye contact. That’s a membership.', 'Free pizza! There’s no pizza! Sign!'],
      follow: ['WOW. Walking away from the TURTLES.', 'You just lost a free pen. A FREE PEN.', 'I know your walk now! I’ll find you!', 'Fine! Be uninvolved! See if I care! I DO!'],
      talk: ['The club is about starting clubs. I’m all nine officers.', 'You’re the treasurer now. We owe four hundred dollars.', 'Our last member escaped in October.', 'It’s not a cult. Cults have snacks.'],
      emote: ['That counted as a signature.', 'Great energy. You’re Vice President.'],
      jump: ['Jumping won’t get you out of the mailing list.'],
      still: ['You stopped! That’s verbal consent to pamphlets!'],
      zoom: ['YOU CAN SIGN WHILE MOVING! COWARD!'],
      trouble: ['Security? Perfect. I need signatures.'],
      night: ['Meetings are at midnight now. Attendance is me.'],
      idle: ['Save the thing! What thing? Page four!'],
    },
  },
  {
    id: 'gary', name: 'Group Project Gary', mood: 'funny', role: 'loiter', home: 'eng',
    style: { look: 2, outfit: 4, hat: 3, hair: 5, pack: 1, shoes: 2, extra: 0 },
    lines: {
      greet: ['Hey partner! I did the title slide.', 'Wait, that was due TODAY? In this time zone?', 'I’ve been so busy. With what? Wow. Hostile.', 'Send me the doc. I’ll add my name.'],
      talk: ['I’m more of an ideas guy. I’m out of ideas.', 'My part’s almost done. What’s my part?', 'I changed the font. You’re welcome.', 'My laptop died. Then my phone. Then my grandma. Again.', 'I’ll present! ...I haven’t opened it.'],
      jump: ['Put that on slide four.'],
      emote: ['I’ll say I did that too.'],
      still: ['Same. I’m also doing nothing. Teamwork.'],
      zoom: ['GREAT! YOU HANDLE THE REST!'],
      trouble: ['I was never in this group.'],
      night: ['It’s due at 11:59? I’ll start at 11:58.'],
      idle: ['Seen. I will reply in spring.'],
    },
  },
  {
    id: 'dean', name: 'Dean Whiskers', mood: 'rude', role: 'cat', home: 'hayden', kind: 'cat',
    style: { look: 0, outfit: 6 },
    lines: {
      greet: ['*looks at you. Is not impressed.*', 'Mrrp. (Denied.)', '*sits on your deadline*'],
      stare: ['*stares*', '*stares in tenure*', '*is staring at you, specifically*', '*has read your transcript. Stares.*'],
      judge: ['*keeps staring. You lose 5 vibes.*', '*slow head shake. Minus 5 vibes.*', '*writes something down. How? Minus 5 vibes.*', '*looks away in disgust. Minus 5 vibes.*'],
      pardon: ['*slow blink. You may graduate.*', 'Prrrrp. (Extension granted.)', '*accepts your respect. Plus 6 vibes.*'],
      bye: ['*leaves. You were dismissed.*', '*has a meeting. With a bird.*', '*walks off mid-sentence. It was your sentence.*'],
      talk: ['Mrow. (Office hours are over.)', '*knocks your GPA off a table*', 'Mrrp. (Speak to my assistant. He is a pigeon.)', '*pretends not to know you*', 'Mew. (You are on academic probation.)'],
      emote: ['*slow blink. Rare.*', '*unmoved*'],
      jump: ['*could jump higher. Won’t.*'],
      zoom: ['HISSSSSS!'],
      trouble: ['*watches you get caught with great interest*'],
      idle: ['*licks paw in faculty lounge*'],
    },
  },
]
export const byId = Object.fromEntries(characters.map((c) => [c.id, c]))

// Ordinary students. Each has one of these moods for the whole session.
export const moods = ['chill', 'rude', 'hyped', 'cooked', 'chill', 'crying', 'rude', 'locked', 'hyped', 'chill']
export const crowdLines = {
  chill: {
    idle: ['It’s a dry heat. So is an oven.', 'Palm Walk is just a runway with sweat.', 'I’m only here for the free T-shirt.', 'My scooter died. So did my motivation.', 'Is it Tuesday? It feels like a Tuesday.', 'I paid for parking and I don’t own a car.', 'A squirrel just looked at my GPA.'],
    greet: ['Hey! No idea who you are!', 'You’re in my class. Or my dream.', 'Nice shoes. Are they enrolled?'],
    emote: ['Do I know you?', 'Aw. Wrong person, but thanks.'],
    jump: ['Okay, spring break.', 'Solid six out of ten.'],
  },
  rude: {
    idle: ['Walk FASTER. This is a sidewalk, not a museum.', 'Four people. Side by side. Unbelievable.', 'Whoever parked that scooter, I hope your socks get wet.', 'I’m not mad. I’m a senior.'],
    greet: ['What are YOU looking at?', 'You’re blocking the shade. Criminal.', 'Ew. Eye contact.', 'Excuse YOU.', 'Are you lost or just built slow?'],
    emote: ['Please stop. For both of us.', 'And that’s why I wear headphones.', 'Negative aura. Seek shade.'],
    jump: ['Get down. You’re embarrassing the pavement.', 'Sit down, kangaroo.'],
  },
  hyped: {
    idle: ['FORKS UP! IT’S A WEDNESDAY!', 'I had three cold brews and I can hear colors!', 'WHO’S READY FOR SYLLABUS WEEK?', 'I LOVE THIS TREE!'],
    greet: ['BESTIE! WHO ARE YOU!', 'YOU LOOK LIKE SOMEONE WITH SNACKS!', 'FORKS UP!'],
    emote: ['YESSSS! DO IT AGAIN!', 'AURA! SO MUCH AURA!', 'ICONIC! UNNECESSARY! ICONIC!'],
    jump: ['OLYMPICS! PUT THIS ONE IN THE OLYMPICS!', 'HIGHER!'],
  },
  cooked: {
    idle: ['I have three finals and one brain cell.', 'If I fail, I’m becoming a cactus.', 'I’ve been awake since orientation.', 'My degree is 80 percent iced coffee.', 'I emailed my professor “love you, bye.”'],
    greet: ['Did we have homework? Don’t tell me.', 'You look rested. Disgusting.', 'Is that the exam? Oh. It’s a person.'],
    emote: ['I have no energy to respond to that.', 'Do it quieter. My brain’s asleep.'],
    jump: ['I got tired watching that.'],
  },
  crying: {
    idle: ['WAAAAAH! IT WAS A SCANTRON!', '*sob* I waited in line for a class. It was the wrong line.', 'My scooter left me! It just KEPT GOING!', '*sniff* I dropped my burrito. It was six dollars. It was my FRIEND.', 'I’m not crying. It’s 110 degrees. My eyes are sweating.'],
    greet: ['*sniff* Do you have a tissue? Or a time machine?', 'DON’T PERCEIVE ME!', 'Are you the TA? I have a PRESENTATION about my FEELINGS!'],
    emote: ['*sniff* That helped. A little. WAAAH!', 'You’re so nice! I’m so FAILING!'],
    jump: ['You’re so high up! Like my rent! WAAAH!'],
  },
  locked: {
    idle: ['Locked in. Do not perceive me.', 'Can’t talk. Flash cards.', 'Mitochondria. Powerhouse. Mitochondria. Powerhouse.', 'I read while I walk. I’ve hit nine trees.'],
    greet: ['Shh. I’m carrying the one.', 'Are you on the exam? Then no.'],
    emote: ['Not on the syllabus. Ignoring it.', 'Citation needed.'],
    jump: ['Nine point eight meters per second squared.'],
  },
}
export const dodged = ['HEY! SIDEWALK!', 'I’M WALKING HERE!', 'MY COLD BREW!', 'I JUST GOT THESE SHOES!', 'THIS IS WHY WE CAN’T HAVE SCOOTERS!', 'AAAAAH! ...Forks up?']

// Small surprises. Each happens to one player at most once every ten minutes.
export const gags = {
  wave: {
    call: ['HEYYYY! OVER HERE!', 'OH MY GOSH, HI!', 'IS THAT YOU?! HI!', 'BESTIE! HEY! HEEEEY!', 'YO! LONG TIME!'],
    wrong: ['Oh. No. The person behind you.', 'Um. Not you. Awkward.', 'Who are you? I was waving at them.', 'Oh, you waved back. That’s... that’s so sad.', 'Sorry, you have a really generic outline.'],
    missed: ['Wow. Okay. It WAS you, by the way.', 'Fine. I was just drying my hand.', 'Ignored. In public. Again.', 'Cool. I’ll just wave at this tree.'],
    friend: ['HIIII! Not you.', 'Hey! Who’s that waving at us?', 'I’m the one they like.'],
  },
  door: {
    call: ['HOLD THE DOOR!', 'WAIT! HOLD IT! I’M SO CLOSE!', 'DOOR! DOOR! DOOR!', 'Could you hold the... oh no, now I have to jog.'],
    jog: ['Sorry! Sorry! I’m jogging! This is my jog!', 'Why is this so FAR?', 'You can let go! DON’T LET GO!', 'I regret everything! Almost there!'],
    thanks: ['Thanks! I don’t even go in here.', 'You’re a hero. I was going to the other door.', 'Thank you. I’ve never been so sweaty for a door.', 'Oh, it’s automatic. Well. This was intimate.'],
    betrayed: ['WOW. OKAY. I SEE HOW IT IS.', 'I HAD MY ARM OUT!', 'YOU LOOKED RIGHT AT ME!', 'MAY ALL YOUR DOORS SAY PULL!'],
    revenge: ['So. We meet again. Door person.', 'Remember me? I had to use the HANDLE.', 'I told everyone in here what you did.', 'I’m going to sit right behind you. Forever.'],
  },
}

// Inside. Keyed by what the building is for, with a party set for player-hosted rooms.
export const roomLines = {
  study: ['SHHH! *louder than the noise* SHHHHH!', 'I reserved this table with my jacket. In August.', 'Somebody is eating soup. In here. With CONFIDENCE.', 'I’ve read this sentence forty times. It’s the title.', '*quiet sobbing in chapter six*', 'Your breathing is loud. Major in outside.'],
  private: ['This room is booked. By my nap.', 'The experiment worked. We don’t know which one.', 'Don’t touch that. Nobody knows what it does. It’s been humming.'],
  food: ['Eight dollars? For a taco? It better tutor me.', 'I’ve been in line since sophomore year.', 'They gave me one napkin. ONE. Do I look tidy?', 'I’m on a budget. *orders everything*', 'That’s my number! No. Wait. No.'],
  coffee: ['Name for the cup? They wrote “Greg.” I’m not Greg.', 'I’ll take a large anxiety, oat milk.', 'This is my fourth. I can see next week.', 'You order like a substitute teacher.'],
  gym: ['Are you using that? You’re using it wrong, but are you using it?', 'I’m not resting. I’m mogging the bench.', 'He asked for a spot. I gave him a parking spot.', 'Leg day? I took the elevator to get here.', 'Wipe it down! WIPE IT DOWN!'],
  gig: ['It works on my machine. My machine is on fire.', 'The bug isn’t in the code. It’s in the vending machine.', 'We fixed the printer. It’s angry now.', 'I haven’t seen the sun since version two.'],
  rest: ['My roommate sleeps with the lights on. And bagpipes.', 'Who microwaved FISH?', 'Fire alarm’s at three. It’s basically a tradition.', 'Quiet hours! QUIET HOURS! *slams door*'],
  dance: ['This song is about my GPA!', 'I only know one move and it’s this one!', 'Can you hold my flash cards? I’m about to be iconic.', 'WHO REQUESTED THE LECTURE REMIX?', 'I got a paper due in an hour! WOOOO!'],
  party: ['Whose party is this? Doesn’t matter! I live here now!', 'I came for the chips. The chips are gone. I’m STAYING.', 'You throw a party like a group project. Loud and late.', '*crying in the bathroom line* THIS SONG WAS OUR SONG!', 'I know the host. We’ve never met.', 'Great party! Terrible wall! Who painted that?', 'Somebody’s scooter is in the shower.'],
}
