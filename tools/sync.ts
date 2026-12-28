import Papa from 'papaparse'
import {z} from 'zod'
import type {Product,Variant} from '../types'
import {allProducts,recordPrice,StoreError,type CatalogState} from '../lib/store'

import {categories} from './sync-ui'
const id=z.string().regex(/^[a-z0-9][a-z0-9-]{0,159}$/).refine(v=>!(v in Object.prototype))
const sku=z.string().trim().min(1).max(125).regex(/^[^\x00-\x1f]+$/u)
export const safeImage=z.string().trim().max(1200).refine(value=>{
  if(!value)return true
  if(/^\/(?!\/)[a-zA-Z0-9_./-]+\.(?:png|webp|avif|jpeg|jpg)$/i.test(value)&&!value.includes('..'))return true
  try{
    const url=new URL(value)
    return url.protocol==='https:' && !url.username&&!url.password&&!url.port&&
      ['b.assecobs.com','tryumf.com','www.pucharymedale.com','pucharymedale.com'].includes(url.hostname)
  }catch{return false}
})
export const productInput=z.object({
  id, name:z.string().trim().min(1).max(240), category:z.enum(categories), subcategory:z.string().trim().max(160),
  description:z.string().trim().max(5000),sport:z.string().trim().max(100),
  featured:z.boolean(),locked:z.boolean(),archived:z.boolean(),
  sku,label:z.string().trim().min(1).max(300),availability:z.string().trim().max(150),image:safeImage,
  price:z.number().int().positive().max(999999999).nullable()
})
const rowSchema=z.object({
  sku, product_id:z.union([id,z.literal('')]).optional(), name:z.string().max(240).optional(),
  category:z.union([z.enum(categories),z.literal('')]).optional(),subcategory:z.string().max(160).optional(),
  label:z.string().max(300).optional(),image:safeImage.optional(),retail_gross_pln:z.string().max(10).optional(),
  availability:z.string().max(150).optional(), ean:z.string().regex(/^(?:[0-9]{8,14})?$/).optional(),
  sport:z.string().max(100).optional(),description:z.string().max(5000).optional()
}).strict()
export function parsePrice(raw:string){
  const valid=/^(\d{1,7})(?:[,.](\d{1,2}))?$/.exec(raw)
  if(!valid)throw new StoreError('Cena wymaga zapisu w PLN z dokładnością do grosza.')
  const cents=Number(valid[1])*100+Number((valid[2]||'').padEnd(2,'0'))
  if(cents<1)throw new StoreError('Cena musi być dodatnia.')
  return cents
}
export function csv(products:Product[]){
  const rows=products.flatMap(p=>p.variants.map(v=>({
    product_id:p.id,sku:v.sku,name:p.name,category:p.category,subcategory:p.subcategory,
    label:v.label,image:v.image,retail_gross_pln:v.price==null?'':(v.price/100).toFixed(2).replace('.',','),
    availability:v.availability??'',ean:v.ean??'',sport:p.sport??'',description:p.description??''
  })))
  return '\uFEFF'+Papa.unparse(rows,{delimiter:';',escapeFormulae:true})
}
const fmt=(n:number|null)=>n==null?'brak':(n/100).toFixed(2)+' zł'
export type ImportReport={
  rows:number;added:number;updated:number;unchanged:number;locked:number;unknown:number;missing:number
  suspicious:number;errors:string[];details:string[];hasPrices:boolean
}
// All rows are staged on an isolated snapshot. Callers must discard it on errors or missing confirmation.
export function stage(state:CatalogState,text:string,origin:string):ImportReport{
  if(!text.trim()||Buffer.byteLength(text)>3_000_000)throw new StoreError('Wybierz niepusty plik CSV do 3 MB.')
  const parsed=Papa.parse<Record<string,string>>(text,{header:true,skipEmptyLines:'greedy',transformHeader:h=>h.trim().toLowerCase(),transform:v=>v.trim(),delimitersToGuess:[';',',','\t']})
  if(parsed.errors.length||!parsed.meta.fields?.includes('sku')||!parsed.data.length)
    throw new StoreError('Sprawdź nagłówki, separator i kolumnę sku. Każdy wiersz musi mieć tyle samo pól.')
  // A review export can only supply the explicit approval column, never its reference amount.
  const ownerReview=parsed.meta.fields.includes('orientacyjna_brutto_pln_za_sztuke')
  if(ownerReview&&!parsed.meta.fields.includes('retail_gross_pln'))throw new StoreError('Brak kolumny retail_gross_pln.')
  const products=allProducts(state)
  const byId=new Map(products.map(p=>[p.id,p]))
  const bySku=new Map<string,Product>()
  const key=(s:string)=>s.toUpperCase()
  for(const p of products)for(const v of p.variants)bySku.set(key(v.sku),p)
  const report:ImportReport={rows:parsed.data.length,added:0,updated:0,unchanged:0,locked:0,unknown:0,missing:0,suspicious:0,errors:[],details:[],hasPrices:false}
  const seen=new Set<string>()
  const modelMeta=new Map<string,string>()
  const staged=new Map<string,Product>()
  for(const [i,raw] of parsed.data.entries()){
    if(report.errors.length>=50)break
    try{
      const input=rowSchema.safeParse(ownerReview?{sku:raw.sku,retail_gross_pln:raw.retail_gross_pln}:raw)
      if(!input.success)throw new StoreError('Nieprawidłowe kolumny lub dane w polu '+(input.error.issues[0]?.path.join('.')||'nagłówka'))
      const row=input.data
      const k=key(row.sku)
      if(seen.has(k))throw new StoreError('Powtórzony SKU '+row.sku)
      seen.add(k)
      const current=bySku.get(k)
      const productId=row.product_id||current?.id
      if(!productId||current&&current.id!==productId)throw new StoreError('Potrzebny prawidłowy product_id dla SKU '+row.sku)
      if(state.flags[productId]?.locked){report.locked++;continue}
      const original=byId.get(productId)
      if(!original&&(!row.category||!row.name||!row.image))throw new StoreError('Nowy model wymaga nazwy, kategorii i zdjęcia.')
      const p=staged.get(productId)??(original?structuredClone(original):{
        id:productId,name:row.name!,category:row.category!,subcategory:row.subcategory||'',variants:[]
      } as Product)
      const old=p.variants.find(v=>key(v.sku)===k)
      const v:Variant=old?{...old}:{sku:row.sku,image:row.image||'',label:row.label||row.sku,specs:{},price:null}
      if(!old&&!row.image)throw new StoreError('Nowy wariant wymaga zdjęcia.')
      const before=JSON.stringify(p)
      for(const field of ['name','category','subcategory','sport','description'] as const){
        const value=row[field]
        if(!value)continue
        const binding=productId+':'+field
        if(modelMeta.has(binding)&&modelMeta.get(binding)!==value)throw new StoreError('Niespójne dane modelu '+productId+' ('+field+').')
        modelMeta.set(binding,value)
        if(field==='description'&&p.description)continue
        p[field]=value
      }
      for(const field of ['availability','ean','label','image'] as const){
        const value=row[field]
        if(value)v[field]=value
        if(field==="availability"&&value&&value!==old?.availability)v.stock=value.split(" (")[0]
      }
      if(row.retail_gross_pln){
        v.price=parsePrice(row.retail_gross_pln)
        report.hasPrices=true
      }
      if(v.price==null)report.unknown++
      const unusual=!!(v.price&&old?.price&&Math.abs(v.price-old.price)*100>old.price*30)
      if(unusual)report.suspicious++
      if(old)p.variants[p.variants.indexOf(old)]=v
      else p.variants.push(v)
      if(before===JSON.stringify(p)){report.unchanged++;continue}
      recordPrice(state,old,v,origin)
      if(old)report.updated++
      else report.added++
      if(report.details.length<100||unusual){
        const line=(unusual?'⚠ ':'')+v.sku+' · '+p.name+' · '+(old?fmt(old.price):'nowy')+' → '+fmt(v.price)
        if(unusual)report.details.unshift(line)
        else report.details.push(line)
      }
      p.updated=new Date().toISOString()
      staged.set(productId,p)
      state.changes[productId]=p
    }catch(error){report.errors.push('Wiersz '+(i+2)+' · '+(error instanceof StoreError?error.message:'Błąd danych.'))}
  }
  report.details=report.details.slice(0,100)
  report.missing=[...bySku.keys()].filter(k=>!seen.has(k)).length
  return report
}
export async function fetchFeed():Promise<string>{
  const url=process.env.TRYUMF_RETAIL_CSV_URL
  if(!url||!url.startsWith('https://'))throw new StoreError('Brak zatwierdzonego źródła HTTPS.')
  const response=await fetch(url,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(18000)})
  if(!response.ok||!response.body)throw new StoreError('Brak dostępu do pliku dostawcy.',502)
  const reader=response.body.getReader()
  const chunks:Buffer[]=[]
  let total=0
  for(;;){
    const {value,done}=await reader.read()
    if(done)break
    if((total+=value.byteLength)>3_000_000){await reader.cancel();throw new StoreError('Plik przekracza 3 MB. Podziel na partie.')}
    chunks.push(Buffer.from(value))
  }
  return Buffer.concat(chunks).toString('utf8')
}
