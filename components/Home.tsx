"use client"
import {useState} from 'react'
import Link from 'next/link'
import {ArrowRight,ArrowLeft,PenLine} from 'lucide-react'
import {catPath,type CardData} from '../lib/common'
import {Cards} from './Cards'
import {ModelButton} from './ModelButton'
function Laurels(){
 return <svg viewBox="0 0 42 36" width="36" height="32" fill="currentColor" aria-hidden>{[1,-1].map(side=><g key={side} transform={side===1?'':'translate(42 0) scale(-1 1)'}><path d="M22 33 Q-2 26 10 5 Q0 26 22 32"/>{[[9,10,20],[7,15,-14],[7,21,-40],[10,26,-66],[16,30,-82]].map(([x,y,a],i)=><g key={i} transform={'translate('+x+' '+y+') rotate('+a+')'}><path d="M0 0Q-5 -3 -3 -9Q0 -6 0 0"/>{i>0&&<path d="M0 0Q0 -5 5 -7Q4 -2 0 0"/>}</g>)}</g>)}<path d="M21 7 23 12 29 12 24 16 26 22 21 18 16 22 18 16 13 12 19 12Z"/></svg>
}
export function Hero({title,description,image}:{image?:string;title?:string;description?:string}){
 const [n,set]=useState(0)
 const slides=[
  {name:'Zwycięstwo',end:'ma swój kształt.',href:'/katalog',cta:'Odkryj kolekcję',img:image||'/studio/gold1984.webp',alt:'Złoty puchar z laurowym zdobieniem',copy:'Puchary, medale i statuetki z personalizacją. Wyjątkowe nagrody na każdą okazję.'},
  {name:'Twój medal.',end:'Twoja historia.',href:catPath('Medale'),cta:'Odkryj medale',img:'/tryumf/wide2.webp',alt:'Złote medale z miejscem na emblemat',copy:'Wybierz motyw, kolor i średnicę medalu. Dodaj nazwę zawodów oraz wynik każdego uczestnika.'},
  {name:'Jeden turniej.',end:'Całe podium.',href:'/zestaw',cta:'Zaprojektuj zestaw',img:'/tryumf/wide1.webp',alt:'Trzy puchary z geometrycznym zdobieniem',copy:'Dobierz puchary, medale i dyplomy do liczby uczestników i budżetu zawodów.'}
 ]
 const s=slides[n]
 return <section className={'campaign scene'+n} aria-label="Kolekcje nagród" onPointerMove={e=>{if(e.pointerType==='mouse'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){const r=e.currentTarget.getBoundingClientRect();e.currentTarget.style.setProperty('--beam',((e.clientX-r.left)/r.width*100)+'%');e.currentTarget.style.setProperty('--dy',((e.clientY-r.top)/r.height*10-5)+'px')}}}>
 <img key={s.img} className="keyVisual" alt={s.alt} src={s.img} srcSet={!n&&!image?'/studio/gold1024.webp 1024w, /studio/gold1984.webp 1984w':undefined} fetchPriority="high"/>
 <div className="wrap stage"><div className="pitch" key={n} aria-live="polite">
 <Link prefetch={false} href="/partner" className="partner"><Laurels/> Oficjalny Złoty Partner Tryumf</Link>
 <h1>{n===0&&title?title:<>{s.name}<br/><em>{s.end}</em></>}</h1>
 <p>{!n&&description||s.copy}</p>
 <div className="ctaPair"><Link prefetch={false} href={s.href}>{s.cta}<ArrowRight size={19}/></Link><Link prefetch={false} href="/personalizacja"><PenLine size={17}/>Stwórz własną nagrodę</Link></div>
 </div>
 <div className="stageControls"><button aria-label="Poprzedni slajd" onClick={()=>set((n+2)%3)}><ArrowLeft/></button><button aria-label="Następny slajd" onClick={()=>set((n+1)%3)}><ArrowRight/></button><span>0{n+1}</span><div>{slides.map((it,i)=><button key={i} aria-label={it.cta} aria-current={i===n} onClick={()=>set(i)}/>)}</div><span>03</span>
 <ModelButton medal={n===1}/></div>
 </div></section>
}
export function Featured({sections}:{sections:Record<string,CardData[]>}){
 const [current,select]=useState('Polecane')
 return <section className="wrap pmSection picks"><div className="sectionTop"><h2>Wybrane kolekcje</h2>
 <div className="pmTabs">{Object.keys(sections).filter(k=>sections[k].length).map(k=><button key={k} type="button" aria-pressed={current===k} onClick={()=>select(k)}>{k}</button>)}</div></div>
 <Cards items={sections[current]}/></section>
}
