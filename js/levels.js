/* Tune the game here. Sizes are world units; the player starts each level at radius 26.
   type: what fills the bar (see GOALS in world.js; "grow" if missing). count: how many.  goal: parts needed to be full size.
   small/big: robots kept in the world.  human rate: how fast people worry (0-1 per second).  grudge: chance a robot comes back cross.
   power: new power to win.  up: power to make stronger.  items: what the anthropizers give.  pads: things on the floor.
   fav: powers picked for you.  slip: slidy floor (small = slidier).  dark / wind / belts: as they sound. */
const LEVELS = [
  { name: 'Play room', say: 'Tap to drive. Collect the shiny parts!', pic: 'bolt', w: 1300, h: 1100, goal: 22, small: 6, big: 0, humans: 0, rate: 0, grudge: 0, song: 0,
    floor: 'planks', a: '#ffc861', b: '#f7b548', wall: '#e0572f', props: ['block', 'bigball', 'books'], n: 7, food: 0 },
  { name: 'Kitchen', say: 'Yummy! But too much ice cream makes you big and slow. Never bump the humans.', pic: 'ice', w: 1500, h: 1250, goal: 32, small: 6, big: 1, humans: 1, rate: .07, grudge: 0, power: 'burp', song: 1,
    floor: 'tiles', a: '#fff3df', b: '#7fdcc4', wall: '#1f8f86', props: ['table', 'stool', 'fridge'], n: 8, food: 9 },
  { name: 'Park', say: 'Humans need help. Bring them what they lost!', pic: 'teddy', w: 1750, h: 1400, goal: 42, small: 7, big: 2, humans: 2, rate: .13, grudge: .5, power: 'fly', wants: 1, items: ['hat', 'tash'], song: 2,
    floor: 'grass', a: '#8fd65a', b: '#7cc84b', wall: '#2c7a3f', props: ['tree', 'bush', 'bench', 'tree'], n: 13, food: 6 },
  { name: 'Power station', say: 'Big robots are cross. Run away, or zap them!', pic: 'zap', w: 1900, h: 1500, goal: 50, small: 7, big: 3, humans: 1, rate: .15, grudge: .75, power: 'zap', items: ['glasses', 'shoes'], song: 3,
    floor: 'plates', a: '#5b4a9c', b: '#6a58b0', wall: '#2f2260', props: ['coil', 'barrel'], n: 13, food: 7 },
  { name: 'Robot town', say: 'Three humans lost their things. Can you help them all?', pic: 'teddy', type: 'help', count: 3, w: 2000, h: 1500, goal: 50, small: 8, big: 3, humans: 5, rate: .16, grudge: .8, power: 'mimic', wants: 3, items: ['tie', 'hair'], song: 4,
    floor: 'road', a: '#f59a8b', b: '#6e6480', wall: '#b03a4e', props: ['car', 'hydrant', 'tree', 'car'], n: 14, food: 8 },
  { name: 'Robot factory', say: 'Moving floors! And little robots want their parts back!', pic: 'punch', w: 2200, h: 1700, goal: 68, small: 9, big: 4, humans: 2, rate: .18, grudge: 1, power: 'punch', wants: 1, items: ['bag'], belts: 75, song: 0,
    floor: 'belts', a: '#ff9e4f', b: '#e8792f', wall: '#8c2f1c', props: ['crate', 'cog', 'barrel'], n: 15, food: 8 },
  { name: 'Moon', say: 'King Clank is huge! Use your powers, then unscrew him. Three times!', pic: 'crown', type: 'boss', boss: 3, w: 1900, h: 1500, goal: 46, small: 8, big: 2, humans: 2, rate: .18, grudge: .7, wants: 1, items: ['heart'], song: 5,
    floor: 'moon', a: '#cdbdf2', b: '#b5a2e2', wall: '#3a2a6e', props: ['rock', 'rocket', 'rock'], n: 9, food: 12 },

  { name: 'Football pitch', say: 'Push the ball into a goal! Score three goals!', pic: 'ball', type: 'football', count: 3, balls: 1, w: 1700, h: 1150, goal: 40, small: 6, big: 1, humans: 2, rate: .1, grudge: 0, power: 'stomp', song: 1,
    floor: 'pitch', a: '#6fc94a', b: '#64bb40', wall: '#2c6e8f', props: ['drum'], n: 3, food: 5 },
  { name: 'Beach', say: 'Race the blue robot! Touch six flags!', pic: 'flag', type: 'flags', count: 6, w: 1900, h: 1400, goal: 40, small: 7, big: 2, humans: 2, rate: .12, grudge: .4, up: 'fly', pads: { zoom: 6 }, song: 2,
    floor: 'sand', a: '#ffe2a0', b: '#f2cd7c', wall: '#2a8fc0', props: ['palm', 'castle', 'brolly'], n: 11, food: 9 },
  { name: 'Snowy hill', say: 'Brrr! The floor is slippy! Slide and grow!', pic: 'freeze', w: 1800, h: 1500, goal: 50, small: 8, big: 3, humans: 1, rate: .14, grudge: .6, power: 'freeze', slip: 1.7, wants: 1, song: 3,
    floor: 'snow', a: '#e6f6ff', b: '#cfe9fb', wall: '#4a86c5', props: ['pine', 'snowman', 'pine'], n: 12, food: 6 },
  { name: 'Night camp', say: 'It is dark! Touch the lamps to light them up!', pic: 'lamp', type: 'lamps', count: 9, dark: .84, w: 1700, h: 1350, goal: 40, small: 7, big: 2, humans: 2, rate: .12, grudge: .5, up: 'burp', items: ['scarf'], song: 4,
    floor: 'grass', a: '#4a9a6a', b: '#418c5f', wall: '#1c3a5e', props: ['tent', 'pine', 'tent', 'tree'], n: 11, food: 7 },
  { name: 'Candy land', say: 'Bounce on the trampolines! But do not eat too much, or you will pop!', pic: 'ice', w: 1800, h: 1450, goal: 56, small: 9, big: 3, humans: 1, rate: .14, grudge: .6, power: 'magnet', pads: { jump: 7 }, song: 1,
    floor: 'dots', a: '#ffc2dd', b: '#ff9ecb', wall: '#c23a80', props: ['lolly', 'cake', 'lolly'], n: 12, food: 16 },
  { name: 'Disco', say: 'Drive all over the floor to paint it!', pic: 'brush', type: 'paint', count: .72, w: 1300, h: 1050, goal: 40, small: 6, big: 1, humans: 2, rate: .1, grudge: 0, power: 'disco', song: 6,
    floor: 'disco', a: '#2e1650', b: '#4a2a7a', wall: '#ff5aa3', props: ['speaker'], n: 4, food: 5 },
  { name: 'Toy shop', say: 'Hide and seek! Bump the wobbly things. Who is hiding?', pic: 'seek', type: 'seek', count: 8, w: 1700, h: 1350, goal: 42, small: 7, big: 2, humans: 2, rate: .13, grudge: .5, up: 'punch', items: ['phones'], song: 0,
    floor: 'tiles', a: '#fff0c9', b: '#ffb1a3', wall: '#7a4fc4', props: ['block', 'drum', 'books', 'bigball'], n: 15, food: 6 },
  { name: 'Bertha the Bulldozer', say: 'She charges! Let her crash into the wall, then unscrew her!', pic: 'crown', type: 'boss', boss: 4, kind: 'charge', w: 1700, h: 1300, goal: 46, small: 7, big: 1, humans: 1, rate: .12, grudge: .5, up: 'zap', song: 5,
    floor: 'rails', a: '#f3b75c', b: '#dd9f45', wall: '#7a3d1e', props: ['crate', 'barrel'], n: 6, food: 8 },

  { name: 'Under the sea', say: 'Glug glug! Float about and grow big!', pic: 'bubble', w: 1900, h: 1500, goal: 58, small: 9, big: 4, humans: 0, rate: .1, grudge: .7, power: 'bubble', slip: 2.4, drift: 30, song: 2,
    floor: 'sea', a: '#3fb3d9', b: '#63c7e6', wall: '#1d5c94', props: ['coral', 'shell', 'coral'], n: 13, food: 7 },
  { name: 'Jungle', say: 'Baby robots are lost! Find five and take them to the door!', pic: 'baby', type: 'rescue', count: 5, w: 2000, h: 1550, goal: 50, small: 8, big: 3, humans: 1, rate: .14, grudge: .5, up: 'mimic', pads: { goo: 6 }, song: 3,
    floor: 'grass', a: '#5cbf52', b: '#4fb047', wall: '#1f5c35', props: ['palm', 'bush', 'tree', 'bush'], n: 16, food: 7 },
  { name: 'Volcano', say: 'Hot, hot, hot! Race to seven flags and hop over the lava!', pic: 'flag', type: 'flags', count: 7, w: 1900, h: 1450, goal: 50, small: 8, big: 3, humans: 0, rate: .1, grudge: .7, up: 'stomp', pads: { hot: 9, zoom: 3 }, song: 4,
    floor: 'lava', a: '#7c4450', b: '#935562', wall: '#3a1622', props: ['lavarock'], n: 10, food: 8 },
  { name: 'Circus', say: 'Jump in the magic holes! Where will you pop out?', pic: 'shrink', w: 1900, h: 1500, goal: 60, small: 9, big: 5, humans: 3, rate: .15, grudge: .7, power: 'shrink', pads: { portal: 6, jump: 3 }, wants: 1, song: 6,
    floor: 'rays', a: '#ffd76a', b: '#ffc23d', wall: '#c42f3f', props: ['drum', 'tent', 'drum'], n: 11, food: 9 },
  { name: 'Cloud castle', say: 'Whoosh! It is windy up here! Light all the lamps!', pic: 'lamp', type: 'lamps', count: 11, wind: 120, w: 1900, h: 1500, goal: 54, small: 8, big: 3, humans: 1, rate: .14, grudge: .6, up: 'freeze', items: ['mitts'], pads: { jump: 3 }, song: 0,
    floor: 'sky', a: '#8fd4ff', b: '#b8e6ff', wall: '#5a7fd6', props: ['cloud', 'castle', 'cloud'], n: 12, food: 7 },
  { name: 'Spooky house', say: 'Boo! Hide and seek in the dark! Find nine friends!', pic: 'seek', type: 'seek', count: 9, dark: .8, w: 1700, h: 1400, goal: 48, small: 8, big: 3, humans: 1, rate: .14, grudge: .7, power: 'helpers', song: 5,
    floor: 'spook', a: '#5d4a86', b: '#54417b', wall: '#23163d', props: ['pumpkin', 'grave', 'pumpkin'], n: 16, food: 7 },
  { name: 'The Splitter', say: 'Unscrew him and he splits in two! Get every piece!', pic: 'crown', type: 'boss', boss: 7, kind: 'split', w: 1900, h: 1500, goal: 50, small: 6, big: 1, humans: 1, rate: .12, grudge: .4, up: 'magnet', song: 5,
    floor: 'plates', a: '#2f7f86', b: '#38929a', wall: '#123f4a', props: ['coil', 'crate'], n: 8, food: 10 },

  { name: 'Train yard', say: 'Baby robots are riding the tracks! Find six!', pic: 'baby', type: 'rescue', count: 6, belts: 95, w: 2100, h: 1650, goal: 56, small: 9, big: 4, humans: 2, rate: .15, grudge: .8, up: 'disco', song: 1,
    floor: 'rails', a: '#c9b48c', b: '#b39d74', wall: '#4a5a6e', props: ['train', 'crate', 'barrel'], n: 12, food: 8 },
  { name: 'Ice hockey', say: 'Slippy football! Two balls! Score five goals!', pic: 'ball', type: 'football', count: 5, balls: 2, slip: 1.5, w: 1800, h: 1200, goal: 48, small: 7, big: 2, humans: 3, rate: .1, grudge: .3, up: 'bubble', song: 2,
    floor: 'ice', a: '#dff4ff', b: '#fff', wall: '#c23a50', props: ['snowman'], n: 3, food: 6 },
  { name: 'Rainbow road', say: 'Paint the sky with rainbows! Magic holes will help!', pic: 'brush', type: 'paint', count: .62, w: 1600, h: 1250, goal: 48, small: 8, big: 3, humans: 0, rate: .1, grudge: .6, up: 'shrink', pads: { portal: 4, zoom: 4 }, song: 6,
    floor: 'rainbow', a: '#2a2f7a', b: '#3b429c', wall: '#ff9ecb', props: ['cloud'], n: 7, food: 7 },
  { name: 'City at night', say: 'The lights are out! Help four humans in the dark!', pic: 'teddy', type: 'help', count: 4, dark: .78, w: 2000, h: 1550, goal: 58, small: 9, big: 4, humans: 6, rate: .17, grudge: .8, wants: 4, up: 'helpers', items: ['star'], song: 4,
    floor: 'road', a: '#7a6a9a', b: '#4a4468', wall: '#1c1836', props: ['car', 'hydrant', 'car', 'tree'], n: 14, food: 8 },
  { name: 'Space station', say: 'No gravity! Float, jump and grow enormous!', pic: 'gear', w: 2100, h: 1650, goal: 76, small: 10, big: 5, humans: 2, rate: .16, grudge: .9, slip: 1.2, wants: 1, up: 'burp', pads: { portal: 4, jump: 4 }, song: 3,
    floor: 'plates', a: '#3b4a8c', b: '#4757a0', wall: '#141a3e', props: ['sat', 'rocket', 'sat'], n: 12, food: 9 },
  { name: 'Mega Clank', say: 'The king is back, and he is mega! Use everything you have!', pic: 'crown', type: 'boss', boss: 5, kind: 'mega', w: 2000, h: 1550, goal: 50, small: 8, big: 2, humans: 2, rate: .14, grudge: .6, up: 'zap', pads: { jump: 3, zoom: 3 }, song: 5,
    floor: 'lava', a: '#4a3a7c', b: '#5e4c98', wall: '#1e1240', props: ['rock', 'coil', 'rocket'], n: 9, food: 14 },
];
// Treats in a row: at "full" he swells up and gets slow (but no stronger). Each one after that makes him bigger and slower. At "pop" he explodes back to tiny.
const TREATS = { full: 3, pop: 6, seconds: 9 };
// Healthy food, from this level on (2 is level 3): find the lunchbox, then every bite makes him stronger until the level ends.
// each: how much bigger a robot he can unscrew per bite. most: bites that count.
const VEG = { from: 2, each: .14, most: 5, kinds: ['carrot', 'cucumber', 'strawberry'], count: 5 };
const POWERS = {
  burp: { cd: 5, name: 'Burp', say: 'You can burp! Tap the green cloud to blow robots away.' },
  fly: { cd: 9, name: 'Fly', say: 'You can fly! Tap the propeller. Nobody can catch you up there.' },
  zap: { cd: 6, name: 'Zap', say: 'You have electric zap! Dizzy robots can be unscrewed, even big ones.' },
  mimic: { cd: 11, name: 'Pretend human', say: 'You can pretend to be a human! Robots must leave humans alone.' },
  punch: { cd: 3.5, name: 'Rocket fist', say: 'You have a rocket fist! It flies to the nearest robot.' },
  stomp: { cd: 6, name: 'Super stomp', say: 'You can stomp! Jump up and shake the ground!' },
  freeze: { cd: 8, name: 'Ice blast', say: 'You have an ice blast! Turn robots into ice cubes!' },
  magnet: { cd: 9, name: 'Mega magnet', say: 'You have a mega magnet! It pulls everything to you!' },
  disco: { cd: 13, name: 'Disco time', say: 'You have a disco ball! Everybody has to dance!' },
  bubble: { cd: 12, name: 'Bubble', say: 'You have a bubble! Big robots bounce right off!' },
  shrink: { cd: 8, name: 'Shrink ray', say: 'You have a shrink ray! Make big robots tiny!' },
  helpers: { cd: 14, name: 'Mini helpers', say: 'You have mini helpers! They unscrew robots for you!' },
};
const POWER_UP = 'Power up! It is even stronger now!';
const ITEM_NAMES = { hat: 'a hat', tash: 'a moustache', glasses: 'glasses', shoes: 'shoes', tie: 'a bow tie', hair: 'hair', bag: 'a school bag', heart: 'a heart', scarf: 'a scarf', phones: 'headphones', mitts: 'mittens', star: 'a gold star' };
// After the last level it goes on for ever: old places in a new order, a little harder each time.
function levelAt(i) {
  if (i < LEVELS.length) return LEVELS[i];
  const k = i - LEVELS.length, b = LEVELS[(k * 5 + 2) % LEVELS.length], more = 1 + Math.min(k, 12) * .04;
  return { ...b, power: null, up: null, goal: Math.round(b.goal * more), big: Math.min(6, b.big + 1 + (k >> 3)), rate: Math.min(.24, b.rate + .01 * Math.min(k, 6)), grudge: Math.max(b.grudge, .6) };
}
