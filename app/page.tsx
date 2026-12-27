import Link from 'next/link'
import {Photo} from '../components/Photo'
import {ArrowRight,ArrowUpRight} from 'lucide-react'
import {Hero,Featured,Gallery} from '../components/Home'
import {FAQ,Workshop} from '../components/Info'
import {catPath,categoryPaths,summarize} from '../lib/common'
import {getCMS} from '../lib/store'
import {navigation,products,disciplines} from '../lib/catalog'
import type {Product} from '../types'
export const metadata={alternates:{canonical:'/'}}
export default async function Home(){
 const data=await products(),cms=await getCMS(),cats=navigation(data)
 const picks=['2100','mmc30050','ml2-soc-g-bk','c069','hg15'].map(id=>data.find(p=>p.id===id)).filter((p):p is Product=>!!p)
 const sort=(arr:Product[])=>[...new Set(arr.filter(x=>x.variants[0]?.image))].slice(0,4).map(p=>summarize(p))
 const sport=disciplines(data)
 return <main>
 <Hero title={cms.heroTitle} description={cms.heroDescription}/>
 <section className="wrap catSection"><div className="sectionTop"><h2>Kategorie produktów</h2><Link className="pmMore" href="/katalog">Wszystkie produkty <ArrowRight/></Link></div>
 <div className="categoryGrid">{cats.map(({name})=><Link key={name} href={catPath(name)}><Photo alt={name} src={categoryPaths[name]} width={200} height={200} fetchPriority="low"/><span>{name}<ArrowUpRight size={17}/></span></Link>)}</div></section>
 <Featured sections={{Polecane:sort([...data.filter(p=>p.featured),...picks,...data]),Nowości:sort([...cats.map(c=>data.find(p=>p.category===c.name&&p.isNew)).filter((p):p is Product=>!!p),...data.filter(p=>p.isNew)]),'Na zamówienie':sort(data.filter(p=>['ecocast','custom','fusionform','lasercut'].includes(p.id)))}}/>
 <section className="pmBand"><div className="wrap"><div><div className="eyebrow">Dla organizatorów</div><h2>Skompletuj nagrody na zawody</h2><p>Podaj liczbę konkurencji i miejsc na podium. Dobierzemy liczbę pucharów, medali i dyplomów.</p><Link className="pmBtn gold" href="/zestaw">Stwórz zestaw <ArrowRight/></Link></div><img width="800" height="450" loading="lazy" alt="Nagrody zaprojektowane na zamówienie" src="/sts27/69d9f71d8531.webp"/></div></section>
 <section className="wrap pmSection"><div className="sectionTop"><h2>Wybierz dyscyplinę</h2><Link className="pmMore" href="/dyscypliny">Wszystkie <ArrowRight/></Link></div><div className="sportLinks">{['Piłka nożna','Siatkówka','Koszykówka','Biegi','Pływanie','Kolarstwo','Tenis','Szachy'].filter(s=>sport.includes(s)).map(s=><Link key={s} href={'/katalog?sport='+encodeURIComponent(s)}>{s}<ArrowUpRight size={17}/></Link>)}</div></section>
 <Workshop/><Gallery/><FAQ text={cms.faq}/>
 </main>
}
