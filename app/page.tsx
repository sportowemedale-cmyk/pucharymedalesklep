import Link from 'next/link'
import {ArrowRight,BookOpen,Building2,ChevronRight,Gift,GraduationCap,Medal,PenLine,Phone,MapPin,Trophy,UsersRound} from 'lucide-react'
import {Hero,Featured} from '../components/Home'
import {Studio} from '../components/Studio'
import {Gallery} from '../components/Gallery'
import {FAQ} from '../components/Info'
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
 <section id="okazje" className="wrap pmSection">
  <h2>Wybierz okazję</h2>
  <div className="occasions">{([
   ['dla-szkol','Szkoły i przedszkola',GraduationCap],
   ['dla-firm','Gale i jubileusze',Building2],
   ['dla-organizatorow','Turnieje i biegi',Medal],
   ['dla-klubow','Sport klubowy',UsersRound],
   ['indywidualne','Prezenty indywidualne',Gift],
   ['blog','Poradniki',BookOpen]
  ] as const).map(([k,v,Icon])=><Link prefetch={false} key={k} href={'/'+k}><Icon/>{v}<ChevronRight size={17}/></Link>)}</div>
 </section>
 <section id="realizacje" className="wrap pmSection">
  <div className="sectionTop"><h2>Galeria nagród Tryumf</h2><Link prefetch={false} className="pmMore" href="/realizacje">Cała galeria <ArrowRight/></Link></div>
  <Gallery images={cms.gallery}/>
 </section>
 <FAQ text={cms.faq}/>
 <section id="kontakt" className="shopContact">
  <img src="/tryumf/wide2.webp" alt="" loading="lazy" decoding="async"/>
  <div className="wrap" id="o-nas">
   <Link href="/pracownia" className="workshopAddress"><MapPin size={17}/>Pracownia w Jastrzębiu-Zdroju</Link>
   <h2>Porozmawiajmy <em>o nagrodach</em></h2>
   <p>Opowiedz nam o wydarzeniu. Pomożemy dobrać nagrody, zaplanować grawer i ustalić termin odbioru.</p>
   <div className="ctaPair"><a href="tel:+48667281723"><Phone size={17}/>667 281 723</a><Link prefetch={false} href="/kontakt">Kontakt i dojazd <ArrowRight size={17}/></Link></div>
  </div>
 </section>
 </main>
}
