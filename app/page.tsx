import Link from 'next/link'
import {ArrowRight,ChevronRight,PenLine,Trophy,UsersRound} from 'lucide-react'
import {Hero,Featured} from '../components/Home'
import {Studio} from '../components/Studio'
import {Gallery,FAQ} from '../components/Info'
import {catPath,summarize} from '../lib/common'
import {getCMS} from '../lib/store'
import {products,disciplines} from '../lib/catalog'
import type {Product} from '../types'
export const metadata={alternates:{canonical:'/'}}
export default async function Home(){
 const data=await products(),cms=await getCMS()
 const find=(ids:string[])=>ids.map(id=>data.find(p=>p.id===id)).filter((p):p is Product=>!!p)
 const sort=(arr:Product[])=>[...new Set(arr.filter(x=>x.variants[0]?.image))].slice(0,4).map(p=>summarize(p,undefined,true))
 const sport=disciplines(data)
 return <main id="top">
 <Hero image={cms.heroImage} title={cms.heroTitle} description={cms.heroDescription}/>
 <section className="wrap collections" id="oferta"><div className="sectionTop"><h2>Odkryj kategorie</h2><Link prefetch={false} href="/katalog">Wszystkie produkty <ArrowRight size={19}/></Link></div>
 <div className="studioTiles">{['Puchary','Medale','Statuetki','Statuetki szklane','Dyplomy','Trofea'].map((name,i)=><Link prefetch={false} key={name} href={catPath(name)}>
 <div><img alt="" src={'/studio/'+i+'.webp'} loading="lazy" decoding="async" fetchPriority="low" width="508" height="508"/></div><span>{i===3?'Szkło':name}<ArrowRight size={18}/></span>
 </Link>)}</div>
 <div className="helpLine"><Link prefetch={false} href="/zestaw"><Trophy/>Skompletuj zestaw na zawody<ChevronRight/></Link><Link prefetch={false} href="/personalizacja"><PenLine/>Grawer i personalizacja<ChevronRight/></Link><Link prefetch={false} href="/dla-firm-i-klubow"><UsersRound/>Dla firm i klubów<ChevronRight/></Link></div>
 </section>
 <Featured sections={{Premium:sort([...find(['2100','1076','1057','1042-n']),...data.filter(p=>p.category==='Puchary')]),Polecane:sort([...data.filter(p=>p.featured),...find(['2100','mmc30050','rp8000-s-g','m65']),...data]),Nowości:sort([...find(['rp8001-s-g','2101','mmc2040','8366']),...data].filter(p=>p.isNew)),Bestsellery:sort([...find(['7243','mmc34050','rfst3040-br','v2-w-r']),...data].filter(p=>p.bestseller))}}/>
 <section id="brief" className="wrap eventBand"><img width="560" height="700" loading="lazy" alt="Zawodniczka z medalem odbiera puchar" src="/tryumf/event.webp"/><div><h2>Nagrody na Twoje zawody</h2><p>Podaj liczbę konkurencji, miejsc i zawodników. Dobierzemy liczbę pucharów, medali, wstążek i dyplomów oraz podliczymy koszt zestawu.</p><Link prefetch={false} className="pmBtn primary" href="/zestaw">Stwórz zestaw <ArrowRight/></Link></div></section>
 <section className="wrap pmSection"><div className="sectionTop"><h2>Znajdź swoją dyscyplinę</h2><Link prefetch={false} className="pmMore" href="/dyscypliny">Wszystkie <ArrowRight/></Link></div><div className="sportLinks">{['Piłka nożna','Siatkówka','Koszykówka','Biegi','Pływanie','Kolarstwo','Tenis ziemny','Szachy'].filter(s=>sport.includes(s)).map(s=><Link prefetch={false} key={s} href={'/katalog?sport='+encodeURIComponent(s)}>{s}<ChevronRight size={17}/></Link>)}</div></section>
 <section id="pracownia" className="wrap pmSection"><Studio/></section>
 <section id="okazje" className="wrap pmSection"><h2>Wybierz okazję</h2><div className="guideGrid">{[['dla-szkol','Szkoły i przedszkola'],['dla-firm','Gale, jubileusze i podziękowania'],['dla-organizatorow','Turnieje i biegi'],['dla-klubow','Sport klubowy'],['indywidualne','Prezenty indywidualne'],['blog','Poradniki']].map(([k,v])=><Link prefetch={false} key={k} href={'/'+k}>{v}<ArrowRight/></Link>)}</div></section>
 <section className="wrap pmSection"><div id="o-nas" className="sectionTop"><h2>Pracownia w Jastrzębiu-Zdroju</h2><Link prefetch={false} href="/pracownia" className="pmMore">Poznaj nas <ArrowRight/></Link></div>
 <p>Wybierz nagrodę, prześlij tekst i logo, a następnie uzgodnij z nami projekt oraz termin odbioru.</p>
 <div id="realizacje"><Gallery images={cms.gallery}/></div><Link prefetch={false} href="/realizacje" className="pmMore">Realizacje i przykłady z oferty Tryumf <ArrowRight/></Link>
 </section>
 <FAQ text={cms.faq}/>
 <section id="kontakt" className="wrap pmSection shopContact"><h2>Porozmawiajmy o nagrodach</h2><p>ul. Gagarina 100, Jastrzębie-Zdrój · {cms.hours||'Pon.–pt. 08:00–20:00, sob. 09:00–14:00'}</p><div className="ctaPair"><a href="tel:+48667281723">667 281 723</a><Link prefetch={false} href="/kontakt">Kontakt i dojazd <ArrowRight size={17}/></Link><Link id="katalog" prefetch={false} href="/katalogi">Katalog PDF <ArrowRight size={17}/></Link></div></section>
 </main>
}
