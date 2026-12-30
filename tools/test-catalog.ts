import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
import {changedLines,indexProducts,unitPrice,validQty} from '../lib/shopCommon'
import {search,navigation,products} from '../lib/catalog'
import {diplomaId,caseId} from '../lib/diplomas'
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
 assert.equal(navigation(all).length,10)
 assert.ok(search(all,{q:'puchar do 50 zł'}).products.every(v=>v.price!==null&&v.price<=5000))
 const idx=indexProducts(all)
 const option=(sku:string)=>idx.get(sku)!.variant
 assert.equal(all.length,1440)
 assert.equal(idx.size,5482)
 assert.equal(all.flatMap(p=>p.variants).filter(v=>v.price===null).length,2)
 const paths=new Set<string>()
 let missing=0
 for(const p of all){
  assert.ok([diplomaId,caseId].includes(p.id)||p.id.startsWith('pm-')||p.source?.startsWith('https://tryumf.com/'))
  for(const path of [p.cover,...p.family??[]])if(path)paths.add(path)
  for(const v of p.variants){
   assert.ok(v.price===null? v.stock==='Brak':Number.isInteger(v.price)&&v.price>0&&v.net&&v.net>0)
   assert.ok(validQty(v,v.minQty??1))
   if(!v.image)missing++
   for(const path of [v.image,...v.images??[]])if(path)paths.add(path)
  }
 }
 assert.equal(missing,8)
 assert.equal(paths.size,8188)
 assert.equal(all.filter(p=>p.family?.length).length,290)
 assert.equal(option('3163B').images?.length,2)
 assert.equal(all.filter(p=>!p.cover&&!p.variants.some(v=>v.image)).length,3)
 for(const path of paths)assert.ok(path.startsWith('/produkty/')&&statSync('public'+path).size>0,path)
 assert.equal(search(all,{q:'2100B'}).products[0].price,34990)
 assert.equal(search(all,{kategoria:'Wyprzedaż'}).count,296)
 assert.equal(search(all,{kategoria:'Produkty z usługą'}).count,250)
 assert.equal(search(all,{sekcja:'best-price'}).count,42)
 assert.ok(search(all,{kategoria:'Puchary',rodzaj:'Duże'}).count>20)
 assert.equal(search(all,{kategoria:'Puchary'}).products[0].sku,'9201/G')
 assert.ok(search(all,{kategoria:'Medale',od:'5,50',do:'5,50'}).count>0)
 assert.equal(option('2100A').price,39990)
 assert.equal(option('1072A').specs.Kolor,'srebrno-złoty')
 assert.equal(option('1077A').stock,'Brak')
 assert.equal(idx.get('9264/S')?.product.name,'Puchar plastikowy srebrny')
 assert.equal(option('2100B').net,28447)
 assert.equal(option('MMC30050/G').price,550)
 assert.notEqual(option('MMC30050/G').image,option('MMC30050/S').image)
 const carton=option('9081/G-K')
 assert.equal(carton.pack,true)
 assert.equal(carton.specs.Opakowanie,'12 szt.')
 assert.equal(unitPrice(carton,1),24354)
 const line={id:'9081',sku:carton.sku,qty:1,price:24354}
 assert.equal(changedLines([line],idx).length,0)
 assert.equal(changedLines([{...line,price:2030}],idx).length,1)
 console.log('Tryumf',idx.size,'wariantów,',paths.size,'zdjęć, ceny i opakowania OK')
 console.log('Szukaj, SKU, filtry, sortowanie i paginacja OK')
}
check().catch(e=>{console.error(e);process.exitCode=1})
