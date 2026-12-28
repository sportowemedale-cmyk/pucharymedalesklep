'use client'

import {Profile,Payment,type Client} from './Account'
import {carriers,summary,type Rules} from '../lib/pricing'
import Link from 'next/link'
import {useEffect,useRef,useState,type FormEvent,type ReactNode} from 'react'
import {ArrowRight,CheckCircle2,Copy,FileText,Heart,PenLine,Printer,RotateCcw,ShoppingBag,Trash2} from 'lucide-react'
import type {Line,Personal} from '../types'
import type {Draft,DraftItem,Proof} from '../lib/store'
import {availability,unitPrice,changedLines,clientTypes,indexProducts,maxNote,money,total} from '../lib/shopCommon'
import {Crumbs,Dialog,Notice,Qty,productLink,shopApi,useCart,useProducts} from './ShopBase'
import {Photo} from './Photo'
import {read,save,useFavorites} from './Favorite'

type Index=ReturnType<typeof indexProducts>
type DraftResponse = {designs?:{id:string;data:Line}[];client?:Client;accounts:boolean;rules:Rules;coupon:boolean;writable:boolean; drafts:Omit<Draft,'owner'>[]}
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

function TextPreview({p}:{p:Personal|NonNullable<DraftItem['personal']>}){
  return <details className="sh-print-open"><summary>{p.method} · zobacz treść</summary>
    <div className="sh-stack-xs">
      {'extras' in p&&p.extras&&<p>{Object.entries(p.extras).filter(([,v])=>v).map(row=>row.join(' · ')).join(', ')}</p>}
      {p.text&&<p className="sh-text">{p.text}</p>}
      {p.names&&<ol>{p.names.map((n,i)=><li key={i}>{n}</li>)}</ol>}
      <small>{p.font} · {p.align==='left'?'do lewej':p.align==='right'?'do prawej':'wyśrodkowany'}</small>
      {typeof p.logo==='string'?<img className="sh-logo" src={p.logo} alt="Twoje logo"/>:p.logo&&<small>Logo dołączono do testowego zlecenia.</small>}
    </div>
  </details>
}

function CartRows({lines,idx,editable=false,compact=false}:{lines:Line[];idx:Index;editable?:boolean;compact?:boolean}){
  const cart=useCart()
  const favorites=useFavorites()
  function remove(i:number){cart.replace(lines.filter((_,k)=>k!==i))}
  function later(i:number){
    const id=lines[i].id
    save('pmFavoritesT',[id,...read('pmFavoritesT').filter(s=>s!==id)])
  }
  return <div>
    {lines.map((l,i)=>{
      const item=idx.get(l.sku)
      const ok=item&&item.product.id===l.id
      const title=ok?item.variant.title||item.product.name:l.sku
      return <article className="sh-cartline" key={i+'-'+l.sku}>
        {ok?<Link href={productLink(l)} className="sh-tile" onClick={cart.close}><Photo src={item.variant.image||item.product.cover} alt={title}/></Link>:<div className="sh-tile"><ShoppingBag/></div>}
        <div className="sh-stack-xs">
          <div className="sh-between">
            {ok?<Link href={productLink(l)} onClick={cart.close}><strong>{title}</strong></Link>:<strong>Produkt wycofany</strong>}
            {editable&&<button type="button" onClick={()=>remove(i)} className="sh-icon" aria-label={'Usuń '+title}><Trash2 size={17}/></button>}
          </div>
          <small>{ok&&item.variant.label!==l.sku&&item.variant.label+' · '}{ok?(item.variant.symbol||l.sku):l.sku}</small>
          {ok&&l.qty>1&&l.price!==null&&<small>{l.qty} × {money(l.price)}</small>}
          {!compact&&ok&&<small>{availability(item.variant)}</small>}
          {l.personal&&<TextPreview p={l.personal}/>}
          {l.note&&<p className="sh-text">{l.note}</p>}
          {ok&&unitPrice(item.variant,l.qty)!==l.price&&<Notice>Cena zmieniła się z „{money(l.price)}” na „{money(unitPrice(item.variant,l.qty))}”.</Notice>}
          <div className="sh-between">
            {editable?<Qty qty={l.qty} min={item?.variant.minQty} step={item?.variant.qtyStep} locked={!!l.personal?.names}
              setQty={qty=>cart.replace(lines.map((row,k)=>i===k?{...row,qty,price:ok?unitPrice(item.variant,qty):row.price}:row))}/>:<span>{l.qty} {item?.variant.pack?'opak.':'szt.'}</span>}
            <strong>{l.price===null?'Do wyceny':money(l.price*l.qty)}</strong>
          </div>
          {editable&&ok&&<>
            {l.personal?.names&&<small>Ilość zmienisz podczas edycji napisów.</small>}
            <div className="sh-links">
              <Link href={productLink(l,i)} onClick={cart.close}><PenLine size={14}/>Edytuj</Link>
              {!compact&&<>
                <button type="button" onClick={()=>cart.replace([...lines.slice(0,i+1),{...l},...lines.slice(i+1)])}><Copy size={14}/>Powiel</button>
                {favorites.includes(l.id)?<Link href="/ulubione"><Heart size={14} fill="currentColor"/>W ulubionych</Link>:<button type="button" onClick={()=>later(i)}><Heart size={14}/>Do ulubionych</button>}
              </>}
            </div>
          </>}
        </div>
      </article>
    })}
  </div>
}

function Totals({lines}:{lines:Line[]}){
  const amount=total(lines), personalized=lines.some(l=>!!l.personal)
  return <div className="sh-totals sh-stack-xs">
    <div className="sh-between"><span>Produkty ({lines.length} poz.)</span><strong>{amount===null?'Do wyceny':money(amount)}</strong></div>
    {personalized&&<div className="sh-between"><span>Personalizacja</span><span>Do wyceny</span></div>}
    <div className="sh-between"><span>Dostawa</span><span>Do ustalenia</span></div>
    <small>Dodatkowe projekty graficzne i przygotowanie produkcji rozliczamy osobno, zgodnie z opisem produktu. Termin, dostępność i ostateczna kwota wymagają potwierdzenia. W tej wersji nie pobieramy płatności.</small>
  </div>
}

function CartView({close}:{close?:()=>void}){
  const {lines,error,replace,ready}=useCart()
  const products=useProducts(lines.map(l=>l.sku))
  if(!ready||products.loading)return <Notice>Sprawdzamy pozycje w katalogu…</Notice>
  if(products.error)return <LoadError {...products} error={products.error}/>
  if(!lines.length)return <Empty close={close}>Koszyk jest pusty</Empty>
  const idx=products.index
  const changed=changedLines(lines,idx)
  const missing=changed.some(l=>idx.get(l.sku)?.product.id!==l.id)
  return <div className={close?'sh-stack sh-drawbody':'sh-grid'}>
    <div>
      {error&&<Notice role="alert">{error}</Notice>}
      <CartRows lines={lines} idx={idx} editable compact={!!close}/>
      {!close&&lines.some(l=>idx.get(l.sku)?.product.category==='Medale')&&<Link className="sh-link" href="/katalog?kategoria=Wst%C4%85%C5%BCki">Dobierz wstążki do medali →</Link>}
    </div>
    <aside className="sh-stack sh-order">
      {!close&&<h2>Podsumowanie</h2>}
      <Totals lines={lines}/>
      {changed.length>0?(missing?<Notice role="alert">Usuń wycofane produkty przed kontynuowaniem.</Notice>:
        <button type="button" className="sh-btn" onClick={()=>replace(lines.map(l=>({...l,price:unitPrice(idx.get(l.sku)!.variant,l.qty)})))}>Akceptuję aktualne ceny</button>):
        <Link className="sh-btn" href={close?'/koszyk':'/zamowienie'} onClick={close}>{close?'Przejdź do koszyka':'Przejdź do zamówienia'}<ArrowRight size={17}/></Link>}
      {!close&&changed.length===0&&<Link href="/wycena?koszyk=1" className="sh-btn sh-alt">Przygotuj zapytanie o wycenę</Link>}
      {close?<button className="sh-link sh-center" type="button" onClick={close}>Kontynuuj zakupy</button>:
        <div className="sh-links"><Link href="/katalog">Wróć do katalogu</Link><button type="button" onClick={()=>window.print()}><Printer size={15}/>Drukuj / PDF</button></div>}
    </aside>
  </div>
}

export function MiniCart({close}:{close:()=>void}){
  const cart=useCart()
  return cart.opened?<Dialog close={close} title="Twój koszyk" drawer><CartView close={close}/></Dialog>:null
}

type FieldProps={value?:string;label:string;id:string;type?:string;required?:boolean;hint?:string;pattern?:string;max?:number}
function Field({label,id,value,type='text',required=false,hint,pattern,max=90}:FieldProps){
  return <label className="sh-field">{label}{required?' *':''}
    <input defaultValue={value} name={id} type={type} required={required} placeholder={hint} maxLength={max} autoComplete="off" pattern={pattern}
      min={type==='number'?1:undefined} max={type==='number'?9999999:undefined}/>
  </label>
}

function Contact({quote,client,ship,choose}:{quote:boolean;client?:Client;ship:string;choose:(s:string)=>void}){
  const [customer,change]=useState(clientTypes[0])

  const [invoicing,bill]=useState(false)
  const firm=customer!==clientTypes[0]
  return <>
    {!client&&<Link className="sh-link" href="/konto">Zaloguj się lub utwórz konto</Link>}
    <fieldset className="sh-stack"><legend>Dane kontaktowe</legend>
      <small>Używaj danych fikcyjnych. Po zatwierdzeniu formularza dane i załączniki zapiszą się na serwerze testowym.</small>
      <label className="sh-field">Rodzaj klienta<select name="client" value={customer} onChange={e=>change(e.target.value)}>{clientTypes.map(t=><option key={t}>{t}</option>)}</select></label>
      <div className="sh-fields">
        <Field label="Imię i nazwisko" id="person" value={client?.profile.person} required hint="Jan Testowy"/>
        <Field label="E-mail" id="mail" value={client?.email} required type="email" hint="test@example.com"/>
        <Field label="Telefon" id="phone" value={client?.profile.phone} type="tel" hint="000 000 000" pattern="[+]?[0-9 ]{9,18}"/>
        {(firm||quote)&&<Field label="Nazwa organizacji" id="org" required={firm}/>}
      </div>
    </fieldset>
    {!quote&&<fieldset className="sh-stack"><legend>Dostawa i faktura</legend>
      <label className="sh-field">Preferowany sposób odbioru<select name="shipping" value={ship} onChange={e=>choose(e.target.value)}>
        {carriers.map(c=><option key={c}>{c}</option>)}
      </select></label>
      {ship===carriers[1]&&<Field id="point" label="Kod paczkomatu" required max={40}/>}
      {ship!==carriers[0]&&<div className="sh-fields">
        <Field id="address" value={client?.profile.address} label="Ulica i numer" required/><Field id="zip" label="Kod pocztowy" hint="00-000" pattern="[0-9]{2}-[0-9]{3}" required/>
        <Field id="city" label="Miejscowość" required/><Field id="country" label="Kraj" hint="Polska" required/>
      </div>}
      <label className="sh-check"><input name="invoice" type="checkbox" checked={invoicing} onChange={e=>bill(e.target.checked)}/>Chcę otrzymać fakturę</label>
      {invoicing&&<div className="sh-fields">
        <Field label="Nabywca" id="buyer" required/><Field label="NIP" id="nip" hint="10 cyfr" pattern="[0-9]{10}" required={firm}/>
        <Field label="Adres do faktury" id="invoiceAddress" required/><Field label="Odbiorca" id="recipient"/>
      </div>}
      <small>Wybór metody jest orientacyjny. Sposób dostawy i koszt zależą od rozmiaru oraz materiału nagród.</small>
    </fieldset>}
  </>
}

function EventFields({quote,hasItem}:{quote:boolean;hasItem:boolean}){

  return <fieldset className="sh-stack"><legend>{quote?'Opowiedz o wydarzeniu':'Termin i uwagi'}</legend>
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
    <label className="sh-field">Uwagi do projektu<textarea rows={4} maxLength={maxNote} name="notes" placeholder="Wpisz tylko informacje testowe, bez danych osobowych."/></label>
  </fieldset>
}

const notesFields:Record<string,string>={client:'Klient',shipping:'Odbiór',invoice:'Faktura',event:'Wydarzenie',sport:'Dyscyplina',participants:'Uczestnicy',
  budget:'Budżet (zł)',product:'Produkty',amount:'Liczba',decoration:'Personalizacja',deadline:'Termin',logo:'Logo',notes:'Uwagi'}

function Checkout({quote,sku}:{quote:boolean;sku?:string}){
  const cart=useCart(),account=useAccount()
  const [basket,setBasket]=useState(!quote)
  const [qty,change]=useState<number>()
  const [pending,setPending]=useState(false),[error,setError]=useState(''),[id,saved]=useState('')
  const nonce=useRef('')
  const [ship,choose]=useState(carriers[0]),[code,apply]=useState(''),[typed,type]=useState(''),[percent,discount]=useState(0)
  const [payment,pay]=useState<{payment?:string;amount?:number}>({})
  useEffect(()=>{setBasket(!quote||new URLSearchParams(location.search).get('koszyk')==='1')},[quote])
  const search=useProducts(sku?[sku]:cart.lines.map(l=>l.sku))
  const item=sku?search.index.get(sku):null
  const single=item&&sku?(cart.quote?.sku===sku?cart.quote:{id:item.product.id,sku,qty:item.variant.minQty??1,price:item.variant.price}):null
  const lines=single?[{...single,qty:qty??single.qty,price:item?unitPrice(item.variant,qty??single.qty):single.price}]:basket?cart.lines:[]
  const amounts=summary(lines,{...account.data?.rules,percent},ship,!!code)
  const changed=changedLines(lines,search.index).length>0
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    if(pending||changed||!account.data?.writable)return
    const data=new FormData(e.currentTarget)
    const notes=Object.entries(notesFields).map(([field,label])=>{
      const value=String(data.get(field)||'').trim()
      return value?label+' — '+(field==='invoice'?'Tak':value):''
    }).filter(Boolean).join('\n')
    const eventDate=String(data.get('date')||'')
    const due=String(data.get('deadline')||'')
    if(eventDate&&due&&eventDate<due){setError('Termin odbioru wypada po wydarzeniu. Sprawdź daty.');return}
    const items=lines.map(l=>({...l,personal:l.personal?{...l.personal,logo:!!l.personal.logo}:undefined}))
    setPending(true);setError('')
    try{
      nonce.current ||= crypto.randomUUID()
      const contact=Object.fromEntries(['person','mail','phone','org','address','zip','city','country','point','buyer','invoiceAddress','recipient','nip','invoice'].map(k=>[k,String(data.get(k)||'').trim()]))
      if(!quote)contact.shipping=ship
      const attachments=data.getAll('artwork').filter((f):f is File=>f instanceof File&&f.size>0) as Blob[]
      for(const line of lines)if(line.personal?.logo)attachments.push(new Blob([Uint8Array.from(atob(line.personal.logo.split(',')[1]),c=>c.charCodeAt(0))],{type:'image/png'}))
      if(attachments.length>10)throw Error('Dołącz do 10 plików.')
      const files:string[]=[]
      for(const file of attachments){
        if(file.size>3145728)throw Error('Załącznik przekracza 3 MB.')
        const r=await fetch('/api/files',{method:'POST',headers:{'x-pm-test':'1'},body:file})
        if(!r.ok)throw Error('Nie udało się dodać załącznika. Sprawdź format i rozmiar.')
        files.push((await r.json()).id)
      }
      const result=await shopApi<{id:string;payment?:string;amount?:number}>({action:'save',contact,files,consent:true,expected:amounts.sum,code,request:nonce.current,test:true,kind:quote?'quote':'order',items,notes,eventDate})
      pay(result);saved(result.id)
      if(!quote)cart.replace([])
      cart.setQuote()
      window.scrollTo({top:0})
    }catch(err){setError((err as Error).message)}finally{setPending(false)}
  }
  if(id)return <div className="sh-empty sh-stack">
    <CheckCircle2 size={42}/><h2>{quote?'Zapisano zapytanie testowe':'Zapisano zamówienie testowe'}</h2>
    <strong>{id}</strong><p>Nie pobrano płatności. Pracownia nie rozpocznie realizacji.</p>{!quote&&<Payment order={id} status={payment.payment} amount={payment.amount}/>}
    <Link className="sh-btn" href="/konto">Przejdź do historii <ArrowRight size={17}/></Link>
  </div>
  if(search.error)return <LoadError error={search.error} reload={search.reload}/>
  if(!cart.ready||search.loading)return <Notice>Sprawdzamy katalog…</Notice>
  if(sku&&!item)return <Empty>Nie znaleziono tego produktu</Empty>
  if(!quote&&!lines.length)return <Empty>Koszyk jest pusty</Empty>
  if(changed)return <Notice role="alert">Katalog uległ zmianie. <Link className="sh-link" href={item&&single?productLink(single):'/koszyk'}>Sprawdź pozycje</Link></Notice>
  return <form className="sh-grid" onSubmit={submit} autoComplete="off">
    <div className="sh-stack">
      <Notice><strong>Tryb testowy</strong><br/>Formularz służy wyłącznie do testów. Wpisuj fikcyjne dane. Nie powstanie zobowiązanie do zapłaty ani zlecenie realizacji.</Notice>
      {account.data&&<Contact quote={quote} ship={ship} choose={choose} client={account.data.client}/>}
      {account.data?.accounts&&<label className="sh-field">Projekty graficzne · PNG, JPG, SVG lub PDF do 3 MB<input type="file" name="artwork" multiple accept="image/png,image/jpeg,image/svg+xml,application/pdf"/><small>Grafiki zapiszemy w PNG, pliki PDF ograniczamy do 10 stron. Dołącz tylko materiały testowe.</small></label>}
      <EventFields quote={quote} hasItem={!!lines.length}/>
    </div>
    <aside className="sh-stack sh-order">
      <h2>{lines.length?'Zestawienie produktów':'Twoje zapytanie'}</h2>
      {quote&&!sku&&cart.lines.length>0&&<label className="sh-check"><input type="checkbox" checked={basket} onChange={e=>setBasket(e.target.checked)}/>Dołącz zawartość koszyka</label>}
      {lines.length>0?<><CartRows lines={lines} idx={search.index}/>
        {single&&!single.personal?.names&&<div className="sh-between">{item?.variant.pack?'Liczba opakowań':'Liczba sztuk'} <Qty qty={qty??single.qty} min={item?.variant.minQty} step={item?.variant.qtyStep} setQty={change}/></div>}
        {quote?<Totals lines={lines}/>:<>
        {account.data?.coupon&&<div className="sh-stack-xs"><label className="sh-field">Kod rabatowy<input value={typed} onChange={e=>{type(e.target.value);apply('')}}/></label>
        <button type="button" className="sh-link" onClick={async()=>{try{const r=await shopApi<{percent:number}>({action:'coupon',code:typed});discount(r.percent);apply(typed);setError('')}catch(e){setError((e as Error).message)}}}>{code?'Kod zastosowany':'Zastosuj kod'}</button></div>}
        {Object.entries({Produkty:amounts.base,Personalizacja:amounts.engraving,Dostawa:amounts.delivery,Rabat:-amounts.discount,'Razem brutto':amounts.sum}).map(([k,v])=><div className="sh-between" key={k}><span>{k}</span><strong>{v==null?'Do wyceny':money(v)}</strong></div>)}
        </>}
        <Link className="sh-link" href={single?productLink(single):'/koszyk'}>{single?'Wróć do produktu':'Edytuj koszyk'}</Link>
      </>:<p>Opisz rodzaj nagród, liczbę sztuk i zakres personalizacji. Jeśli masz wybrane produkty, możesz dodać je do koszyka i dołączyć tutaj.</p>}
      <small>Pola z gwiazdką są wymagane. W historii zapiszą się dane wydarzenia, wybrane produkty, treść personalizacji, typ klienta, preferencje i uwagi.</small>
      <label className="sh-check"><input type="checkbox" required/><span>Używam wyłącznie danych testowych i znam <Link className="sh-link" target="_blank" href="/polityka-prywatnosci">zasady prywatności</Link>. *</span></label>
      {account.error?<LoadError error={account.error} reload={account.reload}/>:account.data?.writable===false?
        <Notice>Zapisywanie szkiców na serwerze jest wyłączone. Zestawienie możesz wydrukować lub zachować jako PDF.</Notice>:
        <button className="sh-btn" disabled={!account.data?.writable||pending} type="submit">{pending?'Zapisywanie…':quote?'Zapisz zapytanie testowe':'Zapisz zamówienie testowe'}</button>}
      {error&&<Notice role="alert">{error}</Notice>}
      <button type="button" className="sh-btn sh-alt sh-no-print" onClick={()=>window.print()}><Printer size={16}/>Drukuj / PDF</button>
    </aside>
  </form>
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
    const lines:Line[]=items.map(l=>({id:l.id,sku:l.sku,qty:l.qty,price:l.price,note:l.note,
      personal:l.personal?{...l.personal,align:l.personal.align as Personal['align'],logo:undefined}:undefined}))
    cart.add(lines)
  }
  return <div className="sh-grid">
    <div className="sh-stack">
      {!!data?.designs?.length&&<><h2>Zapisane projekty</h2>{data.designs.map(({id,data:l})=><div key={id} className="sh-record sh-stack-xs"><strong>{l.sku} · {l.qty} szt.</strong>
      {l.personal&&<TextPreview p={l.personal}/>}<div className="sh-links"><button onClick={()=>cart.add([l])}>Dodaj projekt do koszyka</button><button onClick={async()=>{try{await shopApi({action:'removeDesign',id});reload()}catch(e){warn((e as Error).message)}}}>Usuń projekt</button></div></div>)}</>}
      <h2>Historia zamówień i wycen</h2>
      {error?<LoadError error={error} reload={reload}/>:!data?<Notice>Pobieranie historii…</Notice>:
        !data.writable?<Notice>Zapis na serwerze jest wyłączony. Nadal możesz korzystać z koszyka i ulubionych na tym urządzeniu.</Notice>:
        !data.drafts.length?<Empty>Brak zapisanych testów</Empty>:
        data.drafts.map(d=><details key={d.id} className="sh-record">
          <summary>{d.kind==='order'?'Zamówienie':'Wycena'} · {d.id}<br/><small>{new Date(d.createdAt).toLocaleDateString('pl-PL')} · {d.status}</small></summary>
          <div className="sh-stack">
            <div className="sh-stack-xs">
              <p>Produkcja · {d.production}</p><p>Dostawa · {d.delivery}</p>{d.kind==='order'&&<Payment order={d.id} status={d.payment} amount={d.summary?.sum}/>}
              {d.offerGross!=null&&<p><strong>Wycena testowa · {money(d.offerGross)} brutto</strong></p>}
              {d.eventDate&&<p>Wydarzenie · {d.eventDate}</p>}
              {d.notes&&<p className="sh-text">{d.notes}</p>}
            </div>
            {d.items.map((l,i)=><div key={i} className="sh-row">
              <div className="sh-tile"><Photo src={l.image} alt={l.name}/></div>
              <div className="sh-stack-xs">
                <strong>{l.name} × {l.qty}</strong>
                <small>{l.sku} · {l.price===null?'Do wyceny':money(l.price*l.qty)}</small>
                {l.note&&<p className="sh-text">{l.note}</p>}{l.personal&&<TextPreview p={l.personal}/>}
              </div>
            </div>)}
            {d.items.length>0&&<>
              <button type="button" className="sh-btn sh-alt" onClick={()=>reorder(d.items)}><RotateCcw size={16}/>Dodaj ponownie do koszyka</button>
              <small>W koszyku sprawdzimy aktualne ceny i dostępność. Logo dodaj ponownie w edytorze.</small>
            </>}
            {d.proofs?.map((proof,i)=><ProofCard key={proof.version} proof={proof} id={d.id} latest={i+1===d.proofs!.length} reload={reload}/>)}
          </div>
        </details>)}
    </div>
    <aside className="sh-order sh-stack">
      {data?.accounts&&<Profile client={data.client} reload={reload}/>}
      {data?.client&&<><button className="sh-link" type="button" onClick={()=>{
        const file=new Blob([JSON.stringify({profile:data.client,projects:data.designs,orders:data.drafts},null,2)],{type:'application/json'})
        const url=URL.createObjectURL(file),link=document.createElement('a')
        link.href=url;link.download='moje-dane.json';link.click()
        setTimeout(()=>URL.revokeObjectURL(url),2000)
      }}>Pobierz profil, projekty i historię</button>
      <Link href="/polityka-prywatnosci">Prywatność i usunięcie danych</Link></>}
      {!data?.client&&<p>Historia gościa jest przypisana do tej przeglądarki przez 30 dni. Zaloguj się przed zamówieniem, aby zapisać je na koncie.</p>}
      <Link className="sh-btn sh-alt" href="/ulubione"><Heart size={17}/>Ulubione</Link>
      <Link className="sh-btn sh-alt" href="/koszyk"><ShoppingBag size={17}/>Twój koszyk</Link>
      <Link className="sh-btn sh-alt" href="/wycena"><FileText size={17}/>Nowa wycena</Link>
      {data?.client?<button className="sh-link" onClick={()=>{cart.replace([]);save('pmFavoritesT',[]);void logout()}}>Wyloguj</button>:confirm?<><Notice>Zakończenie sesji usunie dostęp do tej historii na urządzeniu. Nie będzie można go odzyskać. Koszyk i ulubione pozostaną zapisane.</Notice>
        <button className="sh-btn" type="button" onClick={logout}>Zakończ sesję</button>
        <button className="sh-link" type="button" onClick={()=>ask(false)}>Anuluj</button></>:
        <button className="sh-link" type="button" onClick={()=>ask(true)}>Zakończ sesję gościa</button>}
      {warning&&<Notice role="alert">{warning}</Notice>}
    </aside>
  </div>
}

export function ShopPage({page,sku}:{page:Page;sku?:string}){
  return <div className="sh wrap sh-view">
    <Crumbs>{titles[page]}</Crumbs>
    <h1>{titles[page]}</h1>
    {page==='koszyk'?<CartView/>:page==='konto'?<Account/>:<Checkout key={page+(sku||'')} quote={page==='wycena'} sku={sku}/>}
  </div>
}
