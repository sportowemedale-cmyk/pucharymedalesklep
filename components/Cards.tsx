'use client'
import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import {ArrowRight,ChevronRight,Eye,X} from 'lucide-react'
import {Favorite,read,save,useFavorites} from './Favorite'
import {Photo} from './Photo'
import {type CardData,money,productLink} from '../lib/common'
export function Cards({items}:{items:CardData[]}){
 const [hover,hoverOn]=useState('')
 const [active,view]=useState<CardData>(),ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{if(active)ref.current?.showModal()},[active])
 return <div className="cards">{items.map(p=><article key={p.id} className="productCard" onMouseEnter={()=>hoverOn(p.id)} onMouseLeave={()=>hoverOn('')}>
  <Link href={productLink(p.id,p.sku)} prefetch={false}>
   <div className="cardPhoto"><Photo src={p.image} alt={p.name}/>{hover===p.id&&p.second&&<Photo className="second" src={p.second} alt=""/>}{p.isNew&&<span className="tag">Nowość</span>}</div>
   <small className="cardMeta"><span>{p.symbol||p.sku}</span>{p.catalogPage&&<span>str. {p.catalogPage}</span>}</small><h3>{p.name}</h3>
   <div className="cardStatus">{p.count>1?p.count+' '+(p.count%10>=2&&p.count%10<=4&&!(p.count%100>=12&&p.count%100<=14)?'warianty':'wariantów'):p.subcategory}</div><div className="price">{p.from&&<span className="priceFrom">od</span>}{money(p.price)} <ChevronRight size={17}/></div>
  </Link>
  <Favorite id={p.id}/><button type="button" className="peek" aria-label="Szybki podgląd" onClick={()=>view(p)}><Eye size={19}/></button>
 </article>)}
 <dialog ref={ref} className="pmDialog" onClick={e=>{if(e.target===ref.current)ref.current.close()}} onClose={()=>view(undefined)}>
 {active&&<div className="quick"><button className="dialogClose" aria-label="Zamknij" onClick={()=>ref.current?.close()}><X/></button><Photo src={active.image} alt={active.name} loading="eager"/><div><p>{active.category} / {active.subcategory}</p><h2>{active.name}</h2><p>{active.symbol||active.sku} {active.sku===active.label?'':' · '+active.label}</p><p>{money(active.price)} · Dostępność do potwierdzenia</p><Link className="pmBtn" onClick={()=>ref.current?.close()} href={productLink(active.id,active.sku)}>Wybierz wariant <ArrowRight/></Link></div></div>}
 </dialog>
 </div>
}
export function Saved({recent}:{recent?:string}){
 const fav=useFavorites().join(','),[list,fill]=useState<CardData[]|null>(null)
 useEffect(()=>{
  if(recent)save('pmRecent',[recent,...read('pmRecent').filter(x=>x!==recent)].slice(0,12))
  const ids=recent?read('pmRecent').slice(1,5).join(','):fav
  if(!ids){fill([]);return}
  const ac=new AbortController()
  fetch('/api/products?ids='+encodeURIComponent(ids),{signal:ac.signal}).then(r=>r.json()).then(data=>fill(data.products)).catch(()=>{})
  return ()=>ac.abort()
 },[fav,recent])
 if(recent&&!list?.length)return null
 return <section className="wrap pmSection">{recent?<h2>Ostatnio oglądane</h2>:<h1>Ulubione</h1>}
 {list===null?<p>Ładowanie…</p>:list.length?<Cards items={list}/>:<div className="emptyBox"><p>Kliknij serce przy produkcie, aby wrócić do niego później.</p><Link href="/katalog" className="pmBtn">Zobacz produkty <ArrowRight/></Link></div>}</section>
}
