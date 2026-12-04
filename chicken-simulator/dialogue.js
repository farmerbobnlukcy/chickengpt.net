// ============================================================================
//  CHICKEN SIMULATOR DIALOGUE: every line anyone says in the game lives here.
// ============================================================================
//  Edit the text freely. Rules of the file:
//    * Each entity has a block (chicken, human, pitchfork, hannah, ...).
//    * Inside a block, each key is a moment ("idle", "poopStep", "loot", ...).
//    * A list [ ... ] means "pick one at random". A plain "string" is said as-is.
//    * Add or remove lines in any list; keep at least one line in each list.
//    * Keep the quotes and commas. Use \" or ' inside a line if you need quotes.
//  game.js only reads this file; it never hard-codes a line of dialogue.
//  Rename or add a *key* only if you also change game.js; adding *lines* is always safe.
// ============================================================================

export const DIALOGUE = {
  // ---- You, the chicken ----
  chicken: {
    // random chatter every so often while you play
    idle: [
      'Can I drive for a little while?',
      'I have eggs in three states. Long story.',
      'Is it Taco Tuesday? Asking for a friend.',
      'I identify as a hawk.',
      "Don't tell the Colonel I was here.",
      "I've seen things, man. Coop things.",
      'Who put me in charge? Oh right. Me.',
      'Bawk. That means "hello" and "run."',
      'One day I will cross that road. Today is not that day.',
      'My therapist says I should laser less.',
    ],
    // a car drives close by
    // jokes he tells now and then: the setup, then one punchline
    jokeSetup: 'Why did the chicken cross the road?',
    jokes: [
      'Total world domination.',
      'To get into the Vatican.',
      'Street corn.',
      'Kettle cooked popcorn.',
      'Because he was being driven by an idiot.',
      "Wouldn't you like to know.",
      'Strippin\' chickens.',
      'To hear the Chicken Hauler Blues by SandwichLotion.',
      "To go hang out with the Stoned Flies at Cousin Joe Twoshacks' house.",
    ],
    // a marching cadence he calls out sometimes while sprinting, one line at a time
    cadence: [
      'Foghorn Leghorn is a friend of mine!',
      "We like drinking Farmer Bob's moonshine!",
      'Pretty little chicken going cluck cluck cluck!',
      "When we're done running we're gonna BIGAWWWWK!",
    ],
    nearCar: ['Can I drive for a little while?', 'Scoot over, I know a shortcut!', 'Nice ride. Shame if a chicken happened to it.'],
    // a human steps in your poop (cartoon cussing, no real swears beyond "damn/hell")
    poopStep: [
      'Man, come on!',
      'Aw, hell no, that was FRESH!',
      'Watch where you step, ya doofus!',
      "That's MY poop, buddy!",
      'Dang it, I just made that!',
      '#$@%! Get your own!',
      'Do you mind?! I worked hard on that!',
      'Oh, real classy, pal.',
    ],
    // you walk over shiny loot
    loot: ['Ooh, shiny!', 'Shiny! Shiny! SHINY!', 'Mine now!', 'Ooh, sparkly!', 'Into the nest it goes!', "Finders keepers, I'm the finder!"],
    // a pitchfork farmer pokes you
    pitchforkHit: ['OW! My tail feathers!', 'Hey! Watch the pointy end, pal!', 'Not the fork! Anything but the fork!', 'Damn it, that tickles AND hurts!'],
    // you roast a human with the laser
    roast: ['Extra crispy.', 'Well done. Literally.', 'Medium rare? Never heard of it.'],
    // you hop on a dog of war
    ride: ['Giddy up, Fido!', 'To war, good boy!'],
    // you turn into the T-Rex
    rex: ["I've been working out.", 'Feeling a little... prehistoric.'],
    // you stood on the tracks and the train lost
    derail: ['Bawk. Not today.', 'Should have used the horn more.', 'I was here first.'],
    // the train standoff: the words in his callout box while he waits on the tracks (shown in order, then repeat)
    standoff: ['I play chicken with the train!', 'Chicken with the train, train!', 'Chicken with the train, train!'],
    // the moment the lasers and rockets go
    standoffFire: ['Choo-choo THIS.', 'Last stop.', 'End of the line.'],
    // right after he lasers Blocky Steve into a poof
    steveBust: "That's enough of that crap. Speaking of which, how many megatons of TNT is required to cause Yellowstone to erupt?",
    // the T-Rex version: he lasers Steve cooked, then eats him
    steveEat: "Tasty Steve, Really Tasty",
    holderZap: "Die, you dirty chicken fucker!", // the guy holding a chicken: said the moment you look at him
    // he lasers or stomps a Holstein cow: BOTH lines, in this order
    cowZap: ['Yeah, take that Chick Fil A!', "Here's for telling the world to eat more chicken!"],
    // hit by Farmer Bob's thrown pitchfork
    forkHit: ['OW! That was my good wing!', 'Bob, you absolute lunatic!', 'Did he just THROW a pitchfork?!', 'Feathers! My feathers!'],
    // frozen by Lucky's stop-motion ray
    frozen: ['Can\'t... move...', 'Why do I feel like claymation?', 'LUCKY!'],
    // shot Lucky's saucer down
    luckyDown: ['Sorry, little guy. Chicken business.', 'Should have stayed in Roswell.'],
    // he wrecks a building
    wrecked: ['Urban renewal!', 'Zoning permit: DENIED.', 'Oops. Was that load-bearing?'],
    // Steve shows up and the song starts
    steveSong: ['Oh no. Not THIS song.', 'Steve. Buddy. Turn it OFF.'],
    // swatted by Asriel the black cat
    swatted: ['HEY!', 'Okay, that cat is asking for it.', 'Did that cat just slap me?', 'I am going to laser that cat.'],
  },

  // ---- Regular townsfolk ----
  human: {
    idle: ['Is that a chicken?!', 'Not again!', 'RUN!', 'Its eyes are glowing!', 'Somebody call Farmer Bob!', 'Why is it looking at me?', 'I just wanted a sandwich!'],
    // cowering in the brick corner nook
    huddle: ['Shh! Stay in the corner!', "It can't see us here...", 'Is it gone?', 'Nobody. Move.', 'Why did we pick a corner?!'],
    // roasted by the laser
    roasted: ['Aw, nuts.', 'I regret nothing!', 'Tell my mom I was cool.'],
    // popped by the corn cannon
    popcorn: ['Aw, shucks!', 'Corn?!', 'I feel so buttery.'],
    // stepped in chicken poop
    poopStep: ['Ew! Ew! EW!', 'Not my good shoes!', 'Why is it WARM?!', 'Oh, come ON!'],
    // being tractor-beamed by Lucky
    abducted: 'Beam me up!',
    // pecked by the chicken army
    pecked: ['Ow! Little ones!', 'There are MORE of them!', 'Get it off me!'],
  },

  // ---- Humans who grabbed a pitchfork ----
  pitchfork: {
    chase: ['Get that chicken!', "Fork 'em!", 'You picked the wrong farm!', "Nobody lasers MY town!", 'Pitchforks UP!'],
    poke: ['Gotcha!', 'Take that, ya bird!', 'Poke!'],
    flee: ['T-REX! Never mind!', 'Nope! Nope! Nope!'],
  },

  // ---- Other critters ----
  rivalChicken: { idle: ['Bawk?', 'Bawk bawk.', 'Who are YOU?'] },
  cat: { flee: ['Hiss!', 'MREOW!'], launched: 'MEOW!!' },
  dog: { trained: 'HYPNOTIZED! DOG OF WAR!', attack: "SIC 'EM!", yelp: 'YELP!' },

  // ---- Farmer Bob (armed, throws pitchforks) ----
  bob: {
    chase: ['Git off my land, ya feathered menace!', 'I got a fork with your name on it!', 'This hat keeps the aliens OUT of my head!', 'Hold still, bird!'],
    toss: ['Catch!', 'Incoming!', 'Hyah!'],
    frozen: ['Haha! Lucky froze ya!', 'Now hold STILL, bird!'],
    hit: ['Bullseye!', 'Ha! Got ya!'],
    down: ['Aw, consarn it!', 'My hat!', "I'll be back, bird!"],
  },

  // ---- The chicken army (small AI chickens) ----
  minion: { attack: ["CHICKEN'S REVENGE!", 'Bawk! Carnage!', 'For the coop!', 'Peck peck PECK!'] },

  // ---- Blocky Steve ----
  steve: {
    // the rotisserie chicken that comes out of his furnace when the song ends first
    lavaOver: "Well, you've been converted to lava chicken. Game over.",
  },
  blackcat: { idle: ['mrrp.', '...', 'purrrr.'], lasered: 'Mrrrow?!',
    // he stalks the chicken and tries to get himself lasered
    taunt: ['Nice feathers. Did they come with the bucket?', 'Go on. Zap me. I dare you.', 'You look like a nugget with ambition.',
      'Mrrp. Coward.', 'Bet you can\'t hit me.', 'Those laser eyes for decoration?', 'I knock things off tables. You\'re next.', 'Lay an egg about it.'],
    swat: ['HISS!', 'SWAT!', 'THWAP!'],
  },

  // ---- Lucky, the little green alien ----
  lucky: {
    // the choice the chicken gets near a human; YES calls Lucky to pull that human out
    mercyAsk: 'Do you feel sorry for this human?',
    mercyYes: ['Lucky: On my way!', 'Lucky: Hang on, buddy!'],
    rescue: ['Lucky: Out of the way, chicken! Civilian coming through!', 'Lucky: Nobody gets roasted on my watch!'],
    ray: ['Lucky: Stop-motion ray! Freeze!', 'Lucky: Hold still a sec!', 'Lucky: Zzzap! You\'re a claymation now.'],
    shotDown: ["Lucky: Mayday! I'm unarmed!", 'Lucky: You shot a RESCUE SHIP?!'],
    noHumans: "Lucky: Nobody left to beam up! Hang on, I'll go find more...",
    ranOff: 'Lucky: Huh. They all ran off!',
    thanks: ['Lucky: Got one out!', 'Lucky: You\'re safe now, buddy.', 'Lucky: Ooh, this one has a sandwich!'],
  },

  // ---- Corn Cannon Airstrike blast words ----
  cornStrike: { pops: ['POP!', 'KA-CORN!', 'POPPED!', 'KERNEL PANIC!'] },

  // ---- The train ----
  train: { warning: 'TRAIN COMING!' },

  // ---- TheHannah (only shows up if you laser Asriel, the black cat) ----
  hannah: {
    spotted: 'AZRIEL?!',                                           // she sees what you did
    arrive: 'Oh, you done messing with the wrong cat, pal.',      // she walks up to you, then GAME OVER
    gameOver: "Damn chickens. Where the hell's Sandwich? I can't believe he put me in this damn thing too. Come on, Azriel, we gotta go.", // said while she grabs you and leaves
    // extra quips while she walks off (never replaces the two lines above)
    quips: [
      "I can't believe I have to do this on my day off.",
      "Don't get him started about the chicken conspiracy.",
      "I can't believe he gave a chicken laser eyes.",
      "Azriel, don't look at it. It's not worth it.",
      'And SOMEBODY is cleaning up this poop.',
    ],
  },
};

// Pick a line: lists give a random entry, strings come back as-is.
export function line(v) { return Array.isArray(v) ? v[Math.floor(Math.random() * v.length)] : v; }
