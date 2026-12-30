'use client'

import {useEffect,useMemo,useRef,useState,type FormEvent} from 'react'
import Link from 'next/link'
import {ArrowLeft,ArrowRight,Check,ChevronDown,ChevronUp,Footprints,Medal,Minus,PenLine,Plus,Printer,RotateCcw,Save,ShoppingBag,SlidersHorizontal,Trophy,UsersRound} from 'lucide-react'
import type {Product} from '../types'
import {money,inscriptionLabel,maxQty} from '../lib/shopCommon'
import {productLink} from '../lib/common'
import {buildProposals,count,events,initial,partNames,places,quantities,recipients,type Bundle,type EventKind,type Part,type Picks,type Preferences,type Recipients} from '../lib/setPlanner'
import {CustomSet} from './CustomSet'
import {Photo} from './Photo'
import {useCart} from './ShopBase'
import styles from './SetBuilder.module.css'

const key='pm-planner-1'
const stages=['Wydarzenie','Nagrody','Twój zestaw']
const eventIcons={individual:Trophy,team:UsersRound,festival:Footprints}
const modes:Recipients[]=['both','all','winners','cups']
const parts:Part[]=['cups','medals','ribbons']
const forPeople=(n:number)=>n===1?'dla 1 osoby':'dla '+n+' osób'
const numberLabel=(n:number,singular:string,plural:string,many:string)=>n+' '+(n===1?singular:([2,3,4].includes(n%10)&&![12,13,14].includes(n%100)?plural:many))
const med=(n:number)=>numberLabel(n,'medal','medale','medali')
const cup=(n:number)=>numberLabel(n,'puchar','puchary','pucharów')
const ribbon=(n:number)=>numberLabel(n,'wstążka','wstążki','wstążek')
function valid(s:unknown):s is Preferences{
 if(!s||typeof s!=='object')return false
 const p=s as Preferences
 return Object.keys(initial).every(k=>typeof p[k as keyof Preferences]===typeof initial[k as keyof Preferences])&&
   Object.hasOwn(events,p.event)&&modes.includes(p.recipients)&&p.caption.length<=120&&
   quantities(p).people>0&&quantities(p).people<=maxQty&&quantities(p).budget>0
}
function Counter({label,value,update}:{label:string;value:string;update:(v:string)=>void}){
 const n=count(value)
 return <div className={styles.counter}>
  <button type="button" disabled={n<=1} aria-label={'Zmniejsz · '+label} onClick={()=>update(String(n-1))}><Minus aria-hidden/></button>
  <input type="text" inputMode="numeric" name={label} aria-label={label} value={value} maxLength={5} onFocus={e=>e.target.select()} onChange={e=>update(e.target.value)}/>
  <button type="button" disabled={n>=maxQty} aria-label={'Zwiększ · '+label} onClick={()=>update(String(n+1))}><Plus aria-hidden/></button>
 </div>
}

function Preview({selection}:{selection:Bundle[]}){
 const trophies=selection.find(b=>b.part==='cups')?.items||[]
 const medals=selection.find(b=>b.part==='medals')?.items||[]
 const strap=selection.find(b=>b.part==='ribbons')?.items[0]
 return <div className={styles.stage} aria-hidden="true">
   <div className={styles.display} data-mixed={!!trophies.length&&!!medals.length}>
   {trophies.length>0&&<div className={styles.cups}>
    {[1,0,2].filter(i=>trophies[i]).map(i=><div key={i} data-place={i+1}>
     <Photo loading="eager" src={trophies[i].image} alt=""/><span>{['I','II','III'][i]}</span>
    </div>)}
   </div>}
   {medals.length>0&&<div className={styles.medals} data-trio={medals.length>1}>
    {strap&&<Photo className={styles.strap} loading="eager" src={strap.image} alt=""/>}
    <div>{medals.map(v=><Photo key={v.sku} loading="eager" src={v.image} alt=""/>)}</div>
   </div>}
   </div>
 </div>
}

function Prices({cfg,selection,amount,fees,final}:{cfg:Preferences;selection:Bundle[];amount:number;fees:number;final:boolean}){
 const q=quantities(cfg)
 const left=q.budget-amount
 return <aside className={styles.preview} aria-label="Podgląd zestawu">
  <div className={styles.previewTitle}>{final?'Zestaw':'Propozycja'} {forPeople(q.people)}</div>
  <Preview selection={selection}/>
  <div className={styles.bill} aria-live="polite" aria-atomic="true">
    {!final&&<p className={styles.counts}>{[q.cups&&cup(q.cups),q.medals&&med(q.medals),q.ribbons&&ribbon(q.ribbons)].filter(Boolean).join(' · ')}</p>}
    {final&&<div className={styles.billLines}>
     {selection.map(b=><div key={b.part}><span>{partNames[b.part]} · {b.items.length*b.lines[0].qty} szt.</span><span>{money(b.amount-(b.part==='cups'?fees:0))}</span></div>)}
     {fees>0&&<div><span>Napisy · {q.cups} × {inscriptionLabel}</span><span>{money(fees)}</span></div>}
    </div>}
    <div className={styles.price}><span>Razem brutto</span><strong>{money(amount)}</strong></div>
    <div className={styles.meter} data-over={left<0}><span style={{width:Math.min(100,100*amount/q.budget)+'%'}}/></div>
    <div className={styles.remainder} data-over={left<0}>{left>=0?<><Check size={19} aria-hidden/> Zostaje {money(left)} z {money(q.budget)}</>:'Ponad budżet o '+money(-left)}</div>
    <p className={styles.delivery}>Bez kosztów dostawy{q.medals===q.people&&q.people>1?' · ok. '+money(Math.round(amount/q.people))+' na osobę':''}</p>
  </div>
 </aside>
}

function ProductGroup({group,options,change}:{group:Bundle;options:Bundle[];change:(id:string)=>void}){
 const [expanded,toggle]=useState(false)
 const label=partNames[group.part]
 const canChange=options.length>1
 const trigger=useRef<HTMLButtonElement>(null)
 return <div className={styles.group}>
   <div className={styles.groupHeading}><h3>{label}</h3>
    {canChange&&<button ref={trigger} type="button" aria-expanded={expanded} aria-label={(expanded?'Zamknij wybór':'Zmień')+' · '+label}
      onClick={()=>toggle(!expanded)}>{expanded?'Zamknij':'Zmień'}{expanded?<ChevronUp aria-hidden size={18}/>:<ChevronDown aria-hidden size={18}/>}</button>}
   </div>
   {expanded?<div className={styles.options} role="group" aria-label={'Wybierz · '+label}>
    {options.map(b=><button key={b.id} type="button" aria-pressed={group.id===b.id} onClick={()=>{change(b.id);toggle(false);trigger.current?.focus()}}>
      <Photo src={b.items[0].image} alt=""/>
      <span>{b.title}<small>{b.description}</small></span><b>{money(b.amount)}</b>
    </button>)}
   </div>:group.items.map((v,i)=>{
    const l=group.lines[i]
    const what=group.part==='cups'?places[i]+' · '+v.label:group.part==='medals'?group.title+' · '+v.specs.Kolor:group.title
    return <div className={styles.item} key={v.sku}>
     <Link href={productLink(group.id,v.sku)} target="_blank" aria-label={what+' · Otwórz produkt w nowej karcie'}><Photo src={v.image} alt=""/></Link>
     <div><strong>{what}</strong><span>{l.qty} × {money(l.price)}{l.personal?' z napisem':''}</span>
       {l.personal&&<span className={styles.inscription}>{l.personal.text}</span>}</div>
     <b>{money(l.price!*l.qty)}</b>
    </div>
   })}
 </div>
}

export function SetBuilder({options,sports,budget,people}:{options:Product[];sports:string[];budget:string;people:string}){
 const [cfg,set]=useState<Preferences>({...initial,budget:budget||initial.budget,people:people||initial.people})
 const [step,stage]=useState(0),[custom,manual]=useState(false)
 const [picks,choose]=useState<Picks>({})
 const [hasSaved,available]=useState(false),[message,tell]=useState('')
 const heading=useRef<HTMLHeadingElement>(null)
 const cart=useCart()
 const result=useMemo(()=>buildProposals(cfg,options,picks),[cfg,options,picks])
 const {q,choice,automatic,lines,fees}=result
 const over=!!choice&&choice.amount>q.budget
 const issue=!q.budget?'Wpisz budżet większy od zera, np. 500 lub 500,50.':
  !q.people||q.people>maxQty?'Podaj liczbę całkowitą. Zestaw może objąć od 1 do 9999 osób.':''
 const team=cfg.event==='team'
 const mobileTitle=step===0?'Jakie wydarzenie organizujesz?':step===1?'Kogo chcesz nagrodzić?':'Sprawdź swój zestaw'
 useEffect(()=>{try{if(localStorage.getItem(key))available(true)}catch{}},[])
 function update(values:Partial<Preferences>,retain=false){
   set(prev=>({...prev,...values}))
   if(!retain)choose({})
   tell('')
 }
 function activePicks():Picks{return Object.fromEntries((choice?.parts||[]).map(b=>[b.part,b.id]))}
 function go(n:number,advanced=false){
   stage(n);manual(advanced);tell('')
   requestAnimationFrame(()=>{heading.current?.focus({preventScroll:true});heading.current?.scrollIntoView({block:'start',behavior:'instant'})})
 }
 function submit(e:FormEvent){
  e.preventDefault()
  if(issue){tell(issue);return}
  if(step<2)go(step+1)
  else if(choice&&!over&&cart.ready){
    if(!cart.add(lines))tell('Nie udało się dodać całego zestawu. Sprawdź liczbę pozycji w koszyku.')
  }
 }
 function save(){
   try{
    localStorage.setItem(key,JSON.stringify({cfg,picks:activePicks()}));available(true)
    tell('Zestaw zapisany na tym urządzeniu.')
   }catch{tell('Brak miejsca na zapis. Możesz wydrukować zestaw.')}
 }
 function restore(){
  try{
   const saved=JSON.parse(localStorage.getItem(key)||'null')
   if(!valid(saved?.cfg))throw new Error()
   const selected:Picks={}
   for(const part of parts)if(typeof saved.picks?.[part]==='string')selected[part]=saved.picks[part]
   set(saved.cfg);choose(selected);go(2)
   tell('Wczytano zestaw. Sprawdź aktualne ceny i dostępność.')
  }catch{tell('Nie można odczytać tego zestawu. Utwórz nowy.')}
 }
 const changes=useMemo(()=>{
   if(issue||(!over&&choice)||automatic)return []
   return modes.filter(m=>cfg.recipients!==m).map(recipients=>({recipients,plan:buildProposals({...cfg,recipients},options).automatic})).filter(c=>c.plan)
 },[issue,over,choice,automatic,cfg,options])
 const teamCount=team?count(cfg.teams):count(cfg.people)
 const podium=Math.min(3,teamCount)
 const winning=podium*(team?count(cfg.players):1)
 const descriptions:Record<Recipients,string>={
   both:med(q.people)+' dla uczestników i '+cup(podium)+' na podium',
   all:med(q.people)+' · po jednym na osobę',
   winners:cup(podium)+' i '+med(winning)+(team?' dla zawodników z podium':' za najlepsze miejsca'),
   cups:cup(podium)+(team?' dla najlepszych drużyn':' za najlepsze miejsca')
 }
 const counter=(field:'people'|'teams'|'players',label:string)=><div className={styles.field}>
   <span>{label}</span><Counter label={label} value={cfg[field]} update={v=>update({[field]:v})}/>
 </div>
 return <main className={'wrap '+styles.planner}>
  <div className={styles.header}>
   <h1>Stwórz swój zestaw</h1>
   <button className={styles.link} type="button" onClick={()=>go(step,!custom)}>
    {custom?<><ArrowLeft size={18} aria-hidden/>Wróć do kreatora</>:<><SlidersHorizontal size={18} aria-hidden/>Wybór ręczny</>}
   </button>
  </div>
  {custom?<div className={styles.advanced}><h2 ref={heading} tabIndex={-1}>Zestaw dla wielu kategorii i konkurencji</h2><CustomSet options={options} sports={sports}/></div>:
  <form noValidate onSubmit={submit} className={styles.layout}>
   <div className={styles.content}>
    <ol className={styles.steps} aria-label="Etapy tworzenia zestawu">
     {stages.map((s,i)=><li key={s} aria-current={i===step?'step':undefined}>
      <button type="button" disabled={i>=step} onClick={()=>go(i)} data-done={i<step}>
       <span>{i<step?<Check size={17} aria-hidden/>:i+1}</span>{s}
      </button>
     </li>)}
    </ol>
    <h2 tabIndex={-1} ref={heading}>{mobileTitle}</h2>
    {step===0&&<>
     <div className={styles.events} role="group" aria-label="Rodzaj wydarzenia">
      {(Object.keys(events) as EventKind[]).map(e=>{
       const Icon=eventIcons[e]
       return <button key={e} type="button" aria-pressed={cfg.event===e}
         onClick={()=>{if(cfg.event!==e)update({event:e,recipients:e==='festival'?'all':e==='team'?'winners':'both'})}}>
        <Icon size={28} aria-hidden/>{events[e]}{e===cfg.event&&<Check size={19} aria-hidden className={styles.check}/>}
       </button>
      })}
     </div>
     <div className={styles.inputs}>
      <label className={styles.field}><span>Budżet na nagrody</span>
       <span className={styles.budget}><input name="budzet" value={cfg.budget} type="text" maxLength={14} inputMode="decimal" onFocus={e=>e.target.select()}
        aria-label="Budżet na nagrody w złotych" placeholder="np. 500" onChange={e=>update({budget:e.target.value})}/><b>zł</b></span>
      </label>
      {!team&&counter('people','Liczba osób')}
      {team&&<>{counter('teams','Liczba drużyn')}{counter('players','Osób w drużynie')}</>}
     </div>
     {issue?<p role="alert" className={styles.error}>{issue}</p>:<p className={styles.hint}>{team?'Łącznie '+numberLabel(q.people,'osoba','osoby','osób')+'. ':''}Możesz podać przybliżoną liczbę osób.</p>}
    </>}
    {step===1&&<>
      <div className={styles.who} role="group" aria-label="Wybierz rodzaj nagród">
       {modes.map(m=>{
        const Icon=m==='all'?Medal:m==='both'?UsersRound:Trophy
        return <button key={m} type="button" aria-pressed={cfg.recipients===m} onClick={()=>{if(cfg.recipients!==m)update({recipients:m})}}>
         <Icon aria-hidden/><span>{recipients[m]}<small>{descriptions[m]}</small></span>
         <span className={styles.radio}>{cfg.recipients===m&&<Check aria-hidden size={18}/>}</span>
        </button>
       })}
      </div>
      {q.medals>0&&<label className={styles.extra}>
        <input type="checkbox" checked={cfg.withRibbon} onChange={e=>update({withRibbon:e.target.checked})}/>
        Wstążka do każdego medalu
      </label>}
      {q.cups>0&&<>
       <label className={styles.extra}>
        <input type="checkbox" checked={cfg.withInscription} onChange={e=>{choose(activePicks());update({withInscription:e.target.checked},true)}}/>
        <span>Napisy na pucharach <b>+{inscriptionLabel} / szt.</b></span>
       </label>
       {cfg.withInscription&&<label className={styles.caption}>
        {places.slice(0,q.cups).map(p=>p.split(' ')[0]).join(', ')} miejsce na odpowiednich pucharach
        <input type="text" value={cfg.caption} maxLength={120} placeholder="Dodatkowy tekst, np. nazwa turnieju" onChange={e=>update({caption:e.target.value},true)}/>
       </label>}
      </>}
    </>}
    {step===2&&<>
     <p className={styles.description}>{events[cfg.event]} · {recipients[cfg.recipients]}</p>
     {choice?.parts.map(b=><ProductGroup key={b.part} group={b} options={result.groups[b.part]}
       change={id=>{choose({...activePicks(),[b.part]:id});tell('')}}/>)}
     {choice&&<div className={styles.commands}>
      <button type="button" onClick={save}><Save aria-hidden/>Zapisz zestaw</button>
      <button type="button" onClick={()=>window.print()}><Printer aria-hidden/>Drukuj / PDF</button>
     </div>}
    </>}
    {step<2&&<div className={styles.controls}>
     {step===1&&<button type="button" className={styles.link} onClick={()=>go(0)}><ArrowLeft size={19}/>Wstecz</button>}
     <button type="submit" className={styles.primary} disabled={!!issue}>{step?'Pokaż zestaw':'Dalej, wybierz nagrody'}<ArrowRight size={20} aria-hidden/></button>
    </div>}
    {step===0&&hasSaved&&<button type="button" className={styles.link} onClick={restore}><RotateCcw size={19}/>Wczytaj zapisany zestaw</button>}
    {message&&<p role="status" className={styles.notice}>{message}</p>}
   </div>
   <div className={styles.summary}>
    {choice?<Prices cfg={cfg} selection={choice.parts} amount={choice.amount} fees={fees} final={step===2}/>:
     <p className={styles.notice}>{issue?'Uzupełnij dane, żeby zobaczyć nagrody.':'Brak pełnego zestawu w tej konfiguracji. Zmień rodzaj nagród lub liczbę osób.'}</p>}
    {!issue&&(!choice||over)&&<div className={styles.alternative} role="status">
      {automatic?<button type="button" onClick={()=>choose({})}>Dopasuj do budżetu · {money(automatic.amount)}</button>:
       <>{choice&&<p>Najtańszy taki zestaw w kreatorze kosztuje {money(result.minimum!)}.</p>}
        {changes.slice(0,2).map(c=><button key={c.recipients} type="button" onClick={()=>{update({recipients:c.recipients});go(1)}}>{recipients[c.recipients]} · {money(c.plan!.amount)}</button>)}
        {!changes.length&&<p>Spróbuj mniejszego zestawu lub <Link href="/wycena">zapytaj o wycenę</Link>.</p>}
       </>}
    </div>}
    {step===2&&<>
      {choice&&!over&&<button type="submit" className={styles.primary} disabled={!cart.ready}><ShoppingBag size={21} aria-hidden/>Dodaj zestaw do koszyka</button>}
      <div className={styles.back}><button type="button" className={styles.link} onClick={()=>go(1)}><PenLine size={17}/>Zmień nagrody</button>
       <button type="button" className={styles.link} onClick={()=>go(0)}>Zmień budżet</button></div>
    </>}
   </div>
  </form>}
 </main>
}
