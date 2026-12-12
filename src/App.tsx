import { Component, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Award, Check, CircleHelp, Clock3, Flag, Medal, RefreshCw, Share2, Sparkles, Trophy, WifiOff, Zap } from 'lucide-react';
import { BottomNav, type View } from './components/BottomNav';
import { GameCard } from './components/GameCard';
import { Modal } from './components/Modal';
import { Toast } from './components/Toast';
import { TutorialSheet } from './components/TutorialSheet';
import { loadSave, makeSeed, persistSave, recordWin } from './lib/storage';
import type { Difficulty, GameComponent, GameInfo, GameResult, SaveData, WinRecord } from './types';

const moduleFiles = import.meta.glob('./games/**/*.{tsx,ts}', { eager: true }) as Record<string, { default?: unknown }>;
function titleFromPath(path: string) {
  const parts = path.replace(/\\/g, '/').split('/').filter(Boolean);
  let name = parts[parts.length - 1] || 'game';
  if (/^index\.(tsx|ts)$/.test(name)) name = parts[parts.length - 2] || name;
  name = name.replace(/\.(tsx|ts)$/, '').replace(/Game$/, '').replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[-_]+/g, ' ');
  return name.replace(/\b\w/g, x => x.toUpperCase());
}
const games: GameInfo[] = Object.entries(moduleFiles).filter(([, mod]) => typeof mod.default === 'function').map(([path, mod]) => {
  const title = titleFromPath(path);
  const id = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return { id, title, Game: mod.default as GameComponent };
}).sort((a,b) => a.title.localeCompare(b.title));

class GameErrorBoundary extends Component<{children: ReactNode}, {failed:boolean}> {
  state={failed:false}; static getDerivedStateFromError(){return {failed:true};}
  render(){return this.state.failed?<div className="error-box"><CircleHelp size={24}/><h2>This game hit a snag</h2><p>Your saved results are safe. Try a fresh puzzle or return to the games list.</p><button className="button button-primary" onClick={()=>this.setState({failed:false})}>Try again</button></div>:this.props.children;}
}

const awardList = [
  {id:'first-win',name:'First little win',description:'Finish any game once',icon:'🌟'},
  {id:'explorer',name:'Curious player',description:'Win three different games',icon:'🧭'},
  {id:'ten-wins',name:'On a roll',description:'Collect ten wins',icon:'🔥'},
  {id:'challenger',name:'Challenge maker',description:'Share a seeded challenge',icon:'📨'},
];
const bots = [{name:'Milo',emoji:'🦊',finish:34},{name:'Nia',emoji:'🐸',finish:52},{name:'Sol',emoji:'🐻',finish:71}];

export default function App() {
  const [save,setSave]=useState<SaveData>(()=>loadSave());
  const [view,setView]=useState<View>('games');
  const [selected,setSelected]=useState<GameInfo|null>(null);
  const [difficulty,setDifficulty]=useState<Difficulty>('Classic');
  const [seed,setSeed]=useState(()=>new URLSearchParams(location.search).get('seed')||makeSeed('Classic'));
  const [loading,setLoading]=useState(false);
  const [splash,setSplash]=useState(true);
  const [tutorial,setTutorial]=useState(false);
  const [win,setWin]=useState<WinRecord|null>(null);
  const [race,setRace]=useState(false);
  const [raceStarted,setRaceStarted]=useState<number|null>(null);
  const [raceElapsed,setRaceElapsed]=useState(0);
  const [toast,setToast]=useState('');
  const [search,setSearch]=useState('');
  const wonRef=useRef(false);
  const deepLinkHandled=useRef(false);
  const loadingTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const activeWins=useMemo(()=>selected?save.wins.filter(w=>w.gameId===selected.id).length:0,[selected,save.wins]);

  useEffect(()=>{persistSave(save)},[save]);
  useEffect(()=>{const t=setTimeout(()=>setSplash(false),1800);return()=>clearTimeout(t)},[]);
  useEffect(()=>{if(!raceStarted)return;const id=setInterval(()=>setRaceElapsed(Math.floor((Date.now()-raceStarted)/1000)),300);return()=>clearInterval(id)},[raceStarted]);
  useEffect(()=>{if(!toast)return;const id=setTimeout(()=>setToast(''),2400);return()=>clearTimeout(id)},[toast]);
  useEffect(()=>{
    if(deepLinkHandled.current||!games.length)return;
    const params=new URLSearchParams(location.search), id=params.get('game');
    if(!id)return;
    const found=games.find(g=>g.id===id);
    if(found){deepLinkHandled.current=true;openGame(found,false,params.get('seed')||undefined)}
  },[]);

  const showLoading=useCallback((done:()=>void)=>{
    if(loadingTimer.current)clearTimeout(loadingTimer.current);
    setLoading(true);loadingTimer.current=setTimeout(()=>{setLoading(false);done()},400);
  },[]);
  const closeTutorial=()=>{
    if(selected&&!save.seenTutorials.includes(selected.id))setSave(s=>({...s,seenTutorials:[...s.seenTutorials,selected.id]}));
    setTutorial(false);
  };
  function openGame(game:GameInfo,isRace=false,sharedSeed?:string){
    setView('games');setRace(isRace);setSelected(game);setWin(null);wonRef.current=false;
    const nextSeed=sharedSeed||makeSeed(difficulty);setSeed(nextSeed);
    if(isRace){setRaceStarted(Date.now()+3000);setRaceElapsed(0)}else{setRaceStarted(null)}
    showLoading(()=>{if(!save.seenTutorials.includes(game.id))setTutorial(true)});
    const url=new URL(location.href);url.searchParams.set('game',game.id);url.searchParams.set('seed',nextSeed);history.replaceState(null,'',url);
  }
  function newPuzzle(nextDifficulty=difficulty){
    if(!selected)return;setDifficulty(nextDifficulty);setWin(null);wonRef.current=false;
    const nextSeed=makeSeed(nextDifficulty);setSeed(nextSeed);
    showLoading(()=>{});
    const url=new URL(location.href);url.searchParams.set('game',selected.id);url.searchParams.set('seed',nextSeed);history.replaceState(null,'',url);
  }
  const onWin=useCallback((result:GameResult)=>{
    if(wonRef.current||!selected)return;wonRef.current=true;
    const record:WinRecord={gameId:selected.id,gameTitle:selected.title,wonAt:Date.now(),hints:Math.max(0,result?.hints||0),moves:Math.max(0,result?.moves||0),difficulty,seed};
    setSave(s=>recordWin(s,record));setWin(record);
  },[selected,difficulty,seed]);
  async function shareChallenge(record?:WinRecord){
    if(!selected)return;
    const targetSeed=record?.seed||seed;
    const url=new URL(location.href);url.search='';url.searchParams.set('game',selected.id);url.searchParams.set('seed',targetSeed);
    const text=`I just played ${selected.title} on Gamzi. Can you beat my challenge?`;
    try{if(navigator.share)await navigator.share({title:`${selected.title} challenge`,text,url:url.toString()});else{await navigator.clipboard.writeText(url.toString());setToast('Challenge link copied')}}catch(err){if(err instanceof Error&&err.name!=='AbortError')setToast('Could not share this link')}
    setSave(s=>{const n={...s,challengesShared:s.challengesShared+1};if(!n.unlockedAwards.includes('challenger'))n.unlockedAwards=[...n.unlockedAwards,'challenger'];return n});
  }
  function leaveGame(){setSelected(null);setRace(false);setRaceStarted(null);setWin(null);const u=new URL(location.href);u.search='';history.replaceState(null,'',u);}
  const filtered=games.filter(g=>g.title.toLowerCase().includes(search.toLowerCase()));
  const getWins=(id:string)=>save.wins.filter(w=>w.gameId===id).length;
  const elapsed=raceStarted?Math.max(0,raceElapsed):0;

  return <div className="app-frame">
    <header className="topbar"><button className="brand" onClick={leaveGame} aria-label="Gamzi home"><span className="brand-mark">g</span><span>gamzi<span className="brand-dot">.</span></span></button><div className="top-actions"><span className="offline-pill"><span/> Local play</span><span className="avatar" aria-label="Player profile">K</span></div></header>
    <main className="main-content" id="main-content">
      {!selected&&<>
        {view==='games'&&<section className="hub-view"><div className="hero-panel"><div className="hero-copy"><p className="eyebrow">A LITTLE PLAY BREAK</p><h1>Pick a game.<br/><span>Find your flow.</span></h1><p>Quick brain breaks, friendly races, and tiny wins.</p><div className="hero-stats"><span><Zap size={14}/>{save.wins.length} wins</span><span><Award size={14}/>{save.unlockedAwards.length} awards</span></div></div><div className="hero-art" aria-hidden="true"><span className="hero-spark">✦</span><span className="hero-ball">G</span><span className="hero-star">✳</span></div></div>
          <div className="section-heading"><div><p className="eyebrow">YOUR ARCADE</p><h2>Choose your game</h2></div><span className="count-chip">{games.length} {games.length===1?'game':'games'}</span></div>
          {games.length>0?<><label className="search-box"><span className="sr-only">Search games</span><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Find a game…" aria-label="Find a game"/></label><div className="game-grid">{filtered.map((game,i)=><GameCard key={game.id} game={game} index={i} wins={getWins(game.id)} onPlay={g=>openGame(g)}/>)}</div></>:<div className="empty-card"><div className="empty-emoji">🪄</div><h3>Your arcade is getting ready</h3><p>Game modules will show up here as soon as they’re added to the build.</p></div>}
          {games.length>5&&<div className="note-row"><Sparkles size={15}/> Fresh puzzles are generated on your device.</div>}
        </section>}
        {view==='race'&&<section className="content-view"><p className="eyebrow">FRIENDLY COMPETITION</p><h1 className="page-title">Race the clock</h1><div className="race-banner"><div className="race-banner-icon"><Flag size={26}/></div><div><h2>Practice race</h2><p>Race your own puzzle against clearly simulated paces.</p></div></div><div className="honesty-note"><WifiOff size={17}/><span>Live rooms aren’t available yet. No real players are shown here.</span></div><div className="race-list-heading"><h3>Pick a game to race</h3><span>SIMULATED</span></div>{games.length?<div className="game-grid">{games.map((g,i)=><GameCard key={g.id} game={g} index={i} wins={getWins(g.id)} onPlay={game=>openGame(game,true)}/>)}</div>:<div className="empty-card"><p>Race mode will be ready when the game modules are connected.</p></div>}<div className="bot-preview">{bots.map(b=><div key={b.name}><span>{b.emoji}</span><b>{b.name}</b><small>simulated pace</small></div>)}</div></section>}
        {view==='ranks'&&<section className="content-view"><p className="eyebrow">YOUR PERSONAL SCOREBOARD</p><h1 className="page-title">Ranks</h1><div className="rank-summary"><div><span className="rank-number">{save.wins.length}</span><span>Total wins</span></div><div><span className="rank-number">{new Set(save.wins.map(w=>w.gameId)).size}</span><span>Games explored</span></div><div><span className="rank-number">{save.unlockedAwards.length}</span><span>Awards</span></div></div><div className="section-heading compact"><div><p className="eyebrow">LOCAL ONLY</p><h2>Recent wins</h2></div><span className="count-chip">This device</span></div>{save.wins.length?<div className="records-list">{save.wins.slice(0,20).map((r,i)=><article className="record-row" key={`${r.wonAt}-${i}`}><span className="record-medal">{i<3?<Medal size={19}/>:<Trophy size={18}/>}</span><div className="record-main"><b>{r.gameTitle}</b><span>{r.difficulty} · {r.moves} moves · {r.hints} hints</span></div><time>{new Date(r.wonAt).toLocaleDateString(undefined,{month:'short',day:'numeric'})}</time></article>)}</div>:<div className="empty-card"><div className="empty-emoji">🏁</div><h3>Your first win goes here</h3><p>Play any game to start your personal scoreboard.</p><button className="button button-primary" onClick={()=>setView('games')}>Find a game <ArrowRight size={16}/></button></div>}<p className="subtle-footnote">Scores are stored on this device. There’s no online leaderboard.</p></section>}
        {view==='awards'&&<section className="content-view"><p className="eyebrow">LITTLE MILESTONES</p><h1 className="page-title">Awards</h1><div className="award-progress"><div className="award-progress-icon">🏅</div><div><b>{save.unlockedAwards.length} of {awardList.length} earned</b><span>Keep playing; the rest will follow.</span></div><div className="progress-track"><i style={{width:`${(save.unlockedAwards.length/awardList.length)*100}%`}}/></div></div><div className="award-grid">{awardList.map(a=>{const earned=save.unlockedAwards.includes(a.id);return <article key={a.id} className={`award-card ${earned?'earned':''}`}><span className="award-emoji">{a.icon}</span><div><b>{a.name}</b><p>{a.description}</p></div><span className="award-state" aria-label={earned?'Earned':'Locked'}>{earned?<Check size={16}/>:<span>LOCKED</span>}</span></article>})}</div><div className="award-note"><Sparkles size={16}/><span>Awards are saved on this device, just like your wins.</span></div></section>}
      </>}

      {selected&&<section className="play-view"><div className="play-toolbar"><button className="back-button" onClick={leaveGame}><ArrowLeft size={17}/> Games</button><span className="play-record"><Trophy size={14}/>{activeWins} wins</span><button className="icon-button" aria-label="New puzzle" onClick={()=>newPuzzle()}><RefreshCw size={17}/></button></div><div className="play-title-row"><div><p className="eyebrow">{race?'PRACTICE RACE':'YOUR PUZZLE'}</p><h1>{selected.title}</h1></div><button className="icon-button help-button" aria-label="Show game tips" onClick={()=>setTutorial(true)}><CircleHelp size={18}/></button></div>
        <div className="game-controls"><div className="difficulty-control" aria-label="Puzzle difficulty">{(['Chill','Classic','Spicy'] as Difficulty[]).map(d=><button key={d} className={difficulty===d?'selected':''} onClick={()=>newPuzzle(d)}>{d}</button>)}</div><button className="seed-button" onClick={()=>shareChallenge()} aria-label="Share this seeded challenge"><Share2 size={14}/> Challenge</button></div>
        <AnimatePresence mode="wait"><motion.div key={`${selected.id}-${seed}`} className="game-stage" initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={{opacity:0}} transition={{duration:.18}}><GameErrorBoundary><selected.Game key={`${selected.id}-${seed}`} seed={seed} onWin={onWin}/></GameErrorBoundary></motion.div></AnimatePresence>
        {race&&<div className="race-status"><div className="race-status-head"><div><span className="live-dot"/>Practice race <small>· simulated</small></div><span className="race-clock"><Clock3 size={14}/>{raceStarted&&Date.now()<raceStarted?`Starting ${Math.max(1,Math.ceil((raceStarted-Date.now())/1000))}`:`${elapsed}s`}</span></div><div className="race-lanes"><div className="race-lane user-lane"><span>K</span><div><b>You</b><small>{win?'Finished!':'Your real puzzle'}</small></div><i style={{width:win?'100%':`${Math.min(78,Math.max(8,elapsed*1.1))}%`}}/></div>{bots.map(b=><div className="race-lane" key={b.name}><span>{b.emoji}</span><div><b>{b.name}</b><small>Simulated opponent</small></div><i style={{width:`${Math.min(100,Math.round(elapsed/b.finish*100))}%`}}/>{elapsed>=b.finish&&<em>Done</em>}</div>)}</div></div>}
        <div className="seed-footnote">Puzzle seed <code>{seed}</code> · share to replay the same setup</div>
      </section>}
    </main>
    {!selected&&<BottomNav active={view} onChange={setView}/>}
    <AnimatePresence>{loading&&<motion.div className="loading-screen" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}><div className="spinner"/><span>Setting things up…</span></motion.div>}</AnimatePresence>
    <AnimatePresence>{splash&&<motion.div className="splash-screen" initial={{opacity:1}} exit={{opacity:0}}><div className="splash-mark">g</div><b>gamzi<span>.</span></b><p>play a little</p><div className="splash-dots"><i/><i/><i/></div></motion.div>}</AnimatePresence>
    <AnimatePresence>{tutorial&&selected&&<TutorialSheet gameTitle={selected.title} onDone={closeTutorial}/>}</AnimatePresence>
    <AnimatePresence>{win&&<Modal title="That’s a win!" eyebrow={race?'PRACTICE RACE COMPLETE':'PUZZLE COMPLETE'} onClose={()=>setWin(null)}><div className="win-celebration">🎉</div><p className="win-subtitle">Nice work on {selected?.title}. Your result is saved on this device.</p><div className="win-stats"><div><b>{win.moves}</b><span>moves</span></div><div><b>{win.hints}</b><span>hints used</span></div><div><b>{win.difficulty}</b><span>difficulty</span></div></div>{race&&<div className="simulated-results"><b>Practice race results</b><p>You finished your puzzle. Opponent pace indicators are simulated, not live players.</p></div>}<div className="win-actions"><button className="button button-primary" onClick={()=>shareChallenge(win)}><Share2 size={16}/> Share challenge</button><button className="button button-quiet" onClick={()=>{setWin(null);newPuzzle()}}>Play again <RefreshCw size={15}/></button></div></Modal>}</AnimatePresence>
    <Toast message={toast}/>
  </div>;
}
