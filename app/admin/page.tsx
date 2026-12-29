'use client'
import {useEffect,useRef,useState,type FormEvent,type ReactNode} from 'react'
import {ArrowRight,ChevronLeft,ChevronRight,Download,FileUp,LockKeyhole,LogOut,Plus,Printer,RotateCw,Search,X} from 'lucide-react'
import {carriers,type Rules} from '../../lib/pricing'
import Link from 'next/link'
import type {CMS} from '../../lib/store'
import type {ImportReport} from '../../tools/sync'
import {areas,categories,statuses,delivery,production,type Panel} from '../../tools/sync-ui'
import './admin.css'

const tabs=['Przegląd','Produkty','Import CSV','Zlecenia','Treści','Historia cen','Ceny i dostawa'] as const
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
    <div className="pa-note">Test płatności · {d.payment||"wycena"} · {money(d.summary?.sum??null)} · {d.production} · {d.delivery}</div>
    {d.contact&&<p>{Object.values(d.contact).filter(Boolean).join(' · ')}</p>}
    {d.files?.map((id,i)=><a key={id} href={'/api/admin?file='+id} className="pa-btn" download>Załącznik {i+1}</a>)}
    <a className="pa-btn" href={'data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(d,null,2))} download={d.id+'.json'}>Eksport zlecenia</a>
    {d.notes&&<p>{d.notes}</p>}
    {d.items.map((item,i)=><div className="pa-line" key={i}>
      {item.image&&<img src={item.image} alt={item.name} width="80" height="100"/>}
      <div><strong>{item.qty} × {item.name}</strong><p>{item.sku} · {item.label} · {money(item.price)} za szt.</p>
        {item.personal&&<><b>{item.personal.method} · {item.personal.font}</b><p>{Object.entries(item.personal.extras||{}).filter(([,v])=>v).map(row=>row.join(' · ')).join(', ')}</p><pre>{[item.personal.text,...item.personal.names||[]].join('\n')}</pre>{item.personal.logo&&<p>Logo dołączone w załącznikach.</p>}</>}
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
function Pages({page,count,size,onPage}:{page:number;count:number;size:number;onPage:(page:number)=>void}){
  if(count<=size&&!page)return null
  return <div className="pa-bar"><button disabled={!page} onClick={()=>onPage(page-1)} aria-label="Poprzednia strona"><ChevronLeft size={17}/></button>
    <span>Strona {page+1} z {Math.ceil(count/size)}</span>
    <button disabled={(page+1)*size>=count} onClick={()=>onPage(page+1)} aria-label="Następna strona"><ChevronRight size={17}/></button>
  </div>
}
function Content({cms,send,disabled}:{cms:CMS;send:Send;disabled:boolean}){
  const [slug,select]=useState('regulamin')
  const [texts,set]=useState(cms.pages||{})
  return <form className="pa-grid" onSubmit={e=>{const f=fields(e);const gallery=f.getAll('picture');f.delete('picture');send('cms',{input:{...Object.fromEntries(f),pages:texts,gallery}})}}>
    <label className="pa-wide">Strona do edycji<select value={slug} onChange={e=>select(e.target.value)}>{['regulamin','polityka-prywatnosci','cookies','reklamacje','zwroty','dostawa-i-platnosci','o-nas','pracownia','partner','personalizacja','realizacje','grawerowanie','dla-szkol','dla-klubow','dla-firm','dla-organizatorow','indywidualne','kontakt','katalogi','blog','budzet-medali','puchary-na-turniej','zawody-szkolne','tekst-na-statuetke','logo-do-graweru'].map(n=><option key={n}>{n}</option>)}</select></label>
    <label className="pa-wide">Tekst strony (pierwszy akapit jest też opisem SEO)<textarea rows={7} maxLength={30000} value={texts[slug]||''} onChange={e=>set({...texts,[slug]:e.target.value})}/></label>
    <label className="pa-wide">Godziny otwarcia<input name="hours" defaultValue={cms.hours} maxLength={200}/></label>
    <label className="pa-wide">Zdjęcie główne (ścieżka lokalna)<input name="heroImage" defaultValue={cms.heroImage}/></label>
    {['Medale','Puchary','Statuetki','Trofea'].map((m,i)=><label key={m}>Realizacje · {m}<input name="picture" defaultValue={cms.gallery?.[i]} placeholder="/firma/…"/></label>)}
    <label className="pa-wide">Pasek informacyjny<input name="notice" maxLength={120} defaultValue={cms.notice}/></label>
    <label className="pa-wide">Tytuł strony głównej<input name="heroTitle" maxLength={95} defaultValue={cms.heroTitle}/></label>
    <label className="pa-wide">Wprowadzenie<textarea name="heroDescription" maxLength={220} defaultValue={cms.heroDescription}/></label>
    <label className="pa-wide">Dodatkowe informacje na stronie kontaktowej<textarea name="contact" maxLength={1800} defaultValue={cms.contact}/></label>
    <label className="pa-wide">FAQ · w każdym wierszu jedno pytanie i odpowiedź rozdzielone znakiem |<textarea name="faq" maxLength={8000} rows={6} defaultValue={cms.faq}/></label>
    <p>Puste pola przywracają tekst domyślny.</p><button disabled={disabled} className="pa-solid">Zapisz treści</button>
  </form>
}
function ImportForm({send,disabled,preview,feed}:{feed?:()=>Promise<{source:string}|undefined>;send:Send;disabled:boolean;preview:(source:string)=>Promise<ImportReport|undefined>}){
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
    {feed&&<button disabled={loading} onClick={async()=>{const r=await feed();if(r){setSource(r.source);setReport(await preview(r.source))}}}>Pobierz i sprawdź źródło Tryumf</button>}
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
  const seq=useRef(0)
  async function load(params=query){
    const ref=++seq.current
    setBusy(true);setError('');setQuery(params)
    try{
      const res=await fetch('/api/admin?'+params,{cache:'no-store'})
      const json=await res.json()
      if(ref!==seq.current)return
      if(res.status===401){setData(undefined);setRow(undefined);setDraft(undefined);return}
      if(!res.ok)throw new Error(json.error)
      setData(json)
    }catch(e){if(ref===seq.current)setError(e instanceof Error?e.message:'Błąd połączenia.')}
    finally{if(ref===seq.current)setBusy(false)}
  }
  useEffect(()=>{void load(new URLSearchParams())},[])
  function filters(object:Record<string,string|number|boolean>){
    const p=new URLSearchParams(query)
    for(const [k,v] of Object.entries(object))if(v)p.set(k,String(v));else p.delete(k)
    void load(p)
  }
  async function send(action:'feed',params:Record<string,unknown>):Promise<{source:string}|undefined>
  async function send(action:string,params:Record<string,unknown>):Promise<ImportReport|undefined>
  async function send(action:string,params:Record<string,unknown>){
    setBusy(true);setError('');setMessage('')
    try{
      const res=await fetch('/api/admin',{method:'POST',headers:{'Content-Type':'application/json','x-pm-panel':'1'},
        body:JSON.stringify({action,revision:action==='draft'?data?.draftRevision:data?.revision,...params})})
      const result=await res.json()
      if(!res.ok){if(res.status===401){setRow(undefined);setDraft(undefined);setData(undefined)}throw new Error(result.error)}
      if(action==='preview'||action==='feed')return result
      setRow(undefined);setDraft(undefined)
      if(action==='logout'||action==='login'){setTab('Przegląd');setData(undefined);await load(new URLSearchParams());return}
      setMessage(action==='import'?'Import zakończony. Zmienione warianty '+result.updated+', dodane '+result.added+'.':'Zapisano zmiany.')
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
      <div className="pa-tools"><button aria-label="Odśwież" disabled={busy} onClick={()=>void load()}><RotateCw size={17}/></button>
      <button disabled={busy} onClick={()=>void send('logout',{})}><LogOut size={15}/>Wyloguj</button></div>
    </div>
    <nav>{tabs.filter((_,i)=>!i||allowed.includes(i===4?'cms':i===3?'orders':'catalog')).map(t=>
      <button key={t} aria-current={tab===t?'page':undefined} onClick={()=>{setTab(t);setMessage('');setError('')}}>{t}</button>)}</nav>
    {message&&<div role="status" className="pa-note">{message}</div>}
    {!row&&!draft&&alert}
    {data.mode==='readonly'&&<div className="pa-note">Tryb odczytu. Zapis wymaga połączenia z bazą lub prywatnym magazynem.</div>}
    {tab==='Przegląd'&&<>
      <div className="pa-metrics">{metrics.map(([key,n])=><div key={key}><p>{key}</p><strong>{n}</strong></div>)}</div>
      {data.stats&&<section><h2>Udane symulacje płatności</h2><p>{data.stats.count} zamówień · łącznie {money(data.stats.sum)} · średni koszyk {money(data.stats.count?Math.round(data.stats.sum/data.stats.count):0)}</p>
      {data.stats.top.map(([sku,n])=><p key={sku}><meter min="0" max={data.stats!.top[0][1]} value={n}/> {sku} · {n} szt.</p>)}</section>}
      <section><h2>Środowisko testowe</h2>
        <p>Magazyn danych · {storages[data.mode]}<br/>Źródło CSV · {data.feed?'skonfigurowane':'import ręczny'}<br/>Pełny import · {data.lastSync?date(data.lastSync):"brak danych"}<br/>Sprzedaż rzeczywista wyłączona</p>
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
    {tab==='Import CSV'&&<section><ImportForm feed={data.feed?()=>send('feed',{}):undefined} key={data.revision} preview={csv=>send('preview',{csv})} send={send} disabled={disabled}/></section>}
    {tab==='Zlecenia'&&<section>
      <h2>Szkice i wyceny ({data.draftCount})</h2>{search(true)}
      {!data.drafts.length&&<p>Brak zleceń w tym widoku.</p>}
      {data.drafts.map(d=><button key={d.id} className="pa-list" onClick={()=>setDraft(d)}>
        <span>{d.items.length} poz.</span><span>{d.id}<small>{date(d.createdAt)} · {d.kind==='order'?'Zamówienie':'Wycena'} · {d.status}</small></span>
        <span>{d.production}</span><ChevronRight size={16}/>
      </button>)}
      <Pages page={Number(query.get('draftPage'))} count={data.draftCount} size={10} onPage={draftPage=>filters({draftPage})}/>
    </section>}
    {tab==='Treści'&&<section key={data.revision}><h2>Treści sklepu</h2><Content cms={data.cms} send={send} disabled={disabled}/></section>}
    {tab==='Ceny i dostawa'&&<section key={data.revision}><RulesForm rules={data.rules||{}} send={send} disabled={disabled}/></section>}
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

function RulesForm({rules,send,disabled}:{rules:Rules;send:Send;disabled:boolean}){
 const num=(v:number|undefined)=>v==null?'':v/100
 const [error,warn]=useState('')
 return <><h2>Ceny i dostawa</h2><p>Kwoty brutto w złotych. Puste pole kosztu wymaga wyceny. Rabaty kodowe i ilościowe nie sumują się. Stosujemy wyższy.</p>
 <form className="pa-grid" onSubmit={e=>{
  const f=fields(e)
  const amount=(key:string)=>price(f.get(key))??undefined
  const n=(key:string)=>f.get(key)?Number(f.get(key)):undefined
  function map(key:string){return Object.fromEntries(String(f.get(key)).split('\n').filter(Boolean).map(row=>{
   const [id,v]=row.split('|')
   if(!id||!v||!Number.isFinite(+v))throw Error()
   return [id.trim(),+v]
  }))}
  try{send('rules',{input:{margin:n('margin'),category:map('category'),product:map('product'),promo:map('promo'),code:f.get('code'),percent:n('percent'),minimum:n('minimum'),discount:n('discount'),round:amount('round'),free:amount('free'),personal:amount('personal'),shipping:Object.fromEntries(carriers.slice(1).map(c=>[c,amount(c)]))}})}
  catch{warn('Sprawdź format wpisów i wartości procentowe.')}
 }}>
 <label>Marża globalna (%)<input type="number" step=".01" min="0" max="95" name="margin" defaultValue={rules.margin}/></label>
 <label>Zaokrąglenie do wielokrotności (zł)<input type="number" min=".01" step=".01" name="round" defaultValue={num(rules.round)}/></label>
 <p className="pa-wide">Marża od ceny bazowej według wzoru cena bazowa / (1 − marża). Model ma pierwszeństwo przed kategorią. Blokada importu wyłącza marżę. Wpisz po jednej parze w wierszu, np. Puchary|10 lub 2100|5.</p>
 {(['category','product','promo'] as const).map((k,i)=><label key={k}>{['Marża według kategorii','Marża według ID modelu','Obniżka według ID modelu'][i]} (%)<textarea rows={3} name={k} defaultValue={Object.entries(rules[k]||{}).map(v=>v.join('|')).join('\n')}/></label>)}
 <label>Kod rabatowy<input name="code" defaultValue={rules.code}/></label>
 {(['percent','minimum','discount'] as const).map((k,i)=><label key={k}>{['Rabat z kodem (%)','Próg sztuk','Rabat ilościowy (%)'][i]}<input type="number" step={i===1?1:0.01} max={i===1?99999:95} min="1" name={k} defaultValue={rules[k]}/></label>)}
 {['personal','free',...carriers.slice(1)].map((k,i)=><label key={k}>{['Personalizacja / szt.','Darmowa dostawa od'][i]||k}<input name={k} type="number" step=".01" min="0" defaultValue={num(i===0?rules.personal:i===1?rules.free:rules.shipping?.[k])}/></label>)}
 <label className="pa-wide pa-check"><input type="checkbox" required/>Potwierdzam reguły dla całej oferty testowej.</label>
 {error&&<p role="alert">{error}</p>}<button disabled={disabled} className="pa-solid">Zapisz reguły</button>
 </form></>
}
