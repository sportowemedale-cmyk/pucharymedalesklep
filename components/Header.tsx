'use client'
import Link from 'next/link'
import {useEffect,useRef,useState,type ReactNode} from 'react'
import {usePathname,useRouter} from 'next/navigation'
import {Phone,Mail,Search,UserRound,Heart,ShoppingBag,ChevronDown,Menu,X,ChevronRight,PenTool,Award,Clock3,ArrowRight,MapPin} from 'lucide-react'
import {type CardData,type NavGroup,catPath,email,categoryPaths,productLink,money} from '../lib/common'
import {Photo} from './Photo'
import {read,save,useFavorites} from './Favorite'
import {MiniCart,ShopProvider,useCart} from './Shop'
export function Logo({dark=false}:{dark?:boolean}){
 return <Link href="/" className={'pmLogo '+(dark?'dark':'')} aria-label="Puchary i Medale – strona główna"><img alt="Puchary i Medale" src="/firma/brand-logo-transparent.webp" width="216" height="72"/>{!dark&&<img aria-hidden alt="" src="/firma/brand-logo-transparent.webp" width="216" height="72"/>}</Link>
}
function SearchField(){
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
  show(false); set('');router.push(link||'/katalog?q='+encodeURIComponent(term))
 }
 return <form ref={ref} className="pmSearch" role="search" onSubmit={e=>{e.preventDefault();visit(q.trim())}} onKeyDown={e=>{if(e.key==='Escape')show(false)}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))show(false)}}>
  <input aria-label="Szukaj produktów" placeholder="Szukaj produktów, kategorii lub kodu..." value={q} maxLength={100} onChange={e=>{set(e.target.value);show(true)}} onFocus={()=>show(true)}/>
  {q&&<button type="button" onClick={()=>set('')} aria-label="Wyczyść"><X size={17}/></button>}
  <button aria-label="Szukaj"><Search size={22}/></button>
  {active&&<div className="suggest">
   {q.trim()?items===null?<p>Szukamy…</p>:items.length?<>{items.map(i=><button type="button" key={i.id} onClick={()=>visit(q,productLink(i.id,i.sku))}><Photo alt="" src={i.image}/><span>{i.name}<small>{i.category} · {i.symbol||i.sku}</small></span><b>{money(i.price)}</b></button>)}<button className="pmMore">Wszystkie wyniki <ArrowRight size={17}/></button></>:<><p>Nie znaleziono produktu.</p><Link href="/wycena" onClick={()=>show(false)}>Poproś o pomoc w wyborze →</Link></>:<>
    <strong>{recent.length?'Ostatnie wyszukiwania':'Popularne kategorie'}</strong>
    {(recent.length?recent:['Puchary','Medale','Statuetki szklane']).map(t=><button key={t} type="button" onClick={()=>visit(t)}><Clock3 size={15}/>{t}</button>)}
    {recent.length>0&&<button type="button" className="pmMore" onClick={()=>{save('pmSearch',[]);remember([])}}>Wyczyść historię</button>}</>}
  </div>}
 </form>
}
function Top({nav,sport,notice}:{nav:NavGroup[];sport:string[];notice?:string}){
 const {lines,open,opened,close}=useCart(),[menu,toggle]=useState(''),favorite=useFavorites(),path=usePathname(),drawer=useRef<HTMLDialogElement>(null)
 const count=lines.reduce((n,x)=>n+x.qty,0)
 const navRef=useRef<HTMLElement>(null)
 const [mobile,setMobile]=useState(false)
 useEffect(()=>{
 const hide=(e:PointerEvent)=>{if(!navRef.current?.contains(e.target as Node))toggle('')}
 const key=(e:KeyboardEvent)=>{if(e.key==='Escape')toggle('')}
 document.addEventListener('pointerdown',hide);document.addEventListener('keydown',key)
 return ()=>{document.removeEventListener('pointerdown',hide);document.removeEventListener('keydown',key)}
 },[])
 useEffect(()=>{toggle('');setMobile(false)},[path])
 useEffect(()=>{if(mobile)drawer.current?.showModal();else drawer.current?.close()},[mobile])
 const groups=[...nav,...(sport.length?[{name:'Dyscypliny',items:sport}]:[])]
 const current=groups.find(n=>n.name===menu)
 const groupHref=(n:string,s?:string)=>n==='Dyscypliny'?s?'/katalog?sport='+encodeURIComponent(s):'/dyscypliny':catPath(n,s)
 return <>
 <div className="topline"><div className="wrap">
  <a href="tel:+48667281723"><Phone/>667 281 723</a><a href={'mailto:'+email}><Mail/>{email}</a>
  <Link className="seal" href="/katalog"><Award/>{notice||'Kolekcja 2027'}</Link><Link href="/kontakt"><MapPin/>Jastrzębie-Zdrój</Link>
 </div></div>
 <header className="pmHead"><div className="wrap">
  <button type="button" aria-label="Otwórz menu" className="mobileToggle" onClick={()=>setMobile(true)}><Menu/></button>
  <Logo/><SearchField/>
  <div className="pmActions">
   <Link aria-label="Moje konto" href="/konto"><UserRound/><span>Konto</span></Link>
   <Link aria-label="Ulubione" href="/ulubione"><Heart/>{favorite.length>0&&<i>{favorite.length}</i>}<span>Ulubione</span></Link>
   <button aria-label={'Koszyk, liczba sztuk '+count} onClick={open}><ShoppingBag/><i>{count}</i><span>Koszyk{count>0&&lines.every(l=>l.price!=null)&&<small>{money(lines.reduce((a,l)=>a+l.qty*l.price!,0))}</small>}</span></button>
  </div>
 </div></header>
 <nav ref={navRef} aria-label="Kategorie" className="pmNav" onMouseLeave={()=>toggle('')} onClick={e=>{if((e.target as Element).closest('a'))toggle('')}}>
  <div className="wrap navRow">
   {groups.map(n=><div key={n.name} className={(menu===n.name?'active ':'')+(n.name==='Figurki'?'navFigures':'')}><Link href={groupHref(n.name)} onMouseEnter={()=>toggle(n.name)}>{n.name}</Link><button aria-expanded={menu===n.name} aria-label={'Rozwiń '+n.name} onClick={()=>toggle(menu===n.name?'':n.name)}><ChevronDown size={14}/></button></div>)}
   <Link className="navGold" onMouseEnter={()=>toggle('')} href="/personalizacja"><PenTool size={17}/>Personalizacja</Link>
   <Link onMouseEnter={()=>toggle('')} href="/dla-firm-i-klubow">Dla firm i klubów</Link>
  </div>
  {current&&<div className="mega"><div className="wrap"><div><h3>{menu}</h3><Link className="pmMore" href={groupHref(menu)}>Zobacz wszystkie <ArrowRight size={16}/></Link></div><div className="subLinks">{current.items.map(s=><Link key={s} href={groupHref(menu,s)}>{s}</Link>)}{['Statuetki','Akcesoria'].includes(menu)&&nav.some(n=>n.name==='Figurki')&&<Link href="/katalog?kategoria=Figurki">Figurki</Link>}</div><img src={categoryPaths[menu]||categoryPaths.Figurki} alt=""/></div></div>}
 </nav>
 <dialog ref={drawer} className="mobileNav" onClose={()=>setMobile(false)} onClick={e=>{if(e.target===drawer.current||(e.target as Element).closest('a'))setMobile(false)}}>
 <div><div className="sectionTop"><Logo/><button aria-label="Zamknij menu" onClick={()=>setMobile(false)}><X/></button></div>
 <Link href="/katalog">Wszystkie produkty <ChevronRight/></Link>
 {groups.map(n=><details key={n.name}><summary>{n.name}<ChevronDown size={16}/></summary><Link href={groupHref(n.name)}>Wszystkie</Link>{n.items.map(s=><Link key={s} href={groupHref(n.name,s)}>{s}</Link>)}</details>)}
 <Link href="/personalizacja">Personalizacja</Link><Link href="/zestaw">Skompletuj zestaw</Link><Link href="/dla-firm-i-klubow">Dla firm i klubów</Link><Link href="/konto">Konto</Link><Link href="/kontakt">Kontakt</Link></div></dialog>
 {opened&&<MiniCart close={close}/>}</>
}
export function Shell({children,...props}:{children:ReactNode;nav:NavGroup[];sport:string[];notice?:string}){
 const admin=usePathname()==='/admin'
 return <ShopProvider>{!admin&&<><a className="skip" href="#tresc">Przejdź do treści</a><Top {...props}/></>}<div id="tresc">{children}</div></ShopProvider>
}
