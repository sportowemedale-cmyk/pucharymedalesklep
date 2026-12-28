'use client'
import Link from 'next/link'
import {useEffect,useRef,useState,type ReactNode} from 'react'
import {usePathname,useRouter} from 'next/navigation'
import {useCompared} from './Compare'
import {Search,UserRound,Heart,ShoppingBag,ChevronDown,Menu,X,ChevronRight,Scale,Clock3,ArrowRight} from 'lucide-react'
import {type CardData,type NavGroup,catPath,categoryPaths,productLink,money} from '../lib/common'
import {Photo} from './Photo'
import {read,save,useFavorites} from './Favorite'
import {ShopProvider,useCart} from './ShopBase'
import dynamic from 'next/dynamic'
const MiniCart=dynamic(()=>import('./ShopCart').then(m=>m.MiniCart),{ssr:false})
export function Logo({dark=false}:{dark?:boolean}){
 return <Link prefetch={false} href="/" className={'pmLogo '+(dark?'dark':'')} aria-label="Puchary i Medale – strona główna"><img alt="Puchary i Medale" src="/firma/brand-logo-transparent.webp" width="216" height="72"/>{!dark&&<img aria-hidden alt="" src="/firma/brand-logo-transparent.webp" width="216" height="72"/>}</Link>
}
function SearchField({close}:{close:()=>void}){
 const [q,set]=useState(''),[active,show]=useState(false),[items,fill]=useState<CardData[]|null>(null),[recent,remember]=useState<string[]>([]),router=useRouter()
 const ref=useRef<HTMLFormElement>(null)
 useEffect(()=>{const close=(e:PointerEvent)=>{if(!ref.current?.contains(e.target as Node))show(false)};document.addEventListener('pointerdown',close);return()=>document.removeEventListener('pointerdown',close)},[])
 useEffect(()=>{
  if(!active)return
  remember(read('pmSearch'));fill(null)
  if(!q.trim())return
  const req=new AbortController(),timer=setTimeout(()=>fetch('/api/products?quick=1&q='+encodeURIComponent(q),{signal:req.signal}).then(r=>r.json()).then(r=>fill(r.products||[])).catch(()=>{if(!req.signal.aborted)fill([])}),160)
  return ()=>{clearTimeout(timer);req.abort()}
 },[q,active])
 function visit(term:string,link?:string){
  if(term.trim())save('pmSearch',[term,...recent.filter(x=>x!==term)].slice(0,6))
  show(false);close(); set('');router.push(link||'/katalog?q='+encodeURIComponent(term))
 }
 return <form ref={ref} className="pmSearch" role="search" onSubmit={e=>{e.preventDefault();visit(q.trim())}} onKeyDown={e=>{if(e.key==='Escape')show(false)}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))show(false)}}>
  <input aria-label="Szukaj produktów" placeholder="Szukaj w sklepie po nazwie lub symbolu" value={q} maxLength={100} onChange={e=>{set(e.target.value);show(true)}} onFocus={()=>show(true)}/>
  {q&&<button type="button" onClick={()=>set('')} aria-label="Wyczyść"><X size={17}/></button>}
  <button aria-label="Szukaj"><Search size={22}/></button>
  {active&&<div className="suggest">
   {q.trim()?items===null?<p>Szukamy…</p>:items.length?<>{items.map(i=><button type="button" key={i.id} onClick={()=>visit(q,productLink(i.id,i.sku))}><Photo alt="" src={i.image}/><span>{i.name}<small>{i.category} · {i.symbol||i.sku}</small></span><b>{money(i.price)}</b></button>)}<button className="pmMore">Wszystkie wyniki <ArrowRight size={17}/></button></>:<><p>Nie znaleziono produktu.</p><Link prefetch={false} href="/wycena" onClick={()=>show(false)}>Poproś o pomoc w wyborze →</Link></>:<>
    <strong>{recent.length?'Ostatnie wyszukiwania':'Popularne kategorie'}</strong>
    {(recent.length?recent:['Puchary','Medale','Statuetki szklane']).map(t=><button key={t} type="button" onClick={()=>visit(t)}><Clock3 size={15}/>{t}</button>)}
    {recent.length>0&&<button type="button" className="pmMore" onClick={()=>{save('pmSearch',[]);remember([])}}>Wyczyść historię</button>}</>}
  </div>}
 </form>
}
function Top({nav,sport,notice}:{nav:NavGroup[];sport:string[];notice?:string}){
 const compared=useCompared()
 const {lines,open,opened,close}=useCart(),[menu,toggle]=useState(''),favorite=useFavorites(),path=usePathname(),drawer=useRef<HTMLDialogElement>(null)
 const count=lines.reduce((n,x)=>n+x.qty,0)
 const navRef=useRef<HTMLElement>(null)
 const [mobile,setMobile]=useState(false)
 const search=useRef<HTMLDialogElement>(null)
 const [queryOpen,setQueryOpen]=useState(false)
 useEffect(()=>{if(queryOpen){search.current?.showModal();search.current?.querySelector('input')?.focus()}else search.current?.close()},[queryOpen])
 useEffect(()=>{
 const hide=(e:PointerEvent)=>{if(!navRef.current?.contains(e.target as Node))toggle('')}
 const key=(e:KeyboardEvent)=>{if(e.key==='Escape')toggle('')}
 document.addEventListener('pointerdown',hide);document.addEventListener('keydown',key)
 return ()=>{document.removeEventListener('pointerdown',hide);document.removeEventListener('keydown',key)}
 },[])
 useEffect(()=>{toggle('');setMobile(false);setQueryOpen(false)},[path])
 useEffect(()=>{if(mobile)drawer.current?.showModal();else drawer.current?.close()},[mobile])
 const groups=[...nav,...(sport.length?[{name:'Dyscypliny',items:sport}]:[])]
 const current=groups.find(n=>n.name===menu)
 const groupHref=(n:string,s?:string)=>n==='Dyscypliny'?s?'/katalog?sport='+encodeURIComponent(s):'/dyscypliny':catPath(n,s)
 return <>
 {notice&&<div className="shopNews">{notice}</div>}
 <header className="studioHead"><div className="wrap headRow">
 <button aria-label="Otwórz menu" className="studioMenu" onClick={()=>setMobile(true)}><Menu/></button>
 <Logo dark/>
 <nav ref={navRef} aria-label="Kategorie" onMouseLeave={()=>toggle('')} onClick={e=>{if((e.target as Element).closest('a'))toggle('')}}>
 <div onMouseEnter={()=>toggle('Wszystko')}><Link prefetch={false} href="/katalog">Sklep</Link><button aria-label="Rozwiń sklep" aria-expanded={!!menu} onClick={()=>toggle(menu?'':'Wszystko')}><ChevronDown size={14}/></button></div>
 {['Puchary','Medale','Statuetki'].map(n=><Link prefetch={false} key={n} href={groupHref(n)} onMouseEnter={()=>toggle(n)}>{n}</Link>)}
 {['Personalizacja','Realizacje','Kontakt'].map(n=><Link prefetch={false} key={n} onMouseEnter={()=>toggle('')} href={'/'+n.toLowerCase()}>{n}</Link>)}
  {menu==='Wszystko'&&<div className="mega allMenu"><div className="wrap">{groups.map(g=><Link prefetch={false} key={g.name} href={groupHref(g.name)}>{categoryPaths[g.name]&&<img alt="" src={categoryPaths[g.name]}/>}{g.name}</Link>)}</div></div>}
  {current&&<div className="mega"><div className="wrap"><div><h3>{menu}</h3><Link prefetch={false} className="pmMore" href={groupHref(menu)}>Zobacz wszystkie <ArrowRight size={16}/></Link></div><div className="subLinks">{current.items.map(s=><Link prefetch={false} key={s} href={groupHref(menu,s)}>{s}</Link>)}{menu==='Medale'&&<Link prefetch={false} href={catPath('Wstążki')}>Wstążki do medali</Link>}{['Statuetki','Akcesoria'].includes(menu)&&nav.some(n=>n.name==='Figurki')&&<Link prefetch={false} href="/katalog?kategoria=Figurki">Figurki</Link>}</div><img src={categoryPaths[menu]||categoryPaths.Figurki} alt=""/></div></div>}
 </nav>
 <div className="pmActions">
 <button aria-label="Szukaj produktów" onClick={()=>setQueryOpen(true)}><Search/></button>
 {compared.length>0&&<Link prefetch={false} aria-label="Porównanie" href="/porownanie"><Scale/><i>{compared.length}</i></Link>}
 <Link prefetch={false} aria-label="Ulubione" href="/ulubione"><Heart/>{favorite.length>0&&<i>{favorite.length}</i>}</Link>
 <Link prefetch={false} aria-label="Moje konto" href="/konto"><UserRound/></Link>
 <button aria-label={'Koszyk, liczba sztuk '+count} onClick={open}><ShoppingBag/><i>{count}</i></button>
 </div></div></header>
 <dialog className="instant" aria-label="Wyszukiwarka" ref={search} onClose={()=>setQueryOpen(false)} onClick={e=>{if(e.target===search.current||(e.target as Element).closest('a'))setQueryOpen(false)}}>
 {queryOpen&&<div onSubmit={()=>setQueryOpen(false)}><SearchField close={()=>setQueryOpen(false)}/><button onClick={()=>setQueryOpen(false)} aria-label="Zamknij"><X/></button></div>}
 </dialog>
 <dialog ref={drawer} className="mobileNav" onClose={()=>setMobile(false)} onClick={e=>{if(e.target===drawer.current||(e.target as Element).closest('a'))setMobile(false)}}>
 {mobile&&<div><div className="sectionTop"><Logo/><button aria-label="Zamknij menu" onClick={()=>setMobile(false)}><X/></button></div>
 <Link prefetch={false} href="/katalog">Wszystkie produkty <ChevronRight/></Link>
 {groups.map(n=><details key={n.name}><summary>{n.name}<ChevronDown size={16}/></summary><Link prefetch={false} href={groupHref(n.name)}>Wszystkie</Link>{n.items.map(s=><Link prefetch={false} key={s} href={groupHref(n.name,s)}>{s}</Link>)}</details>)}
 <Link prefetch={false} href="/realizacje">Realizacje</Link><Link prefetch={false} href="/ulubione">Ulubione</Link><Link prefetch={false} href="/porownanie">Porównanie produktów</Link><Link prefetch={false} href="/personalizacja">Personalizacja</Link><Link prefetch={false} href="/zestaw">Skompletuj zestaw</Link><Link prefetch={false} href="/dla-firm-i-klubow">Dla firm i klubów</Link><Link prefetch={false} href="/konto">Konto</Link><Link prefetch={false} href="/kontakt">Kontakt</Link></div>}</dialog>
 {opened&&<MiniCart close={close}/>}</>
}
export function Shell({children,...props}:{children:ReactNode;nav:NavGroup[];sport:string[];notice?:string}){
 const admin=usePathname()==='/admin'
 return <ShopProvider>{!admin&&<><a className="skip" href="#tresc">Przejdź do treści</a><Top {...props}/></>}<div id="tresc">{children}</div></ShopProvider>
}
