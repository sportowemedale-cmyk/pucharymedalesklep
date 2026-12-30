'use client'

import Link from 'next/link'
import {useRouter,useSearchParams} from 'next/navigation'
import {useEffect,useMemo,useRef,useState,type FormEvent} from 'react'
import {AlignCenter,AlignLeft,AlignRight,Check,ChevronDown,ChevronLeft,ChevronRight,FileSpreadsheet,Maximize2,PenLine,ShoppingCart,Trophy,Undo2} from 'lucide-react'
import type {Line,Personal,Product,Variant} from '../types'
import {aligns,availability,fonts,maxName,maxNote,maxRows,maxText,methods,money,total,unitPrice,validQty,isCup,inscriptionLabel,inscriptionPrice,inscriptionFee,salePrice,needsQuote} from '../lib/shopCommon'
import {Crumbs,Dialog,Logo,Notice,Qty,productLink,useCart} from './ShopBase'
import {Photo} from './Photo'
import {PodiumPreview} from './PodiumPreview'
import {Compare} from './Compare'
import {inStock,stockLabel} from '../lib/common'
import {DiplomaForm} from './DiplomaForm'
import {caseId,diplomaId} from '../lib/diplomas'
import {Favorite} from './Favorite'

import {canSelect,displayLabel,groupVariants,packSize,summaryLabel,variantName,type ChoiceGroup} from '../lib/variantChoices'
import styles from './Purchase.module.css'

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
        {more&&<span className={styles.pictureCount}>{selected+1} / {images.length}</span>}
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

function TextOptions({personal:p,patch,qty,resize,label,pack,fee}:{label:string;fee:number;pack?:boolean;personal:Personal;patch:(v:Partial<Personal>)=>void;qty:number;resize:(qty:number,names?:string[])=>void}){
  const [err,setErr]=useState(''), [active,focus]=useState(0)
  const nameIndex=Math.min(active,qty-1)
  const names=p.names
  async function load(f:File){
    try{
      if(f.size>100_000||!/\.csv$/i.test(f.name))throw new Error()
      const {default:csv}=await import('papaparse')
      const parsed=csv.parse<string[]>((await f.text()).replace(/^\uFEFF/,''),{skipEmptyLines:'greedy'})
      const rows=parsed.data.map(r=>r.map(s=>s.trim()).filter(Boolean).join(' '))
      if(parsed.errors.some(e=>e.code!=='UndetectableDelimiter')||!rows.length||rows.length>maxRows||
         rows.some(s=>!s||s.length>maxName||s.includes('\u0000'))) throw new Error()
      resize(rows.length,rows);focus(0);setErr('')
    }catch{setErr('Sprawdź plik CSV. Przyjmujemy od 1 do '+maxRows+' wierszy o długości do '+maxName+' znaków, bez nagłówka, w UTF-8.')}
  }
  return <section className="sh-editor sh-stack">
    <label className="sh-field">
      <span className={styles.fieldLabel}><span>{label} · {qty} {pack?'opak.':'szt.'}</span>
        {fee>0&&<b className={styles.fee}>+{money(fee)}</b>}</span>
      <textarea value={p.text} rows={2} maxLength={maxText} placeholder={names?'Tekst wspólny dla wszystkich sztuk':'Wpisz treść, np. I miejsce'} onChange={e=>patch({text:e.target.value})}/>
    </label>
    <details open={!!names||!!p.logo||p.font!==initial.font||p.align!==initial.align}>
      <summary>Wygląd napisu, logo{!pack&&' i osobne napisy'}</summary>
      <div className="sh-stack">
      <label className="sh-field">Rodzaj personalizacji
        <select value={p.method} onChange={e=>patch({method:e.target.value})}>{methods.map(m=><option key={m}>{m}</option>)}</select>
      </label>
    <div className="sh-row sh-align">
      <label className="sh-field">Krój pisma<select value={p.font} onChange={e=>patch({font:e.target.value})}>{fonts.map(f=><option key={f}>{f}</option>)}</select></label>
      <div className="sh-field">Wyrównanie<div className="sh-toggle">
        {[AlignLeft,AlignCenter,AlignRight].map((Icon,i)=><button key={i} type="button" aria-pressed={p.align===aligns[i]}
          aria-label={['Wyrównaj do lewej','Wyśrodkuj','Wyrównaj do prawej'][i]} onClick={()=>patch({align:aligns[i]})}><Icon size={18}/></button>)}
      </div></div>
    </div>
    {(!pack||names)&&<div className="sh-stack-xs">
      {qty<=maxRows?<label className="sh-check">
        <input type="checkbox" checked={!!names} onChange={e=>patch({names:e.target.checked?Array.from({length:qty},()=>''):undefined})}/>
        Dodaj osobny napis dla każdej sztuki
      </label>:<small>Osobne napisy można dopisać do {maxRows} sztuk jednocześnie.</small>}
      {names&&<div className="sh-names">
        {names.map((s,i)=><label className="sh-row" key={i}><span>{i+1}.</span>
          <input aria-label={label+', napis na sztuce '+(i+1)} placeholder="Miejsce lub nazwisko" maxLength={maxName} value={s} onFocus={()=>focus(i)}
            onChange={e=>patch({names:names.map((v,j)=>i===j?e.target.value:v)})}/>
        </label>)}
      </div>}
      <label className="sh-file sh-link"><FileSpreadsheet size={16}/> Importuj napisy z CSV
        <input type="file" accept=".csv,text/csv" onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)void load(f)}}/>
      </label>
      <small>Jeden wiersz na sztukę, bez nagłówków. Import zastąpi napisy i ustawi liczbę sztuk.</small>
      {err&&<Notice role="alert">{err}</Notice>}
    </div>}
    <Logo value={p.logo} onChange={logo=>patch({logo})}/>
    <div className="sh-stack-xs">
      <div className="sh-plate">
        {p.logo&&<img src={p.logo} alt="Logo"/>}
        <p style={{textAlign:p.align,fontFamily:p.font===fonts[1]?'inherit':'Georgia, serif',fontStyle:p.font===fonts[2]?'italic':'normal'}}>{[p.text,names?.[nameIndex]].filter(Boolean).join('\n')||'Twoja dedykacja'}</p>
      </div>
      <small>Wizualizacja poglądowa{names?' · sztuka '+(nameIndex+1)+' z '+qty:''}. Pracownia potwierdzi wygląd napisu przed wykonaniem.</small>
    </div>
    </div></details>
  </section>
}

type Draft={qty:number;personal?:Personal;note?:string}
type Picks=Record<string,Draft>
type OptionProps={
  product:Product;group:ChoiceGroup;v:Variant;draft?:Draft;active:boolean;single:boolean
  show:(v:Variant)=>void;ask:(v:Variant)=>void;resize:(qty:number)=>void
}

function Option({product,group,v,draft,active,single,show,ask,resize}:OptionProps){
  const qty=draft?.qty??0
  const label=displayLabel(v,group)
  const duplicate=group.items.some(o=>o!==v&&displayLabel(o,group)===label)
  const details=duplicate?v.title:group.byColor?v.label.split(' · ').filter(s=>s!==v.specs.Kolor&&s.toLowerCase()!==group.name.toLowerCase()).join(' · '):''
  const unit=unitPrice(v,qty)
  const selectable=canSelect(v)
  const tag=variantName(v)
  return <div data-sku={v.sku} data-picked={qty>0} data-active={active} role="group" aria-label={tag}
    className={styles.choice}>
    {!single&&<button type="button" className={styles.picture} aria-label={'Pokaż zdjęcie i szczegóły, '+tag}
      aria-pressed={active} onClick={()=>show(v)}>
      <Photo src={v.image||product.cover} alt=""/>
    </button>}
    <div className={styles.caption}>
      <strong>{label}</strong>
      {details&&details!==label&&<span>{details}</span>}
      {v.pack&&<b>Opakowanie · {v.specs.Opakowanie}</b>}
      {v.sku!==label&&<span className={styles.code}>{v.sku}</span>}
    </div>
    <div className={styles.price}>
      <b>{unit===null?'Do wyceny':money(unit)}</b>
      {unit!==null&&<span> / {v.pack?'opak.':'szt.'}</span>}
    </div>
    {!inStock(v)&&<span className={styles.status}>{stockLabel(v)}</span>}
    {v.minQty&&<span className={styles.status}>Minimum {v.minQty} szt.{v.qtyStep?' · co '+v.qtyStep+' szt.':''}</span>}
    {selectable?<Qty label={tag} qty={qty} setQty={resize} min={v.minQty} step={v.qtyStep} pack={v.pack}
      allowZero={!single} max={draft?.personal?.names?maxRows:undefined}/>:
      <button type="button" className={styles.ask} onClick={()=>ask(v)}>Zapytaj o {v.price===null?'cenę':'dostępność'}</button>}
    {qty>0&&!single&&<span className={styles.mark}><Check size={17} strokeWidth={3} aria-label="Wybrano"/></span>}
  </div>
}

function Workshop({product,variant:v,ask}:{product:Product;variant:Variant;ask:(v:Variant)=>void}){
  const specs=Object.entries(v.specs).filter(([k])=>k!=='Wariant')
  return <div className={'sh-info '+styles.info}>
    <div>
      <h2>O produkcie</h2>
      <p>{product.description||[product.name,v.label,v.symbol||v.sku].filter((s,i,all)=>s&&all.indexOf(s)===i).join(' · ')}</p>
      {(product.serviceId||v.caseId||product.category==='Medale')&&<div className="matchLinks">
        {product.serviceId&&<Link href={'/produkt/'+product.serviceId}><PenLine size={17}/>Wersje z personalizacją<ChevronRight size={16}/></Link>}
        {v.caseId&&<Link href={productLink({id:v.caseId,sku:v.specs['Pasuje do etui']})}>Pasujące etui {v.specs['Pasuje do etui']}<ChevronRight size={16}/></Link>}
        {product.category==='Medale'&&<Link href="/katalog?kategoria=Wst%C4%85%C5%BCki">Wstążki do medali</Link>}
      </div>}
      <div className="sh-links">
        <Link href="/personalizacja">Personalizacja</Link><Link href="/dostawa-i-platnosci">Dostawa i płatności</Link><Link href="/zwroty">Zwroty</Link>
      </div>
      <button type="button" className="sh-btn sh-alt" onClick={()=>ask(v)}>Zapytaj o produkt · {v.sku}</button>
      {v.availability==='Cena telefoniczna'&&<a href="tel:+48667281723" className="stsSource">Zadzwoń po cenę · 667 281 723</a>}
      <p>Sklep działa w trybie testowym. Wpisuj wyłącznie dane testowe.</p>
    </div>
    <div><h2>Szczegóły wariantu {v.sku}</h2>
      <dl>
        {v.title&&<div><dt>Wariant</dt><dd>{v.title}</dd></div>}
        {specs.map(([k,val])=><div key={k}><dt>{k}</dt><dd>{val}</dd></div>)}
        {v.net!=null&&<div><dt>Cena netto</dt><dd>{money(v.net)} / {v.pack?'opak.':'szt.'}</dd></div>}
        {v.pack&&v.pieceGross!=null&&<div><dt>Cena za sztukę</dt><dd>ok. {money(v.pieceGross)} brutto</dd></div>}
        <div><dt>Dostępność{v.stockAt?' ('+new Date(v.stockAt).toLocaleDateString('pl-PL',{timeZone:'Europe/Warsaw'})+')':''}</dt><dd>{availability(v)}</dd></div>
        {v.ean&&<div><dt>EAN</dt><dd>{v.ean}</dd></div>}
      </dl>
    </div>
  </div>
}

function defaultPersonal(v:Variant):Personal{
  return {...initial,method:/nadruk|luxorjet/i.test(v.label)?'Nadruk':initial.method}
}

function ProductForm({product,sku,editing,preselect}:{product:Product;sku?:string;editing?:number;preselect:boolean}){
  const cart=useCart()
  const router=useRouter()
  const edit=editing!==undefined
  const single=edit||product.variants.length===1
  const original=edit?cart.lines[editing]:undefined
  const groups=useMemo(()=>groupVariants(product,sku),[product,sku])
  const [activeSku,setVariant]=useState(sku)
  const variant=product.variants.find(v=>v.sku===activeSku)??groups[0].items[0]
  const group=groups.find(g=>g.items.includes(variant))!
  const [picks,setPicks]=useState<Picks>(()=>single||(preselect&&sku===variant.sku)?{[variant.sku]:{qty:canSelect(variant)?original?.qty??variant.minQty??1:0,personal:original?.personal,note:original?.note}}:{})
  const [expanded,toggle]=useState(!!original?.personal)
  const [review,toggleReview]=useState(false)
  const [error,setError]=useState('')
  const errorRef=useRef<HTMLDivElement>(null)
  const editor=useRef<HTMLDivElement>(null)
  const options=useRef<HTMLHeadingElement>(null)
  const cards=useRef<HTMLDivElement>(null)
  const summary=useRef<HTMLDivElement>(null)
  const [zoom,setZoom]=useState(false)
  const variants=single?[variant]:group.items
  const selected=groups.flatMap(g=>g.items).filter(v=>picks[v.sku]?.qty>0&&canSelect(v))
  const canCustomize=product.category!=='Wstążki'||!!original?.personal
  const personalize=canCustomize&&expanded
  const podium=single?[]:group.podium
  const podiumSelected=podium.length===3&&podium.every(v=>picks[v.sku]?.qty>0)
  const podiumPartial=podium.some(v=>picks[v.sku]?.qty>0)
  const podiumQty=(v:Variant)=>Math.max(1,picks[v.sku]?.qty||0)
  const podiumLabels=podium.map(v=>displayLabel(v,group))
  const podiumDetails=podium.every(v=>podiumQty(v)===1)?'Po 1 szt. · '+podiumLabels.join(', '):
    podium.map((v,i)=>podiumQty(v)+' × '+podiumLabels[i]).join(', ')
  const chosenPodium=selected.length===3&&selected.every(v=>picks[v.sku].qty===1&&!v.pack)&&
    groups.some(g=>g.podium.length===3&&selected.every(v=>g.items.includes(v)))?selected:undefined
  const label=(v:Variant)=>summaryLabel(v,groups)
  function lineFor(v:Variant):Line{
    const draft=picks[v.sku]
    const qty=draft?.qty||v.minQty||1
    const p=draft?.personal
    const note=draft?.note?.trim()||undefined
    const personal=personalize&&p&&(p.text.trim()||p.names?.length||note||p.logo)?p:undefined
    return {id:product.id,sku:v.sku,qty,price:salePrice(product,v,qty,personal),personal,note}
  }
  const lines=selected.map(lineFor)
  const amount=total(lines)
  const podiumAmount=total(podium.map(v=>({qty:podiumQty(v),price:salePrice(product,v,podiumQty(v),lineFor(v).personal)})))
  const pieces=selected.reduce((sum,v)=>sum+packSize(v)*picks[v.sku].qty,0)
  const cup=isCup(product)
  const fees=lines.map((l,i)=>inscriptionFee(product,selected[i],l.personal)*l.qty)
  const inscriptions=fees.reduce((sum,fee)=>sum+fee,0)
  const quote=lines.some(l=>needsQuote(product,l.personal))
  const countText=pieces+' szt.'
  const sameGroup=selected.every(v=>group.items.includes(v))
  const concise=sameGroup&&(group.byHeight||group.byColor)&&!group.items[0].pack
  const summaryText=selected.map(v=>picks[v.sku].qty+' × '+(concise?displayLabel(v,group):label(v))).join('  ·  ')
  const heading=single?'Wybierz liczbę '+(variant.pack?'opakowań':'sztuk'):
    group.byColor?'Wybierz kolor i liczbę sztuk':group.byHeight?'Wybierz wysokość i liczbę '+(variant.pack?'opakowań':'sztuk'):'Wybierz wariant i ilość'

  useEffect(()=>{
    if(error){errorRef.current?.focus();errorRef.current?.scrollIntoView({block:'center'})}
  },[error])

  function show(v:Variant){
    setError('')
    if(variant.sku===v.sku)return
    if(edit){
      const prev=picks[variant.sku]
      const qty=prev&&validQty(v,prev.qty)?prev.qty:v.minQty??1
      setPicks({[v.sku]:{...prev,qty:canSelect(v)?qty:0}})
    }else window.history.replaceState(null,'',productLink({id:product.id,sku:v.sku}))
    setVariant(v.sku)
  }

  function ask(v:Variant){
    cart.setQuote(lineFor(v))
    router.push('/wycena?sku='+encodeURIComponent(v.sku))
  }

  function patch(v:Variant,changes:Partial<Personal>){
    setPicks(old=>({...old,[v.sku]:{...old[v.sku],personal:{...(old[v.sku]?.personal??defaultPersonal(v)),...changes}}}))
    setError('')
  }

  // Browsers can focus a field behind the sticky price bar without scrolling.
  function revealControl(target:HTMLElement){
    if(!target.matches('textarea, input:not([type=file]), select, button:focus-visible, summary:focus-visible, a:focus-visible'))return
    requestAnimationFrame(()=>{
      if(document.activeElement!==target)return
      const bar=summary.current
      const header=document.querySelector('.pmHead')
      const top=header&&getComputedStyle(header).position==='sticky'?Math.max(0,header.getBoundingClientRect().bottom):0
      const bottom=bar&&getComputedStyle(bar).position==='sticky'?Math.min(innerHeight,bar.getBoundingClientRect().top):innerHeight
      const rect=target.getBoundingClientRect()
      const margin=target.matches('textarea,input[type=text]')?38:8
      if(rect.top<top+8||rect.bottom>bottom-margin)target.scrollIntoView({block:'center',behavior:'instant'})
    })
  }

  // Leave the selected controls above the sticky total when it first appears.
  function revealChoices(items:Variant[]){
    requestAnimationFrame(()=>{
      if(!cards.current||!summary.current||getComputedStyle(summary.current).position!=='sticky')return
      const rows=Array.from(cards.current.children).filter(el=>items.some(v=>v.sku===el.getAttribute('data-sku')))
      if(!rows.length)return
      const bottom=summary.current.getBoundingClientRect().top-12
      const first=rows[0].getBoundingClientRect()
      const last=rows[rows.length-1].getBoundingClientRect()
      const space=first.top-(document.querySelector('header')?.getBoundingClientRect().height||0)-16
      const delta=Math.min(last.bottom-bottom,space)
      if(delta>0)window.scrollBy({top:delta,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
    })
  }
  function resize(v:Variant,qty:number,names?:string[]){
    if(qty!==0&&!validQty(v,qty))return setError('Sprawdź minimalną liczbę sztuk i wielkość opakowania.')
    const p=picks[v.sku]?.personal
    if((names||p?.names)&&qty>maxRows)return setError('Przy osobnych napisach można dodać do '+maxRows+' sztuk.')
    const nextNames=names??(p?.names&&qty?Array.from({length:qty},(_,i)=>p.names?.[i]??''):p?.names)
    show(v)
    if(qty&&!names&&!selected.length)revealChoices([v])
    setPicks(old=>({...old,[v.sku]:{...old[v.sku],qty,personal:p||names?{...(p??defaultPersonal(v)),names:nextNames}:undefined}}))
  }

  function choosePodium(){
    const next={...picks}
    for(const v of podium){
      const prev=next[v.sku]
      next[v.sku]={...prev,qty:podiumSelected?0:Math.max(prev?.qty||0,1)}
    }
    setPicks(next)
    show(podium[0])
    if(!podiumSelected)revealChoices(podium)
  }

  function jumpTo(v:Variant){
    toggleReview(false)
    show(v)
    requestAnimationFrame(()=>{
      const index=(single?[v]:groups.find(g=>g.items.includes(v))!.items).indexOf(v)
      const input=cards.current?.children[index]?.querySelector('input')
      input?.focus({preventScroll:true});input?.scrollIntoView({block:'center'})
    })
  }
  function openEditor(){
    toggleReview(false)
    toggle(true)
    requestAnimationFrame(()=>{
      editor.current?.focus({preventScroll:true});editor.current?.scrollIntoView({block:'start'})
    })
  }
  function submit(e:FormEvent){
    e.preventDefault()
    if(!lines.length||!cart.ready)return
    for(const [i,l] of lines.entries()){
      const p=l.personal
      if(p?.names&&(p.names.length!==l.qty||p.names.some(s=>!s.trim())))return setError('Uzupełnij osobne napisy dla '+label(selected[i])+'.')
      if(personalize&&picks[l.sku].personal?.method==='Własne logo'&&!p?.logo&&!l.note)return setError('Dodaj logo lub opisz je w uwagach dla '+label(selected[i])+'.')
    }
    setError('')
    if(edit){
      if(original?.id!==product.id||original?.sku!==sku)return setError('Zawartość koszyka uległa zmianie. Otwórz ponownie koszyk.')
      cart.replace(cart.lines.map((l,i)=>i===editing?lines[0]:l))
      router.push('/koszyk')
    }else if(cart.add(lines)){
      setPicks(single?{[variant.sku]:{qty:variant.minQty??1}}:{})
      toggle(false);toggleReview(false)
    }
  }

  const model=product.id.replace(/-z-usluga$/,'').toUpperCase()
  const name=groups.some(g=>g.name.startsWith('Standard'))?'Medal z nadrukiem UV':
    groups.some(g=>g.name==='Bez przykrywki')?product.name.replace(/ z przykrywką/i,''):product.name
  const allUnavailable=product.variants.every(v=>!canSelect(v))
  return <>
    <form data-ready={cart.ready} className={styles.purchase} onSubmit={submit}>
      <div className={styles.head}>
        <div className={styles.model}>{edit?'Edytujesz produkt':'Model '+model}</div>
        <h1>{name}</h1>
        <div className={styles.mobileTools}><Favorite id={product.id}/><Compare sku={variant.sku} full/></div>
      </div>
      <div className={styles.visual}>
        <Gallery key={variant.sku} product={product} variant={variant}/>
        {cup&&group.byHeight&&podium.length===3&&<PodiumPreview
          group={group} selected={selected} amount={podiumAmount}
          choose={!selected.length&&cart.ready?()=>{
            choosePodium()
            requestAnimationFrame(()=>options.current?.focus())
          }:undefined}/>}
        <div className={styles.legend}>
          <div><strong>{variant.label}</strong><span>{variant.sku} · {stockLabel(variant)}</span></div>
          <Compare sku={variant.sku} full/>
        </div>
      </div>
      <div className={styles.order} onFocusCapture={e=>revealControl(e.target)} aria-busy={!cart.ready} inert={!cart.ready}>
        {!cart.ready&&<p className={styles.loading}>Wczytujemy opcje zakupu…</p>}
        {edit&&product.variants.length>1&&<label className="sh-field">Wariant w koszyku
          <select value={variant.sku} onChange={e=>show(product.variants.find(v=>v.sku===e.target.value)!)}>
            {product.variants.map(v=><option key={v.sku} value={v.sku} disabled={!canSelect(v)}>{variantName(v)} · {money(v.price)}{!canSelect(v)?' · niedostępny':''}</option>)}
          </select>
        </label>}
        {groups.length>1&&!edit&&<div className={styles.groups} role="group" aria-label="Wersja produktu">
          {groups.map(g=>{
            const n=g.items.reduce((a,v)=>a+(picks[v.sku]?.qty||0),0)
            return <button type="button" key={g.name} aria-pressed={g===group} onClick={()=>show(g.items.find(v=>picks[v.sku]?.qty>0)??g.items[0])}>
              {g===group&&<Check size={18} aria-hidden/>}{g.name}{n>0&&<span aria-label={'wybrano '+n}>{n}</span>}
            </button>
          })}
        </div>}
        {lines.length>0&&<a className={styles.skip} href="#zakup">Przejdź do podsumowania</a>}
        <div className={styles.heading}>
          <h2 ref={options} tabIndex={-1}>{allUnavailable?'Dostępność produktu':heading}</h2>
          <span>Ceny brutto</span>
        </div>
        {podium.length>0&&<button type="button" className={styles.podium} onClick={choosePodium} aria-pressed={podiumSelected}>
          {podiumSelected?<Undo2 aria-hidden/>:<Trophy aria-hidden/>}
          <span><strong>{podiumSelected?'Wyczyść wybór podium':podiumPartial?'Uzupełnij zestaw na podium':'Wybierz zestaw na podium'}</strong>
          <span>{podiumDetails}</span></span>
          <b>{money(podiumAmount)}</b>
        </button>}
        <div ref={cards} className={styles.choices} data-single={single}>
          {variants.map(v=><Option key={v.sku} product={product} group={group} v={v} active={variant===v}
            single={single} show={v=>{show(v);if(window.matchMedia('(max-width: 760px)').matches)setZoom(true)}}
            ask={ask} draft={picks[v.sku]} resize={qty=>resize(v,qty)}/>)}
        </div>
        {zoom&&<Dialog close={()=>setZoom(false)} title={variantName(variant)}><div className="sh-largepic"><Photo src={variant.image||product.cover} alt={product.name}/></div></Dialog>}
        {variant.tiers&&<div className="stsTiers">{variant.tiers.map(([from],i,all)=><button type="button" key={from} onClick={()=>resize(variant,from)}><span>{from}{all[i+1]?'–'+(all[i+1][0]-1):'+'} szt.</span><strong>{money(unitPrice(variant,from))}</strong></button>)}</div>}
        {selected.length>0&&<>
          {personalize&&<div className={styles.editor} ref={editor} tabIndex={-1}>
            <div className="sh-between"><h2>Napisy na nagrodach</h2>
              <button type="button" className="sh-link" onClick={()=>{toggle(false);setError('');options.current?.focus()}}>Bez napisów</button>
            </div>
            <p>{cup?<>Napis kosztuje <strong>{inscriptionLabel} brutto za puchar</strong>. Zostaw puste pole, jeśli chcesz puchar bez napisu.</>:'Wypełnij tylko wybrane pola. Koszt personalizacji potwierdzimy osobno.'}</p>
            {chosenPodium&&chosenPodium.every(v=>!picks[v.sku].personal?.text)&&
              <button type="button" className="sh-btn sh-alt" onClick={()=>chosenPodium.forEach((v,i)=>patch(v,{text:['I miejsce','II miejsce','III miejsce'][i]}))}>Wstaw miejsca I, II i III</button>}
            {selected.map((v,i)=><TextOptions key={v.sku} fee={fees[i]} label={label(v)} qty={picks[v.sku].qty} pack={v.pack}
              personal={picks[v.sku].personal??defaultPersonal(v)} patch={x=>patch(v,x)} resize={(q,n)=>resize(v,q,n)}/>)}
          </div>}
          <details className={styles.notes} open={!!original?.note}>
            <summary>Uwagi dla pracowni <span>(opcjonalnie)</span></summary>
            {selected.map(v=><label key={v.sku} className="sh-field">{label(v)}
              <textarea rows={2} maxLength={maxNote} value={picks[v.sku].note??''} placeholder="Opisz wydarzenie, dodatki lub termin."
                onChange={e=>{const note=e.target.value;setPicks(old=>({...old,[v.sku]:{...old[v.sku],note}}))}}/>
            </label>)}
          </details>
        </>}
        {error&&<div ref={errorRef} tabIndex={-1}><Notice role="alert">{error}</Notice></div>}
      </div>
      {!allUnavailable&&<div ref={summary} id="zakup" tabIndex={-1} className={styles.summary} data-empty={!lines.length}>
        <div className={styles.total} role="status" aria-live="polite" aria-atomic="true">
          <span>{lines.length?'Razem · '+countText:'Wybierz ilość przyciskiem +'}</span>
          <strong>{money(amount??0)}</strong>
          <span className={styles.sr}>{summaryText}</span>
        </div>
        {lines.length>0&&<button aria-expanded={review} type="button" className={styles.review} onClick={()=>toggleReview(!review)}>
          <span>{summaryText}</span><ChevronDown size={18} aria-hidden/><span className={styles.sr}>Pokaż wybrane produkty</span>
        </button>}
        {review&&lines.length>0&&<div className={styles.breakdown}>
          {selected.map((v,i)=><button type="button" key={v.sku} onClick={()=>jumpTo(v)}>
            <span>{lines[i].qty} × {label(v)}</span>
            <b>{money(lines[i].price!*lines[i].qty)}</b><PenLine size={17} aria-label="Zmień ilość"/>
          </button>)}
        </div>}
        <div className={styles.actions}>
          {lines.length>0&&canCustomize&&<button className={'sh-personalize '+styles.write} type="button" aria-expanded={personalize} onClick={openEditor}>
            <PenLine size={18} aria-hidden/><span>{personalize?'Edytuj napisy':'Dodaj napis'}
              {cup&&!personalize&&<small>+{inscriptionLabel} / szt.</small>}</span>
          </button>}
          <button type="submit" className="sh-btn" disabled={!cart.ready||!lines.length}>
            {edit?<Check size={21} aria-hidden/>:<ShoppingCart size={21} aria-hidden/>}{edit?'Zapisz zmiany':'Dodaj do koszyka'}
          </button>
        </div>
        {(inscriptions>0||quote)&&<span className={styles.extra} aria-live="polite">
          {inscriptions>0&&<>W tym napisy · {inscriptions/inscriptionPrice} × {inscriptionLabel} = {money(inscriptions)}</>}
          {quote&&(cup?(inscriptions?' · Dodatki do wyceny':'Logo lub projekt do wyceny'):'Personalizacja do wyceny')}
        </span>}
      </div>}
    </form>
    <Workshop product={product} variant={variant} ask={ask}/>
  </>
}

export function ProductView({product,sku,cases}:{product:Product;sku?:string;cases?:Variant[]}){
  const cart=useCart()
  const search=useSearchParams()
  const row=search.get('edit')
  const preselect=search.get('wybierz')==='1'
  useEffect(()=>{
    if(!location.hash)window.scrollTo({top:0})
  },[product.id,row])
  const index=row!==null&&/^\d+$/.test(row)?Number(row):undefined
  const edit=index!==undefined&&cart.ready&&cart.lines[index]?.id===product.id&&cart.lines[index].sku===sku?index:undefined
  return <main className={"sh wrap sh-view "+styles.product}>
    <Crumbs>
      <Link href="/katalog">Katalog</Link><ChevronRight size={13}/>
      <Link href={'/katalog?kategoria='+encodeURIComponent(product.category)}>{product.category}</Link><ChevronRight size={13}/><span>{product.name}</span>
    </Crumbs>
    {index!==undefined&&cart.ready&&edit===undefined&&<Notice role="alert">Pozycja do edycji nie jest już w koszyku. Możesz dodać produkt ponownie.</Notice>}
    {index!==undefined&&!cart.ready?<Notice>Wczytujemy pozycję z koszyka…</Notice>:product.id===diplomaId||product.id===caseId?<DiplomaForm key={product.id+'_'+sku+'_'+edit} product={product} cases={cases} sku={sku} editing={edit}/>:<ProductForm key={product.id+'_'+sku+'_'+edit} product={product} sku={sku} editing={edit} preselect={preselect}/>}
  </main>
}

