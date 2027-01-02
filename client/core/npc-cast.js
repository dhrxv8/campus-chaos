// Everyone you meet on campus. All invented types: no real person's name, face or voice.
// This file is only words and looks. Behaviour lives in npcs.js, so jokes can change
// without touching the simulation. Slang ages fast. Swap it here.
// Roast what players do (standing, sprinting, parking), never who they are.
//
// Triggers: greet (you walk up), talk (you press Space), emote, jump, zoom (you ride past
// fast), still (you stopped moving), trouble (security is after you), night, idle, shoved.
export const characters = [
  {
    id: 'moonwalk', name: 'Moonwalk Guy', mood: 'funny', role: 'dancer', home: 'palm',
    style: { body: 0, look: 0, outfit: 2, hat: 1, hair: 3, pack: 4, shoes: 0, extra: 2 },
    lines: {
      shoved: ['Thank you for the momentum.', 'You can’t push a man who’s already leaving.', 'Free glide! Do it again!', 'That’s not a shove. That’s choreography.'],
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
    style: { body: 13, look: 1, outfit: 6, hat: 1, hair: 4, pack: 4, shoes: 0, extra: 1 },
    lines: {
      shoved: ['ASSAULT ON A CLIPBOARD! THAT’S A TOW!', 'I’m writing this ticket from DOWN HERE!', 'You shoved me in Zone B! That’s Zone D behavior!', 'Horizontal parking! I just fined MYSELF!'],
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
    style: { body: 10, look: 4, outfit: 7, hat: 0, hair: 1, pack: 0, shoes: 0, extra: 3 },
    lines: {
      shoved: ['Great initiative! I’m bleeding synergy!', 'I’m humbled to announce I’m on the ground.', 'Love the pushback! Literally!', 'Falling is just networking with the floor.'],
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
    style: { body: 18, look: 5, outfit: 3, hat: 0, hair: 7, pack: 4, shoes: 0, extra: 1 },
    lines: {
      shoved: ['DID ANYONE GET THAT? DO IT AGAIN! LANDSCAPE!', 'My good side! You shoved my GOOD SIDE!', 'That’s going up with a sad piano.', 'The floor has better lighting. Leave me.'],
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
    style: { body: 9, look: 2, outfit: 5, hat: 2, hair: 0, pack: 4, shoes: 0, extra: 0 },
    lines: {
      shoved: ['GROUND REPS! LET’S GO!', 'THE FLOOR SHOVED BACK! HUSS!', 'REST DAY! AGAINST MY WILL!', 'I MEANT TO DO THAT! PLANK!'],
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
    style: { body: 12, look: 3, outfit: 6, hat: 3, hair: 2, pack: 0, shoes: 0, extra: 1 },
    lines: {
      shoved: ['I was gonna lie down anyway.', 'AAAAH! ...Whatever. AAAAH!', 'Didn’t hurt. Tell my knee it didn’t hurt.', 'This is just how I sit now. By choice.'],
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
    style: { body: 21, look: 0, outfit: 2, hat: 2, hair: 6, pack: 4, shoes: 0, extra: 2 },
    lines: {
      shoved: ['And we call this one: betrayed pigeon.', 'My chakras are in the BUSHES!', 'I forgive you. My lawyer is less flexible.', 'Savasana. Unscheduled.'],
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
    style: { body: 7, look: 1, outfit: 0, hat: 0, hair: 2, pack: 1, shoes: 0, extra: 1 },
    lines: {
      shoved: ['I had a good knee. ONE. It was that one.', 'Eight years and THIS is what takes me out.', 'I’m too senior for the ground!', 'That’s it. I’m taking a ninth year.'],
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
    style: { body: 19, look: 3, outfit: 4, hat: 0, hair: 1, pack: 2, shoes: 0, extra: 0 },
    lines: {
      shoved: ['WHY WOULD YOU DO THAT? *sob* RIGHT! I DESERVED THAT ON THE EXAM!', 'I WAS ALREADY DOWN! EMOTIONALLY!', 'Even the sidewalk failed me! WAAAH!', '*sob* The ground is so warm. Leave me here.'],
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
    style: { body: 6, look: 5, outfit: 1, hat: 0, hair: 6, pack: 3, shoes: 0, extra: 3 },
    lines: {
      shoved: ['Oof! As you youths say: I am so back on the floor.', 'My hip! It has tenure!', 'I have been this low before. It was a sabbatical.', 'This will be on the final. YOU will be on the final.'],
      greet: ['Greetings, fellow youths. Is it still the same semester?', 'Your essay had negative rizz. My wife taught me that.', 'I was young once. It was a Tuesday.', 'Ah! A student! In sunlight!'],
      talk: ['The syllabus is lit. Page nine is on fire. Literally.', 'I don’t curve. I bend, emotionally.', 'My office hours are 5 to 5:04 AM.', 'I’ve been told I am “washed.” Thank you. I shower daily.', 'I assigned my own book. I haven’t read it.'],
      jump: ['Is jumping allowed? I will check the syllabus.'],
      emote: ['Is this the dab? I have been practicing the dab.'],
      still: ['Pondering? Or did the Wi-Fi drop?'],
      zoom: ['SLOW DOWN! I WRITE AT WALKING PACE!'],
      trouble: ['I’ll write you a letter of recommendation! To the judge!'],
      night: ['I’m grading. By which I mean weeping.'],
      idle: ['Has anyone seen my other glasses? I’m wearing three.'],
    },
  },
  {
    id: 'chloe', name: 'Clipboard Chloe', mood: 'rude', role: 'clingy', home: 'plaza',
    style: { body: 14, look: 4, outfit: 1, hat: 0, hair: 4, pack: 3, shoes: 0, extra: 2 },
    lines: {
      shoved: ['That’s contact! CONTACT IS A SIGNATURE!', 'MY PAMPHLETS! Four hundred of them! IN ORDER!', 'The turtles SAW that.', 'You’re banned from the club. You’re also still president.'],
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
    style: { body: 8, look: 2, outfit: 4, hat: 3, hair: 5, pack: 1, shoes: 0, extra: 0 },
    lines: {
      shoved: ['Put that down as my contribution.', 'I can’t present now. Look at me. What a shame.', 'My laptop! Oh wait. I never brought it.', 'I’m injured. You do slides two through forty.'],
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
    id: 'bailey', name: 'Backwards Bailey', mood: 'funny', role: 'guide', home: 'mu',
    style: { body: 17, look: 5, outfit: 0, hat: 0, hair: 5, pack: 4, shoes: 0, extra: 0 },
    lines: {
      shoved: ['And on your left: the SKY!', 'Eleven years walking backwards and I NEVER saw that coming!', 'TOUR DOWN! TOUR DOWN!', 'Questions? Anyone? Besides “are you okay”?'],
      greet: ['Join the tour! We’ve been out here since Tuesday!', 'Are you with my group? Please be with my group.', 'Do you know where we are? Asking as the guide.'],
      talk: ['I walk backwards because I can’t face them.', 'The map’s upside down. So is my life.', 'We passed this tree nine times. I named it Greg.', 'I’m not lost. The campus is misplaced.'],
      emote: ['Everybody wave at the wild student!', 'And that is what tuition does to a person.'],
      jump: ['Please don’t feed or copy the students.'],
      still: ['And here we see a senior in its natural habitat. Confused.'],
      trouble: ['Security is very responsive here! See? Look at them go!'],
      night: ['The tour ended at noon. Nobody told my feet.'],
      idle: ['Keep up! Or don’t! I can’t tell who’s mine!'],
    },
  },
  {
    id: 'dean', name: 'Dean Whiskers', mood: 'rude', role: 'cat', home: 'hayden', kind: 'cat',
    style: { look: 0, outfit: 6 },
    lines: {
      shoved: ['*was never there. You were.*', '*steps aside. Gravity does the rest.*', '*watches you fall. Takes notes.*', 'Mrrp. (You shoved air. Air won.)'],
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
  // The orientation group. They follow Bailey, which is the first mistake.
  tour: {
    shoved: ['Is this part of the tour?', 'Is falling included in tuition?', 'I’d like to speak to the dean of sidewalks!', 'FIVE STARS! Very hands-on!'],
    witness: ['Do we clap? Are we supposed to clap?', 'My brochure did not mention this.', 'Is that a sport here? Can my kid get a scholarship?'],
    idle: ['Is the sun always this close?', 'My feet have transferred to another school.', 'We’ve been walking for four hours. I’m only a spouse.', 'I packed one snack. It was a mint.', 'Which one of you is my child?'],
    greet: ['Are you a real student or an actor?', 'Blink twice if the dining hall is bad.', 'Do you go here on purpose?'],
    emote: ['Look! It does tricks!', 'Is that one friendly?'],
    jump: ['Do they all jump like that?'],
  },
  chill: {
    shoved: ['Okay. I guess I live here now.', 'Bro. I had an iced coffee.', 'Rude. But the shade down here is great.', 'I was already having a floor kind of day.'],
    witness: ['That’s crazy. Anyway.', 'Ten out of ten fall. Sticky landing.'],
    idle: ['It’s a dry heat. So is an oven.', 'Palm Walk is just a runway with sweat.', 'I’m only here for the free T-shirt.', 'My scooter died. So did my motivation.', 'Is it Tuesday? It feels like a Tuesday.', 'I paid for parking and I don’t own a car.', 'A squirrel just looked at my GPA.'],
    greet: ['Hey! No idea who you are!', 'You’re in my class. Or my dream.', 'Nice shoes. Are they enrolled?'],
    emote: ['Do I know you?', 'Aw. Wrong person, but thanks.'],
    jump: ['Okay, spring break.', 'Solid six out of ten.'],
  },
  rude: {
    shoved: ['OH, IT’S ON. It’s so on. Give me a minute.', 'I WILL REMEMBER THAT HAIRCUT.', 'You shove like you study. Badly.', 'Do that again. I DARE you. Ow.'],
    witness: ['Finally. They were walking so slow.', 'Do me next, coward. Don’t. I mean don’t.'],
    idle: ['Walk FASTER. This is a sidewalk, not a museum.', 'Four people. Side by side. Unbelievable.', 'Whoever parked that scooter, I hope your socks get wet.', 'I’m not mad. I’m a senior.'],
    greet: ['What are YOU looking at?', 'You’re blocking the shade. Criminal.', 'Ew. Eye contact.', 'Excuse YOU.', 'Are you lost or just built slow?'],
    emote: ['Please stop. For both of us.', 'And that’s why I wear headphones.', 'Negative aura. Seek shade.'],
    jump: ['Get down. You’re embarrassing the pavement.', 'Sit down, kangaroo.'],
  },
  hyped: {
    shoved: ['AAAAH! AGAIN! AGAIN!', 'I FLEW! DID YOU SEE ME FLY?', 'BEST DAY OF MY LIFE! MY ELBOW!', 'WHEEEEEE! OW! WHEEEE!'],
    witness: ['OOOOOH! WAIT, WE HAVE CLASS!', 'THAT WAS A SPORT! WHO’S WINNING?'],
    idle: ['FORKS UP! IT’S A WEDNESDAY!', 'I had three cold brews and I can hear colors!', 'WHO’S READY FOR SYLLABUS WEEK?', 'I LOVE THIS TREE!'],
    greet: ['BESTIE! WHO ARE YOU!', 'YOU LOOK LIKE SOMEONE WITH SNACKS!', 'FORKS UP!'],
    emote: ['YESSSS! DO IT AGAIN!', 'AURA! SO MUCH AURA!', 'ICONIC! UNNECESSARY! ICONIC!'],
    jump: ['OLYMPICS! PUT THIS ONE IN THE OLYMPICS!', 'HIGHER!'],
  },
  cooked: {
    shoved: ['Thank you. I needed to lie down.', 'Is it over? Did I graduate?', 'Don’t wake me until spring.', 'The ground gets me. The ground asks nothing.'],
    witness: ['Lucky. I’d love to be horizontal.', 'I saw nothing. I’ve seen nothing since midterms.'],
    idle: ['I have three finals and one brain cell.', 'If I fail, I’m becoming a cactus.', 'I’ve been awake since orientation.', 'My degree is 80 percent iced coffee.', 'I emailed my professor “love you, bye.”'],
    greet: ['Did we have homework? Don’t tell me.', 'You look rested. Disgusting.', 'Is that the exam? Oh. It’s a person.'],
    emote: ['I have no energy to respond to that.', 'Do it quieter. My brain’s asleep.'],
    jump: ['I got tired watching that.'],
  },
  crying: {
    shoved: ['WHYYYY! I WAS GETTING BETTER!', '*sob* The sidewalk TOUCHED me! That’s my first hug since August!', 'OKAY! NOW IT’S EVERYTHING! WAAAAH!'],
    witness: ['That’s how my GPA fell! WAAAH!', 'STOP! I CRY WHEN OTHER PEOPLE FALL TOO!'],
    idle: ['WAAAAAH! IT WAS A SCANTRON!', '*sob* I waited in line for a class. It was the wrong line.', 'My scooter left me! It just KEPT GOING!', '*sniff* I dropped my burrito. It was six dollars. It was my FRIEND.', 'I’m not crying. It’s 110 degrees. My eyes are sweating.'],
    greet: ['*sniff* Do you have a tissue? Or a time machine?', 'DON’T PERCEIVE ME!', 'Are you the TA? I have a PRESENTATION about my FEELINGS!'],
    emote: ['*sniff* That helped. A little. WAAAH!', 'You’re so nice! I’m so FAILING!'],
    jump: ['You’re so high up! Like my rent! WAAAH!'],
  },
  locked: {
    shoved: ['You’ve moved me from chapter four to chapter ouch.', 'I dropped my place. AND my face.', 'Newton. Third law. I’ll be back.'],
    witness: ['Horizontal displacement: two meters. Fascinating.', 'Quietly, please. Some of us are studying near the violence.'],
    idle: ['Locked in. Do not perceive me.', 'Can’t talk. Flash cards.', 'Mitochondria. Powerhouse. Mitochondria. Powerhouse.', 'I read while I walk. I’ve hit nine trees.'],
    greet: ['Shh. I’m carrying the one.', 'Are you on the exam? Then no.'],
    emote: ['Not on the syllabus. Ignoring it.', 'Citation needed.'],
    jump: ['Nine point eight meters per second squared.'],
  },
}
export const dodged = ['HEY! SIDEWALK!', 'I’M WALKING HERE!', 'MY COLD BREW!', 'I JUST GOT THESE SHOES!', 'THIS IS WHY WE CAN’T HAVE SCOOTERS!', 'AAAAAH! ...Forks up?']

// Short, original voice lines. Each exchange alternates between two speakers.
export const studentVoiceSlot = (actor) => actor.id.charCodeAt(actor.id.length - 1) & 1
export const studentDialogue = {
  walk: [
    ['It’s still hot in the shade.', 'Yeah, but my water bottle can touch my leg here.'],
    ['Same spot after class?', 'If I can get out before he starts on the extra slides.'],
    ['Did you print the reading?', 'All forty pages. It was the wrong reading.'],
  ],
  study: [
    ['Did she say midnight tonight or tomorrow night?', 'Tonight. I asked twice because I hated the answer.'],
    ['Wait, let me see how you got that.', 'Sure. Just ignore everything I crossed out.'],
    ['Are we whispering too loud?', 'I think that guy’s been glaring at us since page three.'],
  ],
  food: [
    ['I saved you a seat. Is that my coffee?', 'It was until you took that long to find me.'],
    ['You want to split fries?', 'Yeah. I’m gonna need you to be generous about what split means.'],
    ['Did you put your name on the order?', 'I panicked and said my roommate’s. We might be here a while.'],
  ],
  night: [
    ['Are we waiting for anybody else?', 'They said five minutes. So we should go in.'],
    ['You good to get home?', 'Yeah, my roommate’s meeting me outside. Thanks.'],
    ['It cooled off a little, finally.', 'My favorite ten minutes of the day.'],
  ],
  wave: ['Oh, hey!', 'Hey, how’s it going?'],
  dance: ['Okay, I see you.', 'You’ve got way more energy than me.'],
  sprint: ['Class starts in two minutes, huh?', 'Hey, on your left.'],
  scooter: ['Whoa, watch it!', 'Easy. Some of us are walking.'],
  bump: ['Oof. You good?', 'Ow. A little room, please.'],
}

// Exchanges with no recording: bubbles only.
export const moreDialogue = {
  walk: [
    ['Where did you even park?', 'Technically, another city.'],
    ['Are you going to the review session?', 'I’m going to the part with snacks.'],
    ['I thought you dropped that class.', 'I tried. The form is a class.'],
    ['How was the exam?', 'We have agreed not to talk about it.'],
    ['Is this the way to Wexler?', 'It’s a way. We’ll see about the Wexler.'],
    ['You walk so fast.', 'I’m not fast. I’m late.'],
  ],
  study: [
    ['How many pages do you have?', 'A title. A very confident title.'],
    ['Did you start the project?', 'I made the folder. Big day.'],
    ['Can I borrow your charger?', 'Only if I can borrow your notes. Forever.'],
    ['What chapter are we on?', 'Emotionally, the appendix.'],
    ['Wanna take a break?', 'We just sat down. Yes.'],
  ],
  food: [
    ['Is this line even moving?', 'A guy up there has been deciding since Monday.'],
    ['You got meal swipes left?', 'I have one, and I’m saving it for an emergency.'],
    ['What are you getting?', 'Whatever costs less than my dignity.'],
    ['That’s your third coffee.', 'That’s your third comment.'],
    ['Want the rest of this?', 'You took one bite.'],
  ],
  night: [
    ['Did you finish the thing?', 'It’s due at midnight. There’s loads of time.'],
    ['Mill or home?', 'Home. Through Mill. Slowly.'],
    ['I’m not staying out late.', 'You said that at the last late.'],
    ['Do you hear bagpipes?', 'Every night. Nobody knows.'],
    ['Why is it still this warm?', 'The sidewalk is returning the day.'],
  ],
}
export const chats = Object.fromEntries(Object.entries(moreDialogue).map(([topic, list]) => [topic, [...studentDialogue[topic], ...list]]))

// What a student says after the recorded line has already been heard.
export const studentMore = {
  wave: ['Hi! Do I owe you money?', 'Hey, you! Person!', 'Oh! I was just leaving. Hi.', 'Wave received.'],
  dance: ['Is this for a grade?', 'Teach me that after finals.', 'Careful, someone’s filming.', 'Bold choice for a sidewalk.'],
  sprint: ['What are we running from?', 'It’s too hot for that.', 'The class isn’t going anywhere.', 'Somebody got a parking ticket.'],
  scooter: ['Sidewalk! Heard of it?', 'My life flashed. It was mostly homework.', 'You signal like a pigeon.', 'Brakes! They’re included!'],
  bump: ['That was my good shoulder.', 'Sorry. No, wait. You.', 'We’re friends now, legally.', 'Watch the coffee.'],
}
// A noise, not a line, for a shove when there is nothing new to say.
export const grunts = ['Oof!', 'Ow.', 'HEY.', '...wow.', 'Hnngh!']
// A named character who has run out of material.
export const spent = ['...', '*shrugs*', '*checks phone*']

// Said while doing something, to nobody in particular.
export const lifeLines = {
  cady: ['I said meet me on Cady. They sent a picture of a car.', 'The group chat says everyone is here. I am the group.', 'If I keep looking at my phone the clipboard people leave me alone.'],
  bridge: ['I took the scenic route. My professor took attendance.', 'One more lap and I can make this my entire personality.', 'Hang on. My watch thinks we’re swimming.'],
  summit: ['I said sunrise hike. I did not say every sunrise.', 'The view is free. My calves paid full price.', 'Okay. Now for the part where we pretend it was easy.'],
  rail: ['That’s mine. Please let that be mine.', 'Why am I waving? It has a designated stop.', 'My ride is here. All three cars of it.'],
  study: ['One more page. Then a break. Then another break.', 'Why is the reading longer than the class?', 'I highlighted the whole page. Now it’s just a yellow page.', 'Okay. Focus. What was I focusing on?', 'My tabs have tabs.'],
  served: ['That’s my number! I think. It’s somebody’s number.', 'Extra sauce. I’ve had a week.', 'Do you take meal swipes? Do you take feelings?', 'I waited all that for one napkin.', 'Yes, I’d like the thing everyone else is getting.'],
  missed: ['I’ll get the next one.', 'That one looked full. Of people. Rude.', 'I blinked and the train left.', 'It didn’t even slow down for me.'],
  gaveUp: ['I’ll walk. It’s only forty minutes.', 'The app said two minutes. For twenty minutes.', 'Fine. Legs it is.', 'I live at this stop now. No, never mind.'],
  flying: ['Is that a person? IN THE SKY?', 'Somebody’s skipping the stairs.', 'That cannot be street legal. Or air legal.', 'Look up! Never mind. Don’t.', 'I pay tuition and they get to FLY?'],
  revving: ['We heard it. We all heard it.', 'It’s a campus, not a qualifying lap.', 'Somebody’s parents bought the loud one.', 'There goes my train of thought.'],
  down: ['You good?', 'That looked expensive.', 'I’d give that a seven.', 'Walk it off. I’m not a doctor.', 'Do you want help, or privacy?'],
  shush: ['Some of us are studying over here.', 'Can you be loud a little further away?', 'I can hear your whole group chat.', 'Shh. I’m on the good paragraph.'],
}

// Small surprises. Each happens to one player at most once every ten minutes.
export const gags = {
  // Shove the same person again and again and see.
  shove: {
    again: ['AGAIN? I JUST got vertical!', 'What did I do in a past semester?', 'Okay, this is a pattern now.', 'I’m starting to know this sidewalk personally.', 'You need a hobby! A DIFFERENT hobby!'],
    payback: ['HOW’S THE FLOOR? HOW IS IT?', 'That’s called PEER REVIEW!', 'And THAT’S the curve!', 'Now we’re both late! HA!', 'I practiced that on a vending machine!'],
  },
  // {place} becomes the nearest building. None of it is true.
  tour: {
    facts: ['This is {place}. It’s load-bearing. Don’t ask what.', '{place}, everyone! Built in a weekend! You can tell!', 'And here’s {place}! Or the back of something else!', 'On my left, {place}. On your left. Everyone’s left.', 'Rub {place} for good luck. Not there. NOT THERE.', '{place} is haunted by a guy who’s still on hold.', 'This is where I got lost the FIRST time.'],
    pairs: [
      ['Is it always this hot?', 'No! Sometimes it’s night!'],
      ['Where are the bathrooms?', 'That’s more of a spring semester thing.'],
      ['What’s the acceptance rate?', 'Of what? This situation? Low.'],
      ['Can I see a dorm?', 'You can see THROUGH a dorm. Same wall.'],
      ['Is the food good?', 'It’s food! We’ve confirmed that much!'],
      ['How long is this tour?', 'What year is it?'],
      ['My son plays the triangle. Is there a team?', 'There’s a waitlist. It’s also a triangle.'],
      ['Have we passed this building before?', 'It passed US.'],
      ['Are you certified for this?', 'I have a lanyard and a dream.'],
      ['Which way is the parking lot?', 'We don’t say those words here.'],
    ],
    ask: ['Excuse me, local! Is this the airport?', 'You there! Which way is the end of the tour?', 'Hi! Is our guide okay? Be honest. Wave if not.', 'Quick question! Are we allowed to leave?'],
    answered: ['Helpful! I understood none of it!', 'They waved! We’re saved! Which way is that?', 'Write that down, honey! WRITE THAT DOWN!'],
    ignored: ['Not a talker. Okay. Put that in the notes.', 'They’re shy. It’s the heat.', 'Wow. The brochure said “friendly.”'],
    onward: ['Moving on! Watch your step! I can’t!', 'This way! Or the other way! Feet first!', 'Onward! Backwards! Follow the flag!'],
    scatter: ['RUN! IT’S THE HANDS-ON PORTION!', 'EVERY PARENT FOR THEMSELVES!', 'SAVE THE BROCHURES!', 'IS THIS THE FIRE DRILL?', 'LEAVE GRANDPA! HE’S FASTER THAN US!', 'I WANT TO GO TO COMMUNITY COLLEGE!'],
    panic: ['NO! STAY WITH THE FLAG! I’M THE FLAG!', 'BUDDY SYSTEM! WHERE IS EVERYONE’S BUDDY?', 'COME BACK! I GET PAID PER PERSON!', 'This is fine! The tour is now SELF-GUIDED!'],
    lost: ['Hello? I live here now, I think.', 'Marco? ...MARCO?', 'I’ll just ask this tree.', 'I’m applying as a transfer.'],
    adopt: ['You look like you know things. We follow you now.', 'New guide! This one walks FORWARDS!', 'Where are we going? I don’t care. Lead.'],
    count: ['Three... five... that one’s a trash can... six.', 'One, two, some.', 'Is that my group or just people standing sadly?'],
    regrouped: ['Twelve! We started with seven! GREAT TOUR!', 'All here! Mostly! Nobody count again!', 'Perfect. That’s nearly the same people.', 'Who are YOU? You know what, you’re in.'],
  },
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
