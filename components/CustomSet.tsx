'use client'
import {useMemo,useState} from 'react'
import Link from 'next/link'
import {ArrowRight,Check,Printer,Save,ShoppingBag,Trophy} from 'lucide-react'
import {useCart} from './Shop'
import {Photo} from './Photo'
import {money,productLink} from '../lib/common'
import {fonts,indexProducts,inscriptionLabel,inscriptionPrice,isCup,methods,salePrice,total} from '../lib/shopCommon'
import {ribbonNeeds} from '../lib/ribbons'
import type {Line,Personal,Product} from '../types'

const templates=[
 {name:'Kompaktowy',cups:['9201/G','9201/S','9201/B'],diploma:'EX152'},
 {name:'Klasyczny',cups:['2100A','2100B','2100C'],diploma:'EX153'},
 {name:'Na galę',cups:['1076A','1076B','1076C'],diploma:'EX155'}
]
const basic={title:'',date:'',sport:'',budget:'',participants:30,classes:1,events:1,places:3,teams:1,teamSize:1,style:1,personal:'',medals:true,ribbon:true,diploma:false,cups:true}
type Form=typeof basic
type Choice={sku?:string;qty?:number}
type Edits=Record<string,Choice>
const numeric=[['participants','Uczestnicy',9999],['classes','Kategorie wiekowe',30],['events','Konkurencje',30],['places','Miejsca na podium',3],['teams','Drużyny',999],['teamSize','Osoby na miejscu',100]] as const
const storage='pm_event_set_tryumf'
export function CustomSet({options,sports}:{options:Product[];sports:string[]}){
 const [cfg,set]=useState<Form>(basic),[edits,edit]=useState<Edits>({}),[message,tell]=useState('')
 const cart=useCart()
 const idx=useMemo(()=>indexProducts(options),[options])
 const text=cfg.personal.trim()
 const inscription:Personal|undefined=text?{text,method:methods[1],font:fonts[0],align:'center'}:undefined
 const count=cfg.classes*cfg.events,template=templates[cfg.style]
 const rows:{key:string;title:string;category:string;sku:string;qty:number;place?:number}[]=[]
 for(let i=0;i<cfg.places;i++){
  const title=['I miejsce','II miejsce','III miejsce'][i]
  if(cfg.cups)rows.push({key:'c'+i,title:title+' · puchar',category:'Puchary',sku:template.cups[i],qty:count,place:i+1})
  if(cfg.medals)rows.push({key:'m'+i,title:title+' · medal',category:'Medale',sku:['MMC30050/G','MMC30050/S','MMC30050/B'][i],qty:count*cfg.teamSize,place:i+1})
 }
 const medalQty=rows.filter(r=>r.category==='Medale').reduce((n,r)=>n+(edits[r.key]?.qty??r.qty),0)
 if(cfg.medals&&cfg.ribbon)rows.push({key:'ribbon',title:'Wstążki do medali',category:'Wstążki',sku:'V2-W/R',qty:medalQty})
 if(cfg.diploma)rows.push({key:'diploma',title:'Dyplomy za udział',category:'Dyplomy',sku:template.diploma,qty:cfg.participants})
 const lines:Line[]=[]
 const groups=rows.map(r=>{
  const qty=edits[r.key]?.qty??r.qty
  const choices=options.filter(p=>p.category===r.category).flatMap(p=>p.variants.map(v=>{
   const personal=isCup(p)?inscription:p.id==='dyplom-drewniany'&&inscription?{...inscription,method:methods[2]}:undefined
   return {...v,id:p.id,name:v.title||p.name,price:salePrice(p,v,qty,personal),personal}
  })).filter(item=>{
   // The ribbon row follows all medals. Check fit independently of any quantity override.
   if(r.category!=='Wstążki')return true
   return !ribbonNeeds([...lines,{id:item.id,sku:item.sku,qty:medalQty,price:item.price}],idx).length
  })
  const item=choices.find(p=>p.sku===edits[r.key]?.sku)||choices.find(p=>p.sku===r.sku)||choices[0]
  if(item){
   const {id,sku,price,personal}=item
   const note=[r.title,cfg.title,cfg.sport,cfg.date,cfg.teams+' drużyn',cfg.participants+' uczestników',cfg.budget&&'Budżet '+cfg.budget+' zł',
    !personal&&r.category!=='Wstążki'&&text].filter(Boolean).join(' · ')
   lines.push({id,sku,qty,price,personal,note})
  }
  return {...r,qty,choices,item}
 })
 const inscribed=lines.reduce((n,l)=>n+(l.personal&&l.id!=='dyplom-drewniany'?l.qty:0),0)
 const sum=lines.length===rows.length?total(lines):null
 const blocked=!lines.length||lines.length!==rows.length||lines.some(r=>r.qty>9999||r.qty<1)
 function patch(v:Partial<Form>){set({...cfg,...v});tell('')}
 function update(key:string,value:Choice){edit({...edits,[key]:{...edits[key],...value}});tell('')}
 function remember(){
  try{localStorage.setItem(storage,JSON.stringify({cfg,edits}));tell('Zestaw zapisany w tej przeglądarce.')}catch{tell('Brak dostępu do pamięci przeglądarki.')}
 }
 function restore(){
  try{const item=JSON.parse(localStorage.getItem(storage)||'null')
   if(!item||!templates[item.cfg.style]||!Number.isInteger(item.cfg.places)||item.cfg.places<1||item.cfg.places>3||typeof item.cfg.personal!=='string'){tell('Nie znaleziono zapisanego zestawu.');return}
   set({...basic,...item.cfg});edit(item.edits||{});tell('Wczytano zestaw. Sprawdź aktualne warianty i liczby sztuk.')
  }catch{tell('Nie udało się otworzyć zestawu.')}
 }
 return <section className="buildSet">

 <p>Wybierz nagrody dla każdej konkurencji i kategorii. Dla drużyn wpisz, ile osób otrzyma medal za jedno miejsce.</p>
 <div className="setGrid">
 <div className="setForm">
  <h2>Twoje wydarzenie</h2>
  <label>Nazwa wydarzenia<input placeholder="np. Turniej o Puchar Miasta" maxLength={70} value={cfg.title} onChange={e=>patch({title:e.target.value})}/></label>
  <div className="setFields">
   <label>Dyscyplina<select value={cfg.sport} onChange={e=>patch({sport:e.target.value})}><option value="">Dowolna</option>{sports.map(s=><option key={s}>{s}</option>)}</select></label>
   <label>Data zawodów<input type="date" value={cfg.date} onChange={e=>patch({date:e.target.value})}/></label>
   {numeric.map(([key,title,max])=><label key={key}>{title}<input type="number" min={1} max={max} value={cfg[key]} onFocus={e=>e.target.select()} onChange={e=>{patch({[key]:Math.max(1,Math.min(max,Math.floor(+e.target.value)))});edit(prev=>Object.fromEntries(Object.entries(prev).map(([k,v])=>[k,{sku:v.sku}])) )}}/></label>)}
  </div>
  <label>Budżet (zł)<input type="number" min="0" step="0.01" placeholder="Opcjonalnie" value={cfg.budget} onChange={e=>patch({budget:e.target.value})}/></label>
  <label>Treść personalizacji (opcjonalnie)<textarea maxLength={210} placeholder="np. nazwa klubu i data zawodów" rows={3} value={cfg.personal} onChange={e=>patch({personal:e.target.value})}/></label>
  {(cfg.cups||cfg.medals||cfg.diploma)&&<small>{cfg.cups&&<>Za napis doliczamy {inscriptionLabel} brutto do każdego pucharu. </>}{cfg.medals&&'Personalizację medali wyceniamy osobno. '}{cfg.diploma&&'Nadruk na dyplomie jest w cenie. Projekt możesz zmienić w koszyku.'}</small>}
  {cfg.diploma&&<Link className="pmMore" href="/produkt/dyplom-drewniany">Dyplom z własnym projektem i etui <ArrowRight/></Link>}
  <small>Wersja testowa. Nie wpisuj danych osobowych. W koszyku możesz dopracować każdy napis i dodać logo.</small>
  <button className="pmMore" onClick={restore}>Wczytaj zapisany zestaw <ArrowRight/></button>
 </div>
 <div className="setResult"><h2><Trophy/> {count===1?'Nagrody na jedno podium':'Liczba zestawów na podium · '+count}</h2>
 <div className="setStyles">{templates.map((t,i)=><button key={t.name} type="button" aria-pressed={cfg.style===i} onClick={()=>{patch({style:i});edit({})}}>{t.name}</button>)}</div>
 <div className="setChecks">{([['cups','Puchary'],['medals','Medale'],['ribbon','Wstążki'],['diploma','Dyplomy']] as const).map(([k,s])=><label key={k}><input type="checkbox" checked={cfg[k]&&(k!=='ribbon'||cfg.medals)} onChange={e=>patch({[k]:e.target.checked})} disabled={k==='ribbon'&&!cfg.medals}/>{s}</label>)}</div>
 {groups.map(g=>!g.item?<p key={g.key}>{g.category==='Wstążki'?'Brak wspólnej wstążki do wybranych medali. Odznacz wstążki i dobierz je w koszyku.':'Brak modeli w kategorii '+g.category+'.'}</p>:<div key={g.key} className="setRow">
 <Link href={productLink(g.item.id,g.item.sku)} target="_blank"><Photo src={g.item.image} alt={g.item.name}/></Link>
 <label>{g.title}
  <select aria-label={g.title} value={g.item.sku} onChange={e=>update(g.key,{sku:e.target.value})}>
   {g.choices.map(p=><option key={p.sku} value={p.sku}>{p.symbol||p.sku} · {g.category==='Wstążki'?p.name:p.label} · {money(p.price)}</option>)}
  </select>
  <small>{g.item.name}{g.item.personal?' z napisem':''} · {g.item.price===null?'Do wyceny':money(g.item.price)+' brutto / szt.'}</small>
 </label>
 <label>Sztuk<input type="number" value={g.qty} min={1} max={9999} onFocus={e=>e.target.select()} onChange={e=>update(g.key,{qty:Math.max(1,Math.min(9999,Math.floor(+e.target.value)))})}/></label>
 </div>)}
 <div className="setSummary"><strong aria-live="polite">{!rows.length?'Wybierz przynajmniej jeden rodzaj nagrody.':sum!==null?'Razem brutto · '+money(sum):'Wartość zestawu do wyceny'}</strong>
 {inscribed>0&&<p>{sum!==null?'W tym napisy na pucharach':'Napisy na pucharach'} · {inscribed} × {inscriptionLabel} = {money(inscribed*inscriptionPrice)} brutto</p>}
 {lines.some(l=>l.qty>9999)&&<p>Podziel zestaw na części po maksymalnie 9999 sztuk.</p>}
 {sum!==null&&Number(cfg.budget)>0&&<p>{sum>Math.round(Number(cfg.budget)*100)?'Przekroczony budżet':'W ramach budżetu'} · bez dostawy i usług wycenianych osobno</p>}
 {cfg.budget&&sum===null&&<p>Pracownia porówna koszt z podanym budżetem po potwierdzeniu cen.</p>}
 <small>Przed realizacją potwierdzimy dostępność, projekt i dostawę. Zmiana stylu przywraca sugerowane produkty i ilości.</small>
 <button className="pmBtn primary" disabled={blocked||!cart.ready} onClick={()=>cart.add(lines)}>Dodaj zestaw do koszyka <ShoppingBag/></button>
 <div className="setChecks"><button onClick={remember}><Save size={16}/> Zapisz zestaw</button><button onClick={()=>print()}><Printer size={16}/> Drukuj / PDF</button></div>
 {message&&<p role="status"><Check size={17}/> {message}</p>}</div>
 </div></div></section>
}
