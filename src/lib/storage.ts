import type { Difficulty, SaveData, WinRecord } from '../types';
const KEY='gamzi-save-v1';
const empty:SaveData={wins:[],gamesPlayed:0,challengesShared:0,seenTutorials:[],unlockedAwards:[]};
export function loadSave():SaveData{try{const v=localStorage.getItem(KEY);if(!v)return {...empty};const p=JSON.parse(v) as Partial<SaveData>;return {wins:Array.isArray(p.wins)?p.wins:[],gamesPlayed:Number(p.gamesPlayed)||0,challengesShared:Number(p.challengesShared)||0,seenTutorials:Array.isArray(p.seenTutorials)?p.seenTutorials:[],unlockedAwards:Array.isArray(p.unlockedAwards)?p.unlockedAwards:[]}}catch{return {...empty}}}
export function persistSave(s:SaveData){try{localStorage.setItem(KEY,JSON.stringify(s))}catch{/* Storage may be disabled; keep play available. */}}
export function makeSeed(d:Difficulty){const b=new Uint32Array(2);try{globalThis.crypto.getRandomValues(b)}catch{b[0]=Math.floor(Math.random()*0xffffffff);b[1]=Date.now()>>>0}return `${d.toLowerCase()}-${b[0].toString(36)}${b[1].toString(36)}`}
export function recordWin(s:SaveData,r:WinRecord):SaveData{const wins=[r,...s.wins].slice(0,100);const n={...s,wins,gamesPlayed:s.gamesPlayed+1};const ids=new Set(wins.map(x=>x.gameId));n.unlockedAwards=[...(wins.length?['first-win']:[]),...(ids.size>=3?['explorer']:[]),...(wins.length>=10?['ten-wins']:[]),...(s.challengesShared?['challenger']:[])];return n}
