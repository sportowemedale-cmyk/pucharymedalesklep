'use client'
import {useEffect,useRef,useState,type FormEvent,type ReactNode} from 'react'
import {ArrowRight,ChevronLeft,ChevronRight,Download,FileUp,LockKeyhole,LogOut,Mail,Plus,Printer,RotateCw,Search,Trash2,X} from 'lucide-react'
import Link from 'next/link'
import type {CMS,ContactPage} from '../../lib/store'
import type {ImportReport} from '../../tools/sync'
import {areas,categories,statuses,delivery,production,type Panel} from '../../tools/sync-ui'
import './admin.css'

const tabs=['Przegląd','Produkty','Import CSV','Zlecenia','Wiadomości','Treści','Historia cen'] as const
const roleNames={owner:'Właściciel',admin:'Administrator',editor:'Redakcja',production:'Produkcja',orders:'Obsługa zamówień'}
const storages:Record<string,string>={postgres:'PostgreSQL',blob:'Prywatny magazyn Vercel',readonly:'Tylko odczyt',test:'Lokalny zapis testowy'}
const date=(v:string)=>new Date(v).toLocaleString('pl-PL',{dateStyle:'short',timeStyle:'short'})
const money=(n:number|null)=>n==null?'Do wyceny':(n/100).toLocaleString('pl-PL',{style:'currency',currency:'PLN'})
const price=(v:FormDataEntryValue|null)=>v===''||v==null?null:Math.round(Number(v)*100)
const fields=(f:FormEvent<HTMLFormElement>)=>{f.preventDefault();return new FormData(f.currentTarget)}
const split=(q:string)=>q.trim().toLowerCase()
type Row=Panel['products'][number]
type Draft=Panel['drafts'][number]
type Send=(action:string,data:Record<string,unknown>)=>void
type View=typeof tabs[number]
function Dialog({close,title,children}:{close:()=>void;title:string;children:ReactNode}){
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const d=ref.current!
    d.showModal()
    return ()=>d.close()
  },[])
  return <dialog ref={ref} aria-label={title} onCancel={close}>
    <div className="pa-bar"><h2>{title}</h2><button className="pa-min" aria-label="Zamknij" onClick={close}><X size={20}/></button></div>
    {children}
  </dialog>
}
function ProductForm({row,send,readOnly,query}:{row?:Row;send:Send;readOnly:boolean;query:string}){
  const product=row?.product
  const [sku,setSku]=useState(product?.variants.find(v=>query&&split(v.sku).includes(split(query)))?.sku||product?.variants[0]?.sku||'')
  const variant=product?.variants.find(v=>v.sku===sku)
  return <form className="pa-grid" onSubmit={event=>{
    const f=fields(event)
    const input={...Object.fromEntries(f),featured:f.has('featured'),locked:f.has('locked'),archived:f.has('archived'),price:price(f.get('price'))}
    send('product',{input,prices:f.has('prices')})
  }}>
    <label>Nazwa modelu<input name="name" required maxLength={240} defaultValue={product?.name}/></label>
    <label>Identyfikator w adresie URL<input name="id" required pattern="[a-z0-9][a-z0-9\-]*" placeholder="model-123" readOnly={!!product} defaultValue={product?.id}/></label>
    <label>Kategoria<select name="category" defaultValue={product?.category}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
    <label>Podkategoria<input name="subcategory" defaultValue={product?.subcategory}/></label>
    <label>Dyscyplina<input name="sport" defaultValue={product?.sport}/></label>
    <label>Wybrany wariant<select value={sku} onChange={event=>setSku(event.target.value)}>{product?.variants.map(v=><option key={v.sku} value={v.sku}>{v.sku} · {v.label}</option>)}<option value="">+ Nowy wariant</option></select></label>
    <div key={sku} className="pa-wide pa-grid">
      <label>SKU<input required name="sku" readOnly={!!variant} defaultValue={variant?.sku}/></label>
      <label>Opis wariantu<input required name="label" defaultValue={variant?.label}/></label>
      <label>Dostępność<input name="availability" defaultValue={variant?.availability}/></label>
      <label>Cena detaliczna brutto w PLN<input type="number" step=".01" min=".01" max="9999999.99" name="price" placeholder="Do wyceny" defaultValue={variant?.price?variant.price/100:''}/></label>
      <label className="pa-wide">Ścieżka zdjęcia w sklepie lub dozwolony adres URL<input name="image" required={!variant} defaultValue={variant?.image}/></label>
      <label className="pa-wide pa-check"><input type="checkbox" name="prices"/>Potwierdzam, że nowa cena jest ceną detaliczną brutto.</label>
    </div>
    <label className="pa-wide">Opis modelu<textarea name="description" rows={3} defaultValue={product?.description}/></label>
    <label className="pa-check"><input type="checkbox" name="featured" defaultChecked={product?.featured}/>Polecany</label>
    <label className="pa-check"><input type="checkbox" name="archived" defaultChecked={row?.flags?.archived}/>Przenieś do archiwum</label>
    <label className="pa-check pa-wide"><input type="checkbox" name="locked" defaultChecked={row?.flags?.locked}/>Zablokuj zmiany tego modelu przy imporcie CSV.</label>
    <button className="pa-solid pa-wide" disabled={readOnly}>Zapisz model i wybrany wariant</button>
  </form>
}
function DraftForm({draft:d,send,role,readOnly}:{draft:Draft;send:Send;role:string;readOnly:boolean}){
  const prod=role==='production'
  return <>
    <p>{date(d.createdAt)} · {d.kind==='quote'?'Wycena':'Zamówienie testowe'} · {d.eventDate?'Wydarzenie '+d.eventDate:'Bez daty wydarzenia'}</p>
    <div className="pa-note">Płatność wyłączona · {d.production} · {d.delivery}</div>
    {d.notes&&<p>{d.notes}</p>}
    {d.items.map((item,i)=><div className="pa-line" key={i}>
      {item.image&&<img src={item.image} alt={item.name} width="80" height="100"/>}
      <div><strong>{item.qty} × {item.name}</strong><p>{item.sku} · {item.label} · {money(item.price)} za {item.packSize?'opak. ('+item.packSize+' szt.)':'szt.'}</p>
        {item.caseSku&&<p>Etui w komplecie · {item.caseSku} · {item.qty} szt.</p>}
        {item.artwork&&<a href={'/api/artwork?id='+encodeURIComponent(item.artwork.id)} download><Download size={18}/> Pobierz projekt · {item.artwork.name}</a>}
        {!!item.inscriptionFee&&<p>Napisy na pucharach · {money(item.inscriptionFee*item.qty)} {item.price!==null&&'(w cenie)'}</p>}
        {item.personal&&<><b>{item.personal.method} · {item.personal.font}</b><pre>{[item.personal.text,...item.personal.names||[]].join('\n')}</pre>{item.personal.logo&&<p>Logo wyłącznie w lokalnym podglądzie klienta.</p>}</>}
        {item.note&&<p>{item.note}</p>}
      </div>
    </div>)}
    <div className="pa-print"><p>Termin realizacji {d.due||'do ustalenia'} · Operator {d.employee||'nieprzypisany'}</p><pre>{d.internal}</pre></div>
    {d.proofs?.map(p=><div className="pa-note" key={p.version}>
      <strong>Projekt {p.version} · {date(p.at)}</strong><pre>{p.description}</pre>
      {p.decision?(p.decision==='accepted'?'Zaakceptowano':'Zgłoszono poprawki'):'Czeka na decyzję'} {p.decidedAt&&date(p.decidedAt)}
      {p.message&&<p>{p.message}</p>}
    </div>)}
    <form className="pa-grid" onSubmit={event=>{
      const f=fields(event)
      send('draft',{input:{status:d.status,delivery:d.delivery,...Object.fromEntries(f),id:d.id,offerGross:price(f.get('offerGross'))}})
    }}>
      {!prod&&<>
        <label>Zlecenie<select name="status" defaultValue={d.status}>{statuses.map(s=><option key={s}>{s}</option>)}</select></label>
        <label>Dostawa<select name="delivery" defaultValue={d.delivery}>{delivery.map(s=><option key={s}>{s}</option>)}</select></label>
        <label>Wycena całości brutto w PLN<input type="number" step=".01" min=".01" name="offerGross" defaultValue={d.offerGross?d.offerGross/100:''}/></label>
      </>}
      <label>Produkcja<select name="production" defaultValue={d.production}>{[...new Set([...production,d.production])].map(s=><option key={s}>{s}</option>)}</select></label>
      <label>Osoba odpowiedzialna<input name="employee" defaultValue={d.employee}/></label>
      <label>Termin realizacji<input type="date" name="due" defaultValue={d.due}/></label>
      <label className="pa-wide">Notatki wewnętrzne<textarea name="internal" defaultValue={d.internal}/></label>
      <label className="pa-wide">Nowy projekt tekstowy do akceptacji<textarea name="proof" maxLength={2500} rows={4} placeholder="Treść i układ graweru. Zostaw puste, jeśli nie udostępniasz projektu."/></label>
      <button type="button" onClick={()=>window.print()}><Printer size={16}/>Drukuj zapisaną kartę</button>
      <button disabled={readOnly} className="pa-solid">Zapisz zlecenie</button>
    </form>
    {!!d.history?.length&&<details><summary>Historia zlecenia</summary>{d.history.map((h,i)=><p key={i}>{h}</p>)}</details>}
  </>
}
function Pages({page,count,size,onPage,disabled}:{page:number;count:number;size:number;onPage:(page:number)=>void;disabled?:boolean}){
  if(count<=size&&!page)return null
  return <div className="pa-bar"><button disabled={disabled||!page} onClick={()=>onPage(page-1)} aria-label="Poprzednia strona"><ChevronLeft size={17}/></button>
    <span>Strona {page+1} z {Math.ceil(count/size)}</span>
    <button disabled={disabled||(page+1)*size>=count} onClick={()=>onPage(page+1)} aria-label="Następna strona"><ChevronRight size={17}/></button>
  </div>
}
function Inbox({inbox,disabled,send,onPage}:{inbox:ContactPage;disabled:boolean;send:Send;onPage:(n:number)=>void}){
  return <section>
    <h2>Wiadomości z formularza ({inbox.total})</h2>
    <p>{inbox.total?'Tylko właściciel widzi te zgłoszenia testowe. Przycisk „Odpowiedz” otwiera program pocztowy.':'Nie ma jeszcze wiadomości.'}</p>
    {inbox.messages.map(m=><article key={m.id} className="pa-contact">
      <div className="pa-bar">
        <div>
          <strong>{m.name||m.email}</strong>
          {m.name&&<p>{m.email}</p>}
          <small><time dateTime={m.createdAt}>{date(m.createdAt)}</time></small>
        </div>
        <div className="pa-tools">
          <a className="pa-btn" href={'mailto:'+encodeURIComponent(m.email).replace('%40','@')}><Mail size={16}/>Odpowiedz</a>
          <button disabled={disabled} onClick={()=>{
            if(window.confirm('Trwale usunąć tę wiadomość ze skrzynki?'))send('deleteContact',{id:m.id,revision:inbox.revision})
          }}><Trash2 size={16}/>Usuń</button>
        </div>
      </div>
      <pre>{m.message}</pre>
    </article>)}
    <Pages page={inbox.page} count={inbox.total} size={inbox.size} onPage={onPage} disabled={disabled}/>
  </section>
}
function Content({cms,send,disabled}:{cms:CMS;send:Send;disabled:boolean}){
  return <form className="pa-grid" onSubmit={e=>send('cms',{input:Object.fromEntries(fields(e))})}>
    <label className="pa-wide">Pasek informacyjny<input name="notice" maxLength={120} defaultValue={cms.notice}/></label>
    <label className="pa-wide">Tytuł strony głównej<input name="heroTitle" maxLength={95} defaultValue={cms.heroTitle}/></label>
    <label className="pa-wide">Wprowadzenie<textarea name="heroDescription" maxLength={220} defaultValue={cms.heroDescription}/></label>
    <label className="pa-wide">Dodatkowe informacje na stronie kontaktowej<textarea name="contact" maxLength={1800} defaultValue={cms.contact}/></label>
    <label className="pa-wide">FAQ · wpisz po jednej parze „pytanie | odpowiedź” w każdym wierszu. Na stronie pojawią się pierwsze cztery pytania.<textarea name="faq" maxLength={8000} rows={6} defaultValue={cms.faq}/></label>
    <p>Puste pola przywracają tekst domyślny.</p><button disabled={disabled} className="pa-solid">Zapisz treści</button>
  </form>
}
function ImportForm({send,disabled,preview}:{send:Send;disabled:boolean;preview:(source:string)=>Promise<ImportReport|undefined>}){
  const [report,setReport]=useState<ImportReport>()
  const [source,setSource]=useState('')
  const [error,setError]=useState('')
  const [loading,setLoading]=useState(false)
  const template='product_id;sku;name;category;subcategory;label;image;retail_gross_pln;availability;ean;sport;description\r\n'
  return <>
    <div className="pa-bar">
      <h2>Aktualizacja katalogu</h2>
      <a className="pa-btn" download="szablon.csv" href={'data:text/csv;charset=utf-8,'+encodeURIComponent('\uFEFF'+template)}><Download size={16}/>Pobierz szablon</a>
    </div>
    <p>Wgraj CSV w kodowaniu UTF-8 do 3 MB. Dla istniejących pozycji wystarczy kolumna sku oraz zmieniane pola. Puste komórki zachowują poprzednie wartości. Import nie usuwa brakujących produktów. W pliku przeglądu cen uzupełnij wyłącznie zatwierdzone kwoty w kolumnie retail_gross_pln. Kolumna orientacyjna jest ignorowana.</p>
    <label className="pa-file"><FileUp size={20}/> Wybierz plik CSV<input type="file" accept=".csv,text/csv" disabled={loading} onChange={async event=>{
      setError('');setReport(undefined)
      const file=event.target.files?.[0]
      if(!file)return
      if(file.size>3000000)return setError('Podziel plik na części do 3 MB.')
      setLoading(true)
      try{
        const data=await file.text()
        setSource(data);setReport(await preview(data))
      }catch{setError('Nie udało się odczytać pliku.')}
      finally{setLoading(false)}
    }}/></label>
    {error&&<p role="alert">{error}</p>}
    {report&&<>
      <h3>Podgląd · {report.rows} wierszy</h3>
      <div className="pa-note">Nowe warianty {report.added} · Zmienione {report.updated} · Bez zmian {report.unchanged} · Zablokowane {report.locked} · Bez ceny {report.unknown} · Poza plikiem {report.missing}</div>
      {report.errors.length>0?<><h3>Import wstrzymany · pierwszych 50 błędów</h3>{report.errors.map(e=><p key={e}>{e}</p>)}</>:
        <form className="pa-grid" onSubmit={event=>{const f=fields(event);send('import',{csv:source,prices:f.has('prices'),confirmed:f.has('confirmed')})}}>
          {report.details.length>0&&<div className="pa-wide pa-diff">{report.details.map((l,i)=><p key={i}>{l}</p>)}{report.details.length===100&&<p>Pokazano 100 zmian.</p>}</div>}
          {report.hasPrices&&<label className="pa-check pa-wide"><input type="checkbox" required name="prices"/>Potwierdzam detaliczne ceny brutto w PLN.</label>}
          {!!report.suspicious&&<label className="pa-check pa-wide"><input type="checkbox" required name="confirmed"/>Akceptuję zmiany cen powyżej 30% ({report.suspicious}).</label>}
          <button className="pa-solid" disabled={disabled||report.added+report.updated===0}>Zastosuj zmiany</button>
        </form>}
    </>}
  </>
}
export default function Admin(){
  const [data,setData]=useState<Panel>()
  const [tab,setTab]=useState<View>('Przegląd')
  const [busy,setBusy]=useState(true)
  const [message,setMessage]=useState('')
  const [error,setError]=useState('')
  const [query,setQuery]=useState(new URLSearchParams())
  const [row,setRow]=useState<Row|'new'>()
  const [draft,setDraft]=useState<Draft>()
  const [inbox,setInbox]=useState<ContactPage>()
  const seq=useRef(0)
  function clearSession(){
    setRow(undefined);setDraft(undefined);setInbox(undefined);setData(undefined);setTab('Przegląd')
  }
  async function load(params=query,contactPage?:number){
    const ref=++seq.current
    setBusy(true);setError('');setQuery(params)
    try{
      const url=contactPage===undefined?'/api/admin?'+params:'/api/admin?contacts=1&page='+contactPage
      const res=await fetch(url,{cache:'no-store'})
      const json=await res.json()
      if(ref!==seq.current)return
      if(res.status===401||(contactPage!==undefined&&res.status===403)){clearSession();return}
      if(!res.ok)throw new Error(json.error)
      if(contactPage===undefined)setData(json)
      else setInbox(json)
    }catch(e){if(ref===seq.current)setError(e instanceof Error?e.message:'Błąd połączenia.')}
    finally{if(ref===seq.current)setBusy(false)}
  }
  useEffect(()=>{void load(new URLSearchParams())},[])
  function filters(object:Record<string,string|number|boolean>){
    const p=new URLSearchParams(query)
    for(const [k,v] of Object.entries(object))if(v)p.set(k,String(v));else p.delete(k)
    void load(p)
  }
  async function send(action:string,params:Record<string,unknown>):Promise<ImportReport|undefined>{
    setBusy(true);setError('');setMessage('')
    try{
      const res=await fetch('/api/admin',{method:'POST',headers:{'Content-Type':'application/json','x-pm-panel':'1'},
        body:JSON.stringify({action,revision:action==='draft'?data?.draftRevision:data?.revision,...params})})
      const result=await res.json()
      if(!res.ok){
        if(res.status===401||(action==='deleteContact'&&res.status===403))clearSession()
        throw new Error(result.error)
      }
      if(action==='preview')return result
      if(action==='logout'||action==='login'){clearSession();await load(new URLSearchParams());return}
      setRow(undefined);setDraft(undefined)
      if(action==='deleteContact'){
        setMessage('Usunięto wiadomość.')
        setInbox(undefined)
        await load(query,inbox?.page??0)
        return
      }
      setMessage(action==='partner'?'Zaktualizowano ofertę. Liczba wariantów dostawcy '+result.count+'.':action==='import'?'Import zakończony. Zmienione warianty '+result.updated+', dodane '+result.added+'.':'Zapisano zmiany.')
      await load()
    }catch(e){setError(e instanceof Error?e.message:'Błąd połączenia.')}
    finally{setBusy(false)}
  }
  const alert=error?<div className="pa-error" role="alert">{error}</div>:null
  if(!data)return <div className="pa pa-login">
    <div className="pa-picture"/>
    <section>
      <LockKeyhole size={28} color="#927038"/>
      <h1>Panel pracowni</h1>
      <p>Strefa dla pracowników Puchary i Medale.</p>
      <form onSubmit={e=>{const f=fields(e);void send('login',{key:f.get('key')})}}>
        <label>Klucz dostępu<input name="key" type="password" autoComplete="current-password" required maxLength={512}/></label>
        {alert}
        <button className="pa-solid" disabled={busy}>{busy?'Łączenie…':'Zaloguj się'} <ArrowRight size={17}/></button>
      </form>
      <Link href="/">Wróć do sklepu</Link>
    </section>
  </div>
  const allowed=areas[data.role]
  const disabled=busy||data.mode==='readonly'
  const metrics=[
    ['Modele',data.count],['Warianty',data.variants],['Bez potwierdzonej ceny',data.unknown],
    ['Kategorie',data.categories],['Brak zdjęcia',data.photosMissing],['Archiwum',data.archived],
    ...(allowed.includes('orders')?[['Zlecenia w widoku',data.draftCount],['Nowe w widoku',data.pending]]:[])
  ]
  function search(order:boolean){
    const key=order?'draftQuery':'q'
    return <form className="pa-search" onSubmit={e=>{
      const f=fields(e)
      if(order)filters({draftQuery:String(f.get(key)),draftPage:0,personal:f.has('personal'),due:f.has('due')})
      else filters({q:String(f.get(key)),page:0,archived:f.has('archived'),unknown:f.has('unknown')})
    }}>
      <input type="search" defaultValue={query.get(key)||''} name={key} aria-label="Szukaj" placeholder={order?'Numer, SKU, usługa lub status':'Nazwa, kategoria lub SKU'}/>
      {(order?[['personal','Personalizacja'],['due','Według terminu']]:[['unknown','Bez ceny'],['archived','Archiwum']]).map(([k,label])=>
        <label key={k} className="pa-check"><input type="checkbox" name={k} defaultChecked={query.has(k)}/>{label}</label>)}
      <button disabled={busy}><Search size={16}/>Szukaj</button>
    </form>
  }
  return <div className="pa pa-screen">
    <div className="pa-bar"><div><p>{roleNames[data.role]} · Wersja testowa</p><h1>Panel pracowni</h1></div>
      <div className="pa-tools"><button aria-label="Odśwież" disabled={busy} onClick={()=>void load(query,tab==='Wiadomości'?inbox?.page??0:undefined)}><RotateCw size={17}/></button>
      <button disabled={busy} onClick={()=>void send('logout',{})}><LogOut size={15}/>Wyloguj</button></div>
    </div>
    <nav>{tabs.filter(t=>t==='Wiadomości'?data.role==='owner':t==='Przegląd'||allowed.includes(t==='Treści'?'cms':t==='Zlecenia'?'orders':'catalog')).map(t=>
      <button key={t} aria-current={tab===t?'page':undefined} disabled={busy&&(tab==='Wiadomości'||t==='Wiadomości')} onClick={()=>{
        setTab(t);setMessage('');setError('');setInbox(undefined)
        if(t==='Wiadomości')void load(query,0)
      }}>{t}</button>)}</nav>
    {message&&<div role="status" className="pa-note">{message}</div>}
    {!row&&!draft&&alert}
    {data.mode==='readonly'&&<div className="pa-note">Tryb odczytu. Zapis wymaga połączenia z bazą lub prywatnym magazynem.</div>}
    {tab==='Przegląd'&&<>
      <div className="pa-metrics">{metrics.map(([key,n])=><div key={key}><p>{key}</p><strong>{n}</strong></div>)}</div>
      {data.partner&&allowed.includes('catalog')&&<section>
        <div className="pa-bar"><h2>Synchronizacja z Tryumf</h2>
          {data.role==='owner'&&<button type="button" className="pa-solid" disabled={disabled} onClick={()=>send('partner',{})}><RotateCw size={16}/>Odśwież ofertę</button>}
        </div>
        <p>Codziennie aktualizujemy ceny detaliczne i dostępność. Zablokowane modele pozostają bez zmian.</p>
        {data.partnerReport&&<p>Stan magazynu z {date(data.partnerReport.at)} · {data.partnerReport.count} wariantów w ofercie dostawcy · {data.partnerReport.unmatched} symboli bez karty · {data.partnerReport.missing} wariantów sklepu bez nowego stanu.</p>}
      </section>}
      <section><h2>Środowisko testowe</h2>
        <p>Magazyn danych · {storages[data.mode]}<br/>Źródło CSV · {data.partner?'automatyczne':data.feed?'skonfigurowane':'import ręczny'}<br/>Sprzedaż i płatności · wyłączone</p>
        {allowed.includes('catalog')&&<><h2>Ostatnie działania w katalogu</h2>
          {data.audit.length?data.audit.map((a,i)=><p key={i}>{date(a.at)} · {a.message}</p>):<p>Nie zapisano jeszcze zmian w panelu.</p>}</>}
      </section>
    </>}
    {tab==='Produkty'&&<section>
      <div className="pa-bar"><h2>Modele ({data.total})</h2><div className="pa-tools">
        <a className="pa-btn" download="produkty.csv" href={'/api/admin?export='+1}><Download size={16}/>Eksport CSV</a>
        <button className="pa-solid" disabled={disabled} onClick={()=>setRow('new')}><Plus size={16}/>Nowy model</button>
      </div></div>
      {search(false)}
      {data.products.map(r=>{
        const p=r.product,v=p.variants.find(v=>query.get('q')&&split(v.sku).includes(split(query.get('q')!)))||p.variants[0]
        return <button key={p.id} className="pa-list" onClick={()=>setRow(r)}>
          {v.image?<img width="52" height="64" src={v.image} loading="lazy" alt=""/>:<span/>}
          <span><b>{p.name}</b><small>{v.sku} · {p.category} · Warianty {p.variants.length}{r.flags?.locked?' · Blokada importu':''}{r.flags?.archived?' · Archiwum':''}</small></span>
          <span>{money(v.price)}</span><ChevronRight size={16}/>
        </button>
      })}
      {!data.products.length&&<p>Nie znaleziono modeli w tym widoku.</p>}
      <Pages page={Number(query.get('page'))} count={data.total} size={12} onPage={page=>filters({page})}/>
    </section>}
    {tab==='Import CSV'&&<section><ImportForm key={data.revision} preview={csv=>send('preview',{csv})} send={send} disabled={disabled}/></section>}
    {tab==='Zlecenia'&&<section>
      <h2>Szkice i wyceny ({data.draftCount})</h2>{search(true)}
      {!data.drafts.length&&<p>Brak zleceń w tym widoku.</p>}
      {data.drafts.map(d=><button key={d.id} className="pa-list" onClick={()=>setDraft(d)}>
        <span>{d.items.length} poz.</span><span>{d.id}<small>{date(d.createdAt)} · {d.kind==='order'?'Zamówienie':'Wycena'} · {d.status}</small></span>
        <span>{d.production}</span><ChevronRight size={16}/>
      </button>)}
      <Pages page={Number(query.get('draftPage'))} count={data.draftCount} size={10} onPage={draftPage=>filters({draftPage})}/>
    </section>}
    {tab==='Wiadomości'&&data.role==='owner'&&(inbox
      ?<Inbox inbox={inbox} send={send} disabled={disabled} onPage={page=>void load(query,page)}/>
      :busy&&<p role="status">Wczytywanie wiadomości…</p>)}
    {tab==='Treści'&&<section key={data.revision}><h2>Treści sklepu</h2><Content cms={data.cms} send={send} disabled={disabled}/></section>}
    {tab==='Historia cen'&&<section>
      <h2>Ostatnie zmiany cen brutto</h2>
      <form className="pa-search" onSubmit={e=>filters({q:String(fields(e).get('sku')),page:0})}>
        <input type="search" name="sku" aria-label="Symbol produktu" placeholder="SKU" defaultValue={query.get('q')||''}/><button>Szukaj</button>
      </form>
      {data.history.length?data.history.map((h,i)=><p key={i}>{date(h.at)} · <b>{h.sku}</b> · {money(h.before)} → {money(h.after)} · {h.origin}</p>):<p>Brak zarejestrowanych zmian dla tego filtra.</p>}
    </section>}
    {row&&<Dialog title={row==='new'?'Nowy model':'Edycja modelu'} close={()=>{setRow(undefined);setError('')}}>
      <ProductForm query={query.get('q')||''} row={row==='new'?undefined:row} readOnly={disabled} send={send}/>{alert}
    </Dialog>}
    {draft&&<Dialog title={'Karta zlecenia · '+draft.id} close={()=>{setDraft(undefined);setError('')}}>
      <DraftForm draft={draft} role={data.role} send={send} readOnly={disabled}/>{alert}
    </Dialog>}
  </div>
}
