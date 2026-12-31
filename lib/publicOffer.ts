import type {Product,Variant} from '../types'
import {caseColors,caseId,caseSku,diplomaId,diplomaSizes} from './diplomas'

// Apply after every supplier/admin merge. Retain the complete source catalogue for
// stock reconciliation, administrative exports and historical orders.
export function retiredSection(name=''){
 return /^(?:Akcesoria|Figurki|Postumenty|Podstawy i postumenty|Etui na medale)\b/i.test(name.trim())
}

function standalonePart(name:string){
 return /^(?:Figurka|Figurki|Podstawa|Amortyzator|Akcesoria)\b/i.test(name.trim())
}

// Raw MDF boards also have EX codes. Never expose a second price for one of
// these SKUs if a later import moves a component to another department.
const reservedSkus=new Set(diplomaSizes.flatMap(s=>[
 s.sku,s.sourceSku,s.caseCode+'/R/R',...caseColors.map(c=>caseSku(s.sku,c.value))
]))

function visibleVariants(p:Product){
 return p.variants.flatMap((v):Variant[]=>{
  if(reservedSkus.has(v.sku))return []
  // The supplier calls two heights of the complete cast football trophy a figurine.
  if(p.id==='6558'&&/^Figurka odlewana\b/i.test(v.title||'')){
   return [{...v,title:p.name,specs:{...v.specs,Wariant:p.name}}]
  }
  return standalonePart(v.title||'')?[]:[v]
 })
}

// Keep live stock and photographs. Supplier prices, quantity breaks, bundled
// variants and alternative finishes do not apply to the shop's custom offer.
function diplomaOffer(source:Map<string,Variant>):Product[]{
 const models:Product[]=[]
 const boards:Variant[]=[],cases:Variant[]=[]
 const boardName='Dyplom drewniany z nadrukiem na złotej blaszce'
 const caseName='Etui na dyplom'
 function retail(v:Variant,sku:string,price:number){
  const {image,images,stock,stockAt,availability}=v
  return {sku,price,net:Math.round(price*100/123),vat:23,image,images,stock,stockAt,availability}
 }
 for(const size of diplomaSizes){
  const v=source.get(size.sourceSku)??source.get(size.sku)
  if(v){
   boards.push({...retail(v,size.sku,size.price),label:size.dimensions,title:boardName,specs:{
    Wariant:boardName,'Wysokość [cm]':size.height,'Szerokość [cm]':size.width,Kolor:'złoty',
    'Materiał produktu':'drewno, metal',Przeznaczenie:'Podziękowania, wyróżnienia, jubileusze'
   }})
  }
  for(const color of caseColors){
   const sku=caseSku(size.sku,color.value)
   // The supplier spells RR as R/R in its original product codes.
   const item=source.get(sku)??source.get(sku.replace(/\/RR$/,'/R/R'))
   if(!item)continue
   cases.push({...retail(item,sku,size.casePrice),title:caseName,label:color.label+' · do '+size.dimensions,
    specs:{...item.specs,Kolor:color.color,'Pasuje do':size.sku,Wariant:caseName}})
  }
 }
 if(boards.length)models.push({id:diplomaId,name:boardName,category:'Dyplomy',subcategory:'Dyplomy drewniane',
  order:{Dyplomy:0},cover:boards[0].image,variants:boards,
  description:'Na złotej blaszce umieścimy Twój projekt lub tekst podziękowania. Nadruk jest w cenie dyplomu.'})
 if(cases.length)models.push({id:caseId,name:caseName,category:'Dyplomy',subcategory:'Etui na dyplomy',
  order:{Dyplomy:1},cover:cases[0].image,variants:cases,
  description:'Wybierz etui według wymiarów drewnianego dyplomu. Podana cena obejmuje samo etui.'})
 return models
}

// Retail uplift is applied once, after supplier/admin prices are merged.
const uplift=(amount:number)=>Math.round(amount*1.25)
function retailUplift(v:Variant):Variant{
 return {...v,price:v.price===null?null:uplift(v.price),
  net:v.net===undefined?undefined:uplift(v.net),
  pieceGross:v.pieceGross===undefined?undefined:uplift(v.pieceGross),
  tiers:v.tiers?.map(([from,amount]):[number,number]=>[from,uplift(amount)])}
}

export function publicOffer(source:Product[]):Product[]{
 const available:Product[]=[]
 const diplomas=new Map<string,Variant>()
 for(const p of source){
  if(p.category==='Dyplomy'||p.id===diplomaId||p.id===caseId){
   for(const v of p.variants)diplomas.set(v.sku,v)
   continue
  }
  if(retiredSection(p.category)||standalonePart(p.name))continue
  // Five complete medal models have an obsolete "Akcesoria" subtype.
  const medal=p.category==='Medale'&&/^Akcesoria\b/i.test(p.subcategory)
  if(!medal&&retiredSection(p.subcategory))continue
  const variants=visibleVariants(p)
  if(!variants.length)continue
  const subcategory=medal?'Pozostałe':p.subcategory
  const alsoIn=p.alsoIn?.filter(name=>name!=='Dyplomy'&&!retiredSection(name))
  const order=p.order&&Object.fromEntries(Object.entries(p.order).filter(([name])=>!retiredSection(name)))
  const groups=p.groups&&Object.fromEntries(Object.entries(p.groups)
   .filter(([name])=>!retiredSection(name))
   .map(([name,labels])=>{
    const visible=labels.filter(label=>!retiredSection(label))
    return [name,visible.length?visible:[subcategory]]
   }))
  available.push({...p,variants:variants.map(retailUplift),subcategory,alsoIn,groups,order})
 }
 return [...available,...diplomaOffer(diplomas)]
}
