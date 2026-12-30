import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {changedLines,indexProducts,inscriptionFee,isCup,salePrice,total,unitPrice} from '../lib/shopCommon'
import {packSize} from '../lib/variantChoices'
import {dailyAward} from '../lib/dailyAward'
import type {Personal,Product} from '../types'

const data:Product[]=JSON.parse(readFileSync('catalog.json','utf8'))
const idx=indexProducts(data)
const personal:Personal={text:'I miejsce',method:'Grawer',align:'center',font:'Klasyczny'}
const {product:cup,variant:v}=idx.get('2100B')!
assert.equal(inscriptionFee(cup,v,{text:' \n ',names:['  ']}),0)
const logo={...personal,text:'',logo:'data:image/png;base64,abc'}
assert.equal(inscriptionFee(cup,v,logo),0)
assert.equal(inscriptionFee(cup,v,{text:'',names:['A','B']}),1000)
assert.equal(salePrice(cup,v,3,{...personal,names:['A','B','C']}),35990)
assert.equal(salePrice(cup,{...v,tiers:[[2,28000]]},2,personal),29000)
assert.equal(salePrice(cup,{...v,price:null},2,personal),null)
const stale={id:cup.id,sku:v.sku,qty:3,price:v.price,personal}
assert.equal(changedLines([stale],idx).length,1)
const priced={...stale,price:salePrice(cup,v,stale.qty,personal)}
assert.equal(total([priced]),107970)
assert.equal(changedLines([priced],idx).length,0)
assert.equal(changedLines([{...priced,personal:undefined}],idx).length,1)
assert.ok(isCup(data.find(p=>p.id==='9310')!))
assert.ok(!isCup(data.find(p=>p.id==='31183t')!))
const box=idx.get('9081/G-K')!
assert.equal(packSize(box.variant),12)
assert.equal(total([{qty:2,price:salePrice(box.product,box.variant,2,personal)}]),72708)
for(const {product,variant} of idx.values()){
  const qty=variant.minQty||1
  const base=unitPrice(variant,qty)
  assert.equal(salePrice(product,variant,qty),base)
  assert.equal(salePrice(product,variant,qty,personal),base===null?null:
    base+(/^puchar\b|^metalowy puchar\b/i.test(product.name)?1000*packSize(variant):0),variant.sku)
}

const day=(at:string)=>dailyAward(data,new Date(at))!.id
assert.equal(day('2026-03-28T23:00Z'),day('2026-03-29T21:59Z'))
assert.notEqual(day('2026-03-29T21:59Z'),day('2026-03-29T22:00Z'))
assert.equal(day('2026-10-24T22:00Z'),day('2026-10-25T22:59Z'))
assert.notEqual(day('2026-10-25T22:59Z'),day('2026-10-25T23:00Z'))
assert.equal(dailyAward([]),undefined)
const ids=new Set<string>()
for(let d=1;d<=8;d++){
 const pick=dailyAward(data,new Date(Date.UTC(2026,1,d)))!
 ids.add(pick.id)
 assert.ok(pick.sizes.length>1)
 for(const s of pick.sizes){
   const {product,variant}=idx.get(s.sku)!
   assert.equal(s.price,salePrice(product,variant,1))
   assert.ok(s.image&&s.price>0&&s.height>0)
   assert.equal(dailyAward([{...product,variants:[variant]}]),undefined)
 }
}
assert.equal(ids.size,8)
console.log('OK · prices and inscription fees for '+idx.size+' SKUs, Warsaw daily rotation and stock checks')
