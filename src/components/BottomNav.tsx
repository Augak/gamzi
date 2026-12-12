import { Gamepad2, Flag, Trophy, Award } from 'lucide-react';
export type View='games'|'race'|'ranks'|'awards';
const items=[{id:'games',label:'Games',Icon:Gamepad2},{id:'race',label:'Race',Icon:Flag},{id:'ranks',label:'Ranks',Icon:Trophy},{id:'awards',label:'Awards',Icon:Award}] as const;
export function BottomNav({active,onChange}:{active:View;onChange:(v:View)=>void}){return <nav className="bottom-nav" aria-label="Main navigation">{items.map(({id,label,Icon})=><button key={id} className={`nav-item ${active===id?'active':''}`} onClick={()=>onChange(id)} aria-current={active===id?'page':undefined}><Icon size={20}/><span>{label}</span></button>)}</nav>}
