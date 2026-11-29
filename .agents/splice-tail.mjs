// Replaces everything from a marker line to the end of a file with a new tail.
// Usage: node .agents/splice-tail.mjs <file> <tailFile> <marker>
import fs from 'node:fs';
const [file, tailFile, marker] = process.argv.slice(2);
const src = fs.readFileSync(file, 'utf8');
const i = src.indexOf(marker);
if (i < 0) { console.error('marker not found'); process.exit(1); }
fs.writeFileSync(file, src.slice(0, i) + fs.readFileSync(tailFile, 'utf8'));
console.log('spliced at', i);
