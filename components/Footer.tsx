'use client'
import Link from 'next/link'
import {usePathname} from 'next/navigation'
import {useRef} from 'react'
import {Logo} from './Header'
import {catPath,email,map} from '../lib/common'
export function Footer({categories}:{categories:string[]}){
 const ref=useRef<HTMLDialogElement>(null)
 if(usePathname()==='/admin')return null
 function choose(value:string){localStorage.setItem('pmConsent',value);ref.current?.close()}
 return <footer className="pmFoot"><div className="wrap">
 <div className="footCols"><div><Logo dark/><a href={map}>ul. Gagarina 100<br/>44-268 Jastrzębie-Zdrój</a><a href="tel:+48667281723">667 281 723</a><a href={'mailto:'+email}>{email}</a><p>Pon.–pt. 08:00–20:00<br/>Sob. 09:00–14:00</p></div>
 <div><strong>Produkty</strong>{categories.map(c=><Link key={c} href={catPath(c)}>{c}</Link>)}</div>
 <div><strong>Pracownia</strong><Link href="/personalizacja">Personalizacja</Link><Link href="/wycena">Zapytaj o wycenę</Link><Link href="/zestaw">Zestaw nagród</Link><Link href="/dla-firm-i-klubow">Dla firm i klubów</Link><Link href="/kontakt">Kontakt i dane firmy</Link><Link href="/#faq">Najczęstsze pytania</Link></div>
 <div><strong>Obsługa klienta</strong><Link href="/dostawa-i-platnosci">Dostawa i płatności</Link><Link href="/reklamacje">Reklamacje</Link><Link href="/zwroty">Zwroty</Link><Link href="/regulamin">Regulamin</Link><Link href="/polityka-prywatnosci">Polityka prywatności</Link><Link href="/dostepnosc">Dostępność</Link><button onClick={()=>ref.current?.showModal()}>Ustawienia cookies</button></div></div>
 <div className="copyright">© Puchary i Medale Sp. z o.o. · Wersja testowa. Sprzedaż i płatności są wyłączone.</div></div>
 <dialog ref={ref} className="pmDialog"><div className="lightBox"><h2>Ustawienia cookies</h2><p>Koszyk, ulubione i historia korzystają z pamięci przeglądarki. Sesja wymaga niezbędnych cookies. W tej wersji nie działają skrypty marketingowe ani analityczne.</p><button className="pmBtn" onClick={()=>choose('necessary')}>Tylko niezbędne</button><button onClick={()=>choose('all')}>Akceptuję wszystkie</button></div></dialog></footer>
}
