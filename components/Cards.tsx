'use client'
import {useEffect, useRef, useState} from 'react'
import Link from 'next/link'
import {ArrowRight, ChevronRight, Eye, Heart, X} from 'lucide-react'
import {Favorite, read, save, useFavorites} from './Favorite'
import {Compare} from './Compare'
import {collectionLabels} from './catalogLabels'
import {Photo} from './Photo'
import {type CardData, money, productLink, inStock, stockLabel} from '../lib/common'
import type {Product, Variant} from '../types'
import styles from './Browse.module.css'

export type BrowseCard = CardData & {
 detail?: string
 units?: string
 choice?: 'rozmiary' | 'kolory' | 'warianty'
}

const plurals = new Intl.PluralRules('pl-PL')
function variantCount(count: number) {
 return count + (plurals.select(count) === 'few' ? ' warianty' : ' wariantów')
}

function Price({item, units, from}: {item: Pick<Variant, 'price' | 'pack'>; units?: string; from?: boolean}) {
 return <div className={'price ' + styles.price}>
  <span>{from && <span className="priceFrom">od </span>}{money(item.price)}</span>
  {item.price != null && <small>{item.pack ? 'brutto za opakowanie' + (units ? ' (' + units + ')' : '') : 'brutto za szt.'}</small>}
 </div>
}

function QuickView({item, close}: {item: BrowseCard; close: () => void}) {
 const [model, setModel] = useState<Product>()
 const [sku, setSku] = useState(item.sku)
 useEffect(() => {
  if (item.count === 1 && !item.pack) return
  const ac = new AbortController()
  fetch('/api/products?full=1&ids=' + encodeURIComponent(item.id), {signal: ac.signal})
   .then(r => r.ok ? r.json() : null)
   .then(data => {if (data?.products?.[0]?.id === item.id) setModel(data.products[0])})
   .catch(() => {}) // The original card and product link remain usable offline.
  return () => ac.abort()
 }, [item])
 const selected = model?.variants.find(v => v.sku === sku)
 const current = selected || item
 const multiple = item.count > 1
 return <div className={'quick ' + styles.quick}>
  <button type="button" className="dialogClose" aria-label="Zamknij podgląd" onClick={close}><X/></button>
  <Photo src={current.image || item.image} alt={current.label} loading="eager"/>
  <div>
   <small>{[item.category, item.subcategory].filter(Boolean).join(' / ')}</small>
   <h2>{model?.name || item.name}</h2>
   {multiple && model ? <label>Sprawdź wariant
    <select value={sku} onChange={e => setSku(e.target.value)}>
     {model.variants.map(v => <option key={v.sku} value={v.sku}>{v.label}{v.sku !== v.label && ' · ' + v.sku}</option>)}
    </select>
   </label> : current.label !== current.sku && <span>{current.label}</span>}
   <div aria-live="polite" aria-atomic="true" className={styles.quickInfo}>
    <small>Symbol {current.symbol || current.sku}</small>
    <Price item={current} units={selected?.specs.Opakowanie || item.units}/>
    {current.price != null && current.net != null && <small>{money(current.net)} netto</small>}
    <span className={'cardStatus ' + (inStock(current) ? 'ok' : '')}>{current.availability || stockLabel(current)}</span>
   </div>
   {multiple && <p>Na stronie produktu możesz dodać do koszyka kilka {item.choice === 'rozmiary' ? 'rozmiarów' : 'wariantów'} naraz.</p>}
   <Link className="pmBtn primary" onClick={close} href={productLink(item.id, current.sku)}>Przejdź do produktu <ArrowRight/></Link>
  </div>
 </div>
}

export function Cards({items}: {items: BrowseCard[]}) {
 const [hover, hoverOn] = useState('')
 const [active, view] = useState<BrowseCard>()
 const ref = useRef<HTMLDialogElement>(null)
 useEffect(() => {if (active) ref.current?.showModal()}, [active])

 return <div className={'cards ' + styles.cards}>
  {items.map(p => {
   const tag = p.sale ? 'Wyprzedaż' : p.bestseller ? 'Bestseller' : p.bestPrice ? collectionLabels['best-price'] : p.isNew ? 'Nowość' : ''
   const variants = p.count > 1 ? variantCount(p.count) : ''
   return <article key={p.id} className={'productCard ' + styles.card}
    onMouseEnter={() => hoverOn(p.id)} onMouseLeave={() => hoverOn('')}>
    <Link href={productLink(p.id, p.sku)} prefetch={false}>
     <div className="cardPhoto">
      <Photo src={p.image} alt=""/>
      {hover === p.id && p.second && <Photo className="second" src={p.second} alt=""/>}
      {tag && <span className="tag">{tag}</span>}
     </div>
     <div className="cardInfo">
      <h3>{p.name}</h3>
      {(p.detail || variants) && <div className={styles.details}>{[p.detail, variants].filter(Boolean).join(' · ')}</div>}
      <div className={styles.meta}>
       <small className="cardMeta">{p.sku}</small>
       <span className={'cardStatus ' + (inStock(p) ? 'ok' : '')}>{stockLabel(p)}</span>
      </div>
     </div>
     <div className="cardBuy">
      <Price item={p} from={p.from} units={p.units}/>
      <span className="variantsLink">{p.count > 1 ? 'Wybierz ' + (p.choice || 'warianty') : 'Zobacz produkt'}<ChevronRight size={17}/></span>
     </div>
    </Link>
    <Compare sku={p.sku}/><Favorite id={p.id}/>
    <button type="button" className="peek" aria-label={'Szybki podgląd ' + p.name + ' ' + p.sku}
     aria-haspopup="dialog" title="Szybki podgląd" onClick={() => view(p)}><Eye size={20}/></button>
   </article>
  })}
  <dialog ref={ref} aria-label={active?.name} className={'pmDialog ' + styles.preview}
   onClick={e => {if (e.target === e.currentTarget) e.currentTarget.close()}} onClose={() => view(undefined)}>
   {active && <QuickView item={active} close={() => ref.current?.close()}/>}
  </dialog>
 </div>
}

export function Saved({recent}:{recent?:string}){
 const fav=useFavorites().join(','),[list,fill]=useState<CardData[]|null>(null)
 useEffect(()=>{
  if(recent)save('pmRecentT',[recent,...read('pmRecentT').filter(x=>x!==recent)].slice(0,12))
  const ids=recent?read('pmRecentT').slice(1,5).join(','):fav
  if(!ids){fill([]);return}
  const ac=new AbortController()
  fetch('/api/products?ids='+encodeURIComponent(ids),{signal:ac.signal}).then(r=>r.json()).then(data=>fill(data.products)).catch(()=>{})
  return ()=>ac.abort()
 },[fav,recent])
 if(recent&&!list?.length)return null
 return <section className="wrap pmSection">{recent?<h2>Ostatnio oglądane</h2>:<h1>Ulubione</h1>}
 {list===null?<p>Ładowanie…</p>:list.length?<Cards items={list}/>:<div className="emptyBox"><Heart aria-hidden/><h2>Nie masz jeszcze ulubionych produktów</h2><p>Wybierz serce przy produkcie, aby łatwo do niego wrócić.</p><Link href="/katalog" className="pmBtn primary">Przejdź do katalogu <ArrowRight/></Link></div>}</section>
}
