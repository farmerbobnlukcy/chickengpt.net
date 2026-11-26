// Chicken Simulator entity tables. Tune the game here, in one place.
//   ENTITIES   = what each thing is: name, type, look, behavior, and its model/stats.
//   QUANTITIES = how many of each: max on screen, starting count, spawn chance, respawn delay.
// game.js reads both tables; nothing about counts or rarity is hard-coded there.
import { makeChicken, makeDog, makeCat, makeHuman, makeCar, makeTrashCan, makeHannah, makeSaucer, makeCorn, makeTrack, makeTrainCar } from './models.js';

const choose = a => a[Math.floor(Math.random() * a.length)];

// ---------- 1. entity registry ----------
export const ENTITIES = {
  player: {
    name: 'The Chicken', type: 'player',
    look: 'White low-poly chicken with glowing red laser eyes; becomes a green T-Rex when the meter is full',
    behavior: 'You. Walks, sprints, jumps and flaps, fires laser eyes, trains and rides dogs, turns into a T-Rex.',
    make: () => makeChicken(0xffffff), r: 0.45,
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
    look: 'Orange, grey, brown-tabby or white cat (never black: black cats are Azriel only)',
    behavior: 'Wanders; flees the chicken. Lasered or caught by a dog of war: launched into the sky.',
    make: () => makeCat(choose([0xe08a2e, 0x777777, 0x8a6a4a, 0xf5f5f5])), r: 0.4, hp: 0.3, pts: 100, speed: 2.5,
  },
  blackcat: {
    name: 'Azriel (black cat)', type: 'npc',
    look: 'Black cat with glowing yellow eyes and a purple collar',
    behavior: 'Rare. Strolls calmly and cannot be hurt. Lasering him summons TheHannah: game over.',
    make: () => makeCat(0x141414, { eyes: 0xffd84a, collar: 0x8e44ad }), r: 0.4, hp: Infinity, pts: 0, speed: 1.6,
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
    behavior: 'Strolls and chats; panics and runs from the chicken. Huddlers cower in the corner nook. Lasered: dusted.',
    make: makeHuman, r: 0.4, hp: 0.45, pts: 150, speed: 1.4,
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
    behavior: 'Scenery. Stand on it when the train comes through and the train derails.',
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
    name: 'TheHannah', type: 'boss',
    look: 'Cartoon girl with long dark hair and a dark purple-black outfit, same blocky style as the town',
    behavior: 'Appears only when Azriel is lasered. Walks in, grabs the chicken, ends the game, leaves with Azriel.',
    make: makeHannah, speed: 4.2, leaveSpeed: 2.6,
    line: "Game Over, You have messed with the wrong cat. Where the hell is SandwichLotion, I can't believe he put me in this too. I am not near as mad about that as much as I am he dragged my cat into this too.! Come on Azriel, Lets Go.",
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
export const QUANTITIES = {
  player:     { max: 1,  start: 1,  spawnChance: 1,    respawnDelay: null },
  trash:      { max: 18, start: 18, spawnChance: 1,    respawnDelay: 2.5, nearSpawn: 2 },
  chicken:    { max: 10, start: 10, spawnChance: 1,    respawnDelay: 2.5, nearSpawn: 1 },
  cat:        { max: 6,  start: 6,  spawnChance: 1,    respawnDelay: 2.5 },
  blackcat:   { max: 1,  start: 0,  spawnChance: 0.08, respawnDelay: 60, spawnRange: [12, 30] }, // RARE: 8% per round, then 8% each minute
  dog:        { max: 5,  start: 5,  spawnChance: 1,    respawnDelay: 2.5, nearSpawn: 1 },
  human:      { max: 16, start: 16, spawnChance: 1,    respawnDelay: 2.5,
                strollers: 2,            // walk near your spawn point at round start
                huddle: 4,               // cower in the corner nook
                huddleRespawnDelay: 30,  // seconds before a wiped-out huddle comes back
                refill: 4, refillDelay: 3 }, // when Lucky finds nobody: this many come back after this long
  car:        { max: 6,  start: 6,  spawnChance: 1,    respawnDelay: 2.5 },
  track:      { max: 1,  start: 1,  spawnChance: 1,    respawnDelay: null },
  train:      { max: 1,  start: 0,  spawnChance: 1,    respawnDelay: 30, firstDelay: 12, wreckLinger: 15 }, // a train every 30 s (first at 12 s); wreck stays 15 s
  lucky:      { max: 1,  start: 0,  spawnChance: 1,    respawnDelay: 0 },    // on demand, one saucer at a time
  hannah:     { max: 1,  start: 0,  spawnChance: 1,    respawnDelay: null }, // only when Azriel is lasered
  cornStrike: { max: 1,  start: 0,  spawnChance: 1,    respawnDelay: 0, maxTargets: 4, cobsPerTarget: 6 },
};

// The types that live in the world and use the generic spawn / respawn loop.
export const SPAWNABLE = ['trash', 'chicken', 'cat', 'blackcat', 'dog', 'human', 'car'];
