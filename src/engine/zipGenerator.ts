export type ZipPuzzle = {
  size: number;
  solution: number[];
  checkpoints: Record<number, number>;
  blockedEdges: string[];
};

function seeded(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const edgeKey = (a: number, b: number) => a < b ? `${a}-${b}` : `${b}-${a}`;

/** A seeded serpentine Hamilton route, with checkpoint gates and all off-route edges walled. */
export function generateZipPuzzle(seed: string, size = 5): ZipPuzzle {
  const random = seeded(seed);
  const flipRows = random() < 0.5;
  const flipCols = random() < 0.5;
  const transpose = random() < 0.5;
  const path: number[] = [];
  for (let r0 = 0; r0 < size; r0++) {
    const r = flipRows ? size - 1 - r0 : r0;
    for (let c0 = 0; c0 < size; c0++) {
      const c = ((r0 + (flipCols ? 1 : 0)) % 2 === 0) ? c0 : size - 1 - c0;
      const rr = flipRows ? size - 1 - r0 : r;
      const cc = flipCols ? size - 1 - c : c;
      const row = transpose ? cc : rr;
      const col = transpose ? rr : cc;
      path.push(row * size + col);
    }
  }
  const checkpoints: Record<number, number> = {};
  const stride = Math.max(4, Math.floor((path.length - 1) / 4));
  for (let i = 0; i < path.length; i++) {
    if (i === 0 || i === path.length - 1 || i % stride === 0) checkpoints[path[i]] = i + 1;
  }
  const routeEdges = new Set(path.slice(1).map((cell, i) => edgeKey(cell, path[i])));
  const blockedEdges: string[] = [];
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
    const cell = r * size + c;
    // Keep the generated route open, but leave some seeded alternative edges
    // so players make real route choices instead of tracing a pre-drawn answer.
    if (c + 1 < size && !routeEdges.has(edgeKey(cell, cell + 1)) && random() < 0.58) blockedEdges.push(edgeKey(cell, cell + 1));
    if (r + 1 < size && !routeEdges.has(edgeKey(cell, cell + size)) && random() < 0.58) blockedEdges.push(edgeKey(cell, cell + size));
  }
  return { size, solution: path, checkpoints, blockedEdges };
}

export function validateZipRoute(puzzle: ZipPuzzle, route: number[]): boolean {
  if (route.length !== puzzle.size * puzzle.size || route[0] !== puzzle.solution[0]) return false;
  if (new Set(route).size !== route.length || route[route.length - 1] !== puzzle.solution[puzzle.solution.length - 1]) return false;
  const blocked = new Set(puzzle.blockedEdges);
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1], b = route[i];
    const adjacent = Math.abs(Math.floor(a / puzzle.size) - Math.floor(b / puzzle.size)) + Math.abs((a % puzzle.size) - (b % puzzle.size)) === 1;
    if (!adjacent || blocked.has(edgeKey(a, b))) return false;
  }
  return Object.entries(puzzle.checkpoints).every(([cell, number]) => route[number - 1] === Number(cell));
}
