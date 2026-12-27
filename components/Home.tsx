'use client'
import {useRef,useState} from 'react'
import Link from 'next/link'
import Image from 'next/image'
import {ArrowRight,ChevronLeft,ChevronRight,PenLine,Expand,X} from 'lucide-react'
import {type CardData,catPath} from '../lib/common'
import {Cards} from './Cards'
import {Photo} from './Photo'
export function Hero({title,description}:{title?:string;description?:string}){
 const [n,set]=useState(0)
 const slides=[
  {k:'Nagrody sportowe · Kolekcja 2027',title:title||'Nagrody godne',gold:title?'':'zwycięzców.',d:description||'Puchary, medale i statuetki z personalizacją.\nDobierz nagrody do swojego wydarzenia.',img:'hero-showcase',link:'/katalog',cta:'Zobacz katalog 2027',alt:'Złoty i srebrny puchar oraz medal ze wstążką'},
  {k:'Medale sportowe',title:'Jeden medal,',gold:'Twoja historia.',d:'Wybierz motyw dyscypliny, kolor i wstążkę.\nDodaj datę zawodów lub nazwę drużyny.',img:'category-medals-560',link:catPath('Medale'),cta:'Wybierz medale',alt:'Medale w trzech kolorach'},
  {k:'Dla firm i klubów',title:'Wyróżnij',gold:'swój zespół.',d:'Podziękuj zawodnikom, trenerom i partnerom.\nZaprojektuj statuetkę z osobistą dedykacją.',img:'category-statuettes-560',link:catPath('Statuetki'),cta:'Zobacz statuetki',alt:'Statuetki ze złotymi detalami'}]
 const s=slides[n]
 return <section className={'pmHero slide'+n} aria-label="Kolekcje nagród">
 <div className="heroBound"><Image loading="eager" width={n===0?1672:560} height={n===0?941:700} sizes="(max-width:760px) 100vw, 62vw" className="heroPhoto" key={s.img} src={'/firma/'+s.img+'.webp'} fetchPriority="high" alt={s.alt}/></div>
 <div className="wrap heroContent">
  <div key={s.k} className="heroCopy" aria-live="polite">
   <div className="eyebrow">{s.k}</div>
   <h1>{s.title} {s.gold&&<span>{s.gold}</span>}</h1><p>{s.d}</p>
   <div className="heroActions"><Link className="pmBtn gold" href={s.link}>{s.cta} <ArrowRight/></Link><Link href="/wycena" className="pmBtn ghost"><PenLine/>Projekt indywidualny</Link></div>
  </div>
  <div className="slideControls">
   <div className="steps">{slides.map((it,i)=><button type="button" key={it.k} aria-label={it.k} aria-current={i===n} onClick={()=>set(i)}/>)}</div>
   <button type="button" aria-label="Poprzedni slajd" onClick={()=>set((n+2)%3)}><ChevronLeft/></button>
   <button type="button" aria-label="Następny slajd" onClick={()=>set((n+1)%3)}><ChevronRight/></button>
  </div>
 </div>
 </section>
}
export function Featured({sections}:{sections:Record<string,CardData[]>}){
 const [current,select]=useState('Polecane')
 return <section className="wrap pmSection"><div className="sectionTop"><h2>Wybór pracowni</h2>
 <div className="pmTabs">{Object.keys(sections).filter(k=>sections[k].length).map(k=><button key={k} type="button" aria-pressed={current===k} onClick={()=>select(k)}>{k}</button>)}</div></div>
 <Cards items={sections[current]}/></section>
}
const gallery=[['Medale','/sts27/3dd6d15696ce.webp','Medale z indywidualnym motywem'],['Trofea','/sts27/c28aa9e00961.webp','Trofea szklane z nadrukiem'],['Dyplomy','/sts27/5cc241f14f3a.webp','Dyplom na drewnie w etui'],['Statuetki','/sts27/12d3e934cdbe.webp','Statuetki tematyczne']]
export function Gallery(){
 const [chosen,set]=useState(gallery[0]),[filter,change]=useState(''),ref=useRef<HTMLDialogElement>(null)
 return <section className="wrap pmSection" id="galeria"><div className="sectionTop"><h2>Inspiracje z katalogu</h2><select aria-label="Rodzaj realizacji" className="pmInput" value={filter} onChange={e=>change(e.target.value)}><option value="">Wszystkie rodzaje</option>{gallery.map(([c])=><option key={c}>{c}</option>)}</select></div>
 <div className="gallery">{gallery.filter(([cat])=>!filter||cat===filter).map(g=><button type="button" key={g[0]} onClick={()=>{set(g);ref.current?.showModal()}}><Photo src={g[1]} alt={g[2]}/><Expand/></button>)}</div>
 <dialog ref={ref} className="pmDialog" onClick={e=>{if(e.target===ref.current)ref.current.close()}}><div className="lightBox"><button className="dialogClose" aria-label="Zamknij" onClick={()=>ref.current?.close()}><X/></button><Photo src={chosen[1]} alt={chosen[2]}/><h3>{chosen[2]}</h3><Link className="pmMore" href={catPath(chosen[0])}>Podobne produkty <ArrowRight/></Link></div></dialog></section>
}
