'use client'
import {useState} from 'react'
import Link from 'next/link'
import {ArrowRight,Award,ChevronLeft,ChevronRight,CircleCheck,ShoppingCart} from 'lucide-react'
import {catPath,money,productLink,type CardData} from '../lib/common'
import type {DailyAward} from '../lib/dailyAward'
import {Cards} from './Cards'
import {Photo} from './Photo'
import {useCart} from './ShopBase'
import styles from './DailyAward.module.css'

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

function ProductOfDay({award}:{award:DailyAward}){
 const cart=useCart()
 const [sku,select]=useState(award.sizes[0].sku)
 const size=award.sizes.find(s=>s.sku===sku)??award.sizes[0]
 const href=productLink(award.id,size.sku)+'&wybierz=1'
 const height=(cm:number)=>cm.toLocaleString('pl-PL')+' cm'
 return <article className={styles.award} aria-labelledby="daily-title">
  <h3 id="daily-title" className={styles.title}>
   <span><Award size={23} aria-hidden/>Produkt dnia</span>
   {award.name}
  </h3>
  <div className={styles.photo}>
   <Photo src={size.image} alt={award.name+', '+height(size.height)}/>
  </div>
  <fieldset className={styles.heights}>
   <legend>Wybierz wysokość</legend>
   <div>{award.sizes.map(s=><label key={s.sku}>
    <input type="radio" name="daily-height" value={s.sku} checked={size===s} onChange={()=>select(s.sku)}/>
    {height(s.height)}
   </label>)}</div>
  </fieldset>
  <div className={styles.buy}>
   <div role="status" aria-atomic="true">
    <div className={styles.stock}><CircleCheck aria-hidden size={19}/>{size.stock}<span>· {size.sku}</span></div>
    <div className={styles.price}><strong>{money(size.price)}</strong> brutto za szt.</div>
   </div>
   <button type="button" className="pmBtn primary" disabled={!cart.ready}
    onClick={()=>cart.add([{id:award.id,sku:size.sku,qty:1,price:size.price}])}>
    <ShoppingCart aria-hidden/>Dodaj 1 szt. do koszyka
   </button>
   <Link href={href}>Szczegóły i personalizacja <ArrowRight size={19} aria-hidden/></Link>
  </div>
 </article>
}

export function Featured({sections,daily}:{sections:Record<string,CardData[]>;daily?:DailyAward}){
 const [current,select]=useState('Polecane')
 return <section id="popularne-nagrody" className="wrap pmSection picks"><h2>Popularne nagrody</h2>
 {daily&&<ProductOfDay key={daily.id} award={daily}/>}
 <div className={'pmTabs '+styles.tabs} role="group" aria-label="Wybierz listę nagród">{Object.keys(sections).filter(k=>sections[k].length).map(k=><button key={k} type="button" aria-pressed={current===k} onClick={()=>select(k)}>{k}</button>)}</div>
 <Cards items={sections[current]}/></section>
}
