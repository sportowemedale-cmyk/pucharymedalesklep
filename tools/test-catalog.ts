import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {changedLines,indexProducts,unitPrice,validQty} from '../lib/shopCommon'
import {search,navigation,products} from '../lib/catalog'
async function check(){
 const all=await products()
 const sku=all.flatMap(p=>p.variants.map(v=>v.sku))
 assert.equal(sku.length,new Set(sku).size)
 assert.equal(search(all,{q:'2100b'}).products[0].sku,'2100B')
 assert.equal(search(all,{q:'MMC30050 g'}).products[0].sku,'MMC30050/G')
 for(const phrase of ['puhar','medal pilka nozna','zloty puchar 30 cm','statuetka szklana','puchary komplet 1 2 3 miejsce','medal z logo']){
  assert.ok(search(all,{q:phrase}).count>0,phrase)
 }
 const results=search(all,{kategoria:'Puchary',kolor:'złoty'})
 assert.ok(results.count>0)
 assert.equal(results.products.length,24)
 assert.ok(results.products.every(p=>p.category==='Puchary'))
 assert.ok(results.facets.kategoria.Puchary===results.count)
 assert.ok(search(all,{kategoria:'Puchary',strona:'2'}).page===2)
 assert.equal(navigation(all).length,7)
 assert.ok(search(all,{q:'puchar do 50 zł'}).products.every(v=>v.price!==null&&v.price<=5000))
 assert.ok(search(all,{q:'medal do 50 zł'}).uncertain>0)
 const idx=indexProducts(all)
 const option=(sku:string)=>idx.get(sku)!.variant
 assert.equal(all.length,1109)
 assert.equal(idx.size,4101)
 assert.equal(all.flatMap(p=>p.variants).filter(v=>v.price===null).length,71)
 const paths=new Set<string>()
 for(const p of all){
  assert.ok(p.catalogPage && p.source?.endsWith('/page/'+(p.catalogPage+2)))
  for(const v of p.variants){
   assert.ok(v.price===null || Number.isInteger(v.price)&&v.price>0)
   assert.ok(validQty(v,v.minQty??1))
   for(const path of [v.image,...v.images??[]])paths.add(path)
   for(const [qty,price] of v.tiers??[])assert.equal(unitPrice(v,qty),price)
  }
 }
 for(const path of paths)assert.ok(path.startsWith('/sts27/')&&existsSync('public'+path),path)
 assert.equal(search(all,{q:'2100B'}).count,1)
 assert.equal(search(all,{str:'245'}).count,8)
 assert.equal(search(all,{str:'236'}).count,6)
 assert.equal(search(all,{str:'237'}).count,11)
 assert.equal(search(all,{str:'44'}).count,10)
 assert.equal(search(all,{str:'46'}).count,16)
 assert.ok(search(all,{kategoria:'Medale',od:'5,70',do:'5,70'}).count>0)
 assert.equal(option('1042-N/B').specs.Kolor,undefined)
 assert.equal(option('2100B').price,37090)
 assert.equal(option('2100B-K').price,41090)
 assert.equal(option('GS110-22-UVGF').price,27890)
 assert.equal(option('MMC30050/G').price,570)
 assert.notEqual(option('MMC30050/G').image,option('MMC30050/S').image)
 const custom=option('7243-A/CUS')
 assert.deepEqual([9,10,24,25].map(n=>unitPrice(custom,n)),[15780,14530,14530,12330])
 const line={id:'7243-cus',sku:custom.sku,qty:25,price:12330}
 assert.equal(changedLines([line],idx).length,0)
 assert.equal(changedLines([{...line,qty:24}],idx).length,1)
 assert.equal(validQty(option('MC6001-PLUS-AG'),49),false)
 assert.equal(validQty(option('MC6001-STD-AG'),25),true)
 assert.equal(validQty(option('P-S'),101),false)
 assert.equal(validQty(option('P-S'),200),true)
 assert.equal(option('MC5050-STD-AG').price,null)
 console.log('STS 2027',idx.size,'wariantów,',paths.size,'zdjęć, progi i opakowania OK')
 console.log('Szukaj, SKU, filtry, sortowanie i paginacja OK')
}
check().catch(e=>{console.error(e);process.exitCode=1})
