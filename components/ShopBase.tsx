'use client'

import Link from 'next/link'
import {usePathname} from 'next/navigation'
import {createContext,useCallback,useContext,useEffect,useMemo,useRef,useState,type ReactNode} from 'react'
import {ChevronRight,Minus,Plus,Upload,X} from 'lucide-react'
import type {Line, Product} from '../types'
import {indexProducts,maxLines,maxQty} from '../lib/shopCommon'

type Cart = {
  lines:Line[]; ready:boolean; opened:boolean; quote?:Line; setQuote:(line?:Line)=>void;
  add:(lines:Line[])=>void; open:()=>void; close:()=>void
  replace:(lines:Line[])=>void; error:string
}

const CartContext=createContext<Cart|null>(null)
const key='pm-cart-tryumf1'

function readCart(){
  try {
    const data=JSON.parse(localStorage.getItem(key)??'[]')
    if(Array.isArray(data)&&data.length<=maxLines&&data.every(l=>
      typeof l?.id==='string'&&typeof l.sku==='string'&&Number.isInteger(l.qty)&&l.qty>0&&l.qty<=maxQty
      &&(l.price===null||Number.isInteger(l.price))
      &&(!l.personal||typeof l.personal.text==='string'&&(!l.personal.logo||/^data:image\/png;base64,/.test(l.personal.logo)))
    )) return data as Line[]
  } catch {}
  return []
}

export function ShopProvider({children}:{children:ReactNode}){
  const [lines,setLines]=useState<Line[]>([]), [ready,setReady]=useState(false)
  const [opened,setOpen]=useState(false), [error,setError]=useState('')
  const path=usePathname()
  const [quote,setQuote]=useState<Line>()
  useEffect(()=>{
    const sync=()=>setLines(readCart())
    const onStorage=(e:StorageEvent)=>{if(!e.key||e.key===key)sync()}
    sync();setReady(true)
    window.addEventListener('storage',onStorage)
    return ()=>window.removeEventListener('storage',onStorage)
  },[])
  useEffect(()=>{setOpen(false)},[path])
  const replace=useCallback((next:Line[])=>{
    if(next.length>maxLines){setError('Koszyk mieści maksymalnie '+maxLines+' pozycji. Usuń część produktów przed dodaniem następnych.');return}
    setLines(next)
    try{
      localStorage.setItem(key,JSON.stringify(next));setError('')
    } catch {setError('Brak miejsca w pamięci przeglądarki. Zapisano zmiany tylko do odświeżenia strony. Usuń część logo lub pozycji.')}
  },[])
  const value=useMemo<Cart>(()=>({lines,ready,error,opened,replace,quote,setQuote,open:()=>setOpen(true),close:()=>setOpen(false),
    add:(more)=>{replace([...lines,...more]);setOpen(true)}
  }),[lines,ready,error,opened,replace,quote])
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(){
  const cart=useContext(CartContext)
  if(!cart)throw new Error('Brak ShopProvider')
  return cart
}

export function useProducts(skus:string[]) {
  const request=Array.from(new Set(skus)).sort().join(',')
  const [result,set]=useState<{query:string;products:Product[];error?:string}>({query:'',products:[]})
  const [retry,again]=useState(0)
  useEffect(()=>{
    if(!request){set({query:'',products:[]});return}
    const abort=new AbortController()
    async function run(){
      const ids=request.split(','),products:Product[]=[]
      for(let i=0;i<ids.length;i+=30){
        const r=await fetch('/api/products?skus='+encodeURIComponent(ids.slice(i,i+30).join(',')),{signal:abort.signal,cache:'no-store'})
        if(!r.ok) throw new Error()
        products.push(...(await r.json()).products)
      }
      if(!abort.signal.aborted)set({query:request,products})
    }
    run().catch(()=>{if(!abort.signal.aborted)set({query:request,products:[],error:'Nie udało się odczytać katalogu.'})})
    return ()=>abort.abort()
  },[request,retry])
  const index=useMemo(()=>indexProducts(result.products),[result])
  return {index,loading:result.query!==request,error:result.error,reload:()=>{set({query:'',products:[]});again(v=>v+1)}}
}

export function productLink(line:Pick<Line,'id'|'sku'>,edit?:number){
  return '/produkt/'+encodeURIComponent(line.id)+'?sku='+encodeURIComponent(line.sku)+(edit===undefined?'':'&edit='+edit)
}

export function Crumbs({children}:{children:ReactNode}){
  return <nav className="sh-crumb" aria-label="Ścieżka strony"><Link href="/">Strona główna</Link><ChevronRight size={13} aria-hidden/>{children}</nav>
}

export function Notice({children,role='status'}:{children:ReactNode;role?:'alert'|'status'}){
  return <div className="sh-notice" role={role}>{children}</div>
}

export function Dialog({title,children,close,drawer=false}:{title:string;children:ReactNode;close:()=>void;drawer?:boolean}){
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const d=ref.current
    if(!d)return
    const prev=document.body.style.overflow
    document.body.style.overflow='hidden'
    if(!d.open)d.showModal()
    return ()=>{d.close();document.body.style.overflow=prev}
  },[])
  return <dialog className={'sh sh-dialog '+(drawer?'sh-drawer':'sh-zoom')} ref={ref} aria-label={title} onCancel={e=>{e.preventDefault();close()}}
    onClick={e=>{if(e.target===e.currentTarget)close()}}>
    <div><div className="sh-between sh-dialogtop"><h2>{title}</h2><button className="sh-icon" onClick={close} aria-label="Zamknij"><X/></button></div>{children}</div>
  </dialog>
}

export function Qty({qty,setQty,locked=false,min=1,step=1}:{min?:number;step?:number;qty:number;setQty:(v:number)=>void;locked?:boolean}){
  const [typed,change]=useState(String(qty))
  useEffect(()=>change(String(qty)),[qty])
  return <div className="sh-qty">
    <button type="button" disabled={locked||qty<=min} onClick={()=>setQty(Math.max(min,qty-step))} aria-label="Zmniejsz liczbę sztuk"><Minus size={16}/></button>
    <input type="number" inputMode="numeric" min={min} step={step} max={maxQty} aria-label="Liczba sztuk" required value={typed} disabled={locked}
      onChange={e=>{const s=e.target.value;change(s);if(e.target.validity.valid)setQty(Number(s))}} onBlur={()=>change(String(qty))}/>
    <button type="button" disabled={locked||qty+step>maxQty} onClick={()=>setQty(qty+step)} aria-label="Zwiększ liczbę sztuk"><Plus size={16}/></button>
  </div>
}

async function safeLogo(f:File){
  if(f.size>3*1024*1024||!['image/png','image/jpeg'].includes(f.type)) throw new Error()
  const a=new Uint8Array(await f.slice(0,8).arrayBuffer())
  if(f.type==='image/png' ? a.toString()!=='137,80,78,71,13,10,26,10' : a[0]!==255||a[1]!==216||a[2]!==255)throw new Error()
  const image=await createImageBitmap(f)
  try {
    if(image.width*image.height>16_000_000) throw new Error()
    const ratio=Math.min(1,270/Math.max(image.width,image.height))
    const canvas=document.createElement('canvas')
    canvas.width=Math.max(1,Math.round(image.width*ratio));canvas.height=Math.max(1,Math.round(image.height*ratio))
    const ctx=canvas.getContext('2d')
    if(!ctx)throw new Error()
    ctx.drawImage(image,0,0,canvas.width,canvas.height)
    return canvas.toDataURL('image/png')
  } finally {image.close()}
}

export function Logo({value,onChange}:{value?:string;onChange:(v?:string)=>void}){
  const [err,setErr]=useState(''),[busy,setBusy]=useState(false)
  return <div className="sh-stack-xs">
    <div className="sh-row">
      {value&&<img className="sh-logo" src={value} alt="Podgląd logo"/>}
      <label className="sh-file sh-btn sh-alt">
        <Upload size={16}/>{busy?'Wczytywanie…':value?'Zmień logo':'Dodaj logo'}
        <input type="file" accept="image/png,image/jpeg" disabled={busy} onChange={async e=>{
          const f=e.target.files?.[0]
          e.target.value=''
          if(!f)return
          setErr('');setBusy(true)
          try {onChange(await safeLogo(f))} catch {setErr('Wybierz prawidłowy plik JPG lub PNG do 3 MB i 16 megapikseli.')}
          finally {setBusy(false)}
        }}/>
      </label>
      {value&&<button type="button" className="sh-link" onClick={()=>onChange(undefined)}>Usuń logo</button>}
    </div>
    <small>JPG lub PNG do 3 MB. Miniatura logo zostanie zapisana po zatwierdzeniu zamówienia testowego.</small>
    {err&&<Notice role="alert">{err}</Notice>}
  </div>
}

export async function shopApi<T>(body?:unknown):Promise<T>{
  const r=await fetch('/api/shop',{method:body?'POST':'GET',cache:'no-store',
    headers:{'Content-Type':'application/json','x-pm-test':'1'},
    body:body?JSON.stringify(body):undefined}).catch(()=>null)
  const data=await r?.json().catch(()=>null)
  if(!r?.ok||!data) throw new Error(data?.error||'Nie udało się połączyć z serwerem. Ponów próbę.')
  return data as T
}

