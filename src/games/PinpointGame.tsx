import React,{useEffect,useMemo,useState} from 'react';
import {PINPOINT_PUZZLES,seededIndex} from './wordData';

type Props={seed:string;onWin:(result:{hints:number;moves:number})=>void};
type Snapshot={revealed:number;guesses:string[];hints:number};
const normalize=(s:string)=>s.toLocaleLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim().replace(/^(the|a|an)\s+/,'').replace(/\s+/g,'');
function editDistance(a:string,b:string){
 if(Math.abs(a.length-b.length)>2)return 3;
 let prev=Array.from({length:b.length+1},(_,i)=>i),prevPrev:number[]=[];
 for(let i=1;i<=a.length;i++){
  const row=[i];
  for(let j=1;j<=b.length;j++){
   let d=Math.min(prev[j]+1,row[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));
   if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d=Math.min(d,prevPrev[j-2]+1);
   row[j]=d;
  }
  prevPrev=prev;prev=row;
 }
 return prev[b.length];
}
function isCloseMatch(input:string,candidate:string){
 const a=normalize(input),b=normalize(candidate);
 if(!a||!b)return false;
 if(a===b)return true;
 const allowance=Math.max(a.length,b.length)>=10?2:Math.max(a.length,b.length)>=5?1:0;
 return allowance>0&&Math.abs(a.length-b.length)<=allowance&&editDistance(a,b)<=allowance;
}
const css:React.CSSProperties={maxWidth:620,margin:'0 auto',padding:22,borderRadius:24,background:'linear-gradient(145deg,#111827,#1e293b)',color:'#f8fafc',fontFamily:'system-ui,sans-serif',boxShadow:'0 18px 60px #0f172a30'};
const btn:React.CSSProperties={border:0,borderRadius:12,padding:'11px 16px',fontWeight:700,cursor:'pointer',background:'#334155',color:'white'};
export default function PinpointGame({seed,onWin}:Props){
 const puzzle=useMemo(()=>PINPOINT_PUZZLES[seededIndex(seed,PINPOINT_PUZZLES.length)],[seed]);
 const answers=useMemo(()=>[puzzle.answer,...(puzzle.aliases||[])],[puzzle]);
 const [revealed,setRevealed]=useState(1),[guess,setGuess]=useState(''),[guesses,setGuesses]=useState<string[]>([]),[hints,setHints]=useState(0),[won,setWon]=useState(false),[notice,setNotice]=useState(''),[history,setHistory]=useState<Snapshot[]>([]);
 useEffect(()=>{setRevealed(1);setGuess('');setGuesses([]);setHints(0);setWon(false);setNotice('');setHistory([]);},[seed]);
 const snapshot=():Snapshot=>({revealed,guesses:[...guesses],hints});
 const reset=()=>{setRevealed(1);setGuess('');setGuesses([]);setHints(0);setWon(false);setNotice('');setHistory([]);};
 const submit=(e:React.FormEvent)=>{
  e.preventDefault();const value=guess.trim();if(!value||won)return;
  setHistory(v=>[...v,snapshot()]);setGuesses(v=>[value,...v]);setGuess('');
  if(answers.some(answer=>isCloseMatch(value,answer))){setWon(true);setNotice('That’s it!');onWin({hints,moves:guesses.length+1});}
  else setNotice('Not quite — try another answer.');
 };
 const hint=()=>{if(won||revealed>=5)return;setHistory(v=>[...v,snapshot()]);setRevealed(n=>n+1);setHints(n=>n+1);setNotice('A clue has been revealed.');};
 const undo=()=>{
  const last=history[history.length-1];if(!last)return;
  setRevealed(last.revealed);setGuesses(last.guesses);setHints(last.hints);setHistory(v=>v.slice(0,-1));setWon(false);setNotice('Last action undone.');
 };
 return <main style={css}>
  <header style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:10,flexWrap:'wrap'}}><div><div style={{color:'#a5b4fc',fontSize:12,fontWeight:800,letterSpacing:2}}>GAMZI · PINPOINT</div><h2 style={{margin:'5px 0 0',fontSize:26}}>Name the category</h2></div><span style={{fontSize:12,color:'#cbd5e1'}}>Curated set · {PINPOINT_PUZZLES.length} puzzles</span></header>
  <p style={{color:'#cbd5e1',margin:'18px 0 12px'}}>Clues point to one shared answer. Reveal them one at a time; fewer clues earns a better score.</p>
  <section aria-label="Clues" style={{display:'grid',gap:9}}>{puzzle.clues.slice(0,revealed).map((clue,i)=><div key={i} style={{display:'flex',gap:12,alignItems:'center',background:'#ffffff0c',border:'1px solid #ffffff16',padding:'12px 14px',borderRadius:13}}><b style={{color:'#a5b4fc',width:25}}>0{i+1}</b><span>{clue}</span></div>)}</section>
  {!won?<form onSubmit={submit} style={{display:'flex',gap:8,marginTop:16}}><input aria-label="Your answer" autoComplete="off" value={guess} onChange={e=>setGuess(e.target.value)} placeholder="Your answer…" style={{flex:1,minWidth:0,padding:13,borderRadius:12,border:'1px solid #475569',background:'#0f172a',color:'white',fontSize:16}}/><button type="submit" style={{...btn,background:'#6366f1'}}>Guess</button></form>:<div role="status" style={{padding:15,marginTop:15,borderRadius:14,background:'#065f4640',color:'#bbf7d0'}}><b>{puzzle.answer}</b> — solved with {hints} hint{hints===1?'':'s'}.</div>}
  {guesses.length>0&&<p style={{fontSize:13,color:'#cbd5e1',margin:'10px 0 0'}}>Previous guesses: {guesses.join(' · ')}</p>}
  {notice&&<p role="status" style={{minHeight:20,color:'#cbd5e1',margin:'10px 0 0'}}>{notice}</p>}
  <div style={{display:'flex',gap:8,marginTop:14,flexWrap:'wrap'}}><button style={btn} onClick={undo} disabled={!history.length}>Undo</button><button style={{...btn,background:'#4f46e5'}} onClick={hint} disabled={won||revealed>=5}>Hint · reveal clue</button><button style={btn} onClick={reset}>Reset</button><span style={{marginLeft:'auto',alignSelf:'center',fontSize:13,color:'#cbd5e1'}}>Clue {revealed}/5 · guesses {guesses.length}</span></div>
 </main>;
}
