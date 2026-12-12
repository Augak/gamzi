export type TangoClue = { a: number; b: number; relation: 'same' | 'different' };
export type TangoPuzzle = { size: number; solution: number[]; clues: TangoClue[] };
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

/** Balanced 6×6 Tango board plus deterministic equality/inequality links. 0=sun, 1=moon. */
export function generateTangoPuzzle(seed: string, size = 6): TangoPuzzle {
  if (size % 2 || size < 4) throw new Error('Tango requires an even board size of at least 4');
  const random = seeded(seed);
  const shift = Math.floor(random() * size);
  const flipRows = random() < 0.5, flipCols = random() < 0.5, transpose = random() < 0.5, invert = random() < 0.5;
  const half = size / 2;
  const blocks = Array.from({ length: Math.floor(half / 2) }, () => 2);
  if (half % 2) blocks.push(1);
  const pattern: number[] = [];
  for (let i = 0; i < blocks.length; i++) {
    pattern.push(...Array(blocks[i]).fill(0), ...Array(blocks[i]).fill(1));
  }
  const solution = Array<number>(size * size).fill(0);
  for (let r0 = 0; r0 < size; r0++) for (let c0 = 0; c0 < size; c0++) {
    const r = (r0 + (flipRows ? size - 1 : 0)) % size;
    const c = (c0 + (flipCols ? size - 1 : 0)) % size;
    const rr = transpose ? c : r, cc = transpose ? r : c;
    const value = pattern[(cc - rr + shift + size) % size];
    solution[r0 * size + c0] = invert ? 1 - value : value;
  }
  const candidates: [number, number][] = [];
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
    const cell = r * size + c;
    if (c + 1 < size) candidates.push([cell, cell + 1]);
    if (r + 1 < size) candidates.push([cell, cell + size]);
  }
  const clues: TangoClue[] = shuffled(candidates, random).slice(0, Math.min(7, candidates.length)).map(([a, b]) => ({
    a, b, relation: solution[a] === solution[b] ? 'same' : 'different',
  }));
  return { size, solution, clues };
}

export function isTangoSolved(puzzle: TangoPuzzle, board: Array<number | null>): boolean {
  const n = puzzle.size;
  if (board.length !== n * n || board.some(v => v !== 0 && v !== 1)) return false;
  for (let r = 0; r < n; r++) {
    let total = 0;
    for (let c = 0; c < n; c++) total += board[r * n + c] as number;
    if (total !== n / 2) return false;
  }
  for (let c = 0; c < n; c++) {
    let total = 0;
    for (let r = 0; r < n; r++) total += board[r * n + c] as number;
    if (total !== n / 2) return false;
  }
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const value = board[r * n + c];
    if (c + 2 < n && value === board[r * n + c + 1] && value === board[r * n + c + 2]) return false;
    if (r + 2 < n && value === board[(r + 1) * n + c] && value === board[(r + 2) * n + c]) return false;
  }
  return puzzle.clues.every(({ a, b, relation }) => relation === 'same' ? board[a] === board[b] : board[a] !== board[b]);
}
