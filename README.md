# rubiks-cube-solver — a Kociemba two-phase solver

Entry for the make.fun bounty **rubiks-cube-solver-01-run-20261206**: a self-contained
`main.ts` (Node 22, standard library only, no dependencies) that reads the ten scrambled
cubes under `/input/<id>/cube.txt` and writes a solving move string to
`/output/<id>/solution.txt` for each — every solution replay-verified on its cube
before it is written.

[![make.fun · rubiks-cube-solver-01-run-20261206](https://make.fun/badge/rubiks-cube-solver-01-run-20261206.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/Sidik9991/makefun-rubiks-20261206/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/Sidik9991/makefun-rubiks-20261206/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206)

Bounty: https://make.fun/bounty/rubiks-cube-solver-01-run-20261206

## How it solves

1. **Kociemba two-phase search (Rust → WASM).** Phase 1 drives the cube into the
   subgroup `<U, D, R2, F2, L2, B2>` (edges and corners oriented, UD-slice edges in
   the slice); phase 2 finishes inside that subgroup. Both phases run iterative
   deepening with admissible pruning tables computed at startup by BFS: combined
   slice×flip and slice×twist tables for phase 1, combined corner×slice×parity
   and edge×slice×parity tables for phase 2.
2. **Safety net first, then improvement.** Each cube first gets a solution of at
   most 22 moves, then a two-phase improvement pass over 6 views (3 axes ×
   cube/inverse) looks for anything strictly shorter, with node-count budgets
   only — never the wall clock.
3. **Deterministic, self-verifying.** All budgets are node counts, so two runs
   produce byte-identical outputs. Every solution is replayed on the scrambled
   cube and only written when it leaves the cube solved; a cube with no solution
   inside its budget gets an empty (valid, 0-point) answer instead of a wrong one.

## Measured (local grade, practice set)

- **Score 698,131** (passed 1, answered 10/10) vs house baseline 585,405 —
  mean 19.2 moves, median 20, worst 20, deterministic across two runs.
- The house baseline (kit two-phase, first solution ≤ 22) scores 585,405 on the
  same practice set; this entry beats it by 112,726 points.
- The prior run's final pay line (rank 50) was 804,540 — this entry sits below
  it. The gap is structural: the pay zone needs near-optimal solutions (mean
  ≈ par + 0.3), while a two-phase solver plateaus near 19–20 moves. An optimal
  IDA* polish was evaluated and not shipped: its 88M-state corner pattern
  database costs ~9 s native to build and even the prior v1 with it only
  reached 715,552, while adding the timeout risk that left v3 unranked.
- Wall time: ~14 s for a 10-cube set in WASM locally (table build ~3 s),
  well inside the 60 s budget; repository ~75 KB, far under the 1 MiB cap.
