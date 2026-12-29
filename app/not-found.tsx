import Link from 'next/link'
export default function NotFound(){
 return <main className="wrap pmSection emptyBox"><h1>Nie znaleziono strony</h1><p>Adres mógł się zmienić albo produkt jest już poza ofertą.</p><Link className="pmBtn primary" href="/katalog">Przejdź do katalogu</Link></main>
}
