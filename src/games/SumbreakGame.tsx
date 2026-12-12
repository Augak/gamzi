import React, { useEffect, useMemo, useState } from 'react';
import { seededRandom } from '../engine/sudokuGenerator';

type Props = { seed: string; onWin: (result: { hints: number; moves: number }) => void };
export type Tile = { id: number; value: number };
const TARGET = 10;
export function makeBoard(seed: string): Tile[] {
  const random = seededRandom(`sumbreak:${seed}`);
  const pairs: Tile[][] = [];
  for (let pair = 0; pair < 8; pair += 1) {
    const left = 1 + Math.floor(random() * 5);
    pairs.push([{id:pair*2,value:left},{id:pair*2+1,value:TARGET-left}]);
  }
  // Each horizontal pair is a guaranteed two-tile solution worth exactly ten.
  return pairs.flatMap((pair) => random() < .5 ? pair : [...pair].reverse());
}
const adjacent = (a: number, b: number) => {
  const ar = Math.floor(a/4), ac = a%4, br = Math.floor(b/4), bc = b%4;
  return Math.abs(ar-br)+Math.abs(ac-bc) === 1;
};
/** Finds any orthogonally connected, non-repeating chain that totals the target. */
export function findTargetChain(tiles: Array<Tile | null>, target = 10): number[] | null {
  const visit = (path: number[], sum: number): number[] | null => {
    if (sum === target) return path;
    const last = path[path.length - 1];
    for (let next = 0; next < tiles.length; next += 1) {
      if (!tiles[next] || path.includes(next) || (last !== undefined && !adjacent(last, next))) continue;
      const nextSum = sum + tiles[next]!.value;
      if (nextSum > target) continue;
      const found = visit([...path, next], nextSum);
      if (found) return found;
    }
    return null;
  };
  for (let start = 0; start < tiles.length; start += 1) {
    if (!tiles[start] || tiles[start]!.value > target) continue;
    const found = visit([start], tiles[start]!.value);
    if (found) return found;
  }
  return null;
}

export default function SumbreakGame({ seed, onWin }: Props) {
  const initial = useMemo(() => makeBoard(seed), [seed]);
  const [tiles, setTiles] = useState<(Tile|null)[]>(() => initial.map((tile) => ({...tile})));
  const [chain, setChain] = useState<number[]>([]);
  const [history, setHistory] = useState<(Tile|null)[][]>([]);
  const [moves, setMoves] = useState(0);
  const [hints, setHints] = useState(0);
  const [message, setMessage] = useState('Tap neighboring tiles to total exactly 10.');
  const [won, setWon] = useState(false);
  useEffect(() => {
    setTiles(initial.map((tile) => ({...tile})));
    setChain([]); setHistory([]); setMoves(0); setHints(0); setWon(false);
    setMessage('Tap neighboring tiles to total exactly 10.');
  }, [initial]);
  const sum = chain.reduce((n, i) => n+(tiles[i]?.value ?? 0),0);
  const clearChain = (chosen: number[], byHint = false) => {
    if (!chosen.length || chosen.reduce((n,i) => n+(tiles[i]?.value ?? 0),0) !== TARGET) return;
    const next = tiles.map((tile,i) => chosen.includes(i) ? null : tile);
    setHistory((old) => [...old, tiles.map((tile) => tile ? {...tile} : null)]);
    setTiles(next); setChain([]); setMoves((n) => n+1);
    setMessage('Nice! Find another neighboring chain that totals 10.');
    if (next.every((tile) => tile === null)) { setWon(true); onWin({ hints: hints+(byHint?1:0), moves: moves+1 }); }
  };
  const tap = (index: number) => {
    if (won || !tiles[index]) return;
    setMessage('Tap neighboring tiles to total exactly 10.');
    if (!chain.length) { setChain([index]); return; }
    if (chain[chain.length-1] === index) { setChain((old) => old.slice(0,-1)); return; }
    if (chain.includes(index)) { setMessage('A chain cannot revisit a tile. Tap its end tile to step back.'); return; }
    if (!adjacent(chain[chain.length-1],index)) { setChain([index]); return; }
    const next = [...chain,index];
    const nextSum = next.reduce((n,i) => n+(tiles[i]?.value ?? 0),0);
    if (nextSum > TARGET) { setMessage('That would pass 10. Start a new chain.'); setChain([]); return; }
    if (nextSum === TARGET) clearChain(next); else setChain(next);
  };
  const undo = () => {
    if (!history.length || won) return;
    setTiles(history[history.length-1].map((tile) => tile ? {...tile} : null));
    setHistory((old) => old.slice(0,-1)); setChain([]); setMoves((n) => Math.max(0,n-1));
    setMessage('Last cleared chain restored.');
  };
  const reset = () => { setTiles(initial.map((tile) => ({...tile}))); setHistory([]); setChain([]); setMoves(0); setHints(0); setWon(false); setMessage('Tap neighboring tiles to total exactly 10.'); };
  const hint = () => {
    if (won) return;
    const solution = findTargetChain(tiles, TARGET);
    if (!solution) { setMessage('No connected chain totals 10; undo the last clear or reset for a fresh board.'); return; }
    setHints((n) => n+1); clearChain(solution, true); setMessage('Hint used: this connected chain makes 10.');
  };
  return <section className="mg-sumbreak" aria-label="Sumbreak puzzle">
    <style>{`.mg-sumbreak{--ink:#18243b;--muted:#718096;max-width:430px;margin:auto;color:var(--ink);font:inherit}.mg-sumbreak *{box-sizing:border-box}.mg-sumbreak .mg-top{display:flex;justify-content:space-between;align-items:center}.mg-sumbreak h2{font-size:1.2rem;margin:0}.mg-sumbreak .mg-rules{color:var(--muted);font-size:.9rem;line-height:1.45;margin:7px 0 12px}.mg-sumbreak .mg-target{display:inline-block;margin:3px 0 12px;border-radius:99px;padding:7px 12px;background:#f0efff;color:#4939bf;font-weight:800}.mg-sumbreak .mg-board{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:10px;background:#f3f5fa;border-radius:16px;touch-action:manipulation}.mg-sumbreak .mg-tile{border:0;border-radius:13px;aspect-ratio:1;background:#fff;box-shadow:0 2px 5px #17233b19;color:#283653;font-size:clamp(1.3rem,8vw,2rem);font-weight:800;cursor:pointer;touch-action:manipulation}.mg-sumbreak .mg-tile.chain{background:#dcd8ff;color:#4433bc;outline:2px solid #6d5ce8}.mg-sumbreak .mg-tile.empty{visibility:hidden;pointer-events:none}.mg-sumbreak .mg-meter{text-align:center;font-weight:700;margin:10px 0;color:#5142bf;min-height:1.4em}.mg-sumbreak .mg-actions{display:flex;gap:8px;justify-content:center;margin-top:12px}.mg-sumbreak button{font:inherit}.mg-sumbreak .mg-action{border:1px solid #dce1ec;border-radius:10px;background:white;padding:9px 13px;color:#24304a;font-weight:600}.mg-sumbreak .mg-action:disabled{opacity:.45}.mg-sumbreak .mg-status{text-align:center;min-height:1.5em;margin-top:9px;color:#21805b;font-weight:700}`}</style>
    <div className="mg-top"><h2>Sumbreak</h2><span>Moves {moves}</span></div>
    <p className="mg-rules">Tap a tile, then keep tapping orthogonal neighbors (up, down, left, right). A chain totaling exactly 10 clears automatically. Clear the board to win; undo restores your last cleared chain.</p>
    <div className="mg-target">Target sum: {TARGET} · {tiles.filter(Boolean).length} tiles left</div>
    <div className="mg-board" role="grid" aria-label="4 by 4 number tile board">
      {tiles.map((tile,index) => {
        const selected = chain.includes(index);
        return <button key={index} type="button" role="gridcell" className={`mg-tile${tile?'':' empty'}${selected?' chain':''}`} aria-label={tile ? `Row ${Math.floor(index/4)+1}, column ${index%4+1}, ${tile.value}${selected?', selected in chain':''}` : 'Cleared tile'} disabled={!tile || won} onClick={() => tap(index)}>{tile?.value ?? ''}</button>;
      })}
    </div>
    <div className="mg-meter" aria-live="polite">{chain.length ? `Current chain: ${sum} / ${TARGET}` : '\u00a0'}</div>
    <div className="mg-actions"><button className="mg-action" onClick={undo} disabled={!history.length || won}>Undo</button><button className="mg-action" onClick={reset}>Reset</button><button className="mg-action" onClick={hint} disabled={won}>Hint</button></div>
    <div className="mg-status" aria-live="polite">{won ? 'All tiles cleared — perfect sum!' : message}</div>
  </section>;
}
