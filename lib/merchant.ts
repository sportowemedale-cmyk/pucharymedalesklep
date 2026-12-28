import {inStock,productLink} from './common'
import type {Product} from '../types'

const xml=(s:string)=>s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export function merchantFeed(data:Product[],site:string){
 const rows=data.flatMap(p=>p.variants.flatMap(v=>{
  if(!p.source?.startsWith('https://tryumf.com/')||!v.price||!v.image||!v.stock||v.stock==='Na zamówienie'||v.pack||(v.minQty??1)>1||v.sku.length>50)return []
  const title=v.title||p.name+' '+v.label
  const description=[p.description||p.name,v.label].join(' · ')
  const page=site+productLink(p.id,v.sku)
  const photo=new URL(v.image,site).href
  const gtin=v.ean&&/^\d{8}$|^\d{12,14}$/.test(v.ean)?'<g:gtin>'+v.ean+'</g:gtin>':''
  return ['<item><g:id>'+xml(v.sku)+'</g:id><g:title>'+xml(title.slice(0,150))+'</g:title><g:description>'+xml(description.slice(0,5000))+'</g:description><g:link>'+xml(page)+'</g:link><g:image_link>'+xml(photo)+'</g:image_link><g:brand>Tryumf</g:brand>'+gtin+'<g:price>'+(v.price/100).toFixed(2)+' PLN</g:price><g:availability>'+(inStock(v)?'in_stock':'out_of_stock')+'</g:availability></item>']
 }))
 return '<?xml version="1.0" encoding="UTF-8"?><rss xmlns:g="http://base.google.com/ns/1.0" version="2.0"><channel><title>Puchary i Medale</title><link>'+xml(site)+'</link><description>Nagrody sportowe</description>'+rows.join('\n')+'</channel></rss>'
}
