// Prints every line the game can say, as JSON, for make_voice.py.
const fs = require('fs'), vm = require('vm'), path = require('path'), js = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8');
const L = vm.runInNewContext(js('levels.js') + '\n;({ LEVELS, POWERS, POWER_UP, ITEM_NAMES })'), out = new Set([L.POWER_UP]);
for (const l of L.LEVELS) out.add(l.name + '! ' + l.say);
for (const p of Object.values(L.POWERS)) out.add(p.say);
for (const n of Object.values(L.ITEM_NAMES)) out.add('You got ' + n + '!');
// Anything in quotes that is a sentence, on a line that calls hint() or builds a win message.
for (const f of ['game.js', 'world.js']) for (const row of js(f).split('\n')) if (/hint\(|pick\(\['You did/.test(row)) for (const m of row.matchAll(/'([A-Z][^'\\]* [^'\\]*[.!?]|Super!)'/g)) if (!/^(Hot! Hot!|Ha ha!|Thank you!|More human!)$/.test(m[1])) out.add(m[1]);
console.log(JSON.stringify([...out], null, 1));
