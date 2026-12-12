import React, { useEffect, useMemo, useState } from 'react';
import { generateMiniSudoku } from '../engine/sudokuGenerator';

type Props = { seed: string; onWin: (result: { hints: number; moves: number }) => void };
type Board = number[][];
const copy = (board: Board): Board => board.map((row) => [...row]);

export default function MiniSudokuGame({ seed, onWin }: Props) {
  const game = useMemo(() => generateMiniSudoku(seed), [seed]);
  const [board, setBoard] = useState<Board>(() => copy(game.puzzle));
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [history, setHistory] = useState<Board[]>([]);
  const [moves, setMoves] = useState(0);
  const [hints, setHints] = useState(0);
  const [won, setWon] = useState(false);
  useEffect(() => {
    setBoard(copy(game.puzzle));
    setSelected(null);
    setHistory([]);
    setMoves(0);
    setHints(0);
    setWon(false);
  }, [game]);
  const fixed = (r: number, c: number) => game.puzzle[r][c] !== 0;
  const choose = (r: number, c: number) => { if (!fixed(r, c) && !won) setSelected([r, c]); };
  const put = (value: number) => {
    if (!selected || won) return;
    const [r, c] = selected;
    if (board[r][c] === value) return;
    const next = copy(board);
    next[r][c] = value;
    setHistory((old) => [...old, copy(board)]);
    setBoard(next);
    setMoves((n) => n + 1);
    if (next.every((row, ri) => row.every((v, ci) => v === game.solution[ri][ci]))) {
      setWon(true);
      onWin({ hints, moves: moves + 1 });
    }
  };
  const undo = () => {
    if (!history.length || won) return;
    setBoard(copy(history[history.length - 1]));
    setHistory((old) => old.slice(0, -1));
    setMoves((n) => Math.max(0, n - 1));
  };
  const reset = () => {
    setBoard(copy(game.puzzle)); setHistory([]); setMoves(0); setHints(0); setWon(false); setSelected(null);
  };
  const hint = () => {
    if (won) return;
    const target = selected && board[selected[0]][selected[1]] !== game.solution[selected[0]][selected[1]]
      ? selected
      : (() => { for (let r = 0; r < 6; r += 1) for (let c = 0; c < 6; c += 1) if (board[r][c] !== game.solution[r][c]) return [r, c] as [number, number]; return null; })();
    if (!target) return;
    const [r, c] = target;
    const next = copy(board); next[r][c] = game.solution[r][c];
    setHistory((old) => [...old, copy(board)]); setBoard(next); setSelected(target);
    setHints((n) => n + 1); setMoves((n) => n + 1);
    if (next.every((row, ri) => row.every((v, ci) => v === game.solution[ri][ci]))) {
      setWon(true); onWin({ hints: hints + 1, moves: moves + 1 });
    }
  };
  const conflicts = new Set<string>();
  for (let r = 0; r < 6; r += 1) for (let c = 0; c < 6; c += 1) {
    const v = board[r][c]; if (!v || fixed(r, c)) continue;
    if (board[r].some((x, i) => i !== c && x === v) || board.some((row, i) => i !== r && row[c] === v)) conflicts.add(`${r},${c}`);
    const br = Math.floor(r / 2) * 2, bc = Math.floor(c / 3) * 3;
    for (let rr = br; rr < br + 2; rr += 1) for (let cc = bc; cc < bc + 3; cc += 1) if ((rr !== r || cc !== c) && board[rr][cc] === v) conflicts.add(`${r},${c}`);
  }
  return <section className="mg-sudoku" aria-label="Mini Sudoku">
    <style>{`.mg-sudoku{--ink:#18243b;--muted:#718096;--accent:#6d5ce8;color:var(--ink);font:inherit;max-width:430px;margin:auto}.mg-sudoku *{box-sizing:border-box}.mg-sudoku .mg-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}.mg-sudoku h2{font-size:1.2rem;margin:0}.mg-sudoku .mg-sub{color:var(--muted);font-size:.88rem;margin:4px 0 12px}.mg-sudoku .mg-board{display:grid;grid-template-columns:repeat(6,1fr);border:2px solid #334155;border-radius:12px;overflow:hidden;aspect-ratio:1}.mg-sudoku .mg-cell{border:0;border-right:1px solid #dbe1ed;border-bottom:1px solid #dbe1ed;background:#fff;color:#313c57;font-size:clamp(1.1rem,6vw,1.65rem);font-weight:600;cursor:pointer;touch-action:manipulation}.mg-sudoku .mg-cell:nth-child(6n){border-right:0}.mg-sudoku .mg-cell:nth-child(n+31){border-bottom:0}.mg-sudoku .mg-cell:nth-child(6n+3){border-right:2px solid #72809b}.mg-sudoku .mg-cell:nth-child(n+13):nth-child(-n+18),.mg-sudoku .mg-cell:nth-child(n+25):nth-child(-n+30){border-bottom:2px solid #72809b}.mg-sudoku .mg-cell.fixed{background:#f1f3fa;color:#17233b}.mg-sudoku .mg-cell.selected{background:#ddd9ff;color:#3424b3}.mg-sudoku .mg-cell.conflict{color:#d1384e;background:#fff0f1}.mg-sudoku .mg-actions,.mg-sudoku .mg-pad{display:flex;gap:8px;margin-top:12px;justify-content:center}.mg-sudoku button{font:inherit}.mg-sudoku .mg-action{border:1px solid #dce1ec;border-radius:10px;background:#fff;padding:9px 13px;color:#24304a;font-weight:600}.mg-sudoku .mg-action:disabled{opacity:.45}.mg-sudoku .mg-pad{display:grid;grid-template-columns:repeat(7,1fr)}.mg-sudoku .mg-num{border:0;border-radius:10px;background:#f0efff;color:#4535be;aspect-ratio:1;font-size:1.15rem;font-weight:700}.mg-sudoku .mg-status{text-align:center;min-height:1.4em;margin-top:10px;color:#21805b;font-weight:700}`}</style>
    <div className="mg-top"><h2>Mini Sudoku</h2><span aria-live="polite">Moves {moves}</span></div>
    <p className="mg-sub">Fill 1–6 in every row, column, and 2 × 3 box.</p>
    <div className="mg-board" role="grid" aria-label="6 by 6 Sudoku grid">
      {board.flatMap((row, r) => row.map((value, c) => {
        const isSelected = selected?.[0] === r && selected?.[1] === c;
        return <button key={`${r}-${c}`} type="button" role="gridcell" aria-label={`Row ${r + 1}, column ${c + 1}${value ? `, ${value}` : ', empty'}${fixed(r, c) ? ', clue' : ''}`} className={`mg-cell${fixed(r,c) ? ' fixed' : ''}${isSelected ? ' selected' : ''}${conflicts.has(`${r},${c}`) ? ' conflict' : ''}`} onClick={() => choose(r,c)}>{value || ''}</button>;
      }))}
    </div>
    <div className="mg-pad" aria-label="Number pad">{[1,2,3,4,5,6].map((n) => <button className="mg-num" key={n} onClick={() => put(n)} disabled={won} aria-label={`Enter ${n}`}>{n}</button>)}<button className="mg-action" onClick={() => put(0)} disabled={won}>⌫</button></div>
    <div className="mg-actions"><button className="mg-action" onClick={undo} disabled={!history.length || won}>Undo</button><button className="mg-action" onClick={reset}>Reset</button><button className="mg-action" onClick={hint} disabled={won}>Hint</button></div>
    <div className="mg-status" aria-live="polite">{won ? 'Solved! Great work.' : selected ? `Selected row ${selected[0] + 1}, column ${selected[1] + 1}` : 'Choose an empty square to begin.'}</div>
  </section>;
}
