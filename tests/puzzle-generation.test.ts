import { countSolutions, generateMiniSudoku } from '../src/engine/sudokuGenerator';
import { findTiling, makePatches } from '../src/games/PatchesGame';
import { findTargetChain, makeBoard } from '../src/games/SumbreakGame';

function assert(ok: unknown, message: string): asserts ok { if (!ok) throw new Error(message); }
function same(a: unknown, b: unknown): boolean { return JSON.stringify(a) === JSON.stringify(b); }

/** Run with the project TypeScript compiler; intentionally dependency-free. */
export function runPuzzleGenerationTests(): number {
  let checks = 0;
  for (let i = 0; i < 32; i += 1) {
    const seed = `audit-${i}`;
    const sudoku = generateMiniSudoku(seed);
    assert(same(sudoku, generateMiniSudoku(seed)), `Sudoku seed ${seed} must be deterministic`); checks += 1;
    assert(sudoku.solution.length === 6 && sudoku.solution.every((row) => row.length === 6 && [...row].sort().join() === '1,2,3,4,5,6'), `Sudoku ${seed} rows must contain 1–6`); checks += 1;
    for (let c = 0; c < 6; c += 1) assert(new Set(sudoku.solution.map((row) => row[c])).size === 6, `Sudoku ${seed} column ${c} must be unique`);
    for (let br = 0; br < 6; br += 2) for (let bc = 0; bc < 6; bc += 3) {
      const values = sudoku.solution.slice(br, br + 2).flatMap((row) => row.slice(bc, bc + 3));
      assert(new Set(values).size === 6, `Sudoku ${seed} 2x3 box must be unique`);
    }
    assert(sudoku.puzzle.every((row, r) => row.every((v, c) => !v || v === sudoku.solution[r][c])), `Sudoku ${seed} clues must match solution`);
    assert(countSolutions(sudoku.puzzle.map((row) => [...row])) === 1, `Sudoku ${seed} must have one solution`); checks += 1;

    const patches = makePatches(seed);
    const occupancy = Array(36).fill(0) as number[];
    for (const p of patches) {
      assert(p.h * p.w === p.area && p.r >= 0 && p.c >= 0 && p.r + p.h <= 6 && p.c + p.w <= 6, `Patches ${seed} rectangles must fit`);
      for (let r = p.r; r < p.r + p.h; r += 1) for (let c = p.c; c < p.c + p.w; c += 1) occupancy[r * 6 + c] += 1;
    }
    assert(patches.length === 5 && occupancy.every((n) => n === 1), `Patches ${seed} must partition all 36 cells`); checks += 1;
    assert(findTiling(Array(36).fill(false), patches.map((p) => p.area)) !== null, `Patches ${seed} hints must admit a complete tiling`); checks += 1;

    const tiles = makeBoard(seed);
    assert(same(tiles, makeBoard(seed)) && tiles.length === 16, `Sumbreak ${seed} board must be deterministic and 4x4`);
    assert(tiles.every((tile) => tile.value >= 1 && tile.value <= 9), `Sumbreak ${seed} tile values must be positive`);
    for (let pair = 0; pair < 8; pair += 1) {
      const a = pair * 2, b = a + 1;
      assert(tiles[a].value + tiles[b].value === 10 && Math.floor(a / 4) === Math.floor(b / 4), `Sumbreak ${seed} must contain a legal adjacent pair ${pair}`);
    }
    const chain = findTargetChain(tiles);
    assert(chain && chain.reduce((sum, i) => sum + tiles[i].value, 0) === 10, `Sumbreak ${seed} must expose a valid hint chain`); checks += 1;
  }
  return checks;
}
