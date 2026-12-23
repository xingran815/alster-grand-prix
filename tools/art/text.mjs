// Turns binary asset files into JSON text (base64), because shared pages may not serve .bin and .hdr files.
// node tools/art/text.mjs file.bin ...   writes file.bin.json and removes file.bin. Run it after a tool in this folder wrote such a file.
import fs from 'fs';
for (const f of process.argv.slice(2)) { fs.writeFileSync(f + '.json', JSON.stringify(fs.readFileSync(f).toString('base64'))); fs.unlinkSync(f); }
