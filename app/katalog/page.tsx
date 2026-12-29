import Link from 'next/link'

import {products,search,navigation} from '../../lib/catalog'
import {toParams} from '../../lib/common'
import {Cards} from '../../components/Cards'
import {collectionLabels} from '../../components/catalogLabels'
import {Filters} from '../../components/Filters'
type Props={searchParams:Promise<Record<string,string|string[]|undefined>>}
export async function generateMetadata({searchParams}:Props){const f=toParams(await searchParams);return {title:f.kategoria||f.sport||'Katalog nagród',alternates:{canonical:f.kategoria?'/katalog?kategoria='+encodeURIComponent(f.kategoria):'/katalog'}}}
export default async function Catalog({searchParams}:Props){
 const f=toParams(await searchParams),list=await products(),res=search(list,f,['12','48','96'].includes(f.ile||'')?Number(f.ile):24)
 const link=(i:number)=>'/katalog?'+new URLSearchParams({...f,strona:String(i)})
 return <main className="wrap listing"><div className="crumb"><Link href="/">Strona główna</Link> / <Link href="/katalog">Katalog</Link>{f.kategoria?' / '+f.kategoria:''}</div>
 <div className="catalogHeading"><h1>{f.q?'Wyniki dla „'+f.q+'”':f.rodzaj||f.sport||f.kategoria||(f.sekcja && Object.hasOwn(collectionLabels,f.sekcja) && collectionLabels[f.sekcja])||'Wszystkie produkty'} <small>({res.count})</small></h1><span>Orientacyjne ceny brutto i netto</span></div>
 <div className={'shopList '+(f.widok==='lista'?'rows':'')}>
 <Filters facets={res.facets} params={f} nav={navigation(list)}/>
 <div className="shopResults"> {res.count?<><Cards items={res.products}/><nav className="pages" aria-label="Strony wyników">{Array.from({length:res.pages},(_,i)=>i+1).filter(n=>n===1||n===res.pages||Math.abs(res.page-n)<3).map(n=><Link aria-current={n===res.page?'page':undefined} href={link(n)} key={n}>{n}</Link>)}</nav></>:<div className="emptyBox"><h2>Brak dopasowań</h2><p>{res.uncertain?'Ceny tych modeli wymagają potwierdzenia. Usuń limit ceny lub poproś o wycenę.':'Zmień zapytanie lub usuń wybrane filtry.'}</p><Link className="pmBtn primary" href="/katalog">Pokaż wszystkie produkty</Link><Link className="pmMore" href="/kontakt">Poproś o pomoc w wyborze →</Link></div>}</div></div></main>
}
