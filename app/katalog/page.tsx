import Link from 'next/link'

import {products,search,navigation} from '../../lib/catalog'
import {toParams} from '../../lib/common'
import {Cards} from '../../components/Cards'
import {Filters} from '../../components/Filters'
type Props={searchParams:Promise<Record<string,string|string[]|undefined>>}
export async function generateMetadata({searchParams}:Props){const f=toParams(await searchParams);return {robots:Object.keys(f).some(k=>k!=='kategoria')?{index:false,follow:true}:undefined,title:f.kategoria||f.sport||'Katalog nagród',alternates:{canonical:f.kategoria?'/katalog?kategoria='+encodeURIComponent(f.kategoria):'/katalog'}}}
const intro:Record<string,string>={Puchary:'Porównaj wysokość i średnicę kielicha. W jednej serii możesz wybrać trzy rozmiary na podium i dodać tabliczki z grawerem.',Medale:'Wybierz średnicę, motyw oraz kolor wykończenia. Przy planowaniu zawodów uwzględnij wstążki i miejsce na emblemat.',Statuetki:'Statuetki odlewane, metalowe i akrylowe podkreślają charakter wyróżnienia. Zacznij od dyscypliny lub materiału.','Statuetki szklane':'Szkło na jubileusze i gale. Przed zakupem sprawdź wysokość nagrody oraz to, czy wybrany model ma etui.',Dyplomy:'Wybierz dyplom drewniany lub szklany. Sprawdź format i dostępną powierzchnię na podziękowanie.',Trofea:'Porównaj formy trofeów i dobierz wzór do tematu wydarzenia.',Figurki:'Dobierz figurkę do dyscypliny i sprawdź zgodność gwintu z postumentem.',Wstążki:'Dopasuj szerokość wstążki do uchwytu medalu oraz barwy do klubu.',Akcesoria:'Sprawdź rozmiar emblematu i wymiary etui, zanim dodasz je do zestawu.'}
export default async function Catalog({searchParams}:Props){
 const f=toParams(await searchParams),list=await products(),res=search(list,f,['12','48','96'].includes(f.ile||'')?Number(f.ile):24),sections:Record<string,string>={nowosci:'Nowości',bestsellery:'Bestsellery','best-price':'Best Price'}
 const link=(i:number)=>'/katalog?'+new URLSearchParams({...f,strona:String(i)})
 return <main className="wrap listing"><div className="crumb"><Link href="/">Strona główna</Link> / <Link href="/katalog">Katalog</Link>{f.kategoria?' / '+f.kategoria:''}</div>
 <div className="catalogHeading"><h1>{f.q?'Wyniki dla „'+f.q+'”':f.rodzaj||f.sport||f.kategoria||sections[f.sekcja||'']||'Wszystkie produkty'} <small>({res.count})</small></h1><span>Orientacyjne ceny brutto i netto</span></div>
 {f.kategoria&&intro[f.kategoria]&&<p className="catalogIntro">{intro[f.kategoria]}</p>}
 <div className={'shopList '+(f.widok==='lista'?'rows':'')}>
 <Filters facets={res.facets} params={f} nav={navigation(list)}/>
 <div className="shopResults"> {res.count?<><Cards items={res.products}/><nav className="pages" aria-label="Strony wyników">{Array.from({length:res.pages},(_,i)=>i+1).filter(n=>n===1||n===res.pages||Math.abs(res.page-n)<3).map(n=><Link aria-current={n===res.page?'page':undefined} href={link(n)} key={n}>{n}</Link>)}</nav></>:<div className="emptyBox"><h2>Brak dopasowań</h2><p>{res.uncertain?'Ceny tych modeli wymagają potwierdzenia. Usuń limit ceny lub poproś o wycenę.':'Zmień zapytanie lub usuń wybrane filtry.'}</p><Link className="pmBtn" href="/katalog">Pokaż wszystkie produkty</Link><Link href="/wycena">Zapytaj pracownię →</Link></div>}</div></div></main>
}
