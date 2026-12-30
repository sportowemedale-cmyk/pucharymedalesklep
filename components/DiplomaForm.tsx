'use client'

import Link from 'next/link'
import {useRouter} from 'next/navigation'
import {useEffect,useLayoutEffect,useRef,useState,type FormEvent} from 'react'
import {ArrowRight,Award,Check,Expand,Gift,PenLine,ShoppingCart,Upload,Undo2} from 'lucide-react'
import type {Artwork,Line,Product,Variant} from '../types'
import {caseColors,caseId,caseSku,diplomaId,diplomaSizes} from '../lib/diplomas'
import {diplomaCasePrice,fonts,maxText,methods,money,salePrice} from '../lib/shopCommon'
import {Dialog,Notice,Qty,useCart} from './ShopBase'
import {Photo} from './Photo'
import s from './DiplomaForm.module.css'

const samples=[
 ['Dla trenera','Podziękowanie\nDla naszego Trenera\n\nZa cierpliwość, wiarę w drużynę i radość z każdego wspólnego treningu.\n\nZawodnicy i rodzice'],
 ['Dla sponsora','Podziękowanie\nDla Sponsora Turnieju\n\nZa życzliwość i wsparcie, dzięki którym młodzi zawodnicy mogą spełniać swoje sportowe marzenia.\n\nOrganizatorzy'],
 ['Za współpracę','Podziękowanie\nZa lata owocnej współpracy, zaangażowanie i otwartość na nasze pomysły.\n\nZ wyrazami wdzięczności\nZespół organizatorów']
]
const example='Podziękowanie\nDla naszego Trenera\n\nZa wspólne zwycięstwa, serce i wiarę w naszą drużynę.\n\nZawodnicy i rodzice'

function Inscription({value}:{value:string}){
 const ref=useRef<HTMLDivElement>(null)
 const [title,...body]=value.split('\n')
 useLayoutEffect(()=>{
   const el=ref.current
   if(!el)return
   function fit(node:HTMLDivElement){
     let size=3.45
     node.style.fontSize=size+'cqw'
     while((node.scrollHeight>node.clientHeight||node.scrollWidth>node.clientWidth)&&size>0.6){
       size-=.12
       node.style.fontSize=size+'cqw'
     }
   }
   const observer=new ResizeObserver(()=>fit(el))
   observer.observe(el)
   fit(el)
   return ()=>observer.disconnect()
 },[value])
 return <div ref={ref} className={s.lettering} aria-hidden="true">
   <div><Award className={s.seal} strokeWidth={1.3}/><b>{title}</b><i/>{body.join('\n').trim()}</div>
 </div>
}

async function upload(file:File):Promise<Artwork>{
 const data=new FormData()
 data.append('file',file)
 const response=await fetch('/api/artwork',{method:'POST',headers:{'x-pm-test':'1'},body:data,credentials:'same-origin'})
 const result=await response.json().catch(()=>null)
 if(!response.ok||!result?.id||!result?.name)throw new Error(result?.error||'Nie udało się przesłać pliku. Spróbuj ponownie.')
 return {id:result.id,name:result.name}
}

type Props={product:Product;sku?:string;cases?:Variant[];editing?:number}
export function DiplomaForm({product,sku,cases,editing}:Props){
 const standalone=product.id===caseId
 const cart=useCart(),router=useRouter()
 const existing=editing===undefined?undefined:cart.lines[editing]
 const start=sku??product.variants.find(v=>v.stock!=='Brak')?.sku
 const [board,selectBoard]=useState(diplomaSizes.find(t=>t.sku===start||start?.startsWith(t.caseCode+'/'))??diplomaSizes[0])
 const [color,selectColor]=useState((standalone?start:existing?.caseSku)?.split('/')[1]||caseColors[0].value)
 const [withCase,toggleCase]=useState(standalone||!!existing?.caseSku)
 const [qty,setQty]=useState(existing?.qty??1)
 const [text,setText]=useState(existing?.personal?.text??'')
 const [undo,setUndo]=useState<string>()
 const [fileMode,chooseFile]=useState(!!existing?.artwork)
 const [file,setFile]=useState<File>()
 const [src,setSrc]=useState('')
 const [saved,save]=useState(existing?.artwork)
 const [zoom,setZoom]=useState(false)
 const [busy,setBusy]=useState(false)
 const [error,warn]=useState('')
 const content=useRef<HTMLTextAreaElement>(null),fileInput=useRef<HTMLInputElement>(null)
 const options=standalone?product.variants:cases??[]
 const variants=caseColors.map(c=>({...c,variant:options.find(v=>v.sku===caseSku(board.sku,c.value))}))
 const available=variants.filter(v=>v.variant&&v.variant.stock!=='Brak')
 const selected=available.find(c=>c.value===color)??available[0]
 const addon=withCase&&!standalone?selected?.variant?.sku:undefined
 const variant=standalone?selected?.variant:product.variants.find(v=>v.sku===board.sku)
 const price=variant?salePrice(product,variant,qty,undefined,addon):null
 const blocked=!variant||variant.stock==='Brak'||(withCase&&!selected)||price===null
 const name=saved?.name||file?.name
 const sample=!standalone&&!fileMode&&!text.trim()
 const title=standalone?'Etui na dyplom':'Dyplom drewniany'
 useEffect(()=>{
   if(!file)return
   const url=URL.createObjectURL(file)
   setSrc(url)
   return ()=>URL.revokeObjectURL(url)
 },[file])

 function pick(next:File){
   warn('')
   if(next.size>4_000_000||!next.size||!(next.type==='image/png'&&/\.png$/i.test(next.name)||next.type==='image/jpeg'&&/\.jpe?g$/i.test(next.name))){
     warn('Wybierz obraz JPG lub PNG do 4 MB.')
     setFile(undefined);save(undefined)
     return
   }
   setFile(next)
   save(undefined)
 }
 async function submit(event:FormEvent){
   event.preventDefault()
   if(!cart.ready||busy||blocked||!variant)return
   if(!standalone&&!fileMode&&!text.trim()){
     warn('Wpisz tekst lub wybierz jeden z gotowych wzorów.')
     content.current?.focus()
     return
   }
   if(fileMode&&!file&&!saved){
     warn('Wybierz plik z projektem albo przejdź do zakładki „Wpisz tekst”.')
     fileInput.current?.focus()
     return
   }
   warn('');setBusy(true)
   try{
     const artwork=fileMode?saved??(file?await upload(file):undefined):undefined
     if(artwork)save(artwork)
     const line:Line={id:product.id,sku:variant.sku,qty,price,caseSku:addon,artwork,note:existing?.note,
       personal:standalone||fileMode?undefined:{method:methods[2],text:text.trim(),font:fonts[0],align:'center'}}
     if(editing===undefined)cart.add([line])
     else if(cart.replace(cart.lines.map((l,i)=>i===editing?line:l)))router.push('/koszyk')
   }catch(err){
     warn(err instanceof Error&&!(err instanceof TypeError)?err.message:'Sprawdź połączenie z internetem i spróbuj ponownie.')
   }finally{setBusy(false)}
 }

 const preview=<div className={s.art}>
   <Photo src={variant?.image||product.cover} loading="eager" alt={title+', '+board.dimensions+(standalone&&selected?', '+selected.label:'')}/>
   {!standalone&&(fileMode?file&&src?<div className={s.graphic}><Photo src={src} alt="Twój projekt"/></div>:
     <span className={s.noFile}>{saved?'Dołączony plik\n'+saved.name:'Miejsce na Twój projekt'}</span>:
     <Inscription value={text.trim()||example}/>)}
 </div>
 const label=sample?'Przykładowy nadruk':standalone?'Etui do dyplomu':saved&&!file?'Projekt załączony':'Wizualizacja nadruku'
 return <form className={s.form} data-ready={cart.ready} onSubmit={submit} aria-busy={busy}>
   <div className={s.title}>
     <h1>{title}</h1>
     <p>{standalone?'Wybierz rozmiar i kolor. Cena obejmuje samo etui.':'Twój nadruk na złotej blaszce w cenie dyplomu.'}</p>
   </div>
   <div className={s.stage}>
     <div className={s.canvas}>
       {preview}
       <button type="button" className={s.expand} aria-label="Powiększ podgląd" onClick={()=>setZoom(true)}><Expand size={20}/></button>
       <div className={s.caption}>{label} · {board.dimensions}</div>
     </div>
     <Link href={'/produkt/'+(standalone?diplomaId:caseId)+'?sku='+encodeURIComponent(standalone?board.sku:caseSku(board.sku,selected?.value||'BL'))}>
       {standalone?'Zobacz dyplom z etui za dodatkowe 20 zł':'Kup samo etui'} <ArrowRight size={17}/>
     </Link>
   </div>
   <fieldset disabled={busy} className={s.steps}>
     <section>
       <h2><span>1</span>{standalone?'Jaki rozmiar ma dyplom?':'Wybierz rozmiar'}</h2>
       <div className={s.sizes} role="group" aria-label="Rozmiar dyplomu">
         {diplomaSizes.map(t=>{
           const enabled=product.variants.some(v=>(standalone?v.sku.startsWith(t.caseCode+'/'):v.sku===t.sku)&&v.stock!=='Brak')
           return <button type="button" key={t.sku} disabled={!enabled} aria-pressed={t.sku===board.sku}
             onClick={()=>selectBoard(t)}>
             <span>{t.dimensions}</span><strong>{enabled?money(standalone?t.casePrice:t.price):'Niedostępny'}</strong>
             <small>{standalone?t.caseCode:t.sku}</small>{t.sku===board.sku&&<Check size={18}/>}
           </button>
         })}
       </div>
     </section>
     {!standalone&&<section>
       <h2><span>2</span>Co umieścić na dyplomie?</h2>
       <div className={s.modes}>
         <button type="button" aria-pressed={!fileMode} onClick={()=>{chooseFile(false);warn('')}}><PenLine size={18}/>Wpisz tekst</button>
         <button type="button" aria-pressed={fileMode} onClick={()=>{chooseFile(true);warn('')}}><Upload size={19}/>Wgraj projekt</button>
       </div>
       {fileMode?<div className={s.file}>
         <label><Upload size={19}/>{name?'Zmień plik':'Wybierz projekt z urządzenia'}
           <input type="file" ref={fileInput} accept=".png,.jpg,.jpeg,image/png,image/jpeg" aria-describedby="uploadHelp"
             onChange={e=>{const f=e.currentTarget.files?.[0];if(f)pick(f);e.currentTarget.value=''}}/>
         </label>
         {name&&<div role="status"><Check size={18}/>{name}<button type="button" onClick={()=>{setFile(undefined);save(undefined);warn('')}}>Usuń plik</button></div>}
         <p id="uploadHelp">JPG lub PNG do 4 MB i 20 megapikseli. Plik prześlemy po dodaniu do koszyka. W wersji testowej użyj projektu bez danych osobowych.</p>
       </div>:<>
         <div className={s.samples}>
           <p>Zacznij od gotowego tekstu i zmień go po swojemu.</p>
           {samples.map(([heading,body])=><button type="button" key={heading} onClick={()=>{setUndo(text);setText(body);warn('');content.current?.focus()}}>{heading}</button>)}
           {undo!==undefined&&<button type="button" onClick={()=>{setText(undo);setUndo(undefined);warn('')}}><Undo2 size={16}/>Cofnij</button>}
         </div>
         <label className={s.editor}>Tekst na dyplomie
           <textarea ref={content} aria-describedby="hint" maxLength={maxText} rows={5} value={text} placeholder="Wpisz tytuł w pierwszym wierszu, a poniżej treść podziękowania." onChange={e=>{setText(e.target.value);warn('')}}/>
         </label>
         <div id="hint" className={s.counter}>Pierwszy wiersz to tytuł. <span>{text.length} / {maxText}</span></div>
       </>}
       {error&&<Notice role="alert">{error}</Notice>}
       <button type="button" onClick={()=>setZoom(true)} className={s.review}><Expand size={17}/>Pokaż podgląd</button>
     </section>}
     <section>
       {standalone?<h2><span>2</span>Wybierz kolor etui</h2>:
         <label className={s.extra}>
           <input type="checkbox" checked={withCase} onChange={e=>toggleCase(e.target.checked)}/>
           <span>Dodaj etui<small>Dopasujemy rozmiar do dyplomu.</small></span><b>+{diplomaCasePrice/100} zł / szt.</b>
         </label>}
       {withCase&&<div role="group" className={s.colors} aria-label="Kolor etui">
         {variants.map(c=><button key={c.value} type="button" disabled={!available.includes(c)} aria-pressed={selected===c} onClick={()=>selectColor(c.value)}>
           <Photo src={c.variant?.image} alt=""/>{c.label}{!available.includes(c)&&<small>Niedostępne</small>}{selected===c&&<Check size={18}/>}
         </button>)}
       </div>}
     </section>
     <div className={s.order}>
       <div><strong>Liczba sztuk</strong><Qty qty={qty} setQty={setQty} label={variant?.sku}/></div>
       <div aria-live="polite">
         <span>{board.dimensions} · {qty} szt.{withCase&&selected&&<small>Etui {selected.label.toLowerCase()}{addon?' · +'+money(diplomaCasePrice*qty):''}</small>}</span>
         <strong>{blocked?'Niedostępne':money((price??0)*qty)}</strong>
       </div>
       {qty>1&&!standalone&&<p>Ten sam projekt na każdym dyplomie.</p>}
       <button className={s.buy} type="submit" disabled={!cart.ready||blocked||busy}><ShoppingCart size={21}/>{busy?'Zapisywanie…':editing!==undefined?'Zapisz zmiany':'Dodaj do koszyka'}</button>
       {!standalone&&<p><Gift size={18}/>Nadruk jest w cenie. Kwoty brutto.</p>}
       {cart.error&&<Notice role="alert">{cart.error}</Notice>}
     </div>
   </fieldset>
   {zoom&&<Dialog title={label} close={()=>setZoom(false)}><div className={s.zoom}>{preview}</div></Dialog>}
 </form>
}
