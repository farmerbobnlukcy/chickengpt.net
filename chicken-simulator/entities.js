// Chicken Simulator entity tables. Tune the game here, in one place.
//   ENTITIES   = what each thing is: name, type, look, behavior, and its model/stats.
//   QUANTITIES = how many of each: max on screen, starting count, spawn chance, respawn delay.
// game.js reads both tables; nothing about counts or rarity is hard-coded there.
// Every spoken line (chicken, humans, Lucky, TheHannah...) lives in dialogue.js, not here.
import { makeChicken, makeDog, makeCat, makeHuman, makeCar, makeTrashCan, makeHannah, makeSaucer, makeCorn, makeTrack, makeTrainCar, makeLoot, makePoop, makeSteve, makeHolder } from './models.js';

const choose = a => a[Math.floor(Math.random() * a.length)];

// ---------- 1. entity registry ----------
export const ENTITIES = {
  player: {
    name: 'The Chicken', type: 'player',
    look: 'White low-poly chicken with glowing red laser eyes; becomes a green T-Rex when the meter is full',
    behavior: 'You. Walks, sprints, jumps and flaps, fires laser eyes, trains and rides dogs, turns into a T-Rex.',
    make: () => makeChicken(0xffffff), r: 0.45,
    laserHeat: 3,     // seconds of steady fire before the laser eyes overheat
    laserCool: 2,     // seconds an overheated laser needs before it fires again (heat drains at 1.5x while you rest)
  },
  trash: {
    name: 'Trash Can', type: 'prop',
    look: 'Grey ribbed metal can with a lid',
    behavior: 'Sits still. Lasered: the lid flies off in a burst of garbage.',
    make: makeTrashCan, r: 0.45, hp: 0.35, pts: 50,
  },
  chicken: {
    name: 'Rival Chicken', type: 'npc',
    look: 'Brown or cream chicken',
    behavior: 'Wanders and clucks; flees when you get close. Lasered: poofs into feathers.',
    make: () => makeChicken(Math.random() < 0.5 ? 0xb5651d : 0xf3e5c0), r: 0.45, hp: 0.3, pts: 75, speed: 1.6,
  },
  cat: {
    name: 'Town Cat', type: 'npc',
    look: 'Orange, grey, brown-tabby or white cat (never black: black cats are Asriel only)',
    behavior: 'Wanders; flees the chicken. Lasered or caught by a dog of war: launched into the sky.',
    make: () => makeCat(choose([0xe08a2e, 0x777777, 0x8a6a4a, 0xf5f5f5])), r: 0.4, hp: 0.3, pts: 100, speed: 2.5,
  },
  blackcat: {
    name: 'Asriel (black cat)', type: 'npc',
    look: 'Black cat with glowing yellow eyes and a purple collar',
    behavior: 'Shows up every 2 minutes. Stalks the chicken, taunts it, and swats it away with a hiss, so you WANT to laser him. Cannot be hurt. Lasering him summons TheHannah: game over.',
    make: () => makeCat(0x141414, { eyes: 0xffd84a, collar: 0x8e44ad }), r: 0.4, hp: Infinity, pts: 0, speed: 1.6,
    stalkRange: 35, stalkSpeed: 4.2,   // follows the chicken from this far; a sprinting chicken (8) can still lose him
    swatRange: 1.3, swatCooldown: 3.5, swatPush: 9, tauntEvery: [3.5, 6.5],
  },
  dog: {
    name: 'Dog', type: 'npc',
    look: 'Brown, tan, dark or white dog; a red collar once trained',
    behavior: 'Wanders, watches you. Hold E/DOG to train into a dog of war that hunts cats and humans; ride it.',
    make: () => makeDog(choose([0x9b6a3c, 0xd9b26f, 0x3b2a1a, 0xe8e0d0])), r: 0.5, hp: Infinity, pts: 0, speed: 2.4,
  },
  human: {
    name: 'Human NPC', type: 'npc',
    look: 'Blocky cartoon townsperson: random shirt, skin, hair and pants',
    behavior: 'Strolls and chats; panics and runs from the chicken. Huddlers cower in the corner nook. Lasered: roasted, and drops shiny loot. Steps in chicken poop.',
    make: () => makeHuman(), r: 0.4, hp: 0.45, pts: 150, speed: 1.4,
  },
  pitchfork: {
    name: 'Pitchfork Farmer', type: 'npc', base: 'human', // counts as a human everywhere (Lucky, corn, loot, scorecard)
    look: 'Townsperson in a straw hat, overalls and flannel, waving a pitchfork',
    behavior: 'Spots the chicken and charges, pitchfork first. A poke bounces you back (cartoon, no damage) and drains a little T-Rex charge. Flees from the T-Rex. Lasered: roasted, drops loot.',
    make: () => makeHuman({ pitchfork: true }), r: 0.4, hp: 0.55, pts: 200, speed: 1.4,
    chaseSpeed: 3.7, sight: 24, pokeRange: 1.35, pokeCooldown: 1.6, knockback: 9, chargeDrain: 80,
  },
  loot: {
    name: 'Shiny Loot', type: 'pickup',
    look: 'Small spinning, glinting trinket (see kinds)',
    behavior: 'Dropped by roasted / popcorned / squashed humans. Walk over it to grab it ("Ooh, shiny!"); counts on the scorecard.',
    make: makeLoot, pickRadius: 1.3,
    // weight = how often this kind drops relative to the others
    kinds: [
      { id: 'coin',   name: 'Shiny Coin',       pts: 50,  weight: 5 },
      { id: 'watch',  name: 'Pocket Watch',     pts: 120, weight: 3 },
      { id: 'keys',   name: "Somebody's Keys",  pts: 60,  weight: 3 },
      { id: 'cap',    name: 'Bottle Cap',       pts: 25,  weight: 3 },
      { id: 'duck',   name: 'Rubber Ducky',     pts: 40,  weight: 2 },
      { id: 'spork',  name: 'Golden Spork',     pts: 90,  weight: 2 },
      { id: 'ring',   name: 'Diamond Ring',     pts: 200, weight: 1 },
      { id: 'trophy', name: 'Tiny Trophy',      pts: 150, weight: 1 },
    ],
  },
  poop: {
    name: 'Chicken Poop', type: 'prop',
    look: 'Brown cartoon swirl on the ground',
    behavior: 'You drop it now and then while walking (P on desktop drops one on purpose). A human who steps in it slips, says "Ew!", and the chicken cusses them out.',
    make: makePoop, r: 0.65, pts: 25,
  },
  steve: {
    name: 'Blocky Steve', type: 'steve',
    look: 'Cube-headed block man: brown hair, teal shirt, blue pants, a simple pixel face',
    behavior: 'Shows up far away and wanders toward the chicken. Gets too close: the lava chicken sound plays, the chicken stops, turns, and lasers him into a poof, then says D.chicken.steveBust. As the T-Rex: lasers him cooked, walks up and eats him, says D.chicken.steveEat. All in sceneTime.',
    make: makeSteve, r: 0.4, hp: Infinity, pts: 0, speed: 2.2,
    triggerRange: 4.5,   // how close he gets before the chicken deals with him
    sceneTime: 4,        // the whole scene: input is locked for exactly this long, then control comes back
    soundClip: 4,        // seconds of sounds/lava_chicken.* to play (the first 4 s), fading out at the end
    chicken: { turnTime: 0.6, laserTime: 1.3 },                             // then poof + D.chicken.steveBust, rest of the 4 s
    rex: { turnTime: 0.5, laserTime: 1.0, walkTime: 0.9, eatTime: 0.6, reach: 2.4, camSide: 1.25 }, // cooked, walk up, eat + D.chicken.steveEat
  },
  holder: {
    name: 'Guy Holding a Chicken', type: 'holder',
    look: 'A townie standing still, holding a white chicken out in front of him at waist level',
    behavior: 'Shows up once per game. The moment you look at him (camera on him, nothing in the way), input locks: the chicken turns, says D.chicken.holderZap, lasers him and he goes up in smoke (no ash). The chicken he held drops free and wanders off, unharmed.',
    make: makeHolder, r: 0.45, hp: Infinity, pts: 0,
    lookRange: 26,       // how far away he can be when you look at him
    lookCone: 0.2,       // radians either side of the camera's center that count as looking at him
    sceneTime: 3.2,      // input is locked for this long
    turnTime: 0.5, laserTime: 0.9, // then he goes up in smoke and the chicken is free
    freedLife: 8,        // seconds the freed chicken wanders before it's gone
  },
  car: {
    name: 'Car', type: 'vehicle',
    look: 'Boxy cartoon car in one of six colors',
    behavior: 'Drives a road loop, honks and bumps you, knocks humans down. Lasered: disabled and smoking.',
    make: makeCar, r: 1.6, hp: 1.6, pts: 300, speed: 11,
  },
  track: {
    name: 'Train Track', type: 'prop',
    look: 'Two steel rails on brown wooden ties over a gravel bed, crossing the whole map north of town',
    behavior: 'Step on it and the chicken takes a stand: he stops, faces the train, sings, then laser eyes and wing rockets wreck it.',
    make: makeTrack, z: 69, length: 230, halfWidth: 1.5,
  },
  train: {
    name: 'Train', type: 'vehicle',
    look: 'Black steam engine with a red cab, brass band and cow catcher, then boxcars and a red caboose',
    behavior: 'Rolls along the track every so often, horn blaring. Knocks humans and critters off the rails. Hits the chicken standing on the track: the TRAIN derails and crashes. The chicken is fine.',
    make: makeTrainCar, cars: ['engine', 'box', 'box', 'caboose'], carColors: [0x8e2b1e, 0x2e5e8e, 0x3f7a3a], carGap: 5.2,
    speed: 18, pts: 500,
  },
  lucky: {
    name: 'Lucky and his saucer', type: 'ally',
    look: 'Silver flying saucer with blinking rim lights, a glass bubble, and Lucky: a little green alien with antennae',
    behavior: 'CALL LUCKY (L): flies to the nearest human, hovers, beams them up ("Beam me up!"), then zooms off.',
    make: makeSaucer, speed: 30, hover: 8.5, beamTime: 2.6, range: 90, pts: 200,
  },
  hannah: {
    name: 'ᛑᛗᛛ•𝓣𝓱𝓮 𝓗𝓪𝓷𝓷𝓪𝓱•|-/', type: 'boss', // shown on her name tag exactly like this (the owner's spelling)
    look: 'Cartoon girl with long dark hair and a dark purple-black outfit, same blocky style as the town',
    behavior: 'Appears only when Asriel is lasered. Walks up, tells you off, GAME OVER, grabs the chicken and leaves with Asriel. Her lines are in dialogue.js (hannah).',
    make: makeHannah, speed: 4.2, leaveSpeed: 2.6, scale: 1.12, confrontTime: 2.8, grabTime: 4.2, leaveTime: 10,
  },
  cornStrike: {
    name: 'Corn Cannon Airstrike', type: 'strike',
    look: 'Red target rings, then corn cobs raining from the sky into popcorn blasts',
    behavior: 'CORN CANNON (C): bombards the biggest human groups, including the corner huddle. Humans in the blast pop into popcorn; nearby ones get knocked over.',
    make: makeCorn, blastRadius: 5.5, knockRadius: 8.5, pts: 150,
  },
};

// ---------- 2. quantities / spawn control ----------
// max          most alive at once
// start        how many spawn when a round starts
// spawnChance  chance per spawn roll (1 = always). With start 0 and spawnChance < 1, the
//              round start makes one roll too, so the entity shows up only in some rounds.
// respawnDelay seconds between spawn rolls (null = never respawns on its own; 0 = on demand)
// nearSpawn / strollers / huddle are extra placed copies on top of start; respawns never go past max.
export const QUANTITIES = {
  player:     { max: 1,  start: 1,  spawnChance: 1,    respawnDelay: null },
  trash:      { max: 18, start: 18, spawnChance: 1,    respawnDelay: 2.5, nearSpawn: 2 },
  chicken:    { max: 4,  start: 3,  spawnChance: 1,    respawnDelay: 6, nearSpawn: 1 },   // was 10 (3 random + 1 by your spawn)
  cat:        { max: 3,  start: 3,  spawnChance: 1,    respawnDelay: 6 },                 // was 6
  blackcat:   { max: 1,  start: 0,  spawnChance: 1,    respawnDelay: 120, firstDelay: 120, spawnRange: [12, 30] }, // one every 2 minutes (never two at once)
  dog:        { max: 2,  start: 1,  spawnChance: 1,    respawnDelay: 8, nearSpawn: 1 },   // was 5 (1 random + 1 by your spawn)
  human:      { max: 26, start: 19, spawnChance: 1,    respawnDelay: 2,                    // was 16; 19 random + 3 strollers + 4 huddlers = 26
                strollers: 3,            // walk near your spawn point at round start
                huddle: 4,               // cower in the corner nook
                huddleRespawnDelay: 30,  // seconds before a wiped-out huddle comes back
                refill: 4, refillDelay: 3 }, // when Lucky finds nobody: this many come back after this long
  pitchfork:  { max: 5,  start: 3,  spawnChance: 1,    respawnDelay: 12, spawnRange: [28, 50] }, // angry farmers
  steve:      { max: 1,  start: 0,  spawnChance: 1,    respawnDelay: 45, firstDelay: 15, spawnRange: [38, 55] }, // one at a time; first ~15 s in, then a roll every 45 s
  holder:     { max: 1,  start: 0,  spawnChance: 1,    respawnDelay: null, firstDelay: 20, spawnRange: [16, 26] }, // once per game, never respawns (its own timer in game.js)
  car:        { max: 6,  start: 6,  spawnChance: 1,    respawnDelay: 2.5 },
  loot:       { max: 30, start: 0,  spawnChance: 1,    respawnDelay: null, life: 45, bonusChance: 0.25 }, // spawnChance = drop chance per defeated human; bonusChance = a 2nd item
  poop:       { max: 14, start: 0,  spawnChance: 1,    respawnDelay: null, every: [6, 11], life: 90, stepCooldown: 3 }, // auto-drop every 6-11 s of walking
  track:      { max: 1,  start: 1,  spawnChance: 1,    respawnDelay: null },
  train:      { max: 1,  start: 0,  spawnChance: 1,    respawnDelay: 30, firstDelay: 12, wreckLinger: 15 }, // a train every 30 s (first at 12 s); wreck stays 15 s
  lucky:      { max: 1,  start: 0,  spawnChance: 1,    respawnDelay: 0 },    // on demand, one saucer at a time
  hannah:     { max: 1,  start: 0,  spawnChance: 1,    respawnDelay: null }, // only when Asriel is lasered
  cornStrike: { max: 1,  start: 0,  spawnChance: 1,    respawnDelay: 0, maxTargets: 4, cobsPerTarget: 6 },
};

// The types that live in the world and use the generic spawn / respawn loop.
export const SPAWNABLE = ['trash', 'chicken', 'cat', 'blackcat', 'dog', 'human', 'pitchfork', 'steve', 'car'];
