'use client'
import {useRouter} from 'next/navigation'
import {SlidersHorizontal,ChevronRight,LayoutGrid,List,X} from 'lucide-react'
import {useRef} from 'react'
import Link from 'next/link'
import {catPath,type NavGroup,type Params} from '../lib/common'
const fields:Record<string,string>={kategoria:'Kategoria',rodzaj:'Rodzaj',sport:'Dyscyplina',kolor:'Kolor',material:'Materiał',wysokosc:'Wysokość (cm)',srednica:'Średnica (cm)'}
const states:Record<string,string>={dostepne:'W magazynie',zamowienie:'Na zamówienie',brak:'Chwilowo brak'}
import {collectionLabels} from './catalogLabels'
type Options={facets:Record<string,Record<string,number>>;params:Params;nav:NavGroup[]}
export function Filters({facets,params,nav}:Options){
 const router=useRouter(),drawer=useRef<HTMLDialogElement>(null)
 function change(values:Params,scroll=false){
  const q=new URLSearchParams(params as Record<string,string>)
  q.delete('strona')
  if('kategoria' in values)for(const x of Object.keys(fields))q.delete(x)
  for(const [k,v] of Object.entries(values)){if(v)q.set(k,v);else q.delete(k)}
  router.push('/katalog?'+q,{scroll})
 }
 const active=Object.entries(params).filter(([k,v])=>v&&(['od','do','stan','sekcja','q'].includes(k)||Object.hasOwn(fields,k)))
 const current=nav.find(x=>x.name===params.kategoria)
 const panel=(mobile:boolean)=><>
  <h3>Kategorie</h3>
  <div className="tree">
   {current&&<Link href="/katalog">Wszystkie produkty</Link>}
   {(current?[current]:nav).map(n=><div key={n.name}>
    <Link href={catPath(n.name)} className={current?'chosen':''}>{n.name}<small>{n.count}</small></Link>
    {current&&<div>{n.items.map(c=><Link className={c===params.rodzaj?'chosen':''} key={c} href={catPath(n.name,c)}>{c}<ChevronRight size={13}/></Link>)}</div>}
   </div>)}
  </div>
  <div className="sectionTop"><h3>Filtry</h3>{active.length>0&&<Link href="/katalog">Wyczyść</Link>}</div>
  <form key={params.od+'-'+params.do} className="range" id={mobile?'mobilePrice':'desktopPrice'} onSubmit={e=>{
   e.preventDefault()
   const data=new FormData(e.currentTarget)
   const od=String(data.get('od')),doCena=String(data.get('do'))
   if((params.od||'')!==od||(params.do||'')!==doCena)change({od,do:doCena})
   if(mobile)drawer.current?.close()
  }}>
   <label>Cena od<input name="od" type="number" step="0.01" min="0" inputMode="decimal" placeholder="0 zł" defaultValue={params.od?.replace(',','.')}/></label>
   <label>Cena do<input name="do" type="number" step="0.01" min="0" inputMode="decimal" placeholder="zł" defaultValue={params.do?.replace(',','.')}/></label>
   <button aria-label="Zastosuj cenę" type="submit"><ChevronRight size={18}/></button>
  </form>
  {Object.keys(fields).filter(k=>k!=='kategoria'&&(!current||k!=='rodzaj')&&(facets[k]||params[k])).map(k=><label key={k}>{fields[k]}<select value={params[k]||''} aria-label={fields[k]} onChange={e=>change({[k]:e.target.value})}><option value="">Wszystkie</option>{Object.entries({...(params[k]?{[params[k]!]:0}:{}),...facets[k]}).sort((a,b)=>a[0].localeCompare(b[0],'pl',{numeric:true})).map(([v,n])=><option key={v} value={v}>{v} ({n})</option>)}</select></label>)}
 </>
 return <>
 <aside className="filterSide">{panel(false)}</aside>
 <dialog ref={drawer} aria-label="Kategorie i filtry" className="mobileFilters" onClick={e=>{if(e.target===drawer.current||(e.target as Element).closest('a'))drawer.current?.close()}}>
 <div className="filterSide"><button className="dialogClose" aria-label="Zamknij filtry" onClick={()=>drawer.current?.close()}><X/></button>{panel(true)}
 <button className="pmBtn primary" type="submit" form="mobilePrice">Pokaż wyniki</button></div></dialog>
 <div className="resultTools">
 <div className="toolRow">
 <button className="filtersBtn" aria-haspopup="dialog" onClick={()=>drawer.current?.showModal()}><SlidersHorizontal size={17}/> Filtry</button>
 <div className="viewSwitch">
 <button aria-label="Galeria" aria-pressed={params.widok!=='lista'} onClick={()=>change({widok:''})}><LayoutGrid size={18}/><span>Galeria</span></button>
 <button aria-label="Lista" aria-pressed={params.widok==='lista'} onClick={()=>change({widok:'lista'})}><List size={18}/><span>Lista</span></button>
 </div>
 <label>Dostępność<select aria-label="Dostępność" value={params.stan||''} onChange={e=>change({stan:e.target.value})}><option value="">Wszystkie produkty</option>{Object.entries(states).map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label>
 <label>Na stronie<select aria-label="Na stronie" value={params.ile||'24'} onChange={e=>change({ile:e.target.value})}>{[12,24,48,96].map(v=><option key={v}>{v}</option>)}</select></label>
 <label>Sortowanie<select aria-label="Sortowanie" value={params.sort||''} onChange={e=>change({sort:e.target.value})}><option value="">Polecane</option><option value="symbol">Symbol A–Z</option><option value="az">Nazwa A–Z</option><option value="za">Nazwa Z–A</option><option value="nowosci">Nowości</option><option value="cena">Cena rosnąco</option><option value="malejaco">Cena malejąco</option></select></label>
 </div>
 {active.length>0&&<div className="filterChips">{active.map(([k,v])=><button key={k} onClick={()=>change({[k]:''})}>{k==='sekcja'?Object.hasOwn(collectionLabels,v!)?collectionLabels[v!]:v:k==='stan'?states[v!]||v:k==='od'||k==='do'?k+' '+v+' zł':k==='wysokosc'||k==='srednica'?fields[k]+' '+v:v}<X size={14}/></button>)}<Link href="/katalog">Wyczyść filtry</Link></div>}
 </div></>
}
