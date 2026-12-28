import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import type {Product} from '../types'
import type {Params} from '../lib/common'
import {search} from '../lib/catalog'

// Use the checked-in snapshot only. The test makes no requests to the shop or supplier.
const data:Product[]=JSON.parse(readFileSync('catalog.json','utf8'))
let checked=0
for(const p of data){
 for(const v of p.variants){
  const {sku}=v
  for(const [q,limit] of [[sku,24],[sku.toLowerCase(),5]] as const){
   const results=search(data,{q},limit)
   assert.equal(results.count,1,q)
   const item=results.products[0]
   assert.equal(item.id,p.id,q)
   assert.equal(item.sku,sku,q)
   assert.equal(item.price,v.price,q)
   assert.equal(item.image,v.image||p.cover||'',q)
  }
  checked++
 }
}
assert.equal(checked,5906)
for(const [q,sku] of [
 ['MC6001 AG S+', 'MC6001/AG-S+'],
 ['mc6001 ag s+ V3', 'MC6001/AG-S+_V3'],
 ['mc6001 ag s v3', 'MC6001/AG-S_V3'],
 ['MMC30050 g', 'MMC30050/G'],
 ['HG152ETUI/G', 'HG152+ETUI/G'],
 ['R003-160/G/BK', 'R003-160\\G\\BK']
]){
 assert.equal(search(data,{q},5).products[0]?.sku,sku,q)
}
assert.equal(search(data,{q:'MC6001/AG-S+',do:'10'}).count,0)
assert.equal(search(data,{q:'MC6001/AG-S',do:'10'}).products[0].price,950)
assert.equal(search(data,{q:'MC6001/AG-S+',sort:'cena'}).products[0].price,1310)
assert.equal(search(data,{q:'2100B',kategoria:'Medale'}).count,0)
assert.equal(search(data,{q:'2100B',wysokosc:'49'}).count,0)
assert.ok(search(data,{q:'7243'}).count>1)
const family=data.find(p=>p.id==='9201')!
assert.ok(family.family?.length)
assert.equal(search([family],{}).products[0].image,family.family[0])
assert.equal(search([family],{kolor:'złoty'}).products[0].image,family.variants.find(v=>v.sku==='9201/G')?.image)
console.log('Tryumf ·',checked,'kodów sprawdzonych w wynikach i podpowiedziach, ceny, zdjęcia oraz filtry OK')

const colors=search([family],{kategoria:'Puchary',kolor:'złoty',wysokosc:'11'})
assert.equal(colors.count,1)
assert.equal(colors.products[0].sku,'9201/G')
assert.deepEqual(colors.facets.kolor,{'złoty':1,'srebrny':1,'brązowy':1})
assert.deepEqual(colors.facets.wysokosc,{'11':1})
assert.deepEqual(search([family],{kolor:'złoty',wysokosc:'12'}).facets,{wysokosc:{'11':1}})
assert.equal(search([family],{kolor:'złoty',wysokosc:'12'},5).count,0)
const filters:Params[]=[
 {kategoria:'Puchary',kolor:'złoty',wysokosc:'11'},
 {kategoria:'Puchary',rodzaj:'Duże',material:'metal, plastik',wysokosc:'49',srednica:'20',kolor:'złoty'},
 {kategoria:'Puchary',rodzaj:'Metalowe',kolor:'złoty',material:'metal',wysokosc:'52',srednica:'18'},
 {kategoria:'Medale',kolor:'złoty',sport:'Piłka nożna',srednica:'5',stan:'dostepne',do:'15'},
 {q:'2100B',wysokosc:'49'}
]
for(const params of filters){
 const result=search(data,params)
 for(const key of ['kategoria','rodzaj','kolor','material','wysokosc','srednica','sport']){
  if(!params[key])continue
  const expected=search(data,{...params,[key]:undefined}).facets[key]
  assert.deepEqual(result.facets[key],expected,key+' · '+JSON.stringify(params))
  assert.equal(result.facets[key]?.[params[key]]??0,result.count)
 }
}
console.log('Tryumf · alternatywne wartości filtrów i liczby modeli OK')
for(const [q,cat] of [['złoty puchar do 100 zł','Puchary'],['medal piłka nożna','Medale'],['puchar 40 cm','Puchary'],['medale dla dzieci','Medale'],['medal 50 mm','Medale']]){
 const result=search(data,{q})
 assert.ok(result.count>0,q)
 for(const card of result.products){
  assert.equal(card.category,cat)
  const v=data.find(p=>p.id===card.id)!.variants.find(v=>v.sku===card.sku)!
  if(q.includes('40 cm'))assert.equal(v.specs['Wysokość [cm]'],'40')
  if(q.includes('50 mm'))assert.equal(v.specs['Średnica [cm]'],'5')
  if(q.includes('100 zł'))assert.ok(v.price&&v.price<=10000)
 }
 console.log(q,result.count)
}

import {merchantFeed} from '../lib/merchant'
const merchant=merchantFeed(data,'https://example.com')
if(!merchant.includes('<g:id>2100B</g:id>')||!merchant.includes('<g:price>349.90 PLN</g:price>')||merchant.includes('<g:id>9261B-K</g:id>'))throw Error('Sprawdź eksport Merchant')
console.log('Merchant ·',merchant.split('<item>').length-1,'pozycji w teście lokalnym')
