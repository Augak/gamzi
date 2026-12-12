import React, { useMemo, useState } from 'react';
import { generateZipPuzzle, validateZipRoute } from '../engine/zipGenerator';
type Props = { seed: string; onWin: (result: { hints: number; moves: number }) => void };
const btn: React.CSSProperties = { border: '1px solid #dbe4ed', borderRadius: 12, padding: '9px 13px', background: '#fff', color: '#17283b', fontWeight: 700, cursor: 'pointer' };
export default function ZipGame({ seed, onWin }: Props) {
 const puzzle = useMemo(() => generateZipPuzzle(seed, seed.startsWith('chill-') ? 5 : seed.startsWith('spicy-') ? 7 : 6), [seed]);
 const [route, setRoute] = useState<number[]>([]), [history, setHistory] = useState<number[][]>([]), [dragging, setDragging] = useState(false);
 const [hints, setHints] = useState(0), [moves, setMoves] = useState(0), [won, setWon] = useState(false), [message, setMessage] = useState('Start at 1 and trace the open route.');
 const blocked = useMemo(() => new Set(puzzle.blockedEdges), [puzzle]);
 const commit = (next: number[], hint = false) => {
  setHistory(h => [...h, route]); setRoute(next); setMoves(m => m + 1);
  if (hint) { setHints(h => h + 1); setMessage('Hint used: the next tile was added.'); }
  if (next.length === puzzle.size * puzzle.size && validateZipRoute(puzzle, next)) { setWon(true); setDragging(false); setMessage('Route complete!'); onWin({ hints: hints + +hint, moves: moves + 1 }); }
 };
 const enter = (cell: number) => {
  if (!dragging || won) return;
  if (!route.length) { if (cell === puzzle.solution[0]) commit([cell]); return; }
  if (route.includes(cell)) return;
  const last = route[route.length - 1], edge = last < cell ? `${last}-${cell}` : `${cell}-${last}`;
  const adjacent = Math.abs(Math.floor(last / puzzle.size) - Math.floor(cell / puzzle.size)) + Math.abs(last % puzzle.size - cell % puzzle.size) === 1;
  const checkpoint = puzzle.checkpoints[cell];
  if (adjacent && !blocked.has(edge) && (!checkpoint || checkpoint === route.length + 1)) commit([...route, cell]);
 };
 const start = (cell: number) => { if (won) return; if (!route.length && cell === puzzle.solution[0]) { setDragging(true); commit([cell]); } else if (route.length && cell === route[route.length - 1]) setDragging(true); };
 const reset = () => { setRoute([]); setHistory([]); setDragging(false); setHints(0); setMoves(0); setWon(false); setMessage('Start at 1 and trace the open route.'); };
 const undo = () => { if (!history.length || won) return; setRoute(history[history.length - 1]); setHistory(history.slice(0, -1)); setMoves(m => m + 1); setDragging(false); setMessage('Last step undone.'); };
 const hint = () => { if (won || route.length >= puzzle.solution.length) return; const mismatch = route.findIndex((cell, index) => cell !== puzzle.solution[index]); const nextLength = Math.min(puzzle.solution.length, mismatch < 0 ? route.length + 1 : mismatch + 1); commit(puzzle.solution.slice(0, nextLength), true); };
 const points = route.map(cell => `${(cell % puzzle.size + .5) * 100 / puzzle.size},${(Math.floor(cell / puzzle.size) + .5) * 100 / puzzle.size}`).join(' ');
 return <main style={{ maxWidth: 510, margin: '0 auto', padding: '18px 16px 28px', color: '#17283b', fontFamily: 'system-ui,sans-serif' }}>
  <div style={{ color: '#718198', fontSize: 12, fontWeight: 800, letterSpacing: 1.5 }}>PUZZLE 01 · TRACE</div><h2 style={{ margin: '4px 0', fontSize: 28 }}>Zip</h2><div style={{ color: '#65758a', fontSize: 14, marginBottom: 14 }}>Connect every tile without crossing a wall.</div>
  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, fontSize: 13, color: '#526477' }}><span>Steps <b>{route.length}/{puzzle.size ** 2}</b></span><span>Hints <b>{hints}</b></span></div>
  <div onPointerDown={e => { if (e.button === 0) e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={e => { if (!dragging) return; const tile = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-zip-cell]'); if (tile) enter(Number(tile.dataset.zipCell)); }} onPointerUp={() => setDragging(false)} onPointerCancel={() => setDragging(false)} onLostPointerCapture={() => setDragging(false)} style={{ position: 'relative', display: 'grid', gridTemplateColumns: `repeat(${puzzle.size},1fr)`, gap: 5, padding: 8, borderRadius: 20, background: '#dce6ef', touchAction: 'none', userSelect: 'none' }}>
   <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: 'absolute', inset: 8, width: 'calc(100% - 16px)', height: 'calc(100% - 16px)', pointerEvents: 'none', zIndex: 1 }}><polyline points={points} fill="none" stroke="#16a57f" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
   {Array.from({ length: puzzle.size ** 2 }, (_, cell) => {
    const row = Math.floor(cell / puzzle.size), col = cell % puzzle.size, label = puzzle.checkpoints[cell], idx = route.indexOf(cell);
    const inset = [row > 0 && blocked.has(`${cell-puzzle.size}-${cell}`) ? 'inset 0 4px #718397' : '', row < puzzle.size-1 && blocked.has(`${cell}-${cell+puzzle.size}`) ? 'inset 0 -4px #718397' : '', col > 0 && blocked.has(`${cell-1}-${cell}`) ? 'inset 4px 0 #718397' : '', col < puzzle.size-1 && blocked.has(`${cell}-${cell+1}`) ? 'inset -4px 0 #718397' : ''].filter(Boolean).join(',');
    return <div key={cell} data-zip-cell={cell} onPointerDown={e => { e.preventDefault(); start(cell); }} style={{ aspectRatio: '1', display: 'grid', placeItems: 'center', borderRadius: 12, background: idx >= 0 ? '#c5f1e4' : '#fff', position: 'relative', color: '#23374c', fontWeight: 800, fontSize: 15, boxShadow: inset || undefined, zIndex: 0 }}>{label ? <span style={{ zIndex: 2, width: '70%', height: '70%', borderRadius: '50%', display: 'grid', placeItems: 'center', background: label === 1 ? '#17283b' : '#edf2f7', color: label === 1 ? '#fff' : '#42576b' }}>{label}</span> : idx >= 0 ? <span style={{ zIndex: 2, fontSize: 10, color: '#087b61' }}>{idx + 1}</span> : null}</div>;
   })}
  </div>
  <p aria-live="polite" style={{ minHeight: 20, color: won ? '#078364' : '#66778a', fontSize: 13, margin: '12px 2px' }}>{message}</p>
  <div style={{ display: 'flex', gap: 8 }}><button style={btn} disabled={!history.length || won} onClick={undo}>Undo</button><button style={btn} onClick={reset}>Reset</button><button style={{ ...btn, background: '#17283b', color: '#fff' }} disabled={won || route.length === puzzle.size ** 2} onClick={hint}>Hint</button></div>
 </main>;
}
