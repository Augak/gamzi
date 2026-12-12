export type MiniSudoku = { puzzle: number[][]; solution: number[][] };

/** Small, repeatable PRNG; no browser-global randomness is involved. */
export function seededRandom(seed: string): () => number {
  let state = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    state ^= seed.charCodeAt(i);
    state = Math.imul(state, 16777619);
  }
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(values: T[], random: () => number): T[] {
  const out = [...values];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function countSolutions(board: number[][], limit = 2): number {
  const full = (1 << 6) - 1;
  const row = Array(6).fill(0) as number[];
  const col = Array(6).fill(0) as number[];
  const box = Array(6).fill(0) as number[];
  for (let r = 0; r < 6; r += 1) for (let c = 0; c < 6; c += 1) {
    const value = board[r][c];
    if (!value) continue;
    const bit = 1 << (value - 1);
    const b = Math.floor(r / 2) * 2 + Math.floor(c / 3);
    if ((row[r] & bit) || (col[c] & bit) || (box[b] & bit)) return 0;
    row[r] |= bit; col[c] |= bit; box[b] |= bit;
  }
  let found = 0;
  const visit = (): void => {
    if (found >= limit) return;
    let bestR = -1, bestC = -1, bestMask = 0, bestSize = 7;
    for (let r = 0; r < 6; r += 1) for (let c = 0; c < 6; c += 1) {
      if (board[r][c]) continue;
      const b = Math.floor(r / 2) * 2 + Math.floor(c / 3);
      const mask = full & ~(row[r] | col[c] | box[b]);
      let n = 0;
      for (let bits = mask; bits; bits &= bits - 1) n += 1;
      if (n < bestSize) { bestSize = n; bestR = r; bestC = c; bestMask = mask; }
    }
    if (bestR < 0) { found += 1; return; }
    if (!bestMask) return;
    const b = Math.floor(bestR / 2) * 2 + Math.floor(bestC / 3);
    for (let bits = bestMask; bits && found < limit; bits &= bits - 1) {
      const bit = bits & -bits;
      board[bestR][bestC] = Math.log2(bit) + 1;
      row[bestR] |= bit; col[bestC] |= bit; box[b] |= bit;
      visit();
      row[bestR] ^= bit; col[bestC] ^= bit; box[b] ^= bit;
      board[bestR][bestC] = 0;
    }
  };
  visit();
  return found;
}

export function generateMiniSudoku(seed: string): MiniSudoku {
  const random = seededRandom(`mini-sudoku:${seed}`);
  const bandOrder = shuffle([0, 1, 2], random);
  const rows = bandOrder.flatMap((band) => shuffle([0, 1], random).map((within) => band * 2 + within));
  const stackOrder = shuffle([0, 1], random);
  const cols = stackOrder.flatMap((stack) => shuffle([0, 1, 2], random).map((within) => stack * 3 + within));
  const digits = shuffle([1, 2, 3, 4, 5, 6], random);
  const solution = rows.map((sourceRow) => cols.map((sourceCol) => {
    const base = (sourceRow * 3 + Math.floor(sourceRow / 2) + sourceCol) % 6;
    return digits[base];
  }));
  const puzzle = solution.map((r) => [...r]);
  const cells = shuffle(Array.from({ length: 36 }, (_, i) => i), random);
  // Start with 18 holes, then put clues back until the puzzle is unique.
  for (let i = 0; i < 18; i += 1) puzzle[Math.floor(cells[i] / 6)][cells[i] % 6] = 0;
  for (let i = 17; i >= 0 && countSolutions(puzzle.map((r) => [...r])) !== 1; i -= 1) {
    const cell = cells[i];
    puzzle[Math.floor(cell / 6)][cell % 6] = solution[Math.floor(cell / 6)][cell % 6];
  }
  return { puzzle, solution };
}
