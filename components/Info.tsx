import type {CMS} from '../lib/store'
import {Studio} from './Studio'
import Link from 'next/link'
import {Gallery} from './Gallery'
import {ArrowRight,Plus} from 'lucide-react'
import {addr,email,map} from '../lib/common'
export function Workshop(){return <section className="wrap pmSection workshop"><img width="560" height="700" src="/tryumf/event.webp" alt="Puchary i personalizowane trofea" loading="lazy"/><div><div className="eyebrow">Jastrzębie-Zdrój</div><h2>Twoja treść na nagrodzie</h2><p>Imię zawodnika, logo klubu, wynik biegu. W pracowni przy ul. Gagarina 100 dobieramy metodę znakowania do powierzchni nagrody. Wybierz model i sprawdź układ tekstu przed wyceną.</p><Link prefetch={false} className="pmBtn" href="/personalizacja">Poznaj możliwości <ArrowRight/></Link></div></section>}
const questions=[
 ['Ile trwa przygotowanie nagród?','Termin zależy od dostępności modeli, liczby sztuk i sposobu znakowania. Podaj datę zawodów i liczbę nagród, a potwierdzimy, kiedy będą gotowe.'],
 ['Czy mogę dodać logo i własny napis?','Tak. Na karcie produktu wpisz treść i dodaj logo w formacie JPG lub PNG do podglądu. Do grawerowania najlepiej przygotować też plik wektorowy PDF lub SVG.'],
 ['Co obejmuje cena w katalogu?','Przy każdym wariancie znajdziesz orientacyjną cenę brutto i netto. W przypadku kartonów jest to cena całego opakowania. Koszt personalizacji i dostawy potwierdzimy w wycenie.'],
 ['Jak dobrać zestaw dla klubu lub szkoły?','W konfiguratorze zestawu wpisz liczbę konkurencji, miejsc i zawodników. Przy nagrodach drużynowych uwzględnij też rezerwowych. Dane do faktury ustalimy osobno.'],
 ['Czy nagrody można odebrać osobiście?','Odbiór przy ul. Gagarina 100 w Jastrzębiu-Zdroju uzgodnij z pracownią. Jeśli wolisz wysyłkę, podaj miejscowość i kod pocztowy, a sprawdzimy koszt i termin dostawy.'],
 ['Jak znaleźć konkretny model Tryumf?','Wpisz kod z katalogu, np. 2100B, w wyszukiwarce sklepu. Na karcie produktu porównasz zdjęcia, rozmiary i ceny wariantów.'],
 ['Co wpisać na tabliczce pucharu?','Zacznij od nazwy zawodów. W kolejnych wierszach dodaj kategorię, zajęte miejsce i datę. Sprawdzimy, czy tekst zmieści się na wybranej tabliczce.'],
 ['Jak zatwierdzić projekt?','W koncie gościa otwórz zapisany projekt. Kiedy otrzymasz wersję do zatwierdzenia, sprawdź pisownię nazwisk i daty. Możesz jeszcze zgłosić poprawki. Wersja testowa nie uruchamia produkcji.'],
 ['Gdzie zgłosić reklamację lub zwrot?','Napisz na adres biuro.stsmedia@gmail.com. Podaj numer zamówienia i opisz sprawę. Personalizacja nie ogranicza prawa do reklamacji.']
]
export function FAQ({text,standalone=false}:{text?:string;standalone?:boolean}){
 const custom=text?.split('\n').map(l=>l.split('|').map(s=>s.trim())).filter(([q,a])=>q&&a)
 const faq=custom?.length?custom:questions
 const Heading=standalone?'h1':'h2'
 const limit=standalone?faq.length:5
 return <section className="pmFaq" id="faq">
  <div className="wrap faqBody">
   <div className="faqIntro">
    <Heading>Najczęstsze <em>pytania</em></Heading>
    <p>Potrzebujesz pomocy przy wyborze nagród lub przygotowaniu graweru?</p>
    <Link prefetch={false} href="/kontakt">Zapytaj pracownię <ArrowRight size={18}/></Link>
   </div>
   <div className="faqList">
    {faq.slice(0,limit).map(([q,a],i)=><details key={i} name="pytania">
     <summary>{q}<Plus size={19} aria-hidden="true"/></summary><p>{a}</p>
    </details>)}
    {limit<faq.length&&<Link prefetch={false} href="/faq">Wszystkie pytania ({faq.length}) <ArrowRight size={17}/></Link>}
   </div>
  </div>
 </section>
}
export const guides:Record<string,string[]>={
 'puchary-na-turniej':['Jak wybrać puchary na turniej piłkarski?', 'Rozpisz kategorie wiekowe i liczbę miejsc. Przy czterech kategoriach i trzech nagradzanych drużynach potrzebujesz dwunastu pucharów. W jednej serii porównaj trzy wysokości. Sprawdź, czy najmniejsza podstawa pomieści nazwę turnieju.', 'Osobno zaplanuj nagrody dla bramkarza, strzelca i zawodnika turnieju. Jeśli wszyscy gracze mają dostać medal, policz pełne składy z rezerwowymi. Przed wysłaniem listy sprawdź pisownię nazw klubów.'],
 'zawody-szkolne':['Jak zaplanować nagrody na zawody szkolne?', 'Zrób tabelę z konkurencją, klasą, miejscem i liczbą osób. W sztafecie 4 × 100 m trzy miejsca oznaczają dwanaście medali. Ustal, czy nagradzacie też rezerwowych i jak rozwiążecie remisy.', 'W osobnej kolumnie zapisz liczbę dyplomów za udział. Oddziel dane do graweru od informacji organizacyjnych. Uporządkuj listę w kolejności wręczania, żeby prowadzący mógł ją sprawdzić przed finałem.'],
 'tekst-na-statuetke':['Jaki tekst umieścić na statuetce?', 'Zacznij od osoby lub zespołu. W drugiej linii nazwij osiągnięcie, w trzeciej dodaj miejsce i rok. Na małej tabliczce skróć tytuł imprezy zamiast zmniejszać litery.', 'Przykładowa dedykacja dla trenera brzmi „Dla Trenera Marka • Za cierpliwość na każdym treningu • Drużyna juniorów”. Przed akceptacją sprawdź odmianę imion, wielkie litery i polskie znaki.'],
 'logo-do-graweru':['Jak przygotować logo do grawerowania?', 'Wybierz wektorowy plik SVG lub PDF z tekstem zamienionym na krzywe. Usuń zewnętrzne odnośniki i bitmapy tła. Sam zapis zdjęcia w PDF nie poprawi ostrości krawędzi.', 'Przygotuj wersję jednobarwną. Wydrukuj ją w docelowym rozmiarze i sprawdź, czy nie zlewają się cienkie linie i małe napisy. Ustal z pracownią, które pola mają zostać wygrawerowane.'],
 'budzet-medali':['Jak dobrać medale do budżetu wydarzenia?', 'Od kwoty przeznaczonej na nagrody odejmij puchary, przygotowanie grafiki i dostawę. Pozostałą część podziel przez liczbę medalistów. Wynik to limit na medal ze wstążką i znakowaniem.', 'Przykładowo 900 zł na 100 uczestników daje 9 zł na osobę. Porównując dwa warianty, sprawdź, czy cena obejmuje wstążkę, emblemat i napis na rewersie. Przy zakupie w opakowaniach policz koszt pełnych paczek.']
}
export const pages:Record<string,string[]>={
 ...guides,
 'blog':['Poradniki','Praktyczne wskazówki dla osób, które organizują zawody, przygotowują dedykacje i zamawiają nagrody dla zespołów.'],
 'o-nas':['Puchary i Medale','Przy ul. Gagarina 100 w Jastrzębiu-Zdroju pomagamy klubom, szkołom i firmom dobrać nagrody do okazji i budżetu. Możesz zacząć od jednego wyróżnienia lub od listy konkurencji na cały turniej.'],
 'pracownia':['Nasza pracownia','Dobieramy materiał, wymiary tabliczki i technikę znakowania. Prześlij treść oraz logo i podaj datę wydarzenia. Po sprawdzeniu wykonalności uzgodnimy projekt, koszt i termin odbioru.'],
 'grawerowanie':['Grawerowanie w Jastrzębiu-Zdroju','Na tabliczce pucharu umieść nazwę wydarzenia, kategorię i miejsce. Przy szkle warto sprawdzić kontrast logotypu na jasnym i ciemnym tle. Materiał oraz dostępną powierzchnię potwierdzimy dla konkretnego modelu.'],
 'partner':['Oficjalny Złoty Partner Tryumf','Współpracujemy z Tryumf jako Złoty Partner. Pomagamy porównać warianty nagród dostępnych w katalogu dostawcy, dopasować dodatki i uzgodnić znakowanie w naszej pracowni.'],
 'realizacje':['Galeria nagród Tryumf','Zobacz, jak wyglądają różne wykończenia medali, pucharów i statuetek na zdjęciach producenta Tryumf.'],
 'dla-szkol':['Nagrody dla szkół i przedszkoli','Przygotuj listę klas i konkurencji. Połącz medale za udział w dniu sportu z dyplomami za osiągnięcia i pucharami dla zwycięskich zespołów.'],
 'dla-firm':['Nagrody dla firm i samorządów','Na galę, jubileusz lub podziękowanie proponujemy szkło, drewno i akryl. Przygotuj logo, nazwiska i nazwy stanowisk. Przy wielu wyróżnieniach prześlij listę w arkuszu.'],
 'dla-klubow':['Puchary dla klubów sportowych','Zaplanuj osobne trofea dla drużyn i statuetki dla zawodników. Sprawdź rozmiary jednej serii oraz miejsce na herb klubu.'],
 'dla-organizatorow':['Nagrody na zawody i biegi','Podaj liczbę startujących, kategorii i nagradzanych miejsc. Zestaw dobierzesz do budżetu, a napisy dodasz w koszyku osobno dla każdego modelu.'],
 'indywidualne':['Zamówienia indywidualne','Opisz osobę, okazję i pomysł na prezent. Przygotujemy propozycję materiału, kształtu oraz osobistej dedykacji.'],
 'katalogi':['Katalogi do pobrania','Katalog Tryumf 2026 obejmuje puchary, medale, dyplomy, figurki i trofea. Przed zamówieniem potwierdź wariant i cenę z pracownią.'],
 'faq':['Pytania i odpowiedzi'],
 'cookies':['Polityka cookies','Sesja klienta i panelu używa niezbędnych cookies. Koszyk i ulubione zapisujemy w przeglądarce. Nie uruchamiamy analityki ani reklamy. Ustawienia możesz zmienić w stopce.'],
 'kontakt':['Kontakt i dane firmy','Puchary i Medale Sp. z o.o. • NIP 6332240252 • REGON 383437540 • KRS 0000787581',addr,'Poniedziałek–piątek 08:00–20:00, sobota 09:00–14:00, niedziela zamknięte.'],
 'personalizacja':['Personalizacja nagród','Wybierz model i wariant w katalogu. Dodaj napis na tabliczce, grawer lub nadruk, a następnie sprawdź podgląd tekstu i logo. Do kilku sztuk możesz dołączyć różne nazwiska.','Dostępność techniki, pole znakowania i koszt usługi wymagają osobnego potwierdzenia.'],
 'dla-firm-i-klubow':['Nagrody dla firm i klubów','Organizujesz ligę szkolną, bieg charytatywny lub galę firmową? Zacznij od liczby uczestników i miejsc. W zestawie możesz połączyć puchary dla drużyn, medale dla zawodników i wyróżnienia dla trenerów.','Przy zamówieniach dla klubów, szkół, gmin, fundacji i firm uwzględniamy osobne dane nabywcy i odbiorcy.'],
 'regulamin':['Regulamin','Serwis testowy umożliwia sprawdzenie katalogu i konfiguracji nagród. Nie dochodzi do zawarcia umowy sprzedaży. Wpisuj wyłącznie fikcyjne dane testowe. Zapisy testowe nie stanowią wiążącej oferty ani zlecenia produkcji.'],
 'dostawa-i-platnosci':['Dostawa i płatności','W tej wersji nie pobieramy płatności i nie nadajemy przesyłek. Odbiór w Jastrzębiu-Zdroju oraz sposób pakowania, cenę i datę dostawy należy uzgodnić z pracownią.'],
 'zwroty':['Zwroty','Przy zakupie na odległość konsument może co do zasady odstąpić od umowy w terminie 14 dni. Wyjątek może dotyczyć rzeczy nieprefabrykowanych, wykonanych według specyfikacji konsumenta lub służących jego zindywidualizowanym potrzebom. Ocena zależy od konkretnego produktu.','Wzór oświadczenia: Niniejszym odstępuję od umowy sprzedaży [towar, numer zamówienia]. Data odbioru, imię i nazwisko, adres konsumenta, data i podpis (dla wersji papierowej).'],
 'reklamacje':['Reklamacje','Zgłoś problem pracowni, opisując towar, datę zakupu, niezgodność i oczekiwany sposób rozwiązania. Możesz dołączyć zdjęcia. Personalizacja nie ogranicza uprawnień wynikających z niezgodności towaru z umową.'],
 'polityka-prywatnosci':['Polityka prywatności i cookies','Administratorem jest Puchary i Medale Sp. z o.o., '+addr+'. Kontakt: '+email+'. Wersja testowa nie służy do przesyłania prawdziwych danych osobowych.','Koszyk, ustawienia, historia i podgląd logo korzystają z pamięci przeglądarki. Cookie gościa działa przez 30 dni od odświeżenia sesji w koncie lub formularzu, a sesja administratora trwa do 4 godzin. Po zatwierdzeniu formularza dane kontaktowe, załączniki, napisy, preferencje i dane wydarzenia trafiają do bazy testowej. Konta przechowują e-mail, skrót hasła i dobrowolnie zapisany profil. Zdjęcia katalogowe produktów są przechowywane na serwerze sklepu.','Możesz usunąć dane lokalne w ustawieniach przeglądarki. W sprawie dostępu do danych, ich poprawienia, usunięcia lub ograniczenia przetwarzania napisz do administratora. Przysługuje Ci prawo wniesienia skargi do Prezesa UODO.'],
 'dostepnosc':['Dostępność','Strona umożliwia nawigację klawiaturą i ograniczenie ruchu w ustawieniach urządzenia. Jeśli napotkasz barierę, prześlij opis problemu oraz adres podstrony lub skontaktuj się telefonicznie.']
}
export function Info({page,cms}:{page:string;cms:CMS}){
 const [title,...content]=pages[page],lines=cms.pages?.[page]?.trim()?cms.pages[page].split('\n'):page==='kontakt'&&cms.hours?[...content.slice(0,2),cms.hours]:content,custom=page.startsWith('dla-')||['personalizacja','indywidualne','grawerowanie'].includes(page)
 if(page==='faq')return <main><FAQ text={cms.faq} standalone/>{lines.length>0&&<div className="wrap info">{lines.map(t=><p key={t}>{t}</p>)}</div>}</main>
 if(page==='realizacje')return <main className="wrap pmSection galleryPage">
  <h1>{title}</h1>{lines.map(t=><p key={t}>{t}</p>)}
  <Gallery images={cms.gallery} full/>
  <Link prefetch={false} className="pmMore" href="/wycena">Zapytaj o wycenę <ArrowRight/></Link>
 </main>
 return <main className="wrap pmSection info"><h1>{title}</h1>{page==='personalizacja'&&<Studio/>}
 {page==='blog'&&<div className="guideGrid">{Object.entries(guides).map(([k,[t]])=><Link prefetch={false} key={k} href={'/'+k}>{t}<ArrowRight/></Link>)}</div>}
 {page==='katalogi'&&<a href="/assets/katalog-tryumf-2026.pdf" className="pmBtn" download>Pobierz katalog 2026 · PDF, 18 MB</a>}
 {['regulamin','zwroty','reklamacje','polityka-prywatnosci','cookies','dostawa-i-platnosci'].includes(page)&&<small>Wersja robocza do weryfikacji przed rozpoczęciem sprzedaży</small>}{lines.map(t=><p key={t}>{t}</p>)}{page==='kontakt'&&<><p>{cms.contact}</p><a className="pmMore" href={map}>Wyznacz trasę <ArrowRight/></a></>}{Object.hasOwn(guides,page)&&<div className="heroActions"><Link prefetch={false} className="pmBtn" href="/zestaw">Zaplanuj zestaw</Link><Link prefetch={false} href="/blog">Wszystkie poradniki</Link></div>}
 {custom?<div className="heroActions"><Link prefetch={false} className="pmBtn" href={page==='personalizacja'?'/katalog':'/zestaw'}>{page==='personalizacja'?'Wybierz produkt':'Skompletuj zestaw'}</Link><Link prefetch={false} href="/wycena" className="pmBtn outline">Poproś o wycenę</Link></div>:<p><a href="tel:+48667281723">667 281 723</a> · <a href={'mailto:'+email}>{email}</a></p>}</main>
}
