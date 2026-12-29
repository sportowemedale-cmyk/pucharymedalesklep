/** Build the retail snapshot from verified, private supplier exports. No login details or wholesale fields. */
import {readFileSync,writeFileSync,copyFileSync,existsSync} from 'node:fs'
import {join,basename} from 'node:path'
import assert from 'node:assert/strict'
import {files,parseFeed,makeProduct,makeVariant,supply} from '../lib/partner'
import type {Product,Variant} from '../types'

const [input,at,out]=process.argv.slice(2)
assert.ok(input&&at&&out&&Number.isFinite(Date.parse(at)))
const read=(path:string)=>readFileSync(join(input,path))
const json=(name:string)=>JSON.parse(read(name+'.json').toString('utf8'))
const base:Product[]=json('base')
const details:Record<string,Record<string,string>>=json('xml')
const sheets:Record<string,Record<string,string>>=json('excel')
const pictures:Record<string,string>=json('pics')
const feed=parseFeed(new Map(files.map(f=>[f,read(f)])),at)
let excelDates=0,partial=0,changed=0,added=0
for(const [raw,row] of Object.entries(sheets)){
 const sku=raw.replace(/^(\d+)\.0$/,'$1')
 const item=details[sku]
 assert(item&&feed.cards.has(sku),sku)
 if(Number(row.C)>40000&&Number(item.Price)<100)excelDates++
 else assert.equal(Number(row.C),Number(item.Price),sku)
}
assert.equal(Object.keys(details).length,Object.keys(sheets).length)
const existing=new Map(base.flatMap(p=>p.variants.map(v=>[v.sku,v])))
const fresh=new Map<string,Product>()
const clean=(s:string)=>s.replace(/\s+/g,' ').replace(/\s+-\s*/g,' – ').trim()
const number=(s:string)=>String(Number(s)).replace('.',',')
for(const [sku,v] of existing){
 // Archive-only options have no current stock evidence. Do not retain obsolete counts.
 if(!feed.stock.has(sku)&&v.price!==null){
  delete v.stock;delete v.stockAt
  v.availability='Dostępność do potwierdzenia'
 }
 if(feed.gtin.has(sku))v.ean=feed.gtin.get(sku)
}
for(const [sku,item] of feed.cards){
 const x=details[sku]
 if(item.gross!==null&&x)assert.equal(Math.round(Number(x.Price)*100),item.gross,sku)
 if(item.gross===null&&x){
  item.gross=Math.round(Number(x.Price)*100)
  item.net=Math.round(item.gross/1.23)
  partial++
 }
 assert(item.gross&&item.net,sku)
 let v:Variant|undefined=existing.get(sku)
 if(!v){
  item.name=clean(item.name)
  if(sku==='STM-MUS/B')item.group='STM_MUS'
  if(sku==='MC6003/AG')item.group='MC6003_AG'
  if(sku==='MC6003/BK-P')item.group='MC6003_BK'
  if(sku.startsWith('GT600/'))item.group='GT600_'+sku.split('/')[1]
  const tmpl=makeProduct(item,at)
  const p=fresh.get(tmpl.id)??tmpl
  fresh.set(p.id,p)
  v=makeVariant(item,at)
  const labels:string[]=[]
  if(Number(x?.Height)>0)labels.push(number(x.Height)+' cm')
  if(Number(x?.Diameter)>0)labels.push('Ø '+number(String(Math.round(Number(x.Diameter)*100)/10))+' mm')
  const color=item.name.toLowerCase().match(/antyczne srebro|antyczne złoto|antyczny brąz|srebrno-niebieski|srebrny|brązowy|czarny|biały|złoty/u)?.[0]
  if(color){
   v.specs.Kolor=color
   labels.push(color)
  }
  if(sku.endsWith('_V3'))labels.push('ze wstążką')
  if(item.name.includes('Premium'))labels.push('Premium')
  if(labels.length)v.label=labels.join(' · ')
  if(x?.Discipline&&x.Discipline!=='OGÓLNE'){
    const sport=x.Discipline[0]+x.Discipline.slice(1).toLowerCase()
    v.specs.Dyscyplina=sport
    p.sport=sport
  }
  if(sku.startsWith('STM-')){
    v.pack=true
    v.specs.Opakowanie='33 szt.'
    v.label='Arkusz 33 szt. · '+sku.slice(-1)
    v.pieceGross=Math.round(item.gross/33)
  }
  if(item.name.toLowerCase().includes('metalowy'))v.specs['Materiał produktu']='metal'
  if(item.name.toLowerCase().includes('stalowy'))v.specs['Materiał produktu']='stal'
  if(item.name.toLowerCase().includes('plastikowy'))v.specs['Materiał produktu']='plastik'
  if(p.category==='Medale'&&Number(x?.Diameter)>0)p.subcategory=Math.round(Number(x.Diameter)*10)+' mm'
  if(x?.New==='1')p.isNew=true
  p.variants.push(v)
  added++
 }else{
  if(v.price!==item.gross)changed++
  Object.assign(v,supply(item.qty,at),{price:item.gross,net:item.net,vat:23,ean:item.ean||v.ean})
 }
 if(x)for(const [field,label] of [['Height','Wysokość [cm]'],['Diameter','Średnica [cm]'],['Width','Szerokość [cm]']]){
  if(Number(x[field])>0&&!v.specs[label])v.specs[label]=number(x[field])
 }
}
for(const p of fresh.values()){
 p.variants.sort((a,b)=>a.sku.localeCompare(b.sku,'pl',{numeric:true}))
 p.name=p.variants[0].title||p.name
 if(p.variants.length>1&&p.variants.every(v=>v.sku.startsWith('MC60')))p.name='Medal stalowy '+p.variants[0].sku.split('/')[0]+' · '+(p.variants[0].specs.Kolor||'Q')
 base.push(p)
}
for(const p of base){
 for(const v of p.variants){
  const pic=pictures[v.sku]
  if(!v.image&&pic){
   assert.match(pic,/^\/produkty\/[a-f0-9]{16}\.webp$/)
   const source=join(input,'photos',basename(pic))
   if(existsSync(source))copyFileSync(source,'public'+pic)
   assert(existsSync('public'+pic))
   v.image=pic
  }
 }
 if(fresh.has(p.id)&&p.variants[0].image)p.cover=p.variants[0].image
}
const all=base.flatMap(p=>p.variants)
assert.equal(all.length,new Set(all.map(v=>v.sku.toUpperCase())).size)
assert.equal(base.length,new Set(base.map(p=>p.id)).size)
const photos=new Set(base.flatMap(p=>[p.cover,...p.family??[],...p.variants.flatMap(v=>[v.image,...v.images??[]])]).filter(Boolean))
console.log({models:base.length,variants:all.length,supplier:feed.cards.size,added,partial,changed,excelDates,
 photos:photos.size,barcodes:all.filter(v=>v.ean).length,missing:all.filter(v=>!v.image).map(v=>v.sku)})
writeFileSync(out,JSON.stringify(base)+'\n')
