'use client'
import {useRouter} from 'next/navigation'
import {useState} from 'react'
import Link from 'next/link'
import {ArrowRight,Check,Printer,Save,ShoppingBag,Trophy} from 'lucide-react'
import {useCart} from './Shop'
import {Photo} from './Photo'
import {money,productLink,type CardData} from '../lib/common'
import {total} from '../lib/shopCommon'
import type {Line} from '../types'

const templates=[
 {name:'Ekonomiczny',cups:['9201/G','9201/S','9201/B'],diploma:'HG150/G'},
 {name:'Standard',cups:['2100A','2100B','2100C'],diploma:'HG152/G'},
 {name:'Premium',cups:['1076A','1076B','1076C'],diploma:'HG155/G'}
]
const basic={title:'',date:'',sport:'',budget:'',participants:30,classes:1,events:1,places:3,teams:1,teamSize:1,style:1,personal:'',everyone:false,medals:true,ribbon:true,diploma:false,cups:true}
type Form=typeof basic
type Choice={sku?:string;qty?:number}
type Edits=Record<string,Choice>
const numeric=[['participants','Uczestnicy',9999],['classes','Kategorie wiekowe',30],['events','Konkurencje',30],['places','Miejsca na podium',3],['teams','Drużyny',999],['teamSize','Osoby na miejscu',100]] as const
const storage='pm_event_set_tryumf'
export function SetBuilder({options,sports,rate}:{rate?:number;options:CardData[];sports:string[]}){
 const [cfg,set]=useState<Form>(basic),[edits,edit]=useState<Edits>({}),[message,tell]=useState('')
 const cart=useCart()
 const router=useRouter()
 const count=cfg.classes*cfg.events
 function build(style:number,edits:Edits){
 const template=templates[style]
 const rows:{key:string;title:string;category:string;sku:string;qty:number;place?:number}[]=[]
 for(let i=0;i<cfg.places;i++){
  const title=['I miejsce','II miejsce','III miejsce'][i]
  if(cfg.cups)rows.push({key:'c'+i,title:title+' · puchar',category:'Puchary',sku:template.cups[i],qty:count,place:i+1})
  if(cfg.medals&&!cfg.everyone)rows.push({key:'m'+i,title:title+' · medal',category:'Medale',sku:['MMC30050/G','MMC30050/S','MMC30050/B'][i],qty:count*cfg.teamSize,place:i+1})
 }
 if(cfg.medals&&cfg.everyone)rows.push({key:'all',title:'Medale za udział',category:'Medale',sku:'MMC30050/G',qty:cfg.participants})
 const medalQty=rows.filter(r=>r.category==='Medale').reduce((n,r)=>n+(edits[r.key]?.qty??r.qty),0)
 if(cfg.medals&&cfg.ribbon)rows.push({key:'ribbon',title:'Wstążki do medali',category:'Wstążki',sku:'V2-W/R',qty:medalQty})
 if(cfg.diploma)rows.push({key:'diploma',title:'Dyplomy za udział',category:'Dyplomy',sku:template.diploma,qty:cfg.participants})
 const groups=rows.map(r=>{
  const choices=options.filter(p=>p.category===r.category)
  const item=choices.find(p=>p.sku===(edits[r.key]?.sku||r.sku))||choices[0]
  return {...r,qty:edits[r.key]?.qty??r.qty,choices,item}
 })
 const lines:Line[]=groups.filter(g=>g.item).map(g=>({
  id:g.item.id,sku:g.item.sku,qty:g.qty,price:g.item.price,
  personal:cfg.personal.trim()&&['Puchary','Medale','Dyplomy'].includes(g.category)?{text:cfg.personal,method:'Projekt indywidualny',align:'center',font:'Klasyczny'}:undefined,
  note:[g.title,cfg.title,cfg.sport,cfg.date,cfg.teams+' drużyn',cfg.participants+' uczestników',cfg.budget&&'Budżet '+cfg.budget+' zł',cfg.personal].filter(Boolean).join(' · ')
 }))
 const base=total(lines)
 const engravings=lines.reduce((n,l)=>n+(l.personal?l.qty:0),0)
 const fee=engravings===0?0:rate==null?null:engravings*rate
 const missing=groups.filter(g=>{
  if(!g.item)return true
  const stock=g.item.availability?.match(/\(([0-9]+) szt/)
  const qty=lines.filter(l=>l.sku===g.item.sku).reduce((a,b)=>a+b.qty,0)
  return stock&&Number(stock[1])<qty
 })
 const sum=base==null||fee==null||missing.length||!lines.length?null:base+fee
 return {sum,base,fee,missing,groups,rows,lines}
 }
 const {sum,base,fee,missing,groups,rows,lines}=build(cfg.style,edits)
 const amounts=templates.map((_,i)=>build(i,{}).sum)
 const valid=amounts.flatMap((v,i)=>v===null?[]:[{v,i}]).sort((a,b)=>a.v-b.v)
 const best=valid.filter(t=>t.v<=Number(cfg.budget)*100).at(-1)??valid[0]
 const blocked=!lines.length||lines.length!==rows.length||lines.some(r=>r.qty>9999||r.qty<1)
 function patch(v:Partial<Form>){set({...cfg,...v});tell('')}
 function update(key:string,value:Choice){edit({...edits,[key]:{...edits[key],...value}});tell('')}
 function remember(){
  try{localStorage.setItem(storage,JSON.stringify({cfg,edits}));tell('Zestaw zapisany w tej przeglądarce.')}catch{tell('Brak dostępu do pamięci przeglądarki.')}
 }
 function restore(){
  try{const item=JSON.parse(localStorage.getItem(storage)||'null')
   if(!item||!templates[item.cfg.style]||!Number.isInteger(item.cfg.places)||item.cfg.places<1||item.cfg.places>3){tell('Nie znaleziono zapisanego zestawu.');return}
   set({...basic,...item.cfg});edit(item.edits||{});tell('Wczytano zestaw. Sprawdź aktualne warianty i liczby sztuk.')
  }catch{tell('Nie udało się otworzyć zestawu.')}
 }
 return <main className="wrap pmSection buildSet">
 <div className="eyebrow">Dla organizatorów</div><h1>Skompletuj zestaw nagród</h1>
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
  <label>Budżet (zł)<input type="number" min="0" placeholder="Opcjonalnie" value={cfg.budget} onChange={e=>patch({budget:e.target.value})}/></label>
  <label>Treść personalizacji do wyceny<textarea maxLength={210} placeholder="np. nazwa klubu i data zawodów" rows={3} value={cfg.personal} onChange={e=>patch({personal:e.target.value})}/></label>
  <small>Wersja testowa. Nie wpisuj danych osobowych. W koszyku możesz dopracować każdy napis i dodać logo.</small>
  <button className="pmMore" onClick={restore}>Wczytaj zapisany zestaw <ArrowRight/></button>
 </div>
 <div className="setResult"><h2><Trophy/> {count===1?'Nagrody na jedno podium':'Liczba zestawów na podium · '+count}</h2>
 <div className="setStyles">{templates.map((t,i)=><button key={t.name} type="button" aria-pressed={cfg.style===i} onClick={()=>{patch({style:i});edit({})}}>{t.name}<br/>{money(amounts[i])}</button>)}</div>
 {Number(cfg.budget)>0&&best&&<button className="pmMore" type="button" onClick={()=>{patch({style:best.i});edit({})}}>Wybierz {templates[best.i].name} · {best.v>Number(cfg.budget)*100?'brakuje '+money(best.v-Number(cfg.budget)*100):'mieści się w budżecie'}</button>}
 {cfg.medals&&<label className="sh-check"><input type="checkbox" checked={cfg.everyone} onChange={e=>{patch({everyone:e.target.checked});edit({})}}/> Medal dla każdego uczestnika</label>}
 <div className="setChecks">{([['cups','Puchary'],['medals','Medale'],['ribbon','Wstążki'],['diploma','Dyplomy']] as const).map(([k,s])=><label key={k}><input type="checkbox" checked={cfg[k]&&(k!=='ribbon'||cfg.medals)} onChange={e=>patch({[k]:e.target.checked})} disabled={k==='ribbon'&&!cfg.medals}/>{s}</label>)}</div>
 {groups.map(g=>!g.item?<p key={g.key}>Brak modeli w kategorii {g.category}.</p>:<div key={g.key} className="setRow">
 <Link href={productLink(g.item.id,g.item.sku)} target="_blank"><Photo src={g.item.image} alt={g.item.name}/></Link>
 <label>{g.title}<select aria-label={g.title} value={g.item.sku} onChange={e=>update(g.key,{sku:e.target.value})}>{g.choices.map(p=><option key={p.sku} value={p.sku}>{p.symbol||p.sku} · {p.label} · {money(p.price)}</option>)}</select><small>{g.item.name} · {g.item.price===null?'Do wyceny':money(g.item.price)}</small></label>
 <label>Sztuk<input type="number" value={g.qty} min={1} max={9999} onFocus={e=>e.target.select()} onChange={e=>update(g.key,{qty:Math.max(1,Math.min(9999,Math.floor(+e.target.value)))})}/></label>
 </div>)}
 <div className="setSummary"><strong>{!rows.length?'Wybierz przynajmniej jeden rodzaj nagrody.':base!==null?'Produkty · '+money(base):'Wartość zestawu do wyceny'}</strong>
 {cfg.personal.trim()&&<p>Personalizacja · {fee==null?'do wyceny':money(fee)}{sum!=null&&<strong> · Razem {money(sum)}</strong>}</p>}
 {!!missing.length&&<p role="alert">Brakuje wymaganej liczby sztuk dla {missing.map(g=>g.item?.sku||g.category).join(', ')}. Zmień wariant lub poproś o wycenę.</p>}
 {lines.some(l=>l.qty>9999)&&<p>Podziel zestaw na części po maksymalnie 9999 sztuk.</p>}
 {sum!==null&&Number(cfg.budget)>0&&<p>{sum>Number(cfg.budget)*100?'Przekroczony budżet':'W ramach budżetu'} · bez dostawy</p>}
 {cfg.budget&&sum===null&&<p>Pracownia porówna koszt z podanym budżetem po potwierdzeniu cen.</p>}
 <small>Przed realizacją trzeba potwierdzić dostępność, zgodność wstążek, personalizację i dostawę. Zmiana stylu przywraca sugerowane produkty i ilości.</small>
 <button className="pmBtn" disabled={blocked||!!missing.length||!cart.ready} onClick={()=>cart.add(lines)}>Dodaj zestaw do koszyka <ShoppingBag/></button>
 <button type="button" className="pmMore" disabled={blocked||!cart.ready} onClick={()=>{cart.replace([...cart.lines,...lines]);router.push('/wycena?koszyk=1')}}>Poproś o wycenę z koszykiem <ArrowRight/></button>
 <div className="setChecks"><button onClick={remember}><Save size={16}/> Zapisz zestaw</button><button onClick={()=>print()}><Printer size={16}/> Drukuj / PDF</button></div>
 {message&&<p role="status"><Check size={17}/> {message}</p>}</div>
 </div></div></main>
}
