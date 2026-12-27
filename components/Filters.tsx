'use client'
import {useRouter} from 'next/navigation'
import {SlidersHorizontal,ArrowRight,X} from 'lucide-react'
import {useState} from 'react'
import Link from 'next/link'
import type {Params} from '../lib/common'
const fields:Record<string,string>={kategoria:'Kategoria',rodzaj:'Rodzaj',sport:'Dyscyplina',kolor:'Kolor',material:'Materiał',wysokosc:'Wysokość (cm)',srednica:'Średnica (cm)'}
export function Filters({facets,params}:{facets:Record<string,Record<string,number>>;params:Params}){
 const router=useRouter(),[open,show]=useState(false)
 const extra=['od','do','str']
 function submit(form:FormData){
 const query=new URLSearchParams(params as Record<string,string>);query.delete('strona')
 for(const k of extra){const v=String(form.get(k)??'').trim();if(v)query.set(k,v);else query.delete(k)}
 router.push('/katalog?'+query,{scroll:false})
 }
 const active=Object.entries(params).filter(([k,v])=>v&&(extra.includes(k)||Object.hasOwn(fields,k)))
 function update(k:string,v:string){
 const query=new URLSearchParams(params as Record<string,string>);query.delete('strona')
 if(k==='kategoria')for(const x of Object.keys(fields))query.delete(x)
 if(v)query.set(k,v);else query.delete(k)
 router.push('/katalog?'+query,{scroll:false})
 }
 return <><div className={'pmFilters '+(open?'shown':'')}><button className="mobileToggle" onClick={()=>show(!open)}><SlidersHorizontal size={17}/> Filtry</button>
 <div>{Object.keys(fields).filter(k=>facets[k]||params[k]).map(k=><select className="pmInput" key={k} value={params[k]||''} aria-label={fields[k]} onChange={e=>update(k,e.target.value)}><option value="">{fields[k]}</option>{Object.entries(facets[k]||{[params[k]!]:0}).sort((a,b)=>a[0].localeCompare(b[0],'pl',{numeric:true})).map(([v,n])=><option key={v} value={v}>{v} ({n})</option>)}</select>)}
 <form key={JSON.stringify(params)} className="catalogLimits" action={submit}>
 <label>Cena od<input name="od" type="number" step="0.01" min="0" inputMode="decimal" placeholder="0 zł" defaultValue={params.od?.replace(',','.')}/></label>
 <label>Cena do<input name="do" type="number" step="0.01" min="0" inputMode="decimal" placeholder="zł" defaultValue={params.do?.replace(',','.')}/></label>
 <label>Strona katalogu<input name="str" type="number" inputMode="numeric" min="1" max="298" placeholder="np. 245" defaultValue={params.str}/></label>
 <button aria-label="Zastosuj cenę i stronę" type="submit">Zastosuj <ArrowRight size={15}/></button>
 </form></div>
 <select aria-label="Sortowanie" className="pmInput" value={params.sort||''} onChange={e=>update('sort',e.target.value)}><option value="">Polecane</option><option value="katalog">Kolejność katalogu</option><option value="az">Nazwa A–Z</option><option value="za">Nazwa Z–A</option><option value="nowosci">Nowości</option><option value="cena">Cena rosnąco</option><option value="malejaco">Cena malejąco</option></select></div>
 {active.length>0&&<div className="filterChips">{active.map(([k,v])=><button key={k} onClick={()=>update(k,'')}>{k==='str'?'Strona '+v:k==='od'||k==='do'?k+' '+v+' zł':k==='wysokosc'||k==='srednica'?fields[k]+' '+v:v}<X size={14}/></button>)}<Link href="/katalog">Wyczyść filtry</Link></div>}</>
}
