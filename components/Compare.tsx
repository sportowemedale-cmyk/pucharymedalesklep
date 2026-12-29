'use client'
import Link from 'next/link'
import {ArrowRight,Scale,X} from 'lucide-react'
import {save,useStored} from './Favorite'
import {Photo} from './Photo'
import {money,productLink} from '../lib/common'
import {useProducts} from './ShopBase'
import {useState} from 'react'

const store='pmCompare'
export const useCompared=()=>useStored(store)
export function Compare({sku,full=false}:{sku:string;full?:boolean}){
 const items=useCompared(),selected=items.includes(sku)
 const [limit,show]=useState(false)
 function toggle(){
  if(!selected&&items.length>=4){show(true);return}
  save(store,selected?items.filter(s=>s!==sku):[...items,sku])
 }
 return <div className="compareAction"><button type="button" title={selected?'Usuń z porównania':'Porównaj'} aria-label={(selected?'Usuń z porównania ':'Porównaj ')+sku} aria-pressed={selected} onClick={toggle}><Scale size={18}/>{full&&(selected?'W porównaniu':'Porównaj')}</button>
 {limit&&items.length>=4&&!selected&&<Link href="/porownanie">Limit 4 produktów. Otwórz porównanie</Link>}</div>
}
export function Comparison(){
 const list=useCompared(),{index,loading,error}=useProducts(list)
 const specs=Array.from(new Set(list.flatMap(s=>Object.keys(index.get(s)?.variant.specs??{})))).filter(k=>k!=='Wariant')
 return <main className="wrap pmSection">
 <div className="sectionTop"><h1>Porównanie produktów</h1>{list.length>0&&<button onClick={()=>save(store,[])}>Wyczyść</button>}</div>
 {loading||error?<p>{error||'Wczytywanie…'}</p>:!list.length?<div className="emptyBox"><Scale aria-hidden/><h2>Wybierz produkty do porównania</h2><p>Użyj ikony wagi na karcie produktu. Możesz porównać maksymalnie cztery warianty.</p><Link href="/katalog" className="pmBtn primary">Przejdź do katalogu <ArrowRight/></Link></div>:
 <div className="compareBox"><table><thead><tr><th>Produkt</th>{list.map(s=>{
 const item=index.get(s)
 return <th key={s}><button aria-label={'Usuń '+s} onClick={()=>save(store,list.filter(k=>k!==s))}><X size={18}/></button>{item?<Link href={productLink(item.product.id,s)}><Photo alt="" src={item.variant.image||item.product.cover}/>{item.variant.title||item.product.name}</Link>:s+' · niedostępny'}</th>})}</tr></thead>
 <tbody>{['Symbol','Cena brutto','Cena netto','Dostępność',...specs].map(k=><tr key={k}><th scope="row">{k}</th>{list.map(s=>{
 const v=index.get(s)?.variant
 return <td key={s}>{!v?'—':k==='Symbol'?s:k==='Cena brutto'?money(v.price)+(v.pack?' / opak.':' / szt.'):k==='Cena netto'?money(v.net??null):k==='Dostępność'?v.availability:v.specs[k]||'—'}</td>
 })}</tr>)}</tbody></table></div>}
 </main>
}
