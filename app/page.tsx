import Link from 'next/link'
import {ArrowRight,ChevronRight,PenLine,Trophy,UsersRound} from 'lucide-react'
import home from '../components/SetInvite.module.css'
import {Hero,Featured} from '../components/Home'
import {modelCount} from '../components/catalogLabels'
import {FAQ} from '../components/Info'
import {catPath,categoryPaths,summarize} from '../lib/common'
import {getCMS} from '../lib/store'
import {navigation,products,disciplines} from '../lib/catalog'
import {dailyAward} from '../lib/dailyAward'
import type {Product} from '../types'
export const metadata={alternates:{canonical:'/'}}
export default async function Home(){
 const data=await products(),cms=await getCMS(),cats=navigation(data)
 const find=(ids:string[])=>ids.map(id=>data.find(p=>p.id===id)).filter((p):p is Product=>!!p)
 const daily=dailyAward(data)
 const sort=(arr:Product[])=>[...new Set(arr.filter(x=>x.id!==daily?.id&&x.variants[0]?.image))].slice(0,4).map(p=>summarize(p,undefined,true))
 const sport=disciplines(data)
 return <main>
 <Hero title={cms.heroTitle} description={cms.heroDescription}/>
 <section className="wrap shopCategories"><div className="sectionTop"><h2>Wybierz kategorię nagród</h2><Link className="pmMore" href="/katalog">Wszystkie produkty <ArrowRight/></Link></div>
 <div className="tileGrid">{['Puchary','Medale','Statuetki','Statuetki szklane','Dyplomy','Wstążki'].map(name=><Link key={name} href={catPath(name)}>
 <img alt="" src={categoryPaths[name]} width="230" height="200"/><strong>{name}</strong><span>{modelCount(cats.find(c=>c.name===name)?.count ?? 0)} <ArrowRight/></span>
 </Link>)}</div>
 <div className="helpLine"><Link href="/zestaw"><Trophy/>Stwórz zestaw nagród<ChevronRight/></Link><Link href="/produkt/dyplom-drewniany"><PenLine/>Zaprojektuj dyplom<ChevronRight/></Link><Link href="/dla-firm-i-klubow"><UsersRound/>Dla firm i klubów<ChevronRight/></Link></div>
 </section>
 <Featured daily={daily} sections={{Polecane:sort([...data.filter(p=>p.featured),...find(['2100','mmc30050','rp8000-s-g','m65']),...data]),Nowości:sort([...find(['rp8001-s-g','2101','mmc2040','8366']),...data].filter(p=>p.isNew)),Bestsellery:sort([...find(['7243','mmc34050','rfst3040-br','v2-w-r']),...data].filter(p=>p.bestseller))}}/>
 <section className={'wrap '+home.invite}>
  <img width="560" height="700" loading="lazy" alt="Zawodniczka z medalem odbiera puchar" src="/tryumf/event.webp"/>
  <div>
   <h2>Stwórz swój zestaw</h2>
   <p>Podaj budżet i liczbę osób. Dobierzemy nagrody na Twoje wydarzenie.</p>
   <form action="/zestaw" method="get">
    <label>Budżet w zł<input name="budzet" type="text" inputMode="decimal" maxLength={14} placeholder="np. 500"/></label>
    <label>Liczba osób<input name="osoby" type="text" inputMode="numeric" maxLength={5} placeholder="np. 30"/></label>
    <button className="pmBtn primary">Dobierz nagrody <ArrowRight size={20} aria-hidden/></button>
   </form>
  </div>
 </section>
 <section className="wrap pmSection"><div className="sectionTop"><h2>Znajdź swoją dyscyplinę</h2><Link className="pmMore" href="/dyscypliny">Wszystkie <ArrowRight/></Link></div><div className="sportLinks">{['Piłka nożna','Siatkówka','Koszykówka','Biegi','Pływanie','Kolarstwo','Tenis ziemny','Szachy'].filter(s=>sport.includes(s)).map(s=><Link key={s} href={'/katalog?sport='+encodeURIComponent(s)}>{s}<ChevronRight size={17}/></Link>)}</div></section>
 <FAQ text={cms.faq}/>
 </main>
}
