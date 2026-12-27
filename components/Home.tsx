'use client'
import {useState} from 'react'
import Link from 'next/link'
import {ArrowRight,ChevronLeft,ChevronRight} from 'lucide-react'
import {catPath,type CardData} from '../lib/common'
import {Cards} from './Cards'

export function Hero({title,description}:{title?:string;description?:string}){
 const [n,set]=useState(0)
 const slides=[
  {title:title||'Statuetki odlewane',accent:title?'':'pełne detali',description:description||'Od piłki nożnej po szachy. Wybierz motyw i dodaj własny napis na podstawie.',href:catPath('Statuetki','Odlewane'),cta:'Zobacz statuetki',alt:'Trzy odlewane statuetki z piłką do koszykówki, skoczkiem i golfistą'},
  {title:'Puchary na',accent:'całe podium',description:'Porównaj wysokości i wybierz kilka rozmiarów tego samego modelu w jednym zamówieniu.',href:catPath('Puchary'),cta:'Wybierz puchary',alt:'Trzy złote puchary z geometrycznym zdobieniem'},
  {title:'Medale z',accent:'Twoim logo',description:'Dobierz średnicę, kolor i wstążkę. Przygotuj komplet medali na zawody lub turniej.',href:catPath('Medale'),cta:'Wybierz medale',alt:'Złote medale z miejscem na własny emblemat'}
 ]
 const s=slides[n]
 return <section className={'featureBanner banner'+n} aria-label="Kolekcje nagród">
  <picture>
   <source media="(max-width:680px)" srcSet={'/tryumf/mob'+n+'.webp'}/>
   <source media="(max-width:1180px)" srcSet={'/tryumf/hero'+n+'.webp'}/>
   <img src={'/tryumf/wide'+n+'.webp'} loading="eager" fetchPriority="high" alt={s.alt}/>
  </picture>
  <div className="wrap bannerInner"><div className="bannerCopy" key={n} aria-live="polite">
   <h1>{s.title} <em>{s.accent}</em></h1>
   <p>{s.description}</p>
   <Link href={s.href} className="pmBtn primary">{s.cta} <ArrowRight/></Link>
  </div>
  <div className="bannerButtons">
   <button aria-label="Poprzedni slajd" onClick={()=>set((n+2)%3)}><ChevronLeft/></button>
   {slides.map((it,i)=><button key={i} className="dot" aria-label={it.cta} aria-current={i===n} onClick={()=>set(i)}/>)}
   <button aria-label="Następny slajd" onClick={()=>set((n+1)%3)}><ChevronRight/></button>
  </div></div>
 </section>
}
export function Featured({sections}:{sections:Record<string,CardData[]>}){
 const [current,select]=useState('Polecane')
 return <section className="wrap pmSection picks"><div className="sectionTop"><h2>Popularne nagrody</h2>
 <div className="pmTabs">{Object.keys(sections).filter(k=>sections[k].length).map(k=><button key={k} type="button" aria-pressed={current===k} onClick={()=>select(k)}>{k}</button>)}</div></div>
 <Cards items={sections[current]}/></section>
}
