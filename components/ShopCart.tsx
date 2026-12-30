'use client'

import Link from 'next/link'
import {useEffect,useRef,useState,type FormEvent,type ReactNode} from 'react'
import {ArrowLeft,ArrowRight,Check,CheckCircle2,Copy,FileText,Heart,PenLine,Printer,RotateCcw,ShoppingBag,Trash2} from 'lucide-react'
import type {Line,Personal} from '../types'
import type {Draft,DraftItem,Proof} from '../lib/store'
import {availability,salePrice,diplomaCasePrice,inscriptionPrice,inscriptionLabel,inscriptionFee,needsQuote,changedLines,clientTypes,indexProducts,maxNote,money,total,validQty} from '../lib/shopCommon'
import {caseColors} from '../lib/diplomas'
import {packSize} from '../lib/variantChoices'
import {Crumbs,Dialog,Logo,Notice,Qty,productLink,shopApi,useCart,useProducts} from './ShopBase'
import {Photo} from './Photo'
import {RibbonSuggestion} from './RibbonSuggestion'
import styles from './Checkout.module.css'
import {read,save,useFavorites} from './Favorite'

type Index=ReturnType<typeof indexProducts>
type DraftResponse = {writable:boolean; drafts:Omit<Draft,'owner'>[]}
type Page='koszyk'|'konto'|'zamowienie'|'wycena'
const titles={koszyk:'Twój koszyk',konto:'Moje konto',zamowienie:'Podsumowanie zamówienia',wycena:'Zapytanie o wycenę'}

function useAccount(){
  const [data,set]=useState<DraftResponse>()
  const [error,warn]=useState('')
  const [refresh,go]=useState(0)
  useEffect(()=>{
    let active=true
    shopApi<DraftResponse>().then(result=>{if(active)set(result)}).catch(e=>{if(active)warn(e.message)})
    return ()=>{active=false}
  },[refresh])
  return {data,error,reload:()=>{set(undefined);warn('');go(v=>v+1)}}
}

function Empty({children,close}:{children:ReactNode;close?:()=>void}){
  return <div className="sh-empty sh-stack"><ShoppingBag size={36} strokeWidth={1.5}/><h2>{children}</h2>
    <Link href="/katalog" onClick={close} className="sh-btn">Przejdź do katalogu <ArrowRight size={17}/></Link>
  </div>
}

function LoadError({error,reload}:{error:string;reload:()=>void}){
  return <Notice role="alert">{error} <button type="button" className="sh-link" onClick={reload}>Spróbuj ponownie</button></Notice>
}

function Heading({title,step}:{title:string;step?:number}){
  useEffect(()=>{
    if(!location.hash)focusTitle()
  },[title])
  return <>
    <Crumbs><span>{title}</span></Crumbs>
    <div className={styles.heading}>
      <h1 tabIndex={-1} id="order-title">{title}</h1>
      {step&&<ol className={styles.steps} aria-label="Etapy zamówienia">
        {['Koszyk','Dane','Podsumowanie'].map((name,i)=><li key={name}
          aria-current={i+1===step?'step':undefined} className={i+1<step?styles.done:undefined}>
          <span aria-hidden>{i+1<step?<Check size={18}/>:i+1}</span>{name}
        </li>)}
      </ol>}
    </div>
  </>
}

function ProjectDetails({line}:{line:Pick<Line,'caseSku'|'artwork'|'qty'>}){
  const color=caseColors.find(c=>line.caseSku?.endsWith('/'+c.value))
  return <>
    {line.caseSku&&<p><strong>Etui · {color?.label}</strong> {line.caseSku} · w tym {money(line.qty*diplomaCasePrice)}</p>}
    {line.artwork&&<p><strong>Własny projekt</strong> · {line.artwork.name}</p>}
  </>
}

function TextPreview({p}:{p:Personal|NonNullable<DraftItem['personal']>}){
  return <div className={styles.preview}>
    <strong>{p.method}</strong>
    {p.text&&<p>{p.text}</p>}
    {p.names?.length===1&&<p>{p.names[0]}</p>}
    <details className="sh-print-open">
      <summary>{p.names&&p.names.length>1?'Zobacz osobne napisy ('+p.names.length+')':'Szczegóły napisu'}{p.logo?' i logo':''}</summary>
      {p.names&&p.names.length>1&&<ol>{p.names.map((n,i)=><li key={i}>{n}</li>)}</ol>}
      <p>{p.font} · {p.align==='left'?'do lewej':p.align==='right'?'do prawej':'wyśrodkowany'}</p>
      {typeof p.logo==='string'?<img className="sh-logo" src={p.logo} alt="Twoje logo"/>:p.logo&&<p>Do podglądu użyto logo. Plik pozostał na urządzeniu.</p>}
    </details>
  </div>
}

type CartRowsProps={lines:Line[];idx:Index;remove?:(index:number)=>void;compact?:boolean}
function CartRows({lines,idx,remove,compact=false}:CartRowsProps){
  const cart=useCart()
  const favorites=useFavorites()
  function later(id:string){
    save('pmFavoritesT',[id,...read('pmFavoritesT').filter(s=>s!==id)])
  }
  return <div className={styles.rows}>
    {lines.map((l,i)=>{
      const item=idx.get(l.sku)
      const variant=item?.product.id===l.id?item.variant:undefined
      const title=variant&&item?variant.title||item.product.name:'Produkt wycofany'
      const symbol=variant?.symbol||l.sku
      const label=variant?.label!==symbol&&variant?.label!==l.sku?variant?.label:undefined
      const description=[label,symbol].filter(Boolean).join(' · ')
      const unit=variant?.pack?'opak.':'szt.'
      const currentPrice=variant&&item?salePrice(item.product,variant,l.qty,l.personal,l.caseSku):l.price
      const fee=variant&&item&&currentPrice===l.price?inscriptionFee(item.product,variant,l.personal)*l.qty:0
      const unavailable=variant?.stock==='Brak'
      const invalid=variant&&!validQty(variant,l.qty)
      const names=l.personal?.names
      return <article className={'sh-cartline '+styles.line} key={i+'-'+l.sku} aria-label={title+' '+description}>
        <div className={styles.tile}>
          {variant?<Photo src={variant.image||item?.product.cover} alt=""/>:<ShoppingBag/>}
        </div>
        <div className={styles.product}>
          {variant?<Link href={productLink(l)} onClick={cart.close}>{title}</Link>:<strong>{title}</strong>}
          <div className={styles.variant}>{label&&<strong>{label}</strong>}<span>Symbol {symbol}</span></div>
          {variant?.pack&&variant.specs.Opakowanie&&<p>Opakowanie · {variant.specs.Opakowanie}</p>}
          {unavailable?<strong className={styles.error}>Brak w magazynie</strong>:variant&&remove&&!compact&&<p>{availability(variant)}</p>}
        </div>
        <div className={styles.pricing}>
          {remove&&variant&&!names&&!unavailable?
            <Qty qty={l.qty} min={variant.minQty} step={variant.qtyStep} pack={variant.pack} label={description}
              setQty={qty=>cart.replace(lines.map((row,k)=>i===k?{...row,qty,price:salePrice(item!.product,variant,qty,row.personal,row.caseSku)}:row))}/>:
            <strong>{l.qty} {unit}</strong>}
          <div className={styles.cost}>
            <strong>{l.price===null?'Do wyceny':money(l.price*l.qty)}</strong>
            {l.price!==null&&(variant?.pack||l.qty>1)&&<span>{money(l.price)} / {unit}</span>}
          </div>
        </div>
        {(l.personal||l.artwork||l.caseSku||l.note||invalid||currentPrice!==l.price)&&<div className={styles.detail}>
          <ProjectDetails line={l}/>
          {fee>0&&<p>{l.price===null?'Napisy':'W tym napisy'} · {money(fee)}</p>}
          {l.personal&&<TextPreview p={l.personal}/>}
          {l.note&&<p className={styles.note}><strong>Uwagi</strong> {l.note}</p>}
          {remove&&names&&<p>Liczbę {variant?.pack?'opakowań':'sztuk'} zmienisz razem z napisami w opcji „Edytuj”.</p>}
          {invalid&&<Notice role="alert">Zmień liczbę {unit} Minimum {variant.minQty??1}{variant.qtyStep?', wielokrotność '+variant.qtyStep:''}.</Notice>}
          {currentPrice!==l.price&&<Notice>Cena za {unit} zmieniła się z „{money(l.price)}” na „{money(currentPrice)}”.</Notice>}
        </div>}
        {remove&&<div className={styles.actions+' sh-no-print'}>
          {variant&&<>
            <Link href={productLink(l,i)} onClick={cart.close} aria-label={'Edytuj '+description}><PenLine size={17}/>Edytuj</Link>
            {!compact&&<>
              <button type="button" onClick={()=>cart.replace([...lines.slice(0,i+1),{...l},...lines.slice(i+1)])} aria-label={'Powiel '+description}><Copy size={17}/>Powiel</button>
              {favorites.includes(l.id)?<Link href="/ulubione"><Heart size={17} fill="currentColor"/>W ulubionych</Link>:<button type="button" onClick={()=>later(l.id)} aria-label={'Dodaj do ulubionych '+description}><Heart size={17}/>Do ulubionych</button>}
            </>}
          </>}
          <button type="button" className={styles.remove} onClick={()=>remove(i)} aria-label={'Usuń '+description}><Trash2 size={17}/>Usuń</button>
        </div>}
      </article>
    })}
  </div>
}

function Totals({lines,idx,compact=false}:{lines:Line[];idx:Index;compact?:boolean}){
  const amount=total(lines)
  const personalized=lines.some(l=>{
    const item=idx.get(l.sku)
    return item&&needsQuote(item.product,l.personal)
  })
  const inscriptions=lines.reduce((sum,l)=>{
    const item=idx.get(l.sku)
    if(!item||item.product.id!==l.id||salePrice(item.product,item.variant,l.qty,l.personal,l.caseSku)!==l.price)return sum
    return sum+inscriptionFee(item.product,item.variant,l.personal)*l.qty
  },0)
  const cases=lines.reduce((n,l)=>n+(l.id==='dyplom-drewniany'&&l.caseSku?l.qty:0),0)
  const extras=inscriptions+cases*diplomaCasePrice
  const packs=lines.reduce((n,l)=>n+(idx.get(l.sku)?.variant.pack?l.qty:0),0)
  const pieces=lines.reduce((n,l)=>n+l.qty,0)-packs
  const units=lines.reduce((n,l)=>{
    const v=idx.get(l.sku)?.variant
    return n+(v?.pack?packSize(v)*l.qty:0)
  },pieces)
  const count=units+' szt.'+(packs?' · w tym '+packs+' opak.':'')
  return <div className={styles.totals}>
    {extras>0&&<>
      {!compact&&amount!==null&&<div><span>Nagrody i dodatki</span><span>{money(amount-extras)}</span></div>}
      {inscriptions>0&&<div><span>Napisy · {inscriptions/inscriptionPrice} × {inscriptionLabel}</span><span>{money(inscriptions)}</span></div>}
      {cases>0&&<div><span>Etui · {cases} × {diplomaCasePrice/100} zł</span><span>{money(cases*diplomaCasePrice)}</span></div>}
    </>}
    <div className={styles.sum} aria-live="polite" aria-atomic="true">
      <span>{extras?'Razem brutto':'Produkty brutto'} <span>({count})</span></span>
      <strong>{amount===null?'Do wyceny':money(amount)}</strong>
    </div>
    {compact?<p>{personalized?'Inne zdobienia i dostawa do wyceny.':'Koszt dostawy ustalimy osobno.'}</p>:<>
      {personalized&&<div><span>{inscriptions?'Inne zdobienia':'Personalizacja'}</span><span>Do wyceny</span></div>}
      <div><span>Dostawa</span><span>Do ustalenia</span></div>
      <p>Dodatkowe projekty graficzne i przygotowanie produkcji wyceniamy osobno. Termin i pełny koszt wymagają potwierdzenia.</p>
    </>}
  </div>
}

function CartView({close}:{close?:()=>void}){
  const {lines,error,replace,ready}=useCart()
  const products=useProducts(lines.map(l=>l.sku))
  const [change,setChange]=useState<{before:Line[];after:Line[];message:string;undo:string}>()
  function addRibbons(after:Line[],message:string){
    if(replace(after))setChange({before:lines,after,message,undo:'Cofnij dodanie'})
  }
  function remove(i:number){
    const after=lines.filter((_,k)=>k!==i)
    setChange({before:lines,after,message:'Usunięto '+lines[i].sku+'.',undo:'Cofnij usunięcie'})
    replace(after)
  }
  const undo=change?.after===lines&&<div className={styles.undo+' sh-no-print'} role="status">
    {change.message}
    <button type="button" className="sh-link" autoFocus onClick={()=>{replace(change.before);setChange(undefined)}}>
      <RotateCcw size={17}/>{change.undo}
    </button>
  </div>
  if(!ready||products.loading)return <Notice>Sprawdzamy pozycje w katalogu…</Notice>
  if(products.error)return <LoadError {...products} error={products.error}/>
  if(!lines.length)return <>{undo}<Empty close={close}>Koszyk jest pusty</Empty></>
  const idx=products.index
  const changed=changedLines(lines,idx)
  const missing=changed.some(l=>idx.get(l.sku)?.product.id!==l.id)
  const invalid=changed.some(l=>{const v=idx.get(l.sku)?.variant;return v&&!validQty(v,l.qty)})
  const unavailable=lines.some(l=>idx.get(l.sku)?.variant.stock==='Brak')
  return <div className={close?styles.drawer:styles.layout}>
    <div>
      {undo}
      {error&&<Notice role="alert">{error}</Notice>}
      <RibbonSuggestion addRibbons={addRibbons} lines={lines} idx={idx} compact={!!close}/>
      <CartRows lines={lines} idx={idx} remove={remove} compact={!!close}/>
    </div>
    <aside className={'sh-order '+styles.order}>
      {!close&&<h2>Podsumowanie</h2>}
      <Totals lines={lines} idx={idx} compact={!!close}/>
      {missing?<Notice role="alert">Usuń wycofane produkty przed kontynuowaniem.</Notice>:
        invalid?<Notice role="alert">Popraw liczbę sztuk przy oznaczonych produktach.</Notice>:
        changed.length>0?<button type="button" className="sh-btn" onClick={()=>replace(lines.map(l=>({...l,price:salePrice(idx.get(l.sku)!.product,idx.get(l.sku)!.variant,l.qty,l.personal,l.caseSku)})))}>Akceptuję aktualne ceny</button>:
        !close&&unavailable?<Notice role="alert">Usuń produkty oznaczone „Brak w magazynie”, aby przejść do zamówienia. Możesz też zapytać o ich wycenę.</Notice>:
        <Link className="sh-btn" href={close?'/koszyk':'/zamowienie'} onClick={close}>{close?'Przejdź do koszyka':'Przejdź do zamówienia'}<ArrowRight size={20}/></Link>}
      {!close&&changed.length===0&&<Link href="/wycena?koszyk=1" className={'sh-btn'+(unavailable?'':' sh-alt')}>Zapytaj o wycenę</Link>}
      {close?<button className="sh-link" type="button" onClick={close}>Kontynuuj zakupy</button>:<>
        <p className={styles.hint}>Tryb testowy. Bez płatności i realizacji zamówienia.</p>
        <div className="sh-links"><Link href="/katalog"><ArrowLeft size={17}/>Wróć do katalogu</Link><button type="button" onClick={()=>window.print()}><Printer size={17}/>Drukuj / PDF</button></div>
      </>}
    </aside>
  </div>
}

export function MiniCart({close}:{close:()=>void}){
  const cart=useCart()
  return cart.opened?<Dialog close={close} title="Twój koszyk" drawer>
    <div className={styles.flow}><CartView close={close}/></div>
  </Dialog>:null
}

type FieldProps={label:string;id:string;type?:string;required?:boolean;hint?:string;pattern?:string;max?:number}
function Field({label,id,type='text',required=false,hint,pattern,max=90}:FieldProps){
  const [error,warn]=useState('')
  function validate(input:HTMLInputElement){
    const validity=input.validity
    if(validity.valueMissing||required&&!input.value.trim())warn('Uzupełnij to pole.')
    else if(!validity.valid){
      if(type==='email')warn('Wpisz adres e-mail, np. test@example.com.')
      else if(type==='number')warn('Podaj pełną liczbę od 1 do 9 999 999.')
      else warn(hint?'Sprawdź format, np. '+hint+'.':'Sprawdź wpisaną wartość.')
    }else warn('')
  }
  return <div className="sh-field">
    <label htmlFor={id}>{label}{required?' *':''}</label>
    <input id={id} name={id} type={type} required={required} placeholder={hint} maxLength={max} autoComplete="off"
      pattern={pattern??(required&&type==='text'?'.*\\S.*':undefined)}
      min={type==='number'?1:undefined} max={type==='number'?9999999:undefined}
      aria-invalid={!!error} aria-describedby={error?id+'-error':undefined}
      onInvalid={e=>validate(e.currentTarget)} onBlur={e=>validate(e.target)} onChange={e=>{if(error)validate(e.target)}}/>
    {error&&<span className={styles.error} id={id+'-error'}>{error}</span>}
  </div>
}

function Contact({quote}:{quote:boolean}){
  const [customer,change]=useState(clientTypes[0])
  const [ship,choose]=useState('Do ustalenia')
  const [invoicing,bill]=useState(false)
  const firm=customer!==clientTypes[0]
  return <>
    <fieldset className="sh-stack"><legend>Dane kontaktowe</legend>
      <label className="sh-field">Rodzaj klienta<select name="client" value={customer} onChange={e=>change(e.target.value)}>{clientTypes.map(t=><option key={t}>{t}</option>)}</select></label>
      <div className="sh-fields">
        <Field label="Imię i nazwisko" id="person" required hint="Jan Testowy"/>
        <Field label="E-mail" id="mail" required type="email" hint="test@example.com"/>
        <Field label="Telefon" id="phone" type="tel" hint="000 000 000" pattern="[+]?[0-9 ]{9,18}"/>
        {(firm||quote)&&<Field label="Nazwa organizacji" id="org" required={firm}/>}
      </div>
    </fieldset>
    {!quote&&<fieldset className="sh-stack"><legend>Dostawa i faktura</legend>
      <label className="sh-field">Sposób odbioru<select name="shipping" value={ship} onChange={e=>choose(e.target.value)}>
        <option>Do ustalenia</option><option>Odbiór w Jastrzębiu-Zdroju</option><option>Przesyłka kurierska</option>
      </select></label>
      {ship==='Przesyłka kurierska'&&<div className="sh-fields">
        <Field id="address" label="Ulica i numer" required/><Field id="zip" label="Kod pocztowy" hint="00-000" pattern="[0-9]{2}-[0-9]{3}" required/>
        <Field id="city" label="Miejscowość" required/><Field id="country" label="Kraj" hint="Polska" required/>
      </div>}
      <label className="sh-check"><input name="invoice" type="checkbox" checked={invoicing} onChange={e=>bill(e.target.checked)}/>Chcę otrzymać fakturę</label>
      {invoicing&&<div className="sh-fields">
        <Field label="Nabywca" id="buyer" required/><Field label="NIP" id="nip" hint="1234567890" pattern="[0-9]{10}" required={firm}/>
        <Field label="Adres do faktury" id="invoiceAddress" required/><Field label="Odbiorca" id="recipient"/>
      </div>}
      <small>Sposób i koszt dostawy zależą od rozmiaru oraz materiału nagród.</small>
    </fieldset>}
  </>
}

function EventFields({quote,hasItem,error}:{quote:boolean;hasItem:boolean;error:boolean}){
  const [logo,preview]=useState<string>()
  return <fieldset className="sh-stack"><legend>{quote?'Opowiedz o wydarzeniu':'Termin i uwagi (opcjonalnie)'}</legend>
    {quote&&<div className="sh-fields">
      <Field label="Rodzaj wydarzenia" id="event" required hint="np. turniej szkolny"/>
      <Field label="Dyscyplina" id="sport"/><Field label="Liczba uczestników" id="participants" type="number"/>
      <Field label="Budżet w zł" id="budget" type="number"/>
      <Field label="Rodzaj nagród" id="product" required={!hasItem} hint="np. puchary i medale"/>
      {!hasItem&&<Field label="Liczba nagród" id="amount" type="number" required/>}
      <Field label="Personalizacja" id="decoration" hint="np. grawer"/>
    </div>}
    <div className="sh-fields">
      <Field label="Data wydarzenia" id="date" type="date"/>
      <Field label="Preferowany termin odbioru" id="deadline" type="date"/>
    </div>
    {error&&<p role="alert" className={styles.error}>Termin odbioru wypada po wydarzeniu. Sprawdź daty.</p>}
    {quote&&<><Logo value={logo} onChange={preview}/><input type="hidden" name="logo" value={logo?'Podgląd na urządzeniu':''}/></>}
    <label className="sh-field">Uwagi do projektu<textarea rows={4} maxLength={maxNote} name="notes" placeholder="Wpisz tylko informacje testowe, bez danych osobowych."/></label>
  </fieldset>
}

const notesFields:Record<string,string>={client:'Klient',shipping:'Odbiór',invoice:'Faktura',event:'Wydarzenie',sport:'Dyscyplina',participants:'Uczestnicy',
  budget:'Budżet (zł)',product:'Produkty',amount:'Liczba',decoration:'Personalizacja',deadline:'Termin',logo:'Logo',notes:'Uwagi'}

const reviewFields:Record<string,string>={...notesFields,person:'Imię i nazwisko',org:'Organizacja',mail:'E-mail',phone:'Telefon',
  address:'Ulica i numer',zip:'Kod pocztowy',city:'Miejscowość',country:'Kraj',buyer:'Nabywca',nip:'NIP',invoiceAddress:'Adres do faktury',
  recipient:'Odbiorca',date:'Data wydarzenia',deadline:'Termin odbioru'}

function Review({data,back}:{data:FormData;back:()=>void}){
  return <section className={styles.review}>
    <div className="sh-between">
      <h2>Dane i odbiór</h2>
      <button type="button" className="sh-link" onClick={back}><PenLine size={17}/>Popraw dane</button>
    </div>
    <dl>{Array.from(data.entries()).map(([key,value])=>{
      if(!reviewFields[key]||!String(value).trim())return null
      const result=key==='invoice'?'Tak':key==='date'||key==='deadline'?String(value).split('-').reverse().join('.'):String(value)
      return <div key={key}><dt>{reviewFields[key]}</dt><dd>{result}</dd></div>
    })}</dl>
  </section>
}

function focusTitle(){
  requestAnimationFrame(()=>{
    document.getElementById('order-title')?.focus({preventScroll:true})
    window.scrollTo({top:0})
  })
}

function Checkout({quote,sku}:{quote:boolean;sku?:string}){
  const cart=useCart(),account=useAccount()
  const [basket,setBasket]=useState(!quote)
  const [qty,change]=useState<number>()
  const [review,setReview]=useState<FormData>()
  const [datesInvalid,warnDates]=useState(false)
  const [pending,setPending]=useState(false),[error,setError]=useState(''),[id,saved]=useState('')
  const nonce=useRef('')
  useEffect(()=>{setBasket(!quote||new URLSearchParams(location.search).get('koszyk')==='1')},[quote])
  const search=useProducts(sku?[sku]:cart.lines.map(l=>l.sku))
  const item=sku?search.index.get(sku):null
  const single=item&&sku?(cart.quote?.sku===sku?cart.quote:{id:item.product.id,sku,qty:item.variant.minQty??1,price:item.variant.price}):null
  const lines=single?[{...single,qty:qty??single.qty,price:item?salePrice(item.product,item.variant,qty??single.qty,single.personal,single.caseSku):single.price}]:basket?cart.lines:[]
  const changed=changedLines(lines,search.index).length>0
  const unavailable=!quote&&lines.some(l=>search.index.get(l.sku)?.variant.stock==='Brak')
  const final=quote||!!review
  function back(){
    setReview(undefined);setError('')
  }
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    if(pending||changed||unavailable)return
    const data=new FormData(e.currentTarget)
    const eventDate=String(data.get('date')||'')
    const due=String(data.get('deadline')||'')
    if(eventDate&&due&&eventDate<due){
      warnDates(true)
      document.getElementById('deadline')?.focus()
      return
    }
    warnDates(false)
    if(!final){setReview(data);return}
    if(!account.data?.writable)return
    const notes=Object.entries(notesFields).map(([field,label])=>{
      const value=String(data.get(field)||'').trim()
      return value?label+' — '+(field==='invoice'?'Tak':value):''
    }).filter(Boolean).join('\n')
    const items=lines.map(l=>({...l,personal:l.personal?{...l.personal,logo:!!l.personal.logo}:undefined}))
    setPending(true);setError('')
    try{
      nonce.current ||= crypto.randomUUID()
      const result=await shopApi<{id:string}>({action:'save',request:nonce.current,test:true,kind:quote?'quote':'order',items,notes,eventDate})
      saved(result.id)
      if(!quote)cart.replace([])
      cart.setQuote()
      focusTitle()
    }catch(err){setError((err as Error).message)}finally{setPending(false)}
  }
  if(id)return <>
    <Heading title={quote?titles.wycena:titles.zamowienie}/>
    <div className="sh-empty sh-stack" role="status">
      <CheckCircle2 size={42}/><h2>{quote?'Zapisano zapytanie testowe':'Zapisano zamówienie testowe'}</h2>
      <strong>{id}</strong><p>Nie pobrano płatności. Pracownia nie rozpocznie realizacji ani nie wyśle e-maila.</p>
      <Link className="sh-btn" href="/konto">Przejdź do historii <ArrowRight size={20}/></Link>
    </div>
  </>
  const heading=<Heading title={quote?titles.wycena:review?titles.zamowienie:'Dane i dostawa'} step={quote?undefined:review?3:2}/>
  if(search.error)return <>{heading}<LoadError error={search.error} reload={search.reload}/></>
  if(!cart.ready||search.loading)return <>{heading}<Notice>Sprawdzamy katalog…</Notice></>
  if(sku&&!item)return <>{heading}<Empty>Nie znaleziono tego produktu</Empty></>
  if(!quote&&!lines.length)return <>{heading}<Empty>Koszyk jest pusty</Empty></>
  if(changed||unavailable)return <>{heading}<Notice role="alert">
    {unavailable?'W koszyku są niedostępne produkty. Usuń je, aby przejść dalej.':'Katalog uległ zmianie.'}{' '}
    <Link className="sh-link" href={item&&single?productLink(single):'/koszyk'}>{single?'Sprawdź produkt':'Wróć do koszyka'}</Link>
  </Notice></>
  return <>
    {heading}
    <form className={styles.layout} onSubmit={submit} autoComplete="off" aria-busy={pending}>
      <div>
        <div hidden={!!review}>
          <div className="sh-stack" onChange={e=>{if((e.target as HTMLInputElement).type==='date')warnDates(false)}}>
            <Notice><strong>Tryb testowy. Wpisz tylko fikcyjne dane.</strong><br/>Danych kontaktowych, adresów i NIP nie wysyłamy na serwer. Pola z gwiazdką (*) są wymagane.</Notice>
            <Contact quote={quote}/>
            <EventFields quote={quote} hasItem={!!lines.length} error={datesInvalid}/>
          </div>
        </div>
        {review&&<>
          <div className="sh-between"><h2>Wybrane produkty</h2><Link href="/koszyk" className="sh-link"><PenLine size={17}/>Edytuj koszyk</Link></div>
          <CartRows lines={lines} idx={search.index}/>
          <Review data={review} back={back}/>
        </>}
      </div>
      <aside className={'sh-order '+styles.order}>
        <h2>{quote?'Twoje zapytanie':review?'Podsumowanie kosztów':'Twój koszyk'}</h2>
        {quote&&!sku&&cart.lines.length>0&&<label className="sh-check"><input type="checkbox" checked={basket} onChange={e=>setBasket(e.target.checked)}/>Dołącz zawartość koszyka</label>}
        {lines.length>0?<>{quote&&<CartRows lines={lines} idx={search.index}/>}
          {single&&!single.personal?.names&&<div className="sh-between">{item?.variant.pack?'Liczba opakowań':'Liczba sztuk'} <Qty qty={qty??single.qty} min={item?.variant.minQty} step={item?.variant.qtyStep} label={single.sku} pack={item?.variant.pack} setQty={change}/></div>}
          <Totals lines={lines} idx={search.index}/>
          {!review&&<Link className="sh-link" href={single?productLink(single):'/koszyk'}><ArrowLeft size={17}/>{single?'Wróć do produktu':'Wróć do koszyka'}</Link>}
        </>:<p>Opisz rodzaj nagród, liczbę sztuk i zakres personalizacji. Jeśli masz wybrane produkty, możesz dodać je do koszyka i dołączyć tutaj.</p>}
        {!final?<button className="sh-btn" type="submit">Przejdź do podsumowania <ArrowRight size={20}/></button>:<>
          <p className={styles.hint}><strong>To tylko test.</strong> Nie pobierzemy płatności ani nie rozpoczniemy realizacji. W historii zapiszemy produkty, napisy, dane wydarzenia, typ klienta, preferencje i uwagi.</p>
          <label className="sh-check"><input type="checkbox" name="consent" required/><span>Używam wyłącznie danych testowych i znam <Link className="sh-link" target="_blank" href="/polityka-prywatnosci">zasady prywatności</Link>. *</span></label>
          {account.error?<LoadError error={account.error} reload={account.reload}/>:account.data?.writable===false?
            <Notice>Zapisywanie szkiców na serwerze jest wyłączone. Zestawienie możesz wydrukować lub zachować jako PDF.</Notice>:
            <button className="sh-btn" disabled={!account.data?.writable||pending} type="submit">{pending?'Zapisywanie…':quote?'Zapisz zapytanie testowe':'Zapisz zamówienie testowe'}</button>}
          {error&&<Notice role="alert">{error}</Notice>}
          {review&&<button type="button" className="sh-link" disabled={pending} onClick={back}><ArrowLeft size={17}/>Wróć do danych</button>}
          <button type="button" className="sh-btn sh-alt sh-no-print" onClick={()=>window.print()}><Printer size={18}/>Drukuj / PDF</button>
        </>}
      </aside>
    </form>
  </>
}

function ProofCard({proof,id,latest,reload}:{proof:Proof;id:string;latest:boolean;reload:()=>void}){
  const [msg,change]=useState(''), [pending,busy]=useState(false),[error,warn]=useState('')
  async function decide(decision:'accepted'|'changes'){
    if(pending)return
    if(decision==='changes'&&!msg.trim()){warn('Wpisz proponowane poprawki.');return}
    busy(true)
    try{
      await shopApi({action:'proof',id,version:proof.version,decision,message:msg})
      reload()
    }catch(e){warn((e as Error).message)}finally{busy(false)}
  }
  return <div className="sh-box sh-stack-xs">
    <strong>Projekt · wersja {proof.version}</strong>
    <p className="sh-text">{proof.description}</p>
    {proof.decision?<p>{proof.decision==='accepted'?'Zaakceptowano':'Zgłoszono poprawki'}{proof.decidedAt&&' · '+new Date(proof.decidedAt).toLocaleDateString('pl-PL')}{proof.message&&' · '+proof.message}</p>:
      latest&&<>
        <label className="sh-field">Uwagi do projektu testowego<textarea rows={2} maxLength={maxNote} value={msg} onChange={e=>change(e.target.value)}/></label>
        <div className="sh-row"><button type="button" className="sh-btn" disabled={pending} onClick={()=>decide('accepted')}>Akceptuję projekt</button>
        <button type="button" className="sh-btn sh-alt" disabled={pending} onClick={()=>decide('changes')}>Zgłoś poprawki</button></div>
        {error&&<Notice role="alert">{error}</Notice>}
      </>}
  </div>
}

function Account(){
  const cart=useCart(),{data,error,reload}=useAccount()
  const [warning,warn]=useState(''),[confirm,ask]=useState(false)
  async function logout(){
    try{await shopApi({action:'logout'});ask(false);reload()}catch(e){warn((e as Error).message)}
  }
  function reorder(items:DraftItem[]){
    const lines:Line[]=items.map(l=>({id:l.id,sku:l.sku,qty:l.qty,price:l.price,note:l.note,caseSku:l.caseSku,artwork:l.artwork,
      personal:l.personal?{...l.personal,align:l.personal.align as Personal['align'],logo:undefined}:undefined}))
    cart.add(lines)
  }
  return <div className="sh-grid">
    <div className="sh-stack">
      <h2>Historia zamówień i wycen</h2>
      {error?<LoadError error={error} reload={reload}/>:!data?<Notice>Pobieranie historii…</Notice>:
        !data.writable?<Notice>Zapis na serwerze jest wyłączony. Nadal możesz korzystać z koszyka i ulubionych na tym urządzeniu.</Notice>:
        !data.drafts.length?<Empty>Nie masz jeszcze zamówień ani wycen</Empty>:
        data.drafts.map(d=><details key={d.id} className="sh-record">
          <summary>{d.kind==='order'?'Zamówienie':'Wycena'} · {d.id}<br/><small>{new Date(d.createdAt).toLocaleDateString('pl-PL')} · {d.status}</small></summary>
          <div className="sh-stack">
            <div className="sh-stack-xs">
              <p>Produkcja · {d.production}</p><p>Dostawa · {d.delivery}</p><p>Płatność · wyłączona</p>
              {d.offerGross!=null&&<p><strong>Wycena testowa · {money(d.offerGross)} brutto</strong></p>}
              {d.eventDate&&<p>Wydarzenie · {d.eventDate}</p>}
              {d.notes&&<p className="sh-text">{d.notes}</p>}
            </div>
            {d.items.map((l,i)=><div key={i} className="sh-row">
              <div className="sh-tile"><Photo src={l.image} alt={l.name}/></div>
              <div className="sh-stack-xs">
                <strong>{l.name} × {l.qty} {l.packSize?'opak. po '+l.packSize+' szt.':'szt.'}</strong>
                <small>{l.label&&l.label!==l.sku&&l.label+' · '}{l.sku} · {l.price===null?'Do wyceny':money(l.price*l.qty)}</small>
                {!!l.inscriptionFee&&<small>{l.price===null?'Napisy':'W tym napisy'} · {money(l.inscriptionFee*l.qty)}</small>}
                <ProjectDetails line={l}/>
                {l.note&&<p className="sh-text">{l.note}</p>}{l.personal&&<TextPreview p={l.personal}/>}
              </div>
            </div>)}
            {d.items.length>0&&<>
              {total(d.items)!==null&&<p><strong>Produkty razem brutto · {money(total(d.items))}</strong> · bez dostawy</p>}
              <button type="button" className="sh-btn sh-alt" onClick={()=>reorder(d.items)}><RotateCcw size={16}/>Dodaj ponownie do koszyka</button>
              <small>W koszyku sprawdzimy aktualne ceny i dostępność.{d.items.some(l=>l.personal?.logo)&&' Logo dodaj ponownie w edytorze.'}{d.items.some(l=>l.artwork)&&' Jeśli plik wygasł, wgraj go ponownie w edytorze dyplomu.'}</small>
            </>}
            {d.proofs?.map((proof,i)=><ProofCard key={proof.version} proof={proof} id={d.id} latest={i+1===d.proofs!.length} reload={reload}/>)}
          </div>
        </details>)}
    </div>
    <aside className="sh-order sh-stack">
      <h2>Profil gościa</h2>
      <p>Wersja testowa bez rejestracji. Historia jest przypisana do tej przeglądarki przez 30 dni od ostatniej wizyty na koncie lub w formularzu.</p>
      <Link className="sh-btn sh-alt" href="/ulubione"><Heart size={17}/>Ulubione</Link>
      <Link className="sh-btn sh-alt" href="/koszyk"><ShoppingBag size={17}/>Twój koszyk</Link>
      <Link className="sh-btn sh-alt" href="/wycena"><FileText size={17}/>Nowa wycena</Link>
      {confirm?<><Notice>Zakończenie sesji usunie dostęp do tej historii na urządzeniu. Nie będzie można go odzyskać. Koszyk i ulubione pozostaną zapisane.</Notice>
        <button className="sh-btn" type="button" onClick={logout}>Zakończ sesję</button>
        <button className="sh-link" type="button" onClick={()=>ask(false)}>Anuluj</button></>:
        <button className="sh-link" type="button" onClick={()=>ask(true)}>Zakończ sesję gościa</button>}
      {warning&&<Notice role="alert">{warning}</Notice>}
    </aside>
  </div>
}

export function ShopPage({page,sku}:{page:Page;sku?:string}){
  return <main className={'sh wrap sh-view '+styles.flow}>
    {(page==='konto'||page==='koszyk')&&<Heading title={titles[page]} step={page==='koszyk'?1:undefined}/>}
    {page==='koszyk'?<CartView/>:page==='konto'?<Account/>:<Checkout key={page+(sku||'')} quote={page==='wycena'} sku={sku}/>}
  </main>
}
