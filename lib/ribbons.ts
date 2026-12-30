import type {Line, Variant} from '../types'
import {inStock} from './common'
import {indexProducts,maxQty,unitPrice,validQty} from './shopCommon'
import {packSize} from './variantChoices'

type Index=ReturnType<typeof indexProducts>
type Width=11|22|20
type Need={widths:Width[];qty:number}

function ribbonWidth(v:Variant):Width|undefined {
  const mm=Number(v.specs['Szerokość [cm]']?.replace(',','.'))*10
  // V3 has a different attachment. Width alone doesn't identify it.
  if(/^V3-/i.test(v.sku))return mm===20?20:undefined
  if(mm===11||mm===22)return mm
}

export function ribbonPlan(lines:Line[],idx:Index){
  const balance={11:0,22:0,20:0}
  let flexible=0,unconfirmed=0
  for(const line of lines){
    const item=idx.get(line.sku)
    if(!item||item.product.id!==line.id)continue
    const {product,variant:v}=item
    const qty=line.qty*packSize(v)
    if(product.category==='Wstążki'){
      const width=ribbonWidth(v)
      if(width)balance[width]-=qty
      continue
    }
    if(product.category!=='Medale'||v.stock==='Brak'||!validQty(v,line.qty))continue
    const text=[v.title||product.name,v.specs.Wariant,v.label].join(' ')
    if(/_V3$/i.test(v.sku)||/\bze? wstążk/i.test(text))continue
    const fit=v.specs['Pasujące wstążki']||''
    const narrow=/\b11\s*mm/i.test(fit),wide=/\b22\s*mm/i.test(fit)
    if(/\bV3\b/i.test(fit))balance[20]+=qty
    else if(narrow&&wide)flexible+=qty
    else if(narrow)balance[11]+=qty
    else if(wide)balance[22]+=qty
    else unconfirmed+=qty
  }
  // Serve single-width medals first, then use any spare ribbons for either width.
  flexible+=Math.min(0,balance[11])+Math.min(0,balance[22])
  const needs:Need[]=[]
  for(const width of [11,22,20] as const){
    if(balance[width]>0)needs.push({widths:[width],qty:balance[width]})
  }
  if(flexible>0)needs.push({widths:[11,22],qty:flexible})
  // With no fit information, offer help only. Don't guess a fastening or sell extra pieces.
  const spare=Math.max(0,-flexible)+Math.max(0,-balance[20])
  return {needs,needsHelp:unconfirmed>spare}
}

export function ribbonNeeds(lines:Line[],idx:Index):Need[]{
  return ribbonPlan(lines,idx).needs
}

const series={11:'V8',22:'V2',20:'V3'}
export function ribbonSkus({widths}:Need){
  return widths.flatMap(width=>['W/R','BL','R','GN'].map(color=>series[width]+'-'+color))
}

export function ribbonOptions(need:Need,idx:Index,lines:Line[]){
  const {qty,widths}=need
  return ribbonSkus(need).flatMap(sku=>{
    const item=idx.get(sku)
    if(!item||item.product.category!=='Wstążki')return []
    const {product,variant:v}=item
    const width=ribbonWidth(v)
    if(!width||!widths.includes(width)||!inStock(v)||v.pack||!validQty(v,qty))return []
    const price=unitPrice(v,qty)
    if(price===null||price<=0)return []
    const existing=lines.filter(l=>l.sku===sku).reduce((sum,l)=>sum+l.qty,0)
    const stock=v.availability?.match(/(\d+)\s*szt\./i)
    if(stock&&existing+qty>Number(stock[1]))return []
    const color=(v.title||product.name).replace(/^Wstążka\s+\d+\s*mm\s*[-–]\s*/i,'')
    const label=color.charAt(0).toUpperCase()+color.slice(1)+' · '+width+' mm'
    const line={id:product.id,sku,qty,price}
    const merge=lines.findIndex(l=>l.sku===sku&&l.id===line.id&&!l.note&&!l.personal&&
      l.price===price&&l.qty+qty<=maxQty&&unitPrice(v,l.qty+qty)===price)
    return [{line,label,image:v.image||product.cover,merge,existing}]
  }).sort((a,b)=>b.existing-a.existing)
}
