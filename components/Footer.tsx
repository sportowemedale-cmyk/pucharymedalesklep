'use client'
import Link from 'next/link'
import {usePathname} from 'next/navigation'
import {Privacy} from './Privacy'
import {Logo} from './Header'
import {catPath,email,map} from '../lib/common'
export function Footer({categories,hours}:{categories:string[];hours?:string}){
 if(usePathname()==='/admin')return null
 return <footer className="pmFoot"><div className="wrap">
 <div className="footCols"><div><Logo dark/><a href={map}>ul. Gagarina 100<br/>44-268 Jastrzębie-Zdrój</a><a href="tel:+48667281723">667 281 723</a><a href={'mailto:'+email}>{email}</a><p>{hours||'Pon.–pt. 08:00–20:00 · Sob. 09:00–14:00'}</p></div>
 <div><strong>Produkty</strong>{categories.map(c=><Link prefetch={false} key={c} href={catPath(c)}>{c}</Link>)}</div>
 <div><strong>Pracownia</strong><Link prefetch={false} href="/personalizacja">Personalizacja</Link><Link prefetch={false} href="/wycena">Zapytaj o wycenę</Link><Link prefetch={false} href="/zestaw">Zestaw nagród</Link><Link prefetch={false} href="/dla-firm-i-klubow">Dla firm i klubów</Link><Link prefetch={false} href="/pracownia">Nasza pracownia</Link><Link prefetch={false} href="/o-nas">O nas</Link><Link prefetch={false} href="/grawerowanie">Grawerowanie</Link><Link prefetch={false} href="/realizacje">Realizacje</Link><Link prefetch={false} href="/katalogi">Katalogi PDF</Link><Link prefetch={false} href="/blog">Poradniki</Link><Link prefetch={false} href="/kontakt">Kontakt i dane firmy</Link><Link prefetch={false} href="/faq">Najczęstsze pytania</Link></div>
 <div><strong>Obsługa klienta</strong><Link prefetch={false} href="/dostawa-i-platnosci">Dostawa i płatności</Link><Link prefetch={false} href="/reklamacje">Reklamacje</Link><Link prefetch={false} href="/zwroty">Zwroty</Link><Link prefetch={false} href="/regulamin">Regulamin</Link><Link prefetch={false} href="/polityka-prywatnosci">Polityka prywatności</Link><Link prefetch={false} href="/dostepnosc">Dostępność</Link><Link prefetch={false} href="/cookies">Polityka cookies</Link><Privacy/></div></div>
 <div className="copyright">© Puchary i Medale Sp. z o.o. · Wersja testowa. Sprzedaż i płatności są wyłączone.</div></div>
 </footer>
}
