'use client'
import Link from 'next/link'
import {usePathname} from 'next/navigation'
import {ArrowUp,ArrowUpRight,Clock3,Mail,MapPin,Phone} from 'lucide-react'
import {Privacy} from './Privacy'
import {Logo} from './Header'
import {catPath,email,map} from '../lib/common'

const workshop=[
 ['Nasza pracownia','/pracownia'],['O nas','/o-nas'],['Personalizacja','/personalizacja'],
 ['Grawerowanie','/grawerowanie'],['Galeria nagród','/realizacje'],['Dla firm i klubów','/dla-firm-i-klubow']
]
const support=[
 ['Najczęstsze pytania','/faq'],['Kontakt i dane firmy','/kontakt'],['Dostawa i płatności','/dostawa-i-platnosci'],
 ['Reklamacje','/reklamacje'],['Zwroty','/zwroty'],['Poradniki','/blog']
]
const legal=[
 ['Regulamin','/regulamin'],['Polityka prywatności','/polityka-prywatnosci'],
 ['Dostępność','/dostepnosc'],['Polityka cookies','/cookies']
]

function Links({items}:{items:string[][]}){
 return items.map(([name,href])=><Link prefetch={false} key={href} href={href}>{name}</Link>)
}

export function Footer({categories,hours}:{categories:string[];hours?:string}){
 const path=usePathname()
 if(path==='/admin')return null
 const groups=[
  {title:'Produkty',items:categories.map(c=>[c,catPath(c)])},
  {title:'Pracownia',items:workshop},
  {title:'Pomoc',items:support}
 ]
 return <footer className="pmFoot"><div className="wrap">
  <div className="footTop">
   <Logo dark/>
   <div>
    <Link prefetch={false} href="/zestaw">Zestaw nagród <ArrowUpRight/></Link>
    <Link id="katalog" prefetch={false} href="/katalogi">Katalogi PDF <ArrowUpRight/></Link>
    <Link prefetch={false} href="/wycena">Zapytaj o wycenę <ArrowUpRight/></Link>
   </div>
  </div>
  <div className="footCols">
   <address>
    <a href="tel:+48667281723"><Phone/>667 281 723</a>
    <a href={'mailto:'+email}><Mail/>{email}</a>
    <a href={map}><MapPin/>ul. Gagarina 100<br/>44-268 Jastrzębie-Zdrój</a>
    <span><Clock3/>{hours||<>Pon.–pt. 08:00–20:00<br/>Sob. 09:00–14:00</>}</span>
   </address>
   {groups.map(({title,items})=><nav key={title} aria-label={title}>
    <strong>{title}</strong><div><Links items={items}/></div>
   </nav>)}
  </div>
  <div className="footLegal"><Links items={legal}/><Privacy/>
   <a className="backTop" href="#tresc" aria-label="Wróć na górę strony"><ArrowUp size={18}/></a>
  </div>
  <div className="copyright"><span>© Puchary i Medale Sp. z o.o.</span><span>Wersja testowa. Sprzedaż i płatności są wyłączone.</span></div>
 </div></footer>
}
