// Rubik's Cube solver — make.fun entry
// rubiks-cube-solver-01-run-20261206
//
// main.ts is glue only. The solving lives in cube.wasm: a Rust/WASM
// Kociemba two-phase solver built from scratch for this bounty and
// committed next to this file. No imports, no dependencies, standard
// library only.
//
// It reads the ten scrambled 3x3x3 cubes from /input/<id>/cube.txt
// (54-letter facelet strings, Kociemba order U,R,F,D,L,B), hands them
// to the WASM as a single newline-joined block, and writes one move
// string per cube to /output/<id>/solution.txt.
//
// Every budget inside the WASM is a node count, never the wall clock,
// so two runs write byte-identical outputs. Every candidate solution
// is replayed on its scrambled cube inside the WASM before acceptance;
// a cube with no solution inside its budget gets an empty answer
// (valid, 0 points) instead of a wrong one.

import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

async function main() {
  const inputDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  const here = dirname(fileURLToPath(import.meta.url));

  const wasmBytes = readFileSync(join(here, 'cube.wasm'));
  const { instance } = await WebAssembly.instantiate(wasmBytes, {});
  const ex = instance.exports as any;
  const memory = ex.memory as WebAssembly.Memory;

  const ids = readdirSync(inputDir).sort();
  const facelets = ids.map((id) => {
    const text = readFileSync(join(inputDir, id, 'cube.txt'), 'utf8').trim();
    // A valid cube is 54 facelet letters in Kociemba order. Flag anything
    // else on stderr so a bad input is visible instead of silently scored.
    if (!/^[URFDLB]{54}$/.test(text)) {
      process.stderr.write(`warning: ${id} has a malformed cube string (${text.length} chars)\n`);
    }
    return text;
  });
  const input = facelets.join('\n') + '\n';
  const encoded = new TextEncoder().encode(input);

  // Take the input pointer first: reserving space can grow WASM memory,
  // which detaches any buffer view taken earlier, so the view is taken
  // after the pointer, not before.
  const inPtr = ex.wasm_in_ptr() as number;
  new Uint8Array(memory.buffer, inPtr, encoded.length).set(encoded);

  const outLen = ex.wasm_solve(encoded.length) as number;

  // The solve may have grown memory again: take a fresh view for output.
  const outPtr = ex.wasm_out_ptr() as number;
  const out = new TextDecoder().decode(
    new Uint8Array(memory.buffer, outPtr, outLen),
  );
  const lines = out.split('\n');

  ids.forEach((id, i) => {
    const moves = (lines[i] ?? '').trim();
    const count = moves === '' ? 0 : moves.split(/\s+/).length;
    mkdirSync(join(outputDir, id), { recursive: true });
    writeFileSync(join(outputDir, id, 'solution.txt'), (moves === '' ? '' : moves) + '\n');
    process.stderr.write(`${id}: ${count} moves\n`);
  });
  const total = lines
    .slice(0, ids.length)
    .reduce((sum, line) => sum + (line.trim() === '' ? 0 : line.trim().split(/\s+/).length), 0);
  process.stderr.write(`solved ${ids.length} cubes, ${total} moves total\n`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
