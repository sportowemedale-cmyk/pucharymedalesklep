import Link from 'next/link'
import {ArrowRight, ChevronDown, Mail, MapPin, Phone} from 'lucide-react'
import {ContactForm} from './ContactForm'
import styles from './Contact.module.css'
import {inscriptionLabel} from '../lib/shopCommon'
import {addr,email,map} from '../lib/common'
export function Workshop(){return <section className="wrap pmSection workshop"><img width="560" height="700" src="/tryumf/event.webp" alt="Puchary i personalizowane trofea" loading="lazy"/><div><div className="eyebrow">Jastrzębie-Zdrój</div><h2>Twoja treść na nagrodzie</h2><p>Imię zawodnika, logo klubu, wynik biegu. W pracowni przy ul. Gagarina 100 dobieramy metodę znakowania do powierzchni nagrody. Wybierz model i sprawdź układ tekstu przed wyceną.</p><Link className="pmBtn primary" href="/personalizacja">Poznaj możliwości <ArrowRight/></Link></div></section>}

const defaultQuestions = [
 ['Jak dodać grawer lub logo?', 'Na karcie produktu wpisz treść graweru lub dodaj logo w formacie JPG albo PNG do podglądu. Sposób znakowania zależy od modelu.'],
 ['Co obejmuje cena w katalogu?', 'Podajemy orientacyjną cenę nagrody lub całego opakowania. Napis kosztuje '+inscriptionLabel+' brutto za każdy puchar z tekstem. Inne usługi i dostawę wyceniamy osobno.'],
 ['Ile trwa przygotowanie nagród?', 'Termin zależy od dostępności modelu i rodzaju znakowania. Zadzwoń i podaj liczbę nagród oraz datę zawodów, a sprawdzimy możliwy termin.'],
 ['Jak ustalić dostawę lub odbiór?', 'Zadzwoń, żeby potwierdzić koszt i termin dostawy lub umówić odbiór w pracowni przy ul. Gagarina 100 w Jastrzębiu-Zdroju.'],
]

function WorkshopPhone(){
 return <div className={styles.phone}>
  <a href="tel:+48667281723"><Phone aria-hidden size={21}/>667 281 723</a>
  <span>Pon.–pt. 08:00–20:00 · Sob. 09:00–14:00</span>
 </div>
}

export function FAQ({text}:{text?:string}){
 const questions = text?.trim()
  ? text.trim().split('\n').slice(0, 4).map(line => line.split('|').map(part => part.trim()))
  : defaultQuestions
 return <section className={'wrap pmSection ' + styles.layout} id="faq" aria-labelledby="faq-title">
  <div className={styles.faq}>
   <h2 id="faq-title">Najczęstsze pytania</h2>
   {questions.map(([question, answer], i) => <details name="shop-faq" key={i}>
    <summary>{question}<ChevronDown size={20} aria-hidden/></summary>
    <p>{answer}</p>
   </details>)}
   <div className={styles.call}>
    <WorkshopPhone/>
    <Link href="/kontakt" className="pmMore">Kontakt i dojazd <ArrowRight aria-hidden/></Link>
   </div>
  </div>
  <ContactForm/>
 </section>
}

function ContactPage({title, contact}:{title:string; contact?:string}){
 return <main className={'wrap pmSection ' + styles.layout}>
  <div className={styles.company}>
   <h1>{title}</h1>
   <WorkshopPhone/>
   <a className={styles.mail} href={'mailto:' + email}><Mail size={21} aria-hidden/>{email}</a>
   <div className={styles.address}>
    <MapPin size={21} aria-hidden/>
    <div>
     <h2>Puchary i Medale Sp. z o.o.</h2>
     <p>{addr.replaceAll('-', '\u2011')}</p>
     <Link className="pmMore" href={map}>Wyznacz trasę <ArrowRight aria-hidden/></Link>
    </div>
   </div>
   <p className={styles.registration}>
    <span><strong>NIP</strong> 6332240252</span>
    <span><strong>REGON</strong> 383437540</span>
    <span><strong>KRS</strong> 0000787581</span>
   </p>
   {contact && <p className={styles.extra}>{contact}</p>}
  </div>
  <ContactForm/>
 </main>
}

export const pages:Record<string,string[]>={
 'kontakt':['Kontakt i dane firmy'],
 'personalizacja':['Personalizacja nagród','Wybierz model i wariant w katalogu. Dodaj napis na tabliczce, grawer lub nadruk, a następnie sprawdź podgląd tekstu i logo. Do kilku sztuk możesz dołączyć różne nazwiska.','Napis na pucharze kosztuje '+inscriptionLabel+' brutto za sztukę. Cena aktualizuje się po wpisaniu tekstu. Nadruk na drewnianym dyplomie jest w cenie. Możesz wybrać gotowe podziękowanie, napisać własny tekst albo wgrać plik JPG lub PNG do 4 MB. Za etui do dyplomu doliczamy 20 zł za sztukę. Pozostałe zdobienia wyceniamy osobno.'],
 'dla-firm-i-klubow':['Nagrody dla firm i klubów','Organizujesz ligę szkolną, bieg charytatywny lub galę firmową? Zacznij od liczby uczestników i miejsc. W zestawie możesz połączyć puchary dla drużyn, medale dla zawodników i wyróżnienia dla trenerów.','Przy zamówieniach dla klubów, szkół, gmin, fundacji i firm uwzględniamy osobne dane nabywcy i odbiorcy.'],
 'regulamin':['Regulamin','Serwis testowy umożliwia sprawdzenie katalogu i konfiguracji nagród. Nie dochodzi do zawarcia umowy sprzedaży. Wpisuj wyłącznie fikcyjne dane testowe. Zapisy testowe nie stanowią wiążącej oferty ani zlecenia produkcji.'],
 'dostawa-i-platnosci':['Dostawa i płatności','W tej wersji nie pobieramy płatności i nie nadajemy przesyłek. Odbiór w Jastrzębiu-Zdroju oraz sposób pakowania, cenę i datę dostawy należy uzgodnić z pracownią.'],
 'zwroty':['Zwroty','Przy zakupie na odległość konsument może co do zasady odstąpić od umowy w terminie 14 dni. Wyjątek może dotyczyć rzeczy nieprefabrykowanych, wykonanych według specyfikacji konsumenta lub służących jego zindywidualizowanym potrzebom. Ocena zależy od konkretnego produktu.','Wzór oświadczenia: Niniejszym odstępuję od umowy sprzedaży [towar, numer zamówienia]. Data odbioru, imię i nazwisko, adres konsumenta, data i podpis (dla wersji papierowej).'],
 'reklamacje':['Reklamacje','Zgłoś problem pracowni, opisując towar, datę zakupu, niezgodność i oczekiwany sposób rozwiązania. Możesz dołączyć zdjęcia. Personalizacja nie ogranicza uprawnień wynikających z niezgodności towaru z umową.'],
 'polityka-prywatnosci':['Polityka prywatności i cookies','Administratorem jest Puchary i Medale Sp. z o.o., '+addr+'. W sprawach prywatności napisz na adres '+email+'. Wersja testowa nie służy do przesyłania prawdziwych danych osobowych.','Koszyk, ustawienia, historia i podgląd logo korzystają z pamięci przeglądarki. Cookie gościa działa przez 30 dni od odświeżenia sesji w koncie lub formularzu, a sesja administratora trwa do 4 godzin.','Dane kontaktowe z formularzy zamówienia i wyceny pozostają w przeglądarce. Do panelu przekazujemy pozycje, napisy, uwagi, preferencje i dane wydarzenia.','Gdy dodasz dyplom z własnym projektem do koszyka, plik JPG lub PNG trafi do prywatnego magazynu na 30 dni. Po zapisaniu zamówienia testowego lub wyceny plik może pobrać uprawniona obsługa sklepu.',
 'Po wysłaniu formularza „Napisz do nas” zapisujemy w prywatnym panelu sklepu testowy adres e-mail, treść wiadomości i imię, jeśli je podasz. Formularz nie wysyła automatycznych e-maili.','Dane testowe z formularzy zapisane na serwerze przetwarzamy w infrastrukturze Vercel. Zdjęcia katalogowe produktów są przechowywane na serwerze sklepu.','Możesz usunąć dane lokalne w ustawieniach przeglądarki. W sprawie dostępu do danych, ich poprawienia, usunięcia lub ograniczenia przetwarzania napisz do administratora. Przysługuje Ci prawo wniesienia skargi do Prezesa UODO.'],
 'dostepnosc':['Dostępność','Strona umożliwia nawigację klawiaturą i ograniczenie ruchu w ustawieniach urządzenia. Jeśli napotkasz barierę, prześlij opis problemu oraz adres podstrony lub skontaktuj się telefonicznie.']
}
export function Info({page,contact}:{page:string;contact?:string}){
 const [title,...lines]=pages[page],custom=['personalizacja','dla-firm-i-klubow'].includes(page)
 if(page==='kontakt')return <ContactPage title={title} contact={contact}/>
 return <main className="wrap pmSection info"><h1>{title}</h1>{!custom&&<small>Wersja robocza do weryfikacji przed rozpoczęciem sprzedaży</small>}{lines.map(t=><p key={t}>{t}</p>)}{custom?<div className="heroActions"><Link className="pmBtn primary" href={page==='personalizacja'?'/katalog':'/zestaw'}>{page==='personalizacja'?'Wybierz produkt':'Skompletuj zestaw'}</Link>{page==='personalizacja'&&<Link href="/produkt/dyplom-drewniany" className="pmBtn outline">Zaprojektuj dyplom</Link>}<Link href="/wycena" className="pmBtn outline">Poproś o wycenę</Link></div>:<p><a href="tel:+48667281723">667 281 723</a> · <a href={'mailto:'+email}>{email}</a></p>}</main>
}
