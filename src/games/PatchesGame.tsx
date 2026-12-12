import React, { useEffect, useMemo, useRef, useState } from 'react';
import { seededRandom } from '../engine/sudokuGenerator';

type Props = { seed: string; onWin: (result: { hints: number; moves: number }) => void };
export type Rect = { r: number; c: number; h: number; w: number };
type Patch = Rect & { id: number; area: number };
const N = 6;
const COLORS = ['#ddd8ff','#c9f0e0','#ffe4c5','#d5eaff','#ffd8e2','#e7edbd','#eadcff'];
export function makePatches(seed: string): Patch[] {
  const random = seededRandom(`patches:${seed}`);
  let pieces: Rect[] = [{ r: 0, c: 0, h: N, w: N }];
  while (pieces.length < 5) {
    const choices = pieces.map((p, i) => ({ p, i })).filter(({p}) => p.h * p.w > 1);
    const { p, i } = choices[Math.floor(random() * choices.length)];
    const options: Array<'h'|'w'> = [];
    if (p.h > 1) options.push('h'); if (p.w > 1) options.push('w');
    const axis = options[Math.floor(random() * options.length)];
    const length = axis === 'h' ? p.h : p.w;
    const cut = 1 + Math.floor(random() * (length - 1));
    const first: Rect = axis === 'h' ? {r:p.r,c:p.c,h:cut,w:p.w} : {r:p.r,c:p.c,h:p.h,w:cut};
    const second: Rect = axis === 'h' ? {r:p.r+cut,c:p.c,h:length-cut,w:p.w} : {r:p.r,c:p.c+cut,h:p.h,w:length-cut};
    pieces.splice(i, 1, first, second);
  }
  return pieces.map((p, id) => ({ ...p, id, area: p.h * p.w }));
}
function indices(rect: Rect): number[] {
  const out: number[] = [];
  for (let r = rect.r; r < rect.r + rect.h; r += 1) for (let c = rect.c; c < rect.c + rect.w; c += 1) out.push(r * N + c);
  return out;
}
/** Exact rectangular-cover solver used to prevent irreversible dead ends and to produce reliable hints. */
export function findTiling(occupied: boolean[], areas: number[]): Rect[] | null {
  if (occupied.length !== N * N) return null;
  const board = [...occupied];
  const solve = (left: number[]): Rect[] | null => {
    let first = board.findIndex((used) => !used);
    if (first < 0) return left.length ? null : [];
    if (!left.length) return null;
    const r = Math.floor(first / N), c = first % N;
    const tried = new Set<number>();
    for (let i = 0; i < left.length; i += 1) {
      const area = left[i];
      if (tried.has(area)) continue;
      tried.add(area);
      for (let h = 1; h <= N; h += 1) {
        if (area % h) continue;
        const w = area / h;
        if (w > N || r + h > N || c + w > N) continue;
        const rect = { r, c, h, w };
        const cells = indices(rect);
        if (cells.some((cell) => board[cell])) continue;
        cells.forEach((cell) => { board[cell] = true; });
        const rest = [...left.slice(0, i), ...left.slice(i + 1)];
        const tail = solve(rest);
        cells.forEach((cell) => { board[cell] = false; });
        if (tail) return [rect, ...tail];
      }
    }
    return null;
  };
  return solve(areas);
}

export default function PatchesGame({ seed, onWin }: Props) {
  const patches = useMemo(() => makePatches(seed), [seed]);
  const [regions, setRegions] = useState<Patch[]>([]);
  const [history, setHistory] = useState<Patch[][]>([]);
  const [hints, setHints] = useState(0);
  const [moves, setMoves] = useState(0);
  const [won, setWon] = useState(false);
  const [drag, setDrag] = useState<{start:number; end:number} | null>(null);
  const [message, setMessage] = useState('A rectangle is accepted when its area matches an unused clue.');
  const boardRef = useRef<HTMLDivElement>(null);
  useEffect(() => { setRegions([]); setHistory([]); setHints(0); setMoves(0); setWon(false); setDrag(null); setMessage('A rectangle is accepted when its area matches an unused clue.'); }, [seed]);
  const filled = useMemo(() => {
    const cells = Array(N*N).fill(-1) as number[];
    regions.forEach((region, i) => indices(region).forEach((cell) => { cells[cell] = i; }));
    return cells;
  }, [regions]);
  const remaining = patches.map((p) => p.area);
  for (const region of regions) { const i = remaining.indexOf(region.area); if (i >= 0) remaining.splice(i, 1); }
  const rectFrom = (a: number, b: number): Rect => {
    const ar = Math.floor(a/N), ac = a%N, br = Math.floor(b/N), bc = b%N;
    return { r:Math.min(ar,br), c:Math.min(ac,bc), h:Math.abs(ar-br)+1, w:Math.abs(ac-bc)+1 };
  };
  const getCell = (event: React.PointerEvent): number => {
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return 0;
    const c = Math.max(0, Math.min(N-1, Math.floor((event.clientX-rect.left)/rect.width*N)));
    const r = Math.max(0, Math.min(N-1, Math.floor((event.clientY-rect.top)/rect.height*N)));
    return r*N+c;
  };
  const submit = (rect: Rect, byHint = false) => {
    if (won) return;
    const area = rect.h*rect.w;
    if (!remaining.includes(area)) { setMessage(`That rectangle has area ${area}; choose an unused clue size.`); return; }
    const cells = indices(rect);
    if (cells.some((cell) => filled[cell] !== -1)) { setMessage('That rectangle overlaps a placed patch. Try an empty area.'); return; }
    const patchId = patches.find((p) => p.area === area && !regions.some((r) => r.id === p.id))?.id;
    if (patchId === undefined) return;
    const next = [...regions, { ...rect, area, id: patchId }];
    const nextRemaining = [...remaining]; nextRemaining.splice(nextRemaining.indexOf(area), 1);
    const occupied = Array(N*N).fill(false) as boolean[];
    next.forEach((region) => indices(region).forEach((cell) => { occupied[cell] = true; }));
    if (!findTiling(occupied, nextRemaining)) { setMessage('That placement leaves no way to fit the remaining rectangular patches. Undo or try another rectangle.'); return; }
    setHistory((old) => [...old, regions]); setRegions(next); setMoves((n) => n + 1);
    setMessage('Patch placed. Keep covering the empty squares.');
    if (nextRemaining.length === 0) { setWon(true); setMessage('Board covered perfectly!'); onWin({ hints: hints + (byHint ? 1 : 0), moves: moves + 1 }); }
  };
  const undo = () => { if (!history.length || won) return; setRegions(history[history.length-1]); setHistory((h) => h.slice(0,-1)); setMoves((n) => Math.max(0,n-1)); setMessage('Last patch removed.'); };
  const reset = () => { setRegions([]); setHistory([]); setHints(0); setMoves(0); setWon(false); setDrag(null); setMessage('A rectangle is accepted when its area matches an unused clue.'); };
  const hint = () => {
    if (won) return;
    const occupied = Array(N*N).fill(false) as boolean[];
    regions.forEach((region) => indices(region).forEach((cell) => { occupied[cell] = true; }));
    const solution = findTiling(occupied, remaining);
    if (!solution?.length) { setMessage('No patch placement found; reset this board to try again.'); return; }
    setHints((n) => n+1); submit(solution[0], true);
  };
  const pointerDown = (event: React.PointerEvent) => {
    if (won) return;
    event.preventDefault();
    const start = getCell(event); setDrag({start,end:start});
    (event.currentTarget as HTMLDivElement).setPointerCapture?.(event.pointerId);
  };
  const pointerMove = (event: React.PointerEvent) => { if (drag) setDrag((d) => d ? {...d,end:getCell(event)} : d); };
  const pointerUp = (event: React.PointerEvent) => { if (!drag) return; const end = getCell(event); submit(rectFrom(drag.start,end)); setDrag(null); };
  const preview = drag ? indices(rectFrom(drag.start, drag.end)) : [];
  return <section className="mg-patches" aria-label="Patches puzzle">
    <style>{`.mg-patches{--ink:#18243b;--muted:#718096;max-width:430px;margin:auto;color:var(--ink);font:inherit;touch-action:pan-y}.mg-patches *{box-sizing:border-box}.mg-patches .mg-top{display:flex;justify-content:space-between;align-items:center}.mg-patches h2{font-size:1.2rem;margin:0}.mg-patches p{margin:6px 0 12px;color:var(--muted);font-size:.9rem}.mg-patches .mg-clues{display:flex;gap:7px;flex-wrap:wrap;margin:10px 0}.mg-patches .mg-chip{padding:5px 9px;background:#f1f2f7;border-radius:20px;font-size:.83rem;font-weight:700}.mg-patches .mg-chip.used{text-decoration:line-through;opacity:.38}.mg-patches .mg-board{display:grid;grid-template-columns:repeat(6,1fr);aspect-ratio:1;border:2px solid #43506a;border-radius:12px;overflow:hidden;touch-action:none;user-select:none}.mg-patches .mg-cell{border:1px solid #d7ddeb;display:flex;align-items:center;justify-content:center;background:#fff}.mg-patches .mg-cell.filled{background:var(--patch-color);border-color:#fff}.mg-patches .mg-cell.preview{outline:3px solid #6254d9;outline-offset:-3px;background:#e8e5ff}.mg-patches .mg-cell.edge-top{border-top:3px solid #44516b}.mg-patches .mg-cell.edge-left{border-left:3px solid #44516b}.mg-patches .mg-actions{display:flex;gap:8px;justify-content:center;margin-top:12px}.mg-patches button{font:inherit}.mg-patches .mg-action{border:1px solid #dce1ec;border-radius:10px;background:white;padding:9px 13px;color:#24304a;font-weight:600}.mg-patches .mg-action:disabled{opacity:.45}.mg-patches .mg-status{text-align:center;min-height:1.5em;margin-top:10px;color:#21805b;font-weight:700}`}</style>
    <div className="mg-top"><h2>Patches</h2><span>{regions.length}/{patches.length} placed · {moves} moves</span></div>
    <p>Drag a rectangle over the grid. Use each patch size once to cover all 36 squares.</p>
    <div className="mg-clues" aria-label="Patch sizes">{patches.map((p) => <span key={p.id} className={`mg-chip${!remaining.includes(p.area) ? ' used' : ''}`}>{p.area} squares</span>)}</div>
    <div ref={boardRef} className="mg-board" role="grid" aria-label="6 by 6 patch board" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={() => setDrag(null)}>
      {Array.from({length:N*N},(_,cell) => {
        const owner = filled[cell]; const r = Math.floor(cell/N), c = cell%N;
        const patch = owner >= 0 ? regions[owner] : null;
        const isPreview = preview.includes(cell) && owner < 0;
        const edgeTop = patch && (r === patch.r || owner !== filled[cell-N]);
        const edgeLeft = patch && (c === patch.c || owner !== filled[cell-1]);
        return <div key={cell} role="gridcell" aria-label={`Row ${r+1}, column ${c+1}${owner>=0 ? ', covered' : ', empty'}`} className={`mg-cell${owner>=0?' filled':''}${isPreview?' preview':''}${edgeTop?' edge-top':''}${edgeLeft?' edge-left':''}`} style={owner>=0 ? ({'--patch-color':COLORS[patch!.id%COLORS.length]} as React.CSSProperties) : undefined} />;
      })}
    </div>
    <div className="mg-actions"><button className="mg-action" onClick={undo} disabled={!history.length || won}>Undo</button><button className="mg-action" onClick={reset}>Reset</button><button className="mg-action" onClick={hint} disabled={won}>Hint</button></div>
    <div className="mg-status" aria-live="polite">{won ? 'Board covered perfectly!' : drag ? 'Release to place this rectangle.' : message}</div>
  </section>;
}
