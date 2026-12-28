import {cache} from 'react'
import {getProducts} from './store'
import {cats,norm,summarize,sports,type Params} from './common'
import type {Variant,Product} from '../types'
const spotlight=['2100','mmc30050','rp8000-s-g','m65','9201','hg15','1076','mmc5550','f24','2101','7249','v2-w-r']
const coll=new Intl.Collator('pl',{numeric:true})
export const products=cache(getProducts)
const groups=(a:string[])=>[...new Set(a.filter(Boolean))].sort(coll.compare)
export function navigation(data:Product[]){
 const names=groups(data.flatMap(p=>[p.category,...p.alsoIn??[]]))
 return [...cats.filter(c=>names.includes(c)),...names.filter(c=>!cats.includes(c))].map(name=>{
  const list=data.filter(p=>p.category===name||p.alsoIn?.includes(name))
  const items=groups(list.flatMap(p=>p.groups?.[name]??[p.subcategory]))
  const sizes=['Bardzo duże','Duże','Średnie','Małe','Metalowe','Plastikowe','Nowoczesne','Kolumnowe','Z dyscypliną sportu']
  if(name==='Puchary')items.sort((a,b)=>sizes.indexOf(a)-sizes.indexOf(b))
  return {name,count:list.length,items}
 })
}
const color=(v:Variant)=>v.specs.Kolor||''
const height=(v:Variant)=>v.specs['Wysokość [cm]']||''
const material=(v:Variant)=>v.specs['Materiał produktu']||''
const diameter=(v:Variant)=>v.specs['Średnica [cm]']||''
const variantFacets=Object.entries({kolor:color,wysokosc:height,material:material,srednica:diameter,podstawa:(v:Variant)=>v.specs['Materiał podstawy']||''})
const tags:Record<string,string>={puchary:'puchar',medale:'medal',statuetki:'statuet',statuetka:'statuet',puhar:'puchar',puchr:'puchar',medla:'medal',zloty:'zlot',zlote:'zlot',zlota:'zlot',srebrne:'srebr',srebrny:'srebr',brazowy:'braz',szklana:'szkl',szklane:'szkl',trofea:'trofe',bieganie:'bieg',pilka:'pilk',nozna:'nozn',dzieci:'dzie',trenera:'tren',futbol:'nozn',siatkowka:'siatk',koszykowka:'koszyk',plywanie:'plyw',biegi:'bieg',dyscyplina:'sport'}
const ignore=new Set(['na','dla','z','i','w','cm','mm','zl','logo','grawer','grawerem','sportowe','nagrody','nagroda','personalizacja','komplet','miejsce','zestaw'])
// A plus sign distinguishes separately priced versions (e.g. MC6001/AG-S+).
const code=(str:string)=>str.split('+').map(part=>norm(part).replaceAll(' ','')).join('+')
const table=new WeakMap<Variant,{all:string;sku:string}>()
function index(p:Product,v:Variant){
 let item=table.get(v)
 if(!item){item={all:norm([p.name,p.category,p.sport,p.sports?.join(" "),p.category==='Puchary'?'turniej zawody':'',p.category==='Statuetki szklane'?'nauczyciel nauczyciela podziękowania':'',p.category==='Medale'?'zawody turniej dzieci':'',p.id,v.title,p.subcategory,p.alsoIn?.join(" "),v.label,v.sku,v.symbol,v.ean,...Object.values(v.specs)].join(' ')),sku:code(v.sku)};table.set(v,item)}
 return item
}
function near(word:string,other:string){
 if(/\d/.test(word)||word.length<4||Math.abs(other.length-word.length)>1)return false
 let i=0,j=0,d=0
 while(i<word.length&&j<other.length){if(word[i]===other[j]){i++;j++}else{if(++d>1)return false;if(word.length<=other.length)i++;if(other.length<=word.length)j++}}
 return d+other.length-j+word.length-i<=1
}
export function search(data:Product[],f:Params,limit=24){
 const q=(f.q||'').trim().slice(0,100),budget=q.match(/\bdo\s+(\d+(?:[,.]\d{1,2})?)\s*(zł|zl|pln)?/i),raw=norm(q.replace(budget?.[0]||'','').replace(/1\s+2\s+3/,''))
 const words=norm(q.replace(budget?.[0]||'','').replace(/1\s+2\s+3/,'').replace(/\b\d+(?:[.,]\d+)?\s*(?:cm|mm)\b/i,'')).split(' ').filter(x=>x&&!ignore.has(x)).slice(0,8).map(w=>Object.hasOwn(tags,w)?tags[w]:w)
 const exact=code(q),max=Math.round(Number((budget?.[1]||f.do||'').replace(',','.'))*100),min=Math.round(Number(f.od?.replace(',','.'))*100)
 const literal=q.toUpperCase()
 const direct=q?data.find(p=>p.variants.some(v=>v.sku.toUpperCase()===literal)):undefined
 const kind=words.includes('puchar')?'Puchary':words.includes('medal')?'Medale':words.includes('statuet')?'Statuetki':''
 const size=q.match(/(\d+(?:[.,]\d+)?)\s*(cm|mm)\b/i)
 const cm=size?Number(size[1].replace(',','.'))/(size[2].toLowerCase()==='mm'?10:1):null
 const showFamily=!(q||f.kolor||f.wysokosc||f.srednica||f.material||f.podstawa||f.stan)
 const activeSpecs=variantFacets.filter(([k])=>f[k])
 const withFacets=limit>8
 const facets:Record<string,Record<string,number>>={}
 const found:{p:Product;v:Variant;score:number}[]=[]
 let uncertain=0
 for(const p of direct?[direct]:data){
  if(!direct&&kind&&!(kind==='Statuetki'?p.category.startsWith(kind):p.category===kind))continue
  if(f.sekcja==='best-price'&&!p.bestPrice||f.sekcja==='nowosci'&&!p.isNew||f.sekcja==='bestsellery'&&!p.bestseller)continue
  // A model can belong to more than one department, with distinct subtypes in each.
  const departments=[p.category,...p.alsoIn??[]]
  const types=(department:string)=>p.groups?.[department]??[p.subcategory]
  const categories=departments.filter(c=>!f.rodzaj||types(c).includes(f.rodzaj))
  const subtypes=departments.filter(c=>!f.kategoria||c===f.kategoria).flatMap(types)
  const topics=p.sports??[p.sport||'']
  const missesGroup=f.kategoria?!categories.includes(f.kategoria):!categories.length
  const missesSport=f.sport&&!topics.includes(f.sport)
  if(missesGroup&&missesSport||!withFacets&&(missesGroup||missesSport))continue
  let best:Variant|undefined,rank=-1
  const values:Record<string,Set<string>>={}
  const add=(key:string,value:string)=>{if(value)(values[key]??=new Set()).add(value)}
  variants:for(const v of p.variants){
   if(!direct&&cm!=null&&kind&&Number((kind==='Medale'?diameter(v):height(v)).replace(',','.'))!==cm)continue
   if(!direct&&kind==='Medale'&&words.includes('dzie')&&v.specs.Dyscyplina!=='ogólne')continue
   if(direct&&v.sku.toUpperCase()!==literal)continue
   if(f.stan==='dostepne'&&(!v.stock||v.stock==='Brak'||v.stock==='Na zamówienie')||f.stan==='zamowienie'&&v.stock!=='Na zamówienie'||f.stan==='brak'&&v.stock!=='Brak')continue
   // A variant missing exactly one filter contributes only to that filter's alternatives.
   let alternative=missesGroup?'group':missesSport?'sport':''
   for(const [key,read] of activeSpecs){
    if(read(v)===f[key])continue
    if(alternative||!withFacets)continue variants
    alternative=key
   }
   let score=p.featured?10:0
   if(!q&&!f.kategoria&&!f.sport&&!f.rodzaj&&!f.sort)score+=spotlight.includes(p.id)?spotlight.length-spotlight.indexOf(p.id):0
   if(raw){
    const row=index(p,v)
    if(exact&&(row.sku===exact||v.ean===exact))score+=100
    else if(exact&&row.sku.includes(exact))score+=70
    else if(exact&&row.sku.includes('+')&&row.sku.replaceAll('+','').includes(exact))score+=60
    else if(words.every(w=>row.all.includes(w)))score+=40
    else if(words.length&&words.every(w=>row.all.includes(w)||row.all.split(' ').some(x=>near(w,x))))score+=5
    else continue
   }
   if((max>0||min>0)&&v.price===null){if(!alternative)uncertain++;continue}
   if(max>0&&Number(v.price)>max||min>0&&Number(v.price)<min)continue
   if(withFacets){
    if(!alternative||alternative==='group'){
     for(const name of categories)add('kategoria',name)
     for(const name of subtypes)add('rodzaj',name)
    }
    if(!alternative||alternative==='sport')for(const name of topics)add('sport',name)
    for(const [key,read] of variantFacets){
     if(alternative&&alternative!==key)continue
     add(key,read(v))
    }
   }
   if(alternative)continue
   const replace=score===rank&&v.price!==null&&best&&(best.price===null||((f.sort==='malejaco')?v.price>best.price:v.price<best.price))
   if(rank<score||replace){rank=score;best=v}
  }
  if(best)found.push({p,v:best,score:rank})
  for(const [k,set] of Object.entries(values))for(const val of set){const map=facets[k]??=Object.create(null);map[val]=(map[val]||0)+1}
 }
 const sort=f.sort
 found.sort((a,b)=>{
  if(sort==='symbol')return coll.compare(a.v.sku,b.v.sku)
  if(sort==='az'||sort==='za')return (sort==='az'?1:-1)*coll.compare(a.p.name,b.p.name)
  if(sort==='cena'||sort==='malejaco'){
   if(a.v.price===null||b.v.price===null)return Number(a.v.price===null)-Number(b.v.price===null)
   return (a.v.price-b.v.price)*(sort==='cena'?1:-1)
  }
  if(sort==='nowosci'||sort==='popularne'){const field=sort==='nowosci'?'isNew':'bestseller';return Number(!!b.p[field])-Number(!!a.p[field])}
  return b.score-a.score||(f.kategoria?(a.p.order?.[f.kategoria]??9999)-(b.p.order?.[f.kategoria]??9999):0)
 })
 const pages=Math.ceil(found.length/limit),page=Math.max(1,Math.min(pages,Math.floor(Number(f.strona)||1)))
 return {products:found.slice((page-1)*limit,page*limit).map(x=>summarize(x.p,x.v,showFamily)),count:found.length,page,pages,facets:Object.fromEntries(Object.entries(facets).map(([k,v])=>[k,{...v}])) as typeof facets,uncertain}
}
export function disciplines(data:Product[]){
 const all=groups(data.flatMap(x=>x.sports??[x.sport||'']))
 return all.length?all:sports.filter(s=>data.some(p=>norm(p.name).includes(norm(s))))
}
