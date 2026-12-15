// Fastest Nested JSON Flattener to Dotted CSV
// Reads the single .in file from MAKEFUN_INPUT_DIR (fallback /input),
// flattens nested plain objects into dotted columns, and writes CSV
// to the matching .out file in MAKEFUN_OUTPUT_DIR (fallback /output).
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const files = readdirSync(inDir);
let name = files[0];
for (const f of files) if (f.endsWith('.in')) { name = f; break; }
const rows = JSON.parse(readFileSync(inDir + '/' + name, 'utf8'));

// Quote exactly when the field holds a comma, quote, LF or CR; double
// inner quotes. indexOf scans beat a regex here, and skipping the
// replaceAll when there is no quote helps array cells like [1,2,3].
function quote(s) {
  if (s.indexOf('"') >= 0) return '"' + s.replaceAll('"', '""') + '"';
  if (s.indexOf(',') >= 0 || s.indexOf('\n') >= 0 || s.indexOf('\r') >= 0)
    return '"' + s + '"';
  return s;
}

// One flattening pass. Columns get provisional ids in a null-prototype
// map (so __proto__/constructor are ordinary names); every cell lands in
// two flat arrays (column id, finished CSV text) with row end offsets,
// avoiding per-row array allocation and a second name-hash lookup later.
const columns = Object.create(null);
const idx = [];
const cells = [];
const ends = [];
let ncols = 0;

function walk(obj, prefix, idx, cells) {
  for (const key in obj) {
    const v = obj[key];
    const col = prefix + key;
    if (typeof v === 'object' && v !== null && !Array.isArray(v)) {
      walk(v, col + '.', idx, cells);
      continue;
    }
    let id = columns[col];
    if (id === undefined) id = columns[col] = ncols++;
    idx.push(id);
    // null: empty cell (column still named); array: compact JSON text,
    // never flattened; number/boolean: String matches JSON.stringify.
    cells.push(
      v === null ? '' :
      typeof v === 'string' ? quote(v) :
      typeof v === 'object' ? quote(JSON.stringify(v)) :
      String(v)
    );
  }
}

for (const row of rows) {
  walk(row, '', idx, cells);
  ends.push(idx.length);
}

// Header: JS default string sort (UTF-16 code units). perm maps each
// provisional id to its sorted position; rewrite ids in place once.
const header = Object.keys(columns).sort();
const perm = new Int32Array(ncols);
for (let i = 0; i < header.length; i++) perm[columns[header[i]]] = i;
for (let i = 0; i < idx.length; i++) idx[i] = perm[idx[i]];

let out = header.map(quote).join(',') + '\n';
const n = header.length;
let start = 0;
for (let r = 0; r < ends.length; r++) {
  const end = ends[r];
  const m = end - start;
  if (n > m * 4 && m < 80) {
    // Sparse row in a wide table: insertion-sort its few cells by
    // column and emit comma runs, instead of filling/joining an
    // n-wide array that is almost all empty cells.
    for (let i = start + 1; i < end; i++) {
      const id = idx[i];
      const ce = cells[i];
      let j = i - 1;
      while (j >= start && idx[j] > id) {
        idx[j + 1] = idx[j];
        cells[j + 1] = cells[j];
        j--;
      }
      idx[j + 1] = id;
      cells[j + 1] = ce;
    }
    let line = '';
    let pos = 0;
    for (let i = start; i < end; i++) {
      const id = idx[i];
      line += ','.repeat(id - pos + (i > start ? 1 : 0)) + cells[i];
      pos = id + 1;
    }
    line += m ? ','.repeat(n - pos) : ','.repeat(n - 1);
    out += line + '\n';
  } else {
    const arr = new Array(n).fill('');
    for (let i = start; i < end; i++) arr[idx[i]] = cells[i];
    out += arr.join(',') + '\n';
  }
  start = end;
}

const outName = name.endsWith('.in') ? name.slice(0, -3) + '.out' : name + '.out';
writeFileSync(outDir + '/' + outName, out);
