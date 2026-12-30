import Link from 'next/link'
import {redirect} from 'next/navigation'
import {retiredSection} from '../../lib/publicOffer'
import {ChevronLeft, ChevronRight} from 'lucide-react'
import {products, search, navigation} from '../../lib/catalog'
import {toParams, type CardData, type Params} from '../../lib/common'
import {Cards, type BrowseCard} from '../../components/Cards'
import {collectionLabels, modelCount} from '../../components/catalogLabels'
import {Filters} from '../../components/Filters'
import styles from '../../components/Browse.module.css'
import type {Product} from '../../types'

type Props = {searchParams: Promise<Record<string, string | string[] | undefined>>}

async function catalogParams(searchParams:Props['searchParams']){
 const f=toParams(await searchParams)
 if(retiredSection(f.kategoria)||retiredSection(f.rodzaj)){
  if(retiredSection(f.kategoria))delete f.kategoria
  if(f.rodzaj?.startsWith('Wstążki'))f.kategoria='Wstążki'
  delete f.rodzaj
  delete f.strona
  const query=new URLSearchParams(f as Record<string,string>).toString()
  redirect(query?'/katalog?'+query:'/katalog')
 }
 return f
}

export async function generateMetadata({searchParams}: Props) {
 const f = await catalogParams(searchParams)
 return {
  title: f.kategoria || f.sport || 'Katalog nagród',
  alternates: {canonical: f.kategoria ? '/katalog?kategoria=' + encodeURIComponent(f.kategoria) : '/katalog'}
 }
}

function describeCard(card: CardData, model: Product, exact: boolean): BrowseCard {
 const {variants} = model
 const selected = variants.find(v => v.sku === card.sku)!
 const heights = [...new Set(variants.map(v => v.specs['Wysokość [cm]']).filter(Boolean))]
 const colors = new Set(variants.map(v => v.specs.Kolor).filter(Boolean))
 const cm = (value: string) => Number(value.replace(',', '.'))
 heights.sort((a,b) => cm(a) - cm(b))
 const size = heights.length > 1 ? heights[0] + '–' + heights.at(-1) + ' cm'
  : heights.length ? heights[0] + ' cm'
  : selected.specs['Średnica [cm]'] ? 'Ø ' + selected.specs['Średnica [cm]'] + ' cm' : ''

 // An exact hit must show the matched variant even when the model has cheaper alternatives.
 return {
  ...card,
  from: !exact && card.from,
  units: selected.pack ? selected.specs.Opakowanie : undefined,
  detail: exact && card.label !== card.sku ? card.label : size,
  choice: heights.length > 1 ? 'rozmiary' : colors.size > 1 ? 'kolory' : 'warianty',
 }
}

function Pagination({page, pages, params}: {page: number; pages: number; params: Params}) {
 if (pages <= 1) return null
 const link = (i: number) => '/katalog?' + new URLSearchParams({...params, strona: String(i)})
 const visible = Array.from({length: pages}, (_, i) => i+1)
  .filter(n => n === 1 || n === pages || Math.abs(page-n) < 3)
 return <nav className={'pages ' + styles.pages} aria-label="Strony wyników">
  {page > 1 && <Link rel="prev" href={link(page-1)} aria-label="Poprzednia strona"><ChevronLeft size={18}/><span>Poprzednia</span></Link>}
  {visible.map((n, i) => <span className={styles.pageNumber} key={n}>
   {n > visible[i-1] + 1 && <span aria-hidden>…</span>}
   <Link aria-label={'Strona ' + n} aria-current={n === page ? 'page' : undefined} href={link(n)}>{n}</Link>
  </span>)}
  <span className={styles.pageStatus}>Strona {page} z {pages}</span>
  {page < pages && <Link rel="next" href={link(page+1)} aria-label="Następna strona"><span>Następna</span><ChevronRight size={18}/></Link>}
 </nav>
}

export default async function Catalog({searchParams}: Props) {
 const f = await catalogParams(searchParams)
 const list = await products()
 const res = search(list, f, ['12','48','96'].includes(f.ile || '') ? Number(f.ile) : 24)
 const models = new Map(list.map(p => [p.id, p]))
 const exact = !!(f.q || f.kolor || f.wysokosc || f.srednica || f.material || f.stan || f.od || f.do)
 const items = res.products.map(card => describeCard(card, models.get(card.id)!, exact))
 const title = f.q ? 'Wyniki dla „' + f.q + '”' : f.rodzaj || f.sport || f.kategoria ||
  (f.sekcja && Object.hasOwn(collectionLabels, f.sekcja) && collectionLabels[f.sekcja]) || 'Wszystkie produkty'
 const withoutPrice = new URLSearchParams(f as Record<string,string>)
 for (const key of ['od','do','strona']) withoutPrice.delete(key)
 return <main className="wrap listing">
  <nav className="crumb" aria-label="Ścieżka nawigacji"><Link href="/">Strona główna</Link> / <Link href="/katalog">Katalog</Link>{f.kategoria && ' / ' + f.kategoria}</nav>
  <div className={'catalogHeading ' + styles.heading}>
   <h1>{title} <small aria-live="polite" aria-atomic="true">{modelCount(res.count)}</small></h1>
   <span>Ceny orientacyjne z VAT</span>
  </div>
  <div className={'shopList ' + styles.listing + (f.widok === 'lista' ? ' rows' : '')}>
   <Filters facets={res.facets} params={f} nav={navigation(list)}/>
   <div className="shopResults" id="wyniki" tabIndex={-1}>
    {res.count ? <>
     <Cards items={items}/>
     <Pagination page={res.page} pages={res.pages} params={f}/>
    </> : <div className="emptyBox">
     <h2>Nie znaleźliśmy takich produktów</h2>
     <p>{res.uncertain ? 'Niektóre ceny wymagają potwierdzenia. Usuń limit ceny lub poproś o wycenę.' : 'Spróbuj wpisać krótszą nazwę lub usuń jeden z filtrów.'}</p>
     {f.od || f.do ? <Link className="pmBtn primary" href={'/katalog?' + withoutPrice}>Usuń limit ceny</Link>
      : <Link className="pmBtn primary" href="/katalog">Pokaż wszystkie produkty</Link>}
     <Link className="pmMore" href="/kontakt">Poproś o pomoc w wyborze →</Link>
    </div>}
   </div>
  </div>
 </main>
}
