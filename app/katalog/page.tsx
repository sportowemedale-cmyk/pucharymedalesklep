import Link from 'next/link'
import {BookOpen,ArrowUpRight} from 'lucide-react'
import {products,search} from '../../lib/catalog'
import {toParams} from '../../lib/common'
import {Cards} from '../../components/Cards'
import {Filters} from '../../components/Filters'
type Props={searchParams:Promise<Record<string,string|string[]|undefined>>}
export async function generateMetadata({searchParams}:Props){const f=toParams(await searchParams);return {title:f.kategoria||f.sport||'Katalog nagród',alternates:{canonical:f.kategoria?'/katalog?kategoria='+encodeURIComponent(f.kategoria):'/katalog'}}}
export default async function Catalog({searchParams}:Props){
 const f=toParams(await searchParams),res=search(await products(),f)
 const link=(i:number)=>'/katalog?'+new URLSearchParams({...f,strona:String(i)})
 return <main className="wrap listing"><div className="crumb"><Link href="/">Strona główna</Link> / <Link href="/katalog">Katalog</Link>{f.kategoria?' / '+f.kategoria:''}</div>
 <div className="catalogHeading"><h1>{f.q?'Wyniki dla „'+f.q+'”':f.rodzaj||f.sport||f.kategoria||(f.str?'Katalog · strona '+f.str:'Wszystkie produkty')} <small>({res.count})</small></h1><a className="bookLink" target="_blank" rel="noopener noreferrer" href={'https://publuu.com/flip-book/681722/2753567'+(Number(f.str)?'/page/'+(Number(f.str)+2):'')}><BookOpen size={18}/>Katalog 2027<ArrowUpRight size={16}/></a></div>
 <Filters facets={res.facets} params={f}/>
 {res.count?<><Cards items={res.products}/><nav className="pages" aria-label="Strony wyników">{Array.from({length:res.pages},(_,i)=>i+1).filter(n=>n===1||n===res.pages||Math.abs(res.page-n)<3).map(n=><Link aria-current={n===res.page?'page':undefined} href={link(n)} key={n}>{n}</Link>)}</nav></>:<div className="emptyBox"><h2>Brak dopasowań</h2><p>{res.uncertain?'Ceny tych modeli wymagają potwierdzenia. Usuń limit ceny lub poproś o wycenę.':'Zmień zapytanie lub usuń wybrane filtry.'}</p><Link className="pmBtn" href="/katalog">Pokaż wszystkie produkty</Link><Link href="/wycena">Zapytaj pracownię →</Link></div>}</main>
}
