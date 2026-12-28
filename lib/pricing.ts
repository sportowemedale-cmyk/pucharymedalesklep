import type {Product,Line} from '../types'
import {total} from './shopCommon'
export const carriers=['Odbiór w Jastrzębiu-Zdroju','InPost Paczkomat','InPost Kurier','DPD','DHL']
export type Rules={margin?:number;category?:Record<string,number>;product?:Record<string,number>;promo?:Record<string,number>;round?:number;discount?:number;minimum?:number;code?:string;percent?:number;shipping?:Record<string,number>;free?:number;personal?:number}
export function priced(p:Product,r:Rules,manual=false){
 const margin=r.product?.[p.id]??r.category?.[p.category]??r.margin??0
 const promo=r.promo?.[p.id]??0
 const step=r.round||1
 if((manual||!margin)&&!promo&&step===1)return p
 const amount=(n:number)=>Math.max(1,Math.round(n*(100-promo)/(100-(manual?0:margin))/step)*step)
 return {...p,variants:p.variants.map(v=>({...v,price:v.price==null?null:amount(v.price),tiers:v.tiers?.map(([q,n]):[number,number]=>[q,amount(n)]),net:undefined,pieceGross:v.pieceGross?amount(v.pieceGross):undefined}))}
}
export type Summary={base:number|null;engraving:number|null;delivery:number|null;discount:number;sum:number|null}
export function summary(items:(Pick<Line,'qty'|'price'>&{personal?:unknown})[],r:Rules,shipping:string,validCode=false):Summary{
 const base=total(items)
 const units=items.reduce((sum,l)=>sum+l.qty,0)
 const custom=items.reduce((sum,l)=>sum+(l.personal?l.qty:0),0)
 const engraving=custom?r.personal==null?null:r.personal*custom:0
 const percent=Math.max(validCode?r.percent||0:0,r.minimum&&units>=r.minimum?r.discount||0:0)
 const discount=Math.round((base||0)*percent/100)
 const delivery=shipping===carriers[0]||r.free&&base&&base-discount>=r.free?0:r.shipping?.[shipping]??null
 return {base,engraving,delivery,discount,sum:base==null||delivery==null||engraving==null?null:base-discount+engraving+delivery}
}
