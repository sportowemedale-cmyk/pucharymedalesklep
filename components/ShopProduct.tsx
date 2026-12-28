'use client'
import {ModelButton} from './ModelButton'

import Link from 'next/link'
import {useRouter} from 'next/navigation'
import {useEffect,useRef,useState,type FormEvent} from 'react'
import {AlignCenter,AlignLeft,AlignRight,ArrowRight,Check,ChevronLeft,ChevronRight,Clock3,FileSpreadsheet,Maximize2,PenLine,ShoppingBag} from 'lucide-react'
import type {Line,Personal,Product,Variant} from '../types'
import {aligns,availability,fonts,maxName,maxNote,maxRows,maxText,methods,money,total,unitPrice,validQty} from '../lib/shopCommon'
import {Crumbs,Dialog,Logo,Notice,Qty,productLink,useCart,shopApi} from './ShopBase'
import {Photo} from './Photo'
import {Compare} from './Compare'
import {inStock} from '../lib/common'
import {Favorite} from './Favorite'

const initial:Personal={method:methods[0],text:'',font:fonts[0],align:'center'}

function Gallery({product,variant}:{product:Product;variant:Variant}){
  const [zoom,setZoom]=useState(false),[selected,select]=useState(0)
  const start=useRef(0)
  const images=Array.from(new Set([variant.image,...(variant.images??[]),...(product.family??[]),...(!variant.image&&product.cover?[product.cover]:[])].filter(Boolean)))
  const family=!!images[selected]&&(!variant.image||product.family?.includes(images[selected]))
  const previous=()=>select(i=>(i+images.length-1)%images.length)
  const next=()=>select(i=>(i+1)%images.length)
  const pic=<Photo src={images[selected]} alt={product.name+' · '+(family?'zdjęcie serii':variant.sku)} loading="eager"/>
  const more=images.length>1
  const touch={
    onTouchStart:(e:React.TouchEvent)=>{start.current=e.touches[0].clientX},
    onTouchEnd:(e:React.TouchEvent)=>{
      const dx=start.current-e.changedTouches[0].clientX
      if(more&&Math.abs(dx)>60){if(dx>0)next();else previous()}
    }
  }
  return <div className="sh-gallery">
    <div className="sh-stage" {...touch}>
      <button type="button" className="sh-mainpic" aria-label="Powiększ zdjęcie" disabled={!images[selected]} onClick={()=>setZoom(true)}>
        {pic}
        {images[selected]&&<span className="sh-icon"><Maximize2 size={20}/></span>}
      </button>
      {family&&<span className="familyCaption">Zdjęcie serii</span>}
      <div className="sh-fav"><Favorite id={product.id}/></div>
    </div>
    {more&&<div className="sh-thumbrow">
      {images.map((src,i)=><button type="button" key={src} onClick={()=>select(i)} aria-pressed={i===selected} aria-label={'Zdjęcie '+(i+1)}>
        <Photo src={src} alt=""/></button>)}
    </div>}
    {zoom&&<Dialog close={()=>setZoom(false)} title={product.name}>
      <div className="sh-largepic" {...touch}>
        {more&&<button type="button" className="sh-icon" onClick={previous} aria-label="Poprzednie zdjęcie"><ChevronLeft/></button>}
        {pic}
        {more&&<button type="button" className="sh-icon" onClick={next} aria-label="Następne zdjęcie"><ChevronRight/></button>}
      </div>
    </Dialog>}
  </div>
}

function TextOptions({personal:p,patch,qty,resize}:{personal:Personal;patch:(v:Partial<Personal>)=>void;qty:number;resize:(qty:number,names?:string[])=>void}){
  const [err,setErr]=useState(''), [active,focus]=useState(0)
  const nameIndex=Math.min(active,qty-1)
  const names=p.names
  async function load(f:File){
    try{
      if(f.size>100_000)throw new Error()
      if(/\.xlsx$/i.test(f.name)){
        const {readSheet}=await import('read-excel-file/browser')
        const rows=(await readSheet(f)).map(row=>row.map(cell=>String(cell??'').trim()).filter(Boolean).join(' '))
        if(!rows.length||rows.length>maxRows||rows.some(s=>!s||s.length>maxName))throw new Error()
        resize(rows.length,rows);focus(0);setErr('');return
      }
      if(!/\.csv$/i.test(f.name))throw new Error()
      const {default:csv}=await import('papaparse')
      const parsed=csv.parse<string[]>((await f.text()).replace(/^\uFEFF/,''),{skipEmptyLines:'greedy'})
      const rows=parsed.data.map(r=>r.map(s=>s.trim()).filter(Boolean).join(' '))
      if(parsed.errors.some(e=>e.code!=='UndetectableDelimiter')||!rows.length||rows.length>maxRows||
         rows.some(s=>!s||s.length>maxName||s.includes('\u0000'))) throw new Error()
      resize(rows.length,rows);focus(0);setErr('')
    }catch{setErr('Sprawdź plik CSV lub XLSX. Przyjmujemy od 1 do '+maxRows+' wierszy o długości do '+maxName+' znaków, bez nagłówka, w UTF-8.')}
  }
  return <section className="sh-editor sh-stack">
    <label className="sh-field">Preferowany rodzaj personalizacji
      <select value={p.method} onChange={e=>patch({method:e.target.value})}>{methods.map(m=><option key={m}>{m}</option>)}</select>
    </label>
    <div className="sh-stack-xs">
      <label className="sh-field">{names?'Wspólna treść':'Treść na nagrodzie'}
        <textarea value={p.text} rows={3} maxLength={maxText} placeholder={'I miejsce\nTurniej o Puchar Miasta'} onChange={e=>patch({text:e.target.value})}/>
      </label>
      <small>Pozostało {maxText-p.text.length} znaków w formularzu. Rozmiar napisu ustalimy po sprawdzeniu powierzchni.</small>
    </div>
    <div className="sh-row sh-align">
      <label className="sh-field">Krój pisma<select value={p.font} onChange={e=>patch({font:e.target.value})}>{fonts.map(f=><option key={f}>{f}</option>)}</select></label>
      <div className="sh-field">Wyrównanie<div className="sh-toggle">
        {[AlignLeft,AlignCenter,AlignRight].map((Icon,i)=><button key={i} type="button" aria-pressed={p.align===aligns[i]}
          aria-label={['Wyrównaj do lewej','Wyśrodkuj','Wyrównaj do prawej'][i]} onClick={()=>patch({align:aligns[i]})}><Icon size={18}/></button>)}
      </div></div>
    </div>
    <div className="sh-stack-xs">
      {qty<=maxRows?<label className="sh-check">
        <input type="checkbox" checked={!!names} onChange={e=>patch({names:e.target.checked?Array.from({length:qty},()=>''):undefined})}/>
        Dodaj osobny napis dla każdej sztuki
      </label>:<small>Osobne napisy można dopisać do {maxRows} sztuk jednocześnie.</small>}
      {names&&<div className="sh-names">
        {names.map((s,i)=><label className="sh-row" key={i}><span>{i+1}.</span>
          <input required placeholder="Miejsce lub nazwisko" maxLength={maxName} value={s} onFocus={()=>focus(i)}
            onChange={e=>patch({names:names.map((v,j)=>i===j?e.target.value:v)})}/>
        </label>)}
      </div>}
      <label className="sh-file sh-link"><FileSpreadsheet size={16}/> Importuj napisy z CSV lub XLSX
        <input type="file" accept=".csv,.xlsx,text/csv" onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)void load(f)}}/>
      </label>
      <small>Jeden wiersz na sztukę, bez nagłówków. Import zastąpi napisy i ustawi liczbę sztuk.</small>
      {err&&<Notice role="alert">{err}</Notice>}
    </div>
    <details><summary>Dodatki i wykończenie</summary>
      <div className="sh-stack-xs">{Object.entries({'Emblemat':['Dyscyplina','Logo klubu','Miejsce na podium'],'Tabliczka':['Złota','Srebrna','Brązowa'],'Wstążka':['Biało-czerwona','Granatowa','Czarna','Złota']}).map(([name,values])=><label key={name} className="sh-field">{name}<select value={p.extras?.[name]||''} onChange={e=>patch({extras:{...p.extras,[name]:e.target.value}})}><option value="">Bez preferencji</option>{values.map(v=><option key={v}>{v}</option>)}</select></label>)}</div>
      <small>Zgodność dodatków i cenę potwierdzi pracownia.</small></details>
    <Logo value={p.logo} onChange={logo=>patch({logo})}/>
    <div className="sh-stack-xs">
      <div className="sh-plate" style={{background:p.extras?.Tabliczka==='Srebrna'?'linear-gradient(130deg,#bbb,#eee,#aaa)':p.extras?.Tabliczka==='Brązowa'?'linear-gradient(130deg,#c88355,#ffce9e,#b87b47)':undefined}}>
        {p.logo&&<img src={p.logo} alt="Logo"/>}
        <p style={{textAlign:p.align,fontFamily:p.font===fonts[1]?'inherit':'Georgia, serif',fontStyle:p.font===fonts[2]?'italic':'normal'}}>{[p.text,names?.[nameIndex]].filter(Boolean).join('\n')||'Twoja dedykacja'}</p>
      </div>
      <small>Wizualizacja poglądowa{names?' · sztuka '+(nameIndex+1)+' z '+qty:''}. Ostateczną technikę i koszt potwierdza pracownia.</small>
    </div>
  </section>
}

function Options({product,variant,select,qty}:{product:Product;variant:Variant;qty:number;select:(v:Variant)=>void}){
  const variants=product.variants
  if(variants.length===1)return null
  if(product.subcategory==='Wstążki')return <section className="sh-stack-xs">
    <div className="sh-between"><strong>Wybierz wstążkę</strong><small>{variant.sku} · {variant.label}</small></div>
    <div className="ribbonGrid">{variants.map(v=><button type="button" aria-label={v.sku} title={v.sku} aria-pressed={variant.sku===v.sku} key={v.sku} onClick={()=>select(v)}>
      <Photo src={v.image} alt=""/><span>{v.specs['Wzór']}</span>
    </button>)}</div>
  </section>
  return <div className="sh-stack-xs">
    <div className="sh-between"><strong>Wybierz wariant</strong><small>{variants.length} {variants.length<5?'opcje':'opcji'}</small></div>
    {variants.length>10?<select aria-label="Wybierz wariant" value={variant.sku} onChange={e=>{const v=variants.find(o=>o.sku===e.target.value);if(v)select(v)}}>
      {variants.map(v=><option key={v.sku} value={v.sku}>{v.label}{v.label!==(v.symbol||v.sku)?' · '+(v.symbol||v.sku):''} · {money(unitPrice(v,qty))}</option>)}
    </select>:<div className="sh-options">
      {variants.map(v=><button type="button" key={v.sku} aria-pressed={v.sku===variant.sku} onClick={()=>select(v)}>
        {v.label||v.sku}<small>{money(unitPrice(v,qty))}</small>
      </button>)}
    </div>}
  </div>
}

function VariantList({product,variant,select,ask,counts,set}:{counts:Record<string,number>;set:(c:Record<string,number>)=>void;product:Product;variant:Variant;select:(v:Variant)=>void;ask:(v:Variant)=>void}){
 const cart=useCart()
 const rows=product.variants.filter(v=>counts[v.sku]>0).map(v=>({id:product.id,sku:v.sku,qty:counts[v.sku],price:unitPrice(v,counts[v.sku])}))
 const chosen=Object.keys(counts).length>0
 const selected=chosen?rows:variant.stock==='Brak'?[]:[{id:product.id,sku:variant.sku,qty:1,price:variant.price}]
 const amount=total(selected)
 const invalid=selected.some(l=>!validQty(product.variants.find(v=>v.sku===l.sku)!,l.qty))
 function add(){
  if(!selected.length||invalid)return
  cart.add(selected)
  if(cart.lines.length+selected.length<=100)set({})
 }
 const actions=<><div><strong>{selected.length?money(amount):'Wpisz ilość'}</strong><small>{rows.length?'Wybrane pozycje · '+rows.length:selected.length?'1 × '+variant.sku:variant.stock==='Brak'?'Brak w magazynie':'Brak wybranych pozycji'}</small></div>
 <button type="button" className="sh-btn" disabled={!cart.ready||invalid||!selected.length} onClick={add}><ShoppingBag size={18}/>{rows.length>1?'Dodaj wybrane':'Dodaj do koszyka'}</button></>
 return <div className="bulkBox">
  <p>Wpisz ilości przy kilku pozycjach lub wybierz jeden wariant, klikając zdjęcie.</p>
  <div className="bulkHead"><span>Wariant i dostępność</span><span>Brutto / netto</span><span>Ilość</span></div>
  {product.variants.map(v=><div key={v.sku} className={'bulkRow '+(v.sku===variant.sku?'isActive':'')}>
   <button type="button" onClick={()=>select(v)} aria-pressed={variant.sku===v.sku}>
    <Photo src={v.image} alt=""/><span><b>{v.sku}</b>{v.label!==v.sku&&<span>{v.label}</span>}
    {v.title&&v.title!==product.name&&!v.label.includes('przykrywką')&&!v.title.match(/^(Puchar|Medal) (metalowy |plastikowy )?(złoty|srebrny|brązowy)( \d+ mm)?$/i)&&<small>{v.title}</small>}
    <small className={inStock(v)?'green':''}>{v.availability}</small></span>
   </button>
   <div><b>{money(v.price)}</b>{v.net!=null&&<small>{money(v.net)}</small>}{v.pack&&<small>opak. {v.specs.Opakowanie}</small>}</div>
   {v.stock==='Brak'?<button className="bulkAsk" type="button" onClick={()=>ask(v)}>Zapytaj</button>:
   <input type="number" min={0} step={v.qtyStep||1} max={9999} inputMode="numeric" placeholder={v.sku===variant.sku&&!chosen&&v.stock!=='Brak'?'1':'0'} aria-label={'Ilość '+v.sku} value={counts[v.sku]||''} onFocus={()=>select(v)} onChange={e=>set({...counts,[v.sku]:Math.max(0,Number(e.target.value))})}/>}
  </div>)}
  <div className="bulkTotal">{actions}</div>
  <div className="sh-stick">{actions}</div>
  {invalid&&<Notice>Wpisz pełną liczbę jednostek od 1 do 9999.</Notice>}
  {chosen&&<button type="button" className="sh-link" onClick={()=>set({})}>Wyczyść ilości</button>}
 </div>
}

function ProductForm({product,sku,editing,rate}:{product:Product;rate?:number;sku?:string;editing?:number}){
  const cart=useCart()
  const router=useRouter()
  const multi=editing===undefined&&product.variants.length>1
  const [bulk,showBulk]=useState(multi)
  const [counts,setCounts]=useState<Record<string,number>>({})
  const canCustomize=!['Wstążki','Akcesoria'].includes(product.category)

  function ask(v:Variant){
    cart.setQuote({id:product.id,sku:v.sku,qty:1,price:v.price})
    router.push('/wycena?sku='+encodeURIComponent(v.sku))
  }
  const original=editing===undefined?undefined:cart.lines[editing]
  const [variant,setVariant]=useState(product.variants.find(v=>v.sku===sku)??product.variants[0])
  const [qty,setQty]=useState(original?.qty??variant.minQty??1), [note,setNote]=useState(original?.note??'')
  const [expanded,toggle]=useState(!!original?.personal)
  const [savedProject,saved]=useState('')
  const [personal,setPersonal]=useState<Personal>(original?.personal??initial)
  useEffect(()=>{if(!original&&new URLSearchParams(location.search).has('projekt')){try{const draft=JSON.parse(sessionStorage.getItem('pmDesign')||'null');if(draft?.id===product.id)setPersonal({...initial,text:draft.text,font:draft.font})}catch{}showBulk(false);toggle(true)}},[product.id,original])
  const [error,setError]=useState('')
  const errorRef=useRef<HTMLDivElement>(null)
  useEffect(()=>{if(error)errorRef.current?.scrollIntoView({block:'center'})},[error])
  const form=useRef<HTMLFormElement>(null)
  const patch=(v:Partial<Personal>)=>setPersonal(old=>({...old,...v}))
  function resize(value:number,names?:string[]){
    if(!validQty(variant,value))return setError('Sprawdź minimalną liczbę sztuk i wielkość opakowania.')
    if(expanded&&personal.names&&value>maxRows){setError('Przy osobnych napisach można dodać do '+maxRows+' sztuk jednocześnie.');return}
    const nextNames=names??(value<=maxRows&&personal.names?Array.from({length:value},(_,i)=>personal.names?.[i]??''):undefined)
    setQty(value);patch({names:nextNames});setError('')
  }
  function select(v:Variant){
    const minimum=v.minQty??1
    const next=validQty(v,qty)&&qty!==(variant.minQty??1)?qty:minimum
    if(next!==qty){
      setQty(next)
      if(personal.names)patch({names:Array.from({length:next},(_,i)=>personal.names?.[i]??'')})
    }
    setVariant(v)
    setError('')
    // Keep an edit anchored to the original cart row until it is saved.
    if(editing===undefined)window.history.replaceState(null,'',productLink({id:product.id,sku:v.sku}))
  }
  function submit(e:FormEvent,quote=false){
    e.preventDefault()
    if(!quote&&(bulk||variant.stock==='Brak'))return
    if(!form.current?.reportValidity())return
    if(expanded){
      if(personal.method==='Własne logo'&&!personal.logo&&!Object.values(personal.extras||{}).some(Boolean)&&!note.trim())return setError('Dodaj logo lub opisz je w uwagach.')
      if(personal.names?.some(s=>!s.trim()))return setError('Uzupełnij wszystkie osobne napisy.')
      if(!personal.names?.length&&!personal.text.trim()&&!personal.logo&&!Object.values(personal.extras||{}).some(Boolean)&&!note.trim())return setError('Wpisz treść, dodaj logo lub opisz pomysł w uwagach.')
    }
    const line:Line={id:product.id,sku:variant.sku,qty,price:unitPrice(variant,qty),personal:expanded?personal:undefined,note:note.trim()||undefined}
    setError('')
    if(quote){
      cart.setQuote(line)
      router.push('/wycena?sku='+encodeURIComponent(line.sku))
    }else if(editing!==undefined){
      if(original?.id!==product.id||original?.sku!==sku)return setError('Zawartość koszyka uległa zmianie. Otwórz ponownie koszyk.')
      cart.replace(cart.lines.map((l,i)=>i===editing?line:l))
      router.push('/koszyk')
    }else cart.add([line])
  }
  const action=editing===undefined?'Dodaj do koszyka':'Zapisz zmiany'
  const unit=unitPrice(variant,qty)
  const price=unit===null?null:unit*qty
  const subtotal=price==null||expanded&&rate==null?null:price+(expanded?(rate??0)*qty:0)
  const specs=Object.entries(variant.specs)
  return <>
    <div className="sh-product">
      <div className="visualPanel"><Gallery key={variant.sku} product={product} variant={variant}/>
      {["Medale","Puchary"].includes(product.category)&&<ModelButton medal={product.category==="Medale"}/>}<div className="sh-between"><small>{variant.sku}{variant.sku!==variant.label&&' · '+variant.label}</small><Compare sku={variant.sku} full/></div></div>
      <form className="sh-stack sh-detail" noValidate={bulk} ref={form} onSubmit={submit}>
        <div className="sh-stack-xs">
          <div className="sh-kicker">{product.category} {product.subcategory&&product.subcategory!==product.category?' / '+product.subcategory:''}</div>
          <h1>{product.variants.length>1&&variant.title?variant.title:product.name}</h1>
          <small>Symbol {variant.sku} {variant.ean&&' · EAN '+variant.ean} · Tryumf</small>

        </div>
        {(product.serviceId||variant.caseId)&&<div className="matchLinks">
          {product.serviceId&&<Link href={'/produkt/'+product.serviceId}><PenLine size={16}/>Warianty z usługą<ChevronRight size={16}/></Link>}
          {variant.caseId&&<Link href={productLink({id:variant.caseId,sku:variant.specs['Pasuje do etui']})}>Pasujące etui {variant.specs['Pasuje do etui']}<ChevronRight size={16}/></Link>}
        </div>}
        {multi&&canCustomize&&<div className="orderMode"><button type="button" aria-pressed={bulk} onClick={()=>showBulk(true)}>Warianty ({product.variants.length})</button><button type="button" aria-pressed={!bulk} onClick={()=>{if(bulk&&counts[variant.sku])resize(counts[variant.sku]);showBulk(false);toggle(true)}}><PenLine size={16}/> Personalizacja</button></div>}
        <small>Ceny orientacyjne · stan z {product.updated?new Date(variant.stockAt||product.updated).toLocaleDateString('pl-PL',{timeZone:'Europe/Warsaw'}):'ostatniej aktualizacji'} do potwierdzenia</small>
        {bulk?<VariantList product={product} variant={variant} select={select} ask={ask} counts={counts} set={setCounts}/>:<>
        <div className="sh-cost sh-stack-xs">
          {variant.price!==null?<div className="sh-price">{money(unit)} <small>{variant.pack?'brutto / opak. '+variant.specs.Opakowanie:'brutto / szt.'}</small></div>:
            <button type="button" className="sh-price sh-link" onClick={e=>submit(e,true)}>Zapytaj o cenę <ArrowRight size={20}/></button>}
          {variant.net!=null&&variant.price!=null&&<small>{money(variant.net)} netto / {variant.pack?'opak.':'szt.'}{variant.vat?' · VAT '+variant.vat+'%':''}</small>}
          {variant.pack&&variant.pieceGross!=null&&<small>W przeliczeniu na sztukę ok. {money(variant.pieceGross)} brutto</small>}
          <span className="sh-row"><Clock3 size={15}/>{availability(variant)}</span>
          {variant.availability==='Cena telefoniczna'&&<a href="tel:+48667281723" className="stsSource">Zadzwoń po cenę · 667 281 723</a>}
        </div>
        {variant.tiers&&<div className="stsTiers">{variant.tiers.map(([from],i,all)=><button type="button" key={from} aria-pressed={qty>=from&&qty<(all[i+1]?.[0]??Infinity)} onClick={()=>resize(from)}><span>{from}{all[i+1]?'–'+(all[i+1][0]-1):'+'} szt.</span><strong>{money(unitPrice(variant,from))}</strong></button>)}</div>}
        <Options product={product} variant={variant} select={select} qty={qty}/>
        {variant.minQty&&<small className="stsMin">{variant.qtyStep?'Opakowanie zawiera '+variant.qtyStep+' arkuszy.':'Minimalne zamówienie tego wariantu wynosi '+variant.minQty+' szt.'}</small>}
        {product.description&&(variant.minQty||variant.tiers)&&<small>{product.description}</small>}
        {(canCustomize||original?.personal)&&<div className="sh-conf">
          <button type="button" className="sh-between sh-personalize" aria-expanded={expanded} onClick={()=>{toggle(!expanded);setError('')}}>
            <span className="sh-row"><PenLine size={19}/>Personalizacja</span>
            <span className={'sh-switch '+(expanded?'sh-on':'')}><span/></span>
          </button>
          {expanded&&<><TextOptions personal={personal} patch={patch} qty={qty} resize={resize}/>
          <button type="button" className="sh-link" onClick={async()=>{
           try{
            const line={id:product.id,sku:variant.sku,qty,price:unit,note,personal:{...personal,logo:undefined}}
            await shopApi({action:'design',line})
            saved('Projekt tekstowy zapisany na koncie. Pliki dodasz osobno.')
           }catch(e){saved((e as Error).message)}
          }}>Zapisz projekt na koncie</button>{savedProject&&<small role="status">{savedProject} <Link href="/konto">Moje konto →</Link></small>}</>}
        </div>}
        <details open={!!original?.note} className="sh-addnote">
          <summary>Uwagi dla pracowni</summary>
          <textarea aria-label="Uwagi dla pracowni" rows={3} maxLength={maxNote} value={note} onChange={e=>setNote(e.target.value)} placeholder="Opisz wydarzenie, dodatki lub termin."/>
        </details>
        {(qty>1||expanded)&&<div className="sh-stack-xs">
          <div className="sh-between"><span>Produkty ({qty} {variant.pack?'opak.':'szt.'})</span><strong>{price==null?'Do wyceny':money(price)}</strong></div>
          {expanded&&<div className="sh-between"><span>Personalizacja {rate!=null&&'· '+money(rate)+' / szt.'}</span><strong>{rate==null?'Do wyceny':money(rate*qty)}</strong></div>}
          {expanded&&subtotal!=null&&<div className="sh-between"><span>Razem bez dostawy</span><strong>{money(subtotal)}</strong></div>}
        </div>}
        {error&&<div ref={errorRef}><Notice role="alert">{error}</Notice></div>}
        <div className="sh-buy">
          <Qty qty={qty} setQty={resize} min={variant.minQty} step={variant.qtyStep}/>
          <button type="submit" className="sh-btn" disabled={!cart.ready||variant.stock==='Brak'}>{editing===undefined?<ShoppingBag size={18}/>:<Check size={18}/>}{action}</button>
        </div>

        <div className="sh-stick">
          <strong>{subtotal===null?'Do wyceny':money(subtotal)}</strong>
          <button type="submit" className="sh-btn" disabled={!cart.ready||variant.stock==='Brak'}>{action}</button>
        </div>
        </>}
        <button type="button" className="sh-btn sh-alt" onClick={e=>bulk?ask(variant):submit(e,true)}>Zapytaj o produkt · {variant.sku}</button>
        <small>Wersja testowa. Koszyk pozwala przygotować zestawienie bez zobowiązania do zakupu. Używaj wyłącznie danych testowych.</small>
      </form>
    </div>
    <div className="sh-info">
      <div>
        <h2>O produkcie</h2>
        <p>{product.description||[product.name,variant.label,variant.symbol||variant.sku].filter((s,i,all)=>s&&all.indexOf(s)===i).join(' · ')}</p>
        {product.category==='Medale'&&<div className="sh-links"><Link href="/katalog?kategoria=Wst%C4%85%C5%BCki">Wstążki do medali</Link><Link href="/katalog?kategoria=Medale&rodzaj=Etui+na+medale">Etui na medale</Link></div>}
        <p>W zapytaniu podaj liczbę sztuk i termin wydarzenia. Pracownia potwierdzi dostępność wariantu oraz dobierze technikę zdobienia.</p>
        <div className="sh-links">
          <Link href="/personalizacja">Personalizacja</Link><Link href="/dostawa-i-platnosci">Dostawa i płatności</Link><Link href="/zwroty">Zwroty</Link>
        </div>
      </div>
      <div><h2>Specyfikacja</h2>
        <dl>{[['Symbol',variant.symbol||variant.sku],...specs].map(([k,v],i)=><div key={i}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      </div>
    </div>
  </>
}

export function ProductView({product,sku,rate}:{product:Product;rate?:number;sku?:string}){
  const cart=useCart()
  const [index,set]=useState<number>()
  useEffect(()=>{
    const row=new URLSearchParams(location.search).get('edit')
    set(row!==null&&/^\d+$/.test(row)?Number(row):undefined)
  },[product.id,sku])
  const edit=index!==undefined&&cart.ready&&cart.lines[index]?.id===product.id&&cart.lines[index].sku===sku?index:undefined
  return <div className="sh wrap sh-view">
    <Crumbs>
      <Link href="/katalog">Katalog</Link><ChevronRight size={13}/>
      <Link href={'/katalog?kategoria='+encodeURIComponent(product.category)}>{product.category}</Link><ChevronRight size={13}/><span>{product.name}</span>
    </Crumbs>
    {index!==undefined&&cart.ready&&edit===undefined&&<Notice role="alert">Pozycja do edycji nie jest już w koszyku. Możesz dodać produkt ponownie.</Notice>}
    <ProductForm rate={rate} key={product.id+'_'+sku+'_'+edit} product={product} sku={sku} editing={edit}/>
  </div>
}

