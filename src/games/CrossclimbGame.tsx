import React,{useEffect,useMemo,useState} from 'react';
import {CROSSCLIMB_PUZZLES,seedHash,seededIndex} from './wordData';

type Props={seed:string;onWin:(result:{hints:number;moves:number})=>void};
type Card={word:string;clue:string;id:number};
type Snapshot={items:Card[];revealed:number[];hints:number;moves:number};
const base:React.CSSProperties={maxWidth:640,margin:'0 auto',padding:22,borderRadius:24,background:'#f4f1e9',color:'#17212b',fontFamily:'system-ui,sans-serif',boxShadow:'0 18px 60px #0f172a24'};
function shuffle<T>(a:T[],seed:number):T[]{const out=[...a];let x=seed||1;for(let i=out.length-1;i>0;i--){x^=x<<13;x^=x>>>17;x^=x<<5;const j=(x>>>0)%(i+1);[out[i],out[j]]=[out[j],out[i]];}return out;}
const btn:React.CSSProperties={border:0,borderRadius:11,padding:'10px 14px',fontWeight:750,cursor:'pointer',background:'#223344',color:'white'};
export default function CrossclimbGame({seed,onWin}:Props){
 const idx=seededIndex(seed,CROSSCLIMB_PUZZLES.length),puzzle=CROSSCLIMB_PUZZLES[idx];
 const initial=useMemo(()=>{
  const cards=shuffle(puzzle.words.map((word,i)=>({word,clue:puzzle.clues[i],id:i})),seedHash(seed+'cross'));
  if(cards.every((x,i)=>x.id===i))[cards[0],cards[1]]=[cards[1],cards[0]];
  return cards;
 },[seed,puzzle]);
 const [items,setItems]=useState(initial),[selected,setSelected]=useState<number|null>(null),[history,setHistory]=useState<Snapshot[]>([]),[hints,setHints]=useState(0),[moves,setMoves]=useState(0),[won,setWon]=useState(false),[revealed,setRevealed]=useState<number[]>([]),[notice,setNotice]=useState('');
 useEffect(()=>{setItems(initial);setSelected(null);setHistory([]);setHints(0);setMoves(0);setWon(false);setRevealed([]);setNotice('');},[initial]);
 const solved=items.every((x,i)=>x.id===i);
 const snapshot=():Snapshot=>({items:[...items],revealed:[...revealed],hints,moves});
 const swap=(index:number)=>{
  if(won)return;
  if(selected===null){setSelected(index);return;}
  if(selected===index){setSelected(null);return;}
  setHistory(h=>[...h,snapshot()]);const copy=[...items];[copy[selected],copy[index]]=[copy[index],copy[selected]];
  const nextMoves=moves+1;setItems(copy);setMoves(nextMoves);setSelected(null);setNotice('');
  if(copy.every((x,i)=>x.id===i)){setWon(true);onWin({hints,moves:nextMoves});}
 };
 const undo=()=>{const last=history[history.length-1];if(!last||won)return;setItems(last.items);setRevealed(last.revealed);setHints(last.hints);setMoves(last.moves);setSelected(null);setWon(false);setHistory(h=>h.slice(0,-1));setNotice('Last action undone.');};
 const reset=()=>{setItems(initial);setHistory([]);setSelected(null);setHints(0);setMoves(0);setWon(false);setRevealed([]);setNotice('');};
 const hint=()=>{
  if(won)return;const i=items.findIndex((x,n)=>x.id!==n&&!revealed.includes(n));if(i<0)return;
  const target=items.findIndex(x=>x.id===i);if(target<0)return;
  setHistory(h=>[...h,snapshot()]);const copy=[...items];[copy[i],copy[target]]=[copy[target],copy[i]];
  const nextHints=hints+1,nextMoves=moves+1;setItems(copy);setRevealed(r=>[...r,i]);setHints(nextHints);setMoves(nextMoves);setNotice(`Placed ${copy[i].word} in its correct position.`);
  if(copy.every((x,n)=>x.id===n)){setWon(true);onWin({hints:nextHints,moves:nextMoves});}
 };
 return <main style={base}>
  <header style={{display:'flex',justifyContent:'space-between',gap:10,alignItems:'center',flexWrap:'wrap'}}><div><div style={{fontSize:12,letterSpacing:2,fontWeight:850,color:'#5b4cc4'}}>GAMZI · CROSSCLIMB</div><h2 style={{margin:'5px 0',fontSize:27}}>Build the word ladder</h2></div><span style={{fontSize:12,color:'#52606d'}}>Curated set · {CROSSCLIMB_PUZZLES.length} ladders</span></header>
  <p style={{color:'#52606d',margin:'4px 0 17px'}}>Arrange each clue and word so neighboring words differ by one letter. Tap two cards to swap. Start and finish are shown.</p>
  <div style={{display:'flex',justifyContent:'space-between',fontWeight:800,color:'#5b4cc4',marginBottom:10,gap:8,flexWrap:'wrap'}}><span>START · {puzzle.words[0]}</span><span>END · {puzzle.words[4]}</span></div>
  <div role="list" aria-label="Word ladder cards" style={{display:'grid',gap:9}}>{items.map((item,i)=><button key={item.id} type="button" onClick={()=>swap(i)} aria-pressed={selected===i} aria-label={`Position ${i+1}: ${item.word}. ${item.clue}${selected===i?', selected':''}`} style={{textAlign:'left',display:'flex',alignItems:'center',gap:12,padding:'12px 14px',minHeight:67,borderRadius:14,border:selected===i?'3px solid #7565dd':'2px solid #d8d3c7',background:won||item.id===i?'#e3f6e9':'white',color:'#17212b',cursor:'pointer',touchAction:'manipulation'}}><b aria-hidden="true" style={{width:28,color:'#807a70'}}>{i+1}</b><b aria-hidden="true" style={{minWidth:56,fontSize:19,letterSpacing:1.4}}>{item.word}</b><span aria-hidden="true" style={{color:'#56606b'}}>{item.clue}</span>{revealed.includes(i)&&<small aria-hidden="true" style={{marginLeft:'auto',color:'#6554ca'}}>hint</small>}</button>)}</div>
  {notice&&<p role="status" style={{color:'#52606d'}}>{notice}</p>}{won&&<p role="status" style={{padding:13,borderRadius:12,background:'#d1fae5',color:'#065f46',fontWeight:700}}>Ladder complete: {puzzle.words.join(' → ')}</p>}
  <div style={{display:'flex',gap:8,marginTop:14,flexWrap:'wrap'}}><button type="button" style={btn} onClick={undo} disabled={!history.length||won}>Undo</button><button type="button" style={{...btn,background:'#6255c9'}} onClick={hint} disabled={won||solved}>Hint · place one</button><button type="button" style={btn} onClick={reset}>Reset</button><span style={{marginLeft:'auto',alignSelf:'center',fontSize:13,color:'#52606d'}}>Moves {moves} · hints {hints}</span></div>
 </main>;
}
