import React,{useEffect,useMemo,useRef,useState} from 'react';
import {seededIndex,WEND_BOARDS} from './wordData';

type Props={seed:string;onWin:(result:{hints:number;moves:number})=>void};
type Snapshot={found:string[];hints:number;moves:number};
const adjacent=(a:number,b:number)=>Math.abs((a%4)-(b%4))<=1&&Math.abs(Math.floor(a/4)-Math.floor(b/4))<=1&&a!==b;
function findPath(letters:string[],word:string):number[]|null{
 const target=word.toUpperCase();if(!target||target.length>letters.length)return null;
 function walk(pos:number,at:number,used:number[]):number[]|null{
  if(letters[pos]?.toUpperCase()!==target[at])return null;
  const next=[...used,pos];if(at===target.length-1)return next;
  for(let n=0;n<letters.length;n++)if(!next.includes(n)&&adjacent(pos,n)){const got=walk(n,at+1,next);if(got)return got;}
  return null;
 }
 for(let n=0;n<letters.length;n++){const path=walk(n,0,[]);if(path)return path;}
 return null;
}
const base:React.CSSProperties={maxWidth:620,margin:'0 auto',padding:22,borderRadius:24,background:'#101b33',color:'#f8fafc',fontFamily:'system-ui,sans-serif',boxShadow:'0 18px 60px #0f172a30'};
const btn:React.CSSProperties={border:0,borderRadius:11,padding:'10px 14px',fontWeight:750,cursor:'pointer',background:'#334155',color:'white',touchAction:'manipulation'};
export default function WendGame({seed,onWin}:Props){
 const board=useMemo(()=>WEND_BOARDS[seededIndex(seed,WEND_BOARDS.length)],[seed]);
 const targetWords=useMemo(()=>board.words.map(w=>w.toUpperCase()),[board]);
 const [path,setPath]=useState<number[]>([]),[found,setFound]=useState<string[]>([]),[hints,setHints]=useState(0),[moves,setMoves]=useState(0),[history,setHistory]=useState<Snapshot[]>([]),[notice,setNotice]=useState(''),[won,setWon]=useState(false);
 const dragging=useRef(false);
 useEffect(()=>{setPath([]);setFound([]);setHints(0);setMoves(0);setHistory([]);setNotice('');setWon(false);dragging.current=false;},[seed]);
 const coverage=useMemo(()=>{const used=new Set<number>();for(const word of targetWords){const p=findPath(board.letters,word);if(p)p.forEach(i=>used.add(i));}return used.size;},[board,targetWords]);
 const snapshot=():Snapshot=>({found:[...found],hints,moves});
 const start=(i:number)=>{if(won)return;setPath([i]);setNotice('');};
 const extend=(i:number)=>setPath(p=>{if(won||!p.length||p.includes(i)||!adjacent(p[p.length-1],i))return p;return [...p,i];});
 const submitPath=()=>{
  if(path.length<2){setNotice('Choose at least two adjacent tiles.');setPath([]);return;}
  const word=path.map(i=>board.letters[i].toUpperCase()).join(''),nextMoves=moves+1;setMoves(nextMoves);setHistory(h=>[...h,snapshot()]);
  if(targetWords.includes(word)&&!found.includes(word)){
   const next=[...found,word];setFound(next);setNotice(`Found ${word}!`);
   if(targetWords.every(w=>next.includes(w))){setWon(true);onWin({hints,moves:nextMoves});}
  }else setNotice(found.includes(word)?`${word} is already found.`:`${word} is not in this board’s curated word list.`);
  setPath([]);
 };
 const undo=()=>{
  if(path.length){setPath([]);setNotice('Current path cleared.');return;}
  const last=history[history.length-1];if(!last||won)return;
  setFound(last.found);setHints(last.hints);setMoves(last.moves);setHistory(h=>h.slice(0,-1));setWon(false);setNotice('Last found word or hint undone.');
 };
 const reset=()=>{setPath([]);setFound([]);setHints(0);setMoves(0);setHistory([]);setNotice('');setWon(false);dragging.current=false;};
 const hint=()=>{
  if(won)return;const word=targetWords.find(w=>!found.includes(w));if(!word)return;
  setHistory(h=>[...h,snapshot()]);const next=[...found,word],nextHints=hints+1,nextMoves=moves+1;setFound(next);setHints(nextHints);setMoves(nextMoves);setNotice(`Hint revealed: ${word}`);
  if(targetWords.every(w=>next.includes(w))){setWon(true);onWin({hints:nextHints,moves:nextMoves});}
 };
 const indexAt=(e:React.PointerEvent<HTMLDivElement>)=>{
  const node=document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLElement>('[data-tile-index]');
  if(!node||!e.currentTarget.contains(node))return null;const n=Number(node.dataset.tileIndex);return Number.isInteger(n)?n:null;
 };
 const pointerDown=(e:React.PointerEvent<HTMLDivElement>)=>{
  if(e.pointerType==='mouse'&&e.button!==0)return;const i=indexAt(e);if(i===null)return;e.preventDefault();
  try{e.currentTarget.setPointerCapture(e.pointerId);}catch{/* Capture may be unsupported in an embedded webview. */}
  if(!path.length||path[path.length-1]===i)start(i);else extend(i);
 };
 const pointerMove=(e:React.PointerEvent<HTMLDivElement>)=>{
  if(e.pointerType==='mouse'&&e.buttons===0)return;const i=indexAt(e);if(i===null)return;
  if(path.length&&path[path.length-1]!==i)dragging.current=true;extend(i);
 };
 const pointerUp=()=>{if(dragging.current){dragging.current=false;submitPath();}};
 const pointerCancel=()=>{dragging.current=false;setPath([]);setNotice('Gesture cancelled.');};
 return <main style={base}>
  <header style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap'}}><div><div style={{fontSize:12,letterSpacing:2,fontWeight:850,color:'#8ee5d1'}}>GAMZI · WEND</div><h2 style={{margin:'5px 0',fontSize:27}}>Find words in the grid</h2></div><span style={{fontSize:12,color:'#cbd5e1'}}>Curated set · {targetWords.length} words</span></header>
  <p style={{color:'#cbd5e1',margin:'4px 0 16px'}}>Trace adjacent letters in any direction without reusing a tile. Drag and release, or tap a path then choose Check word. Every tile appears in the curated set.</p>
  <div role="grid" aria-label="4 by 4 letter grid" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerCancel={pointerCancel} onPointerUp={pointerUp} style={{display:'grid',gridTemplateColumns:'repeat(4,minmax(48px,76px))',gap:9,justifyContent:'center',touchAction:'none',userSelect:'none'}}>
   {board.letters.map((letter,i)=><button key={i} type="button" role="gridcell" data-tile-index={i} aria-label={`${letter}, row ${Math.floor(i/4)+1} column ${i%4+1}`} aria-pressed={path.includes(i)} onClick={e=>{if(e.detail!==0||won)return;if(path.length===0)start(i);else extend(i);}} style={{aspectRatio:'1',borderRadius:15,border:path.includes(i)?'3px solid #8ee5d1':'1px solid #ffffff28',background:path.includes(i)?'#145d57':'#1e2d4a',color:'white',fontSize:25,fontWeight:850,cursor:'pointer',touchAction:'none'}}>{letter.toUpperCase()}</button>)}
  </div>
  <div style={{display:'flex',justifyContent:'center',gap:8,marginTop:8,flexWrap:'wrap'}}><button type="button" style={{...btn,background:'#14816e'}} onClick={submitPath} disabled={won||path.length<2}>Check word</button><button type="button" style={btn} onClick={()=>setPath([])} disabled={!path.length||won}>Clear path</button></div>
  <div style={{textAlign:'center',minHeight:36,padding:10,color:'#8ee5d1',fontWeight:700,letterSpacing:2}} aria-live="polite">{path.map(i=>board.letters[i].toUpperCase()).join('')||notice||'Drag across letters or tap a path'}</div>
  <div style={{display:'flex',justifyContent:'center',flexWrap:'wrap',gap:5,fontSize:12}} aria-label="Curated words">{targetWords.map(w=><span key={w} style={{padding:'5px 8px',borderRadius:9,background:found.includes(w)?'#145d57':'#26354e',color:found.includes(w)?'#b9fff0':'#cbd5e1'}}>{found.includes(w)?'✓ ':''}{found.includes(w)?w:`${w.length} letters`}</span>)}</div>
  <p style={{textAlign:'center',fontSize:12,color:'#cbd5e1'}}>Tile coverage: {coverage}/16</p>
  {won&&<p role="status" style={{textAlign:'center',color:'#b9fff0',fontWeight:800}}>Every curated word found!</p>}
  <div style={{display:'flex',gap:8,marginTop:14,flexWrap:'wrap'}}><button type="button" style={btn} onClick={undo} disabled={(!path.length&&!history.length)||won}>Undo</button><button type="button" style={{...btn,background:'#14816e'}} onClick={hint} disabled={won||found.length===targetWords.length}>Hint · reveal word</button><button type="button" style={btn} onClick={reset}>Reset</button><span style={{marginLeft:'auto',alignSelf:'center',fontSize:13,color:'#cbd5e1'}}>Found {found.length}/{targetWords.length} · moves {moves} · hints {hints}</span></div>
 </main>;
}
