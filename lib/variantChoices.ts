import type {Product,Variant} from '../types'
import {inStock} from './common'

const medalColors=['złoty','srebrny','brązowy']
const height=(v:Variant)=>Number(v.specs['Wysokość [cm]']?.replace(',','.'))
const place=(v:Variant)=>medalColors.indexOf(v.specs.Kolor)
const hasLid=(v:Variant)=>/z przykrywką/i.test(v.label)||/\/[A-Z]P$/i.test(v.sku)
const separate=(v:Variant)=>/podstawa osobno/i.test(v.label)
function service(v:Variant){
  if(v.title&&/medal z nadrukiem UV.+Standard/i.test(v.title)){
    const finish=/Standard Plus/i.test(v.title)?'Standard Plus':'Standard'
    if(/bez wstążki/i.test(v.title))return finish+' bez wstążki'
    if(/ze wstążk.+V3/i.test(v.title))return finish+' ze wstążką V3'
  }
  return v.label.split(' · ').filter(s=>/grawer|luxorjet|nadruk|sublimacj/i.test(s)).join(' · ')
}
const capitalize=(s:string)=>s.charAt(0).toUpperCase()+s.slice(1)
export const packSize=(v:Pick<Variant,'pack'|'specs'>)=>v.pack?parseInt(v.specs.Opakowanie,10)||1:1
export const canSelect=(v:Variant)=>v.stock!=='Brak' && v.price!==null
export const variantName=(v:Variant)=>[v.label,v.sku].filter((s,i,a)=>s&&a.indexOf(s)===i).join(', ')

export type ChoiceGroup={name:string;items:Variant[];byColor:boolean;byHeight:boolean;podium:Variant[]}

function getPodium(p:Product,items:Variant[],byColor:boolean,byHeight:boolean) {
  if(!['Puchary','Statuetki','Statuetki szklane','Medale','Trofea'].includes(p.category))return []
  const eligible=items.filter(v=>!v.pack&&inStock(v)&&canSelect(v)&&(v.minQty??1)===1&&(v.qtyStep??1)===1)
  if(eligible.length<3)return []
  // Offer a shortcut only for unambiguous options within the same finish.
  if(byColor&&eligible.length===3&&medalColors.every(c=>eligible.some(v=>v.specs.Kolor===c))&&
    new Set(eligible.map(v=>v.label.replace(v.specs.Kolor,''))).size===1){
    return eligible.sort((a,b)=>place(a)-place(b))
  }
  if(!byHeight||p.category==='Medale')return []
  const sameSeries=new Set(eligible.map(v=>v.label.replace(/^[\d,.]+ cm/,'').trim())).size===1
  if(!sameSeries||new Set(eligible.map(height)).size!==eligible.length)return []
  return eligible.sort((a,b)=>height(b)-height(a)).slice(0,3)
}

export function groupVariants(p:Product,sku?:string):ChoiceGroup[] {
  const hasPacks=p.variants.some(v=>v.pack)
  const lids=p.category==='Puchary'&&p.variants.some(hasLid)&&p.variants.some(v=>!hasLid(v)&&!v.pack)
  const bases=p.variants.some(separate)
  const services=new Set(p.variants.map(service))
  const groups=new Map<string,Variant[]>()
  for(const v of p.variants){
    let name=''
    if(v.pack)name='Pełne opakowania'
    else if(lids)name=hasLid(v)?'Z przykrywką':'Bez przykrywki'
    else if(bases)name=separate(v)?'Podstawa osobno':'Z podstawą'
    else if(services.size>1&&services.size<=6)name=capitalize(service(v))||'Pozostałe'
    else if(hasPacks)name='Na sztuki'
    if(!groups.has(name))groups.set(name,[])
    groups.get(name)!.push(v)
  }
  return [...groups].map(([name,items])=>{
    const byHeight=items.length>1&&items.every(v=>height(v)>0)&&new Set(items.map(height)).size===items.length
    const byColor=items.length>1&&items.every(v=>v.specs.Kolor)&&new Set(items.map(v=>v.specs.Kolor)).size===items.length
    if(byColor&&items.every(v=>place(v)>=0))items.sort((a,b)=>place(a)-place(b))
    if(byHeight)items.sort((a,b)=>height(b)-height(a))
    return {name,items,byColor,byHeight,podium:getPodium(p,items,byColor,byHeight)}
  }).sort((a,b)=>Number(b.items.some(v=>v.sku===sku))-Number(a.items.some(v=>v.sku===sku))||
      Number(!!a.items[0].pack)-Number(!!b.items[0].pack))
}

// Only omit a repeated trait when all options share it.
export function displayLabel(v:Variant,g:ChoiceGroup){
  if(g.byColor)return capitalize(v.specs.Kolor)
  if(g.byHeight)return v.specs['Wysokość [cm]']+' cm'
  return capitalize(v.label.replace(/ · karton( [0-9]+ szt\.)?$/,'')||v.sku)
}

export function summaryLabel(v:Variant,groups:ChoiceGroup[]){
  const group=groups.find(g=>g.items.includes(v))!
  const label=displayLabel(v,group)
  const duplicate=group.items.some(o=>o!==v&&displayLabel(o,group)===label)
  return [label,duplicate?v.sku:'',v.pack?'opak. '+v.specs.Opakowanie:groups.length>1&&group.name!=='Na sztuki'?group.name.toLowerCase():''].filter(Boolean).join(' · ')
}
