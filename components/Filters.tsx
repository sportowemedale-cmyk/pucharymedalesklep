'use client'
import {useRouter} from 'next/navigation'
import {SlidersHorizontal, LayoutGrid, List, X} from 'lucide-react'
import {useOptimistic, useRef, useTransition, type FormEvent} from 'react'
import {type NavGroup, type Params} from '../lib/common'
import {collectionLabels} from './catalogLabels'
import styles from './Browse.module.css'

const fields: Record<string, string> = {
 sport: 'Dyscyplina', kolor: 'Kolor', wysokosc: 'Wysokość (cm)',
 srednica: 'Średnica (cm)', material: 'Materiał'
}
const states: Record<string, string> = {dostepne:'W magazynie', zamowienie:'Na zamówienie', brak:'Chwilowo brak'}
const dimensions = new Set(['wysokosc','srednica'])
const compare = new Intl.Collator('pl', {numeric: true})
type Options = {facets: Record<string, Record<string, number>>; params: Params; nav: NavGroup[]}

function chipLabel(key: string, value: string) {
 if (key === 'sekcja' && Object.hasOwn(collectionLabels, value)) return collectionLabels[value]
 if (key === 'stan' && Object.hasOwn(states, value)) return states[value]
 if (key === 'od' || key === 'do') return key + ' ' + value.replace('.', ',') + ' zł'
 if (dimensions.has(key)) return (key === 'wysokosc' ? 'Wysokość ' : 'Średnica ') + value + ' cm'
 return value
}

export function Filters({facets, params, nav}: Options) {
 const router = useRouter()
 const drawer = useRef<HTMLDialogElement>(null)
 const [pending, startTransition] = useTransition()
 const [filters, setFilters] = useOptimistic(params)

 function change(values: Params) {
  const next = {...filters, ...values}
  delete next.strona
  const query = new URLSearchParams()
  for (const [k,v] of Object.entries(next)) if (v) query.set(k,v)
  startTransition(() => {
   setFilters(next)
   router.push(query.size ? '/katalog?' + query : '/katalog', {scroll: false})
  })
 }

 const current = nav.find(x => x.name === filters.kategoria)
 const kinds = current ? current.items.filter(name => name !== current.name) : Object.keys(facets.rodzaj || {}).sort(compare.compare)
 const active = ['rodzaj', 'stan', 'od', 'do', ...Object.keys(fields), 'sekcja'].filter(key => filters[key])
 const clear = () => change(Object.fromEntries(active.map(key => [key, ''])))

 function applyPrice(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()
  const form = event.currentTarget
  const price = (name: string) => (form.elements.namedItem(name) as HTMLInputElement)
  const od = price('od').value.replace(',', '.')
  const limit = price('do').value.replace(',', '.')
  if (limit && (Number(limit) <= 0 || Number(od) > Number(limit))) {
   price('do').setCustomValidity(Number(limit) <= 0 ? 'Podaj cenę większą od zera.' : 'Cena maksymalna nie może być niższa od minimalnej.')
   price('do').reportValidity()
   return
  }
  if ((filters.od || '') !== od || (filters.do || '') !== limit) change({od, do: limit})
  drawer.current?.close()
 }

 const availability = (mobile: boolean) => <label>Dostępność
  <select aria-label={mobile ? 'Dostępność produktów' : 'Dostępność'} value={filters.stan || ''} onChange={e => change({stan:e.target.value})}>
   <option value="">Wszystkie produkty</option>
   {Object.entries(states).map(([v,t]) => <option key={v} value={v}>{t}</option>)}
  </select>
 </label>
 const pageSize = (mobile: boolean) => <label>Na stronie
  <select aria-label={mobile ? 'Liczba produktów na stronie' : 'Na stronie'} value={filters.ile || '24'} onChange={e => change({ile:e.target.value})}>
   {[12,24,48,96].map(v => <option key={v}>{v}</option>)}
  </select>
 </label>

 const panel = (mobile: boolean) => <>
  <div className={styles.panelTitle}>
   <h2>Filtry</h2>
   {active.length > 0 && <button type="button" onClick={clear}>Wyczyść</button>}
   {mobile && <button type="button" aria-label="Zamknij filtry" onClick={() => drawer.current?.close()}><X/></button>}
  </div>
  <div className={'tree ' + styles.categories}>
   <label>Kategoria
    <select aria-label="Kategoria" value={filters.kategoria || ''} onChange={e => change({kategoria:e.target.value, rodzaj:''})}>
     <option value="">Wszystkie produkty</option>
     {nav.map(n => <option key={n.name} value={n.name}>{n.name} ({n.count})</option>)}
    </select>
   </label>
   {(kinds.length > 0 || filters.rodzaj) && <label>Rodzaj
    <select aria-label="Rodzaj" value={filters.rodzaj || ''} onChange={e => change({rodzaj:e.target.value})}>
     <option value="">Wszystkie</option>
     {filters.rodzaj && !kinds.includes(filters.rodzaj) && <option>{filters.rodzaj}</option>}
     {kinds.map(name => <option key={name} value={name}>{name} ({facets.rodzaj?.[name] || 0})</option>)}
    </select>
   </label>}
  </div>
  {mobile && availability(true)}
  <form key={(filters.od || '') + '-' + (filters.do || '')} className={'range ' + styles.range}
   id={mobile ? 'mobilePrice' : 'desktopPrice'} onSubmit={applyPrice}
   onInput={e => {for (const input of e.currentTarget.querySelectorAll('input')) input.setCustomValidity('')}}>
   {['od','do'].map(name => <label key={name}>Cena {name} (zł)
    <input name={name} type="text" inputMode="decimal" pattern="[0-9]+([,.][0-9]{1,2})?"
     placeholder={name === 'od' ? '0' : 'bez limitu'} defaultValue={filters[name]?.replace('.', ',')}
     onInvalid={e => {if (e.currentTarget.validity.patternMismatch) e.currentTarget.setCustomValidity('Wpisz cenę w złotych, np. 49,90.')}}/>
   </label>)}
   {!mobile && <button type="submit">Zastosuj cenę</button>}
  </form>
  {Object.keys(fields).filter(key => facets[key] || filters[key]).map(key => {
   const choices = {...facets[key]}
   const selected = filters[key] || ''
   if (selected && !Object.hasOwn(choices, selected)) choices[selected] = 0
   const sorted = Object.keys(choices).sort(dimensions.has(key)
    ? (a,b) => Number(a.replace(',','.')) - Number(b.replace(',','.')) : compare.compare)
   return <label key={key}>{fields[key]}
    <select value={selected} aria-label={fields[key]} onChange={e => change({[key]:e.target.value})}>
     <option value="">Wszystkie</option>
     {sorted.map(v => <option key={v} value={v}>{v} ({choices[v]})</option>)}
    </select>
   </label>
  })}
  {mobile && pageSize(true)}
 </>

 return <>
  <aside className={'filterSide ' + styles.side} aria-label="Filtry produktów">
   <a className="skip" href="#wyniki">Przejdź do wyników</a>
   {panel(false)}
  </aside>
  <dialog ref={drawer} aria-label="Kategorie i filtry" className={'mobileFilters ' + styles.drawer}
   onClick={e => {if (e.target === e.currentTarget) e.currentTarget.close()}}>
   <div className={'filterSide ' + styles.side}>{panel(true)}
    <div className={styles.showResults}><button className="pmBtn primary" type="submit" form="mobilePrice">Pokaż wyniki</button></div>
   </div>
  </dialog>
  <div className={'resultTools ' + styles.tools} aria-busy={pending}>
   <div className={'toolRow ' + styles.toolRow}>
    <button className="filtersBtn" aria-haspopup="dialog" type="button" onClick={() => drawer.current?.showModal()}>
     <SlidersHorizontal size={19}/> Filtry
    </button>
    <div className="viewSwitch" role="group" aria-label="Widok produktów">
     <button type="button" title="Galeria" aria-label="Galeria" aria-pressed={filters.widok !== 'lista'} onClick={() => change({widok:''})}><LayoutGrid size={19}/><span>Galeria</span></button>
     <button type="button" title="Lista" aria-label="Lista" aria-pressed={filters.widok === 'lista'} onClick={() => change({widok:'lista'})}><List size={19}/><span>Lista</span></button>
    </div>
    {availability(false)}
    {pageSize(false)}
    <label>Sortowanie
     <select aria-label="Sortowanie" value={filters.sort || ''} onChange={e => change({sort:e.target.value})}>
      <option value="">Polecane</option>
      <option value="cena">Od najtańszych</option>
      <option value="malejaco">Od najdroższych</option>
      <option value="nowosci">Nowości</option>
      <option value="az">Nazwa A–Z</option>
      <option value="za">Nazwa Z–A</option>
      <option value="symbol">Symbol A–Z</option>
     </select>
    </label>
   </div>
   {active.length > 0 && <div className="filterChips">
    {active.map(key => {
     const label = chipLabel(key, filters[key]!)
     return <button type="button" key={key} aria-label={'Usuń filtr ' + label} onClick={() => change({[key]:''})}>{label}<X size={16}/></button>
    })}
    {active.length > 1 && <button className={styles.clear} type="button" onClick={clear}>Wyczyść filtry</button>}
   </div>}
  </div>
 </>
}
