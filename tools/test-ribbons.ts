import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {indexProducts} from '../lib/shopCommon'
import {ribbonNeeds,ribbonOptions,ribbonPlan} from '../lib/ribbons'
import type {Line,Product} from '../types'

const data:Product[]=JSON.parse(readFileSync('catalog.json','utf8'))
const idx=indexProducts(data)
function line(sku:string,qty=1):Line{
  const {product,variant}=idx.get(sku)!
  return {id:product.id,sku,qty,price:variant.price}
}
const medals=['MMC30050/G','MMC30050/S','MMC30050/B'].map(sku=>line(sku,2))
const needs=(...lines:Line[])=>ribbonNeeds(lines,idx)
const [standard]=needs(...medals)
assert.deepEqual(standard,{widths:[11,22],qty:6})
const first=ribbonOptions(standard,idx,medals)[0]
assert.equal(first.line.sku,'V8-W/R')
assert.equal(first.line.price,130)
assert.equal(first.line.qty,6)
assert.equal(first.label,'Biało-czerwona · 11 mm')
assert.deepEqual(needs(...medals,first.line),[])
assert.deepEqual(needs(...medals,line('V8-W/R-HOOK')),[])
assert.deepEqual(needs(...medals,line('V8-BL',2),line('V2-W/R',3)),[{...standard,qty:1}])
assert.deepEqual(needs(line('2100A'),line('MC6001/G-S_V3'),line('MMC1132/G-LAS')),[])

assert.equal(ribbonPlan([line('MMC1132/G-LAS')],idx).needsHelp,true)
assert.equal(ribbonPlan([line('MMC1132/G-LAS'),line('V8-BL')],idx).needsHelp,false)
assert.equal(ribbonPlan([line('MC6001/G-S_V3')],idx).needsHelp,false)

const q=line('MC6001/AG-S',3)
const [v3]=needs(q,line('V2-W/R'))
assert.deepEqual(v3,{widths:[20],qty:3})
assert.equal(ribbonOptions(v3,idx,[q])[0].line.sku,'V3-W/R')
assert.deepEqual(needs(q,...medals,line('V3-W/R',3)),[standard])
assert.deepEqual(needs(q,...medals,line('V3-W/R',9),line('V2-W/R',6)),[])

const partial=[...medals,line('V2-BL',2)]
const more=ribbonOptions(needs(...partial)[0],idx,partial)[0]
assert.equal(more.line.sku,'V2-BL')
assert.equal(more.merge,3)
assert.equal(more.line.qty,4)
const {variant}=idx.get('V2-BL')!
variant.availability='Dostępne · 5 szt.'
idx.get('V8-W/R')!.variant.stock='Brak'
idx.get('V8-BL')!.variant.pack=true
idx.get('V2-W/R')!.variant.minQty=10
idx.get('V8-R')!.variant.price=null
const choices=ribbonOptions(needs(...partial)[0],idx,partial)
assert.deepEqual(choices.map(o=>o.line.sku),['V8-GN','V2-R','V2-GN'])

idx.get('MMC30050/G')!.variant.specs['Pasujące wstążki']='Wstążki 11 mm'
assert.deepEqual(needs(...medals,line('V2-R',6)),[{widths:[11],qty:2}])
assert.deepEqual(needs(...medals,line('V8-R',3)),[{...standard,qty:3}])
console.log('OK · dobór wstążek, ilości i dostępność')
