import type {Line, Product, Variant} from '../types'

export const methods = ['Grawer', 'Tabliczka z tekstem', 'Nadruk', 'Własne logo', 'Projekt indywidualny']
export const fonts = ['Klasyczny', 'Nowoczesny', 'Kursywa']
export const aligns = ['left', 'center', 'right'] as const
export const clientTypes = ['Osoba prywatna','Firma','Klub sportowy','Szkoła','Instytucja publiczna','Inna organizacja']
export const maxQty = 9999
export const maxRows = 250
export const maxLines = 100
export const maxNote = 600
export const maxText = 360
export const maxName = 100

export const money = (value:number|null) => value === null ? 'Zapytaj o cenę' :
  (value/100).toLocaleString('pl-PL',{minimumFractionDigits:2,maximumFractionDigits:2})+' zł'

export function indexProducts(products: Product[]) {
  const idx = new Map<string,{product:Product;variant:Variant}>()
  for (const product of products) for (const variant of product.variants) idx.set(variant.sku,{product,variant})
  return idx
}

export function validQty(v:Variant,qty:number) {
  return Number.isInteger(qty)&&qty>=(v.minQty??1)&&qty<=maxQty&&qty%(v.qtyStep??1)===0
}

export function unitPrice(v:Variant,qty:number):number|null {
  if(v.price===null)return null
  let price=v.price
  for(const [from,amount] of v.tiers??[])if(from>1&&qty>=from)price=amount
  return price
}

export function changedLines(lines:Line[],idx:ReturnType<typeof indexProducts>) {
  return lines.filter(l=>{
    const item = idx.get(l.sku)
    return !item || item.product.id !== l.id || !validQty(item.variant,l.qty) || unitPrice(item.variant,l.qty) !== l.price
  })
}

export function total(lines: Pick<Line,'qty'|'price'>[]) {
  return lines.length && lines.every(l=>l.price!=null) ?
    lines.reduce((a,l)=>a+(l.price??0)*l.qty,0) : null
}

export function availability(v:Variant) {
  return v.availability ? v.availability + ' · stan do potwierdzenia' : 'Dostępność do potwierdzenia'
}
