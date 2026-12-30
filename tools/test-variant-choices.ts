import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {groupVariants,canSelect,summaryLabel,packSize} from '../lib/variantChoices'
import {total} from '../lib/shopCommon'
import {inStock} from '../lib/common'
import type {Product} from '../types'

const catalog:Product[]=JSON.parse(readFileSync('catalog.json','utf8'))
let shortcuts=0,variants=0
for(const p of catalog){
  const groups=groupVariants(p)
  assert.deepEqual(groups.flatMap(g=>g.items.map(v=>v.sku)).sort(),p.variants.map(v=>v.sku).sort(),p.id)
  for(const g of groups){
    for(const v of g.items){
      variants++
      assert(summaryLabel(v,groups).trim())
      assert(groupVariants(p,v.sku)[0].items.includes(v))
      if(v.stock==='Brak'||v.price===null)assert(!canSelect(v))
      if(v.pack)assert(packSize(v)>1,v.sku)
    }
    if(!g.podium.length)continue
    shortcuts++
    assert.equal(g.podium.length,3)
    assert(g.podium.every(v=>g.items.includes(v)&&!v.pack&&inStock(v)&&canSelect(v)))
    const heights=g.podium.map(v=>Number(v.specs['Wysokość [cm]']?.replace(',','.')))
    const colors=g.podium.map(v=>v.specs.Kolor)
    if(new Set(colors).size===1)assert(heights[0]>heights[1]&&heights[1]>heights[2],p.id)
    else assert.deepEqual(colors,['złoty','srebrny','brązowy'],p.id)
  }
}
function podium(id:string,sku?:string){
  return groupVariants(catalog.find(p=>p.id===id)!,sku)[0].podium
}
const amount=(id:string,sku?:string)=>total(podium(id,sku).map(v=>({price:v.price,qty:1})))
assert.equal(amount('2100'),98970)
assert.equal(amount('2100','2100/AP'),111170)
assert.equal(amount('8366'),18630)
assert.equal(amount('mmc1132-z-usluga','MMC1132/G-LAS'),2010)
assert.deepEqual(podium('md8051').map(v=>v.sku),['MD8051/G','MD8051/S','MD8051/B'])
assert.equal(podium('1077').length,0)
assert.equal(podium('9261-k').length,0)
console.log('OK ·',variants,'wariantów,',shortcuts,'zestawów na podium')
