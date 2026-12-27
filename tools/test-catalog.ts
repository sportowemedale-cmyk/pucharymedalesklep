import assert from 'node:assert/strict'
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
 assert.ok(search(all,{q:'puchar do 50 zł'}).uncertain>0)
 console.log('Szukaj, SKU, filtry, sortowanie i paginacja OK')
}
check().catch(e=>{console.error(e);process.exitCode=1})
