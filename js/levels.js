// Tune the game here. Sizes are world units; the player starts each level at radius 26.
// goal: parts needed. small/big: robots kept in the world. human.rate: how fast people worry (0-1 per second).
const LEVELS = [
  { name: 'Play room', say: 'Tap to drive. Collect the shiny parts!', pic: 'bolt', w: 1300, h: 1100, goal: 22, small: 6, big: 0, humans: 0, rate: 0, grudge: 0,
    floor: 'planks', a: '#ffc861', b: '#f7b548', wall: '#e0572f', props: ['block', 'bigball', 'books'], n: 7, food: 0 },
  { name: 'Kitchen', say: 'Yummy! Too much ice cream makes you giant! Never bump the humans.', pic: 'ice', w: 1500, h: 1250, goal: 32, small: 6, big: 1, humans: 1, rate: .07, grudge: 0, power: 'burp',
    floor: 'tiles', a: '#fff3df', b: '#7fdcc4', wall: '#1f8f86', props: ['table', 'stool', 'fridge'], n: 8, food: 9 },
  { name: 'Park', say: 'Humans need help. Bring them what they lost!', pic: 'teddy', w: 1750, h: 1400, goal: 42, small: 7, big: 2, humans: 2, rate: .13, grudge: .5, power: 'fly', wants: 1, items: ['hat', 'tash'],
    floor: 'grass', a: '#8fd65a', b: '#7cc84b', wall: '#2c7a3f', props: ['tree', 'bush', 'bench', 'tree'], n: 13, food: 6 },
  { name: 'Power station', say: 'Big robots are cross. Run away, or zap them!', pic: 'zap', w: 1900, h: 1500, goal: 50, small: 7, big: 3, humans: 1, rate: .15, grudge: .75, power: 'zap', items: ['glasses', 'shoes'],
    floor: 'plates', a: '#5b4a9c', b: '#6a58b0', wall: '#2f2260', props: ['coil', 'barrel'], n: 13, food: 7 },
  { name: 'Robot town', say: 'Lots of humans! Dress up so they do not worry.', pic: 'mimic', w: 2100, h: 1600, goal: 58, small: 8, big: 3, humans: 5, rate: .16, grudge: .8, power: 'mimic', wants: 2, items: ['tie', 'hair'],
    floor: 'road', a: '#f59a8b', b: '#6e6480', wall: '#b03a4e', props: ['car', 'hydrant', 'tree', 'car'], n: 14, food: 8 },
  { name: 'Robot factory', say: 'Little robots want their parts back! Do not let them gang up.', pic: 'punch', w: 2200, h: 1700, goal: 68, small: 9, big: 4, humans: 2, rate: .18, grudge: 1, power: 'punch', wants: 1, items: ['bag'],
    floor: 'belts', a: '#ff9e4f', b: '#e8792f', wall: '#8c2f1c', props: ['crate', 'cog', 'barrel'], n: 15, food: 8 },
  { name: 'Moon', say: 'King Clank is huge! Use your powers, then unscrew him. Three times!', pic: 'heart', w: 1900, h: 1500, goal: 46, small: 8, big: 2, humans: 2, rate: .18, grudge: .7, boss: 3, wants: 1, items: ['heart'],
    floor: 'moon', a: '#cdbdf2', b: '#b5a2e2', wall: '#3a2a6e', props: ['rock', 'rocket', 'rock'], n: 9, food: 12 },
];
const POWERS = {
  burp: { cd: 5, name: 'Burp', say: 'You can burp! Tap the green cloud to blow robots away.' },
  fly: { cd: 9, name: 'Fly', say: 'You can fly! Tap the propeller. Nobody can catch you up there.' },
  zap: { cd: 6, name: 'Zap', say: 'You have electric zap! Dizzy robots can be unscrewed, even big ones.' },
  mimic: { cd: 11, name: 'Pretend human', say: 'You can pretend to be a human! Robots must leave humans alone.' },
  punch: { cd: 3.5, name: 'Rocket fist', say: 'You have a rocket fist! It flies to the nearest robot.' },
};
const ITEM_NAMES = { hat: 'a hat', tash: 'a moustache', glasses: 'glasses', shoes: 'shoes', tie: 'a bow tie', hair: 'hair', bag: 'a school bag', heart: 'a heart' };
// After the moon, levels go on for ever, a little harder each time.
function levelAt(i) {
  if (i < LEVELS.length) return LEVELS[i];
  const k = i - LEVELS.length, b = LEVELS[1 + k % (LEVELS.length - 1)];
  return { ...b, power: null, say: 'Level ' + (i + 1) + '. How big can you get?', goal: b.goal + 6 + Math.min(k, 6) * 3, big: Math.min(6, b.big + 1 + (k >> 2)), humans: Math.max(2, b.humans), rate: Math.min(.24, b.rate + .01 * k), grudge: .9 };
}
