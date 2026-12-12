export type QueensPuzzle = { size: number; regions: number[]; solution: number[] };
function seeded(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => { h += 0x6d2b79f5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function shuffled<T>(items: T[], random: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** Creates a nonattacking N-Queens solution, then grows connected regions from queen cells. */
export function generateQueensPuzzle(seed: string, size = 6): QueensPuzzle {
  const random = seeded(seed);
  const solution = Array<number>(size).fill(-1);
  const usedCols = new Set<number>();
  const solve = (row: number): boolean => {
    if (row === size) return true;
    for (const col of shuffled(Array.from({ length: size }, (_, i) => i), random)) {
      if (usedCols.has(col)) continue;
      let conflict = false;
      for (let r = 0; r < row; r++) if (Math.abs(solution[r] - col) === row - r) { conflict = true; break; }
      if (conflict) continue;
      solution[row] = col; usedCols.add(col);
      if (solve(row + 1)) return true;
      usedCols.delete(col); solution[row] = -1;
    }
    return false;
  };
  // N=6 has solutions; permit standard sizes from 4 upward.
  if (size < 4 || !solve(0)) throw new Error(`No Queens solution for board size ${size}`);

  const regions = Array<number>(size * size).fill(-1);
  const queue: number[] = [];
  for (let row = 0; row < size; row++) {
    const cell = row * size + solution[row]; regions[cell] = row; queue.push(cell);
  }
  // Seeded multi-source flood fill guarantees every region remains orthogonally connected.
  for (let head = 0; head < queue.length; head++) {
    const cell = queue[head], row = Math.floor(cell / size), col = cell % size;
    const neighbors = shuffled([[row - 1, col], [row + 1, col], [row, col - 1], [row, col + 1]], random);
    for (const [r, c] of neighbors) {
      if (r < 0 || c < 0 || r >= size || c >= size) continue;
      const next = r * size + c;
      if (regions[next] === -1) { regions[next] = regions[cell]; queue.push(next); }
    }
  }
  return { size, regions, solution: solution.map((col, row) => row * size + col) };
}

export function isQueensPlacementValid(puzzle: QueensPuzzle, placed: number[]): boolean {
  if (placed.length !== puzzle.size || new Set(placed).size !== puzzle.size) return false;
  const rows = new Set<number>(), cols = new Set<number>(), regions = new Set<number>();
  for (const cell of placed) {
    if (cell < 0 || cell >= puzzle.size * puzzle.size) return false;
    const row = Math.floor(cell / puzzle.size), col = cell % puzzle.size, region = puzzle.regions[cell];
    if (rows.has(row) || cols.has(col) || regions.has(region)) return false;
    rows.add(row); cols.add(col); regions.add(region);
  }
  for (let i = 0; i < placed.length; i++) for (let j = i + 1; j < placed.length; j++) {
    const r1 = Math.floor(placed[i] / puzzle.size), c1 = placed[i] % puzzle.size;
    const r2 = Math.floor(placed[j] / puzzle.size), c2 = placed[j] % puzzle.size;
    if (Math.abs(r1 - r2) === 1 && Math.abs(c1 - c2) === 1) return false;
  }
  return true;
}
