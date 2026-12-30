import type {Product} from '../types'
import {inStock, stockLabel} from './common'
import {unitPrice, validQty} from './shopCommon'

// Standard trophies with one finish and a choice of heights, sold individually.
const rotation = ['7247', '3163', '4173', '7260', '4219', '2085', '7235m', '7262']
const warsawDate = new Intl.DateTimeFormat('sv-SE', {timeZone: 'Europe/Warsaw'})

export function dailyAward(products: Product[], now = new Date()) {
 const candidates = rotation.flatMap(id => {
  const product = products.find(p => p.id === id)
  if (!product || product.category !== 'Puchary') return []
  const sizes = product.variants.flatMap(v => {
   const height = Number(v.specs['Wysokość [cm]']?.replace(',', '.'))
   const price = unitPrice(v, 1)
   if (!Number.isFinite(height) || height <= 0 || !v.image?.trim() || !inStock(v) ||
       v.pack || !validQty(v, 1) || price === null || price <= 0) return []
   return [{sku: v.sku, height, image: v.image, price, stock: stockLabel(v)}]
  }).sort((a, b) => a.height - b.height)
  if (sizes.length < 2 || new Set(sizes.map(s => s.height)).size !== sizes.length) return []
  return [{id, name: product.name, sizes}]
 })
 if (!candidates.length) return
 // Treat the local calendar date as a UTC date so a DST change never skips a turn.
 const day = Date.parse(warsawDate.format(now)) / 86_400_000
 return candidates[day % candidates.length]
}

export type DailyAward = NonNullable<ReturnType<typeof dailyAward>>
