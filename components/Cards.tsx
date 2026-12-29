'use client'
import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import {ArrowRight,ChevronRight,Eye,Heart,X} from 'lucide-react'
import {Favorite,read,save,useFavorites} from './Favorite'
import {Compare} from './Compare'
import {collectionLabels} from './catalogLabels'
import {Photo} from './Photo'
import {type CardData,money,productLink,inStock,stockLabel} from '../lib/common'
export function Cards({items}:{items:CardData[]}){
 const [hover,hoverOn]=useState('')
 const [active,view]=useState<CardData>(),ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{if(active)ref.current?.showModal()},[active])
 return <div className="cards">{items.map(p=><article key={p.id} className="productCard" onMouseEnter={()=>hoverOn(p.id)} onMouseLeave={()=>hoverOn('')}>
  <Link href={productLink(p.id,p.sku)} prefetch={false}>
   <div className="cardPhoto"><Photo src={p.image} alt={p.name}/>{hover===p.id&&p.second&&<Photo className="second" src={p.second} alt=""/>}{(p.isNew||p.bestseller||p.bestPrice||p.sale)&&<span className="tag">{p.sale?'Wyprzedaż':p.bestseller?'Bestseller':p.bestPrice?collectionLabels['best-price']:'Nowość'}</span>}</div>
   <div className="cardInfo">
   <small className="cardMeta">{p.sku}</small><h3>{p.name}</h3>
   <div className={'cardStatus '+(inStock(p)?'ok':'')}>{stockLabel(p)}</div></div>
   <div className="cardBuy">
   <div className="price">{p.from&&<span className="priceFrom">od</span>}{money(p.price)} {p.price!==null&&<small>/{p.pack?'op.':'szt.'}</small>}</div>
   {p.net!=null&&<small>{p.from?'od ':''}{money(p.net)} netto</small>}
   <span className="variantsLink">{p.count>1?p.count+' '+(p.count%10>=2&&p.count%10<=4&&!(p.count%100>=12&&p.count%100<=14)?'warianty':'wariantów'):'Zobacz produkt'}<ChevronRight size={16}/></span></div>
  </Link>
  <Compare sku={p.sku}/><Favorite id={p.id}/><button type="button" className="peek" aria-label="Szybki podgląd" onClick={()=>view(p)}><Eye size={19}/></button>
 </article>)}
 <dialog ref={ref} aria-label={active?.name} className="pmDialog" onClick={e=>{if(e.target===ref.current)ref.current.close()}} onClose={()=>view(undefined)}>
 {active&&<div className="quick"><button className="dialogClose" aria-label="Zamknij" onClick={()=>ref.current?.close()}><X/></button><Photo src={active.image} alt={active.name} loading="eager"/><div><p>{[active.category,active.subcategory].filter(Boolean).join(' / ')}</p><h2>{active.name}</h2><p>{active.symbol||active.sku} {active.sku===active.label?'':' · '+active.label}</p><p>{money(active.price)} · {active.availability||'Dostępność do potwierdzenia'}</p><Link className="pmBtn primary" onClick={()=>ref.current?.close()} href={productLink(active.id,active.sku)}>Wybierz wariant <ArrowRight/></Link></div></div>}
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
