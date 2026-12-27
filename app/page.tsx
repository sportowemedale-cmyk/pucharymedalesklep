import Link from 'next/link'
import Image from 'next/image'
import {ArrowRight,ArrowUpRight} from 'lucide-react'
import {Hero,Featured,Gallery} from '../components/Home'
import {FAQ,Workshop} from '../components/Info'
import {catPath,categoryPaths,summarize} from '../lib/common'
import {getCMS} from '../lib/store'
import {navigation,products,disciplines} from '../lib/catalog'
import type {Product} from '../types'
export const metadata={alternates:{canonical:'/'}}
export default async function Home(){
 const data=await products(),cms=await getCMS(),cats=navigation(data).filter(n=>n.name!=='Figurki').slice(0,6)
 const picks=['2100','mmc30050','gs811-32','f24','2101','hg15'].map(id=>data.find(p=>p.id===id)).filter((p):p is Product=>!!p)
 const sort=(arr:Product[])=>[...new Set(arr.filter(x=>x.variants[0]?.image))].slice(0,4).map(p=>summarize(p))
 const sport=disciplines(data)
 return <main>
 <Hero title={cms.heroTitle} description={cms.heroDescription}/>
 <section className="wrap catSection"><div className="sectionTop"><h2>Kategorie produktów</h2><Link className="pmMore" href="/katalog">Wszystkie produkty <ArrowRight/></Link></div>
 <div className="categoryGrid">{cats.map(({name})=><Link key={name} href={catPath(name)}><Image alt={name} src={'/kategorie/'+categoryPaths[name]+'.jpg'} sizes="(max-width:760px) 25vw, 155px" width={200} height={200} fetchPriority="low"/><span>{name}<ArrowUpRight size={17}/></span></Link>)}</div></section>
 <Featured sections={{Polecane:sort([...data.filter(p=>p.featured),...picks,...data]),Nowości:sort(data.filter(p=>p.isNew)),Bestsellery:sort(data.filter(p=>p.bestseller))}}/>
 <section className="pmBand"><div className="wrap"><div><div className="eyebrow">Dla organizatorów</div><h2>Skompletuj nagrody na zawody</h2><p>Podaj liczbę konkurencji i miejsc na podium. Dobierzemy liczbę pucharów, medali i dyplomów.</p><Link className="pmBtn gold" href="/zestaw">Stwórz zestaw <ArrowRight/></Link></div><img width="800" height="450" loading="lazy" alt="Zestaw nagród dla zawodników" src="/firma/gallery-showcase-800.webp"/></div></section>
 <section className="wrap pmSection"><div className="sectionTop"><h2>Wybierz dyscyplinę</h2><Link className="pmMore" href="/dyscypliny">Wszystkie <ArrowRight/></Link></div><div className="sportLinks">{['Piłka nożna','Siatkówka','Koszykówka','Biegi','Pływanie','Kolarstwo','Tenis ziemny','Szachy'].filter(s=>sport.includes(s)).map(s=><Link key={s} href={'/katalog?sport='+encodeURIComponent(s)}>{s}<ArrowUpRight size={17}/></Link>)}</div></section>
 <Workshop/><Gallery/><FAQ text={cms.faq}/>
 </main>
}
