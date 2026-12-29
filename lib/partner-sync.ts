import {gzipSync,gunzipSync} from 'node:zlib'
import {makeProduct,makeVariant,supply,type Feed,type Report} from './partner'
import type {Product,Variant} from '../types'
import type {CatalogState} from './store'

type Patch=Pick<Variant,'price'|'net'|'stock'|'availability'|'stockAt'|'ean'|'pieceGross'>
type Pair=[string,Patch]
export type SavedFeed={report:Report;packed:string}
function unpack(data?:SavedFeed):Map<string,Patch>{
 if(!data)return new Map()
 const entries:Pair[]=JSON.parse(gunzipSync(Buffer.from(data.packed,'base64'),{maxOutputLength:12000000}).toString())
 return new Map(entries)
}
export function withPartner(base:Product[],state:CatalogState){
 if(!state.partner)return base
 const changes=unpack(state.partner)
 return base.map(p=>({...p,variants:p.variants.map(v=>{
  const change=changes.get(v.sku)
  return change?{...v,...change}:v
 })}))
}

// Called inside one version-checked write. No partial data is published after a rejected import.
export function reconcile(state:CatalogState,current:Product[],feed:Feed){
 const {at,cards,stock,gtin}=feed
 const previous=state.partner?.report
 if(previous&&(at<previous.at||cards.size<previous.count*0.95||stock.size<previous.stock*0.95))throw Error('Niepełny odczyt')
 const updates=unpack(state.partner)
 const products=new Map(current.map(p=>[p.id,p]))
 const known=new Map(current.flatMap(p=>p.variants.map(v=>[v.sku.toUpperCase(),{p,v}] as const)))
 const report:Report={at,count:cards.size,stock:stock.size,unmatched:0,added:0,changed:0,locked:0,unpriced:0,missing:0}
 for(const [sku,c] of cards){
  if(known.has(sku.toUpperCase()))continue
  const p=makeProduct(c,at)
  if(state.flags[p.id]?.locked){report.locked++;continue}
  const group=products.get(p.id)??p
  if(!state.changes[group.id])state.changes[group.id]=structuredClone(group)
  const copy=state.changes[group.id]
  const v=makeVariant(c,at)
  copy.variants.push(v)
  products.set(copy.id,copy)
  known.set(sku.toUpperCase(),{p:copy,v})
  report.added++
 }
 if(report.added>500)throw Error('Nadmierny przyrost katalogu')
 for(const sku of stock.keys())if(!known.has(sku.toUpperCase()))report.unmatched++
 for(const {p,v} of known.values()){
  if(state.flags[p.id]?.locked){report.locked++;continue}
  const c=cards.get(v.sku)
  const level=stock.get(v.sku)
  const ean=gtin.get(v.sku)||c?.ean||v.ean
  if(!level&&!c){
   report.missing++
   if(!v.stockAt&&!updates.has(v.sku)&&ean===v.ean)continue
  }
  if(c&&!c.gross)report.unpriced++
  const price=c?.gross??v.price,net=c?.net??v.net
  if(price!==v.price){
   if(price!==null&&v.price&&Math.abs(v.price-price)*100>v.price*30)throw Error('Zmiana ceny powyżej 30%')
   state.history.unshift({at,sku:v.sku,before:v.price,after:price,origin:'Synchronizacja dostawcy'})
   report.changed++
  }
  const patch:Patch={price,net,ean,...(level?supply(level.qty,at):{stock:'',availability:'Dostępność do potwierdzenia'})}
  if(!level&&v.price===null)continue
  if(v.pack&&price&&parseInt(v.specs.Opakowanie)>0)patch.pieceGross=Math.round(price/parseInt(v.specs.Opakowanie))
  const manual=state.changes[p.id]?.variants.find(x=>x.sku===v.sku)
  if(manual)Object.assign(manual,patch)
  else updates.set(v.sku,patch)
 }
 state.history=state.history.slice(0,5000)
 state.partner={report,packed:gzipSync(JSON.stringify([...updates])).toString('base64')}
 return report
}
