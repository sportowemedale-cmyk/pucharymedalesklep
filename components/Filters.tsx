'use client'
import {useRouter} from 'next/navigation'
import {SlidersHorizontal} from 'lucide-react'
import {useState} from 'react'
import Link from 'next/link'
import type {Params} from '../lib/common'
const fields:Record<string,string>={kategoria:'Kategoria',rodzaj:'Rodzaj',sport:'Dyscyplina',kolor:'Kolor',material:'Materiał',wysokosc:'Wysokość (cm)',srednica:'Średnica (cm)'}
export function Filters({facets,params}:{facets:Record<string,Record<string,number>>;params:Params}){
 const router=useRouter(),[open,show]=useState(false)
 function update(k:string,v:string){
 const query=new URLSearchParams(params as Record<string,string>);query.delete('strona')
 if(k==='kategoria')for(const x of Object.keys(fields))query.delete(x)
 if(v)query.set(k,v);else query.delete(k)
 router.push('/katalog?'+query,{scroll:false})
 }
 return <div className={'pmFilters '+(open?'shown':'')}><button className="mobileToggle" onClick={()=>show(!open)}><SlidersHorizontal size={17}/> Filtry</button>
 <div>{Object.keys(fields).filter(k=>facets[k]||params[k]).map(k=><select className="pmInput" key={k} value={params[k]||''} aria-label={fields[k]} onChange={e=>update(k,e.target.value)}><option value="">{fields[k]}</option>{Object.entries(facets[k]||{[params[k]!]:0}).sort((a,b)=>a[0].localeCompare(b[0],'pl',{numeric:true})).map(([v,n])=><option key={v} value={v}>{v} ({n})</option>)}</select>)}
 <Link href="/katalog">Wyczyść</Link></div>
 <select aria-label="Sortowanie" className="pmInput" value={params.sort||''} onChange={e=>update('sort',e.target.value)}><option value="">Polecane</option><option value="az">Nazwa A–Z</option><option value="za">Nazwa Z–A</option><option value="popularne">Popularne</option><option value="nowosci">Nowości</option><option value="cena">Cena rosnąco</option><option value="malejaco">Cena malejąco</option></select></div>
}
