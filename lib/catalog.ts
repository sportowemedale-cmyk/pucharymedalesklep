import {cache} from 'react'
import {getProducts} from './store'
import {cats,norm,summarize,sports,type Params} from './common'
import type {Variant,Product} from '../types'
const spotlight=['2100','mmc30050','ml2-soc-g-bk','c069','hg15','9201','md8061','rp8004-br','gs117-23','mmc40050','1076','f24-g']
const coll=new Intl.Collator('pl',{numeric:true})
export const products=cache(getProducts)
const groups=(a:string[])=>[...new Set(a.filter(Boolean))].sort(coll.compare)
export function navigation(data:Product[]){
 const names=groups(data.map(p=>p.category))
 return [...cats.filter(c=>names.includes(c)),...names.filter(c=>!cats.includes(c))].map(name=>({name,items:groups(data.filter(p=>p.category===name||p.alsoIn?.includes(name)).map(p=>p.subcategory))}))
}
const color=(v:Variant)=>v.specs.Kolor||''
const height=(v:Variant)=>v.specs['Wysokość [cm]']||''
const material=(v:Variant)=>v.specs['Materiał produktu']||''
const diameter=(v:Variant)=>v.specs['Średnica [cm]']||''
const keyed={kolor:color,wysokosc:height,material:material,srednica:diameter}
const tags:Record<string,string>={puchary:'puchar',medale:'medal',statuetki:'statuet',statuetka:'statuet',puhar:'puchar',puchr:'puchar',medla:'medal',zloty:'zlot',zlote:'zlot',zlota:'zlot',srebrne:'srebr',srebrny:'srebr',brazowy:'braz',szklana:'szkl',szklane:'szkl',trofea:'trofe',bieganie:'bieg',pilka:'pilk',nozna:'nozn',dzieci:'dzie',trenera:'tren',futbol:'nozn',siatkowka:'siatk',koszykowka:'koszyk',plywanie:'plyw',biegi:'bieg',dyscyplina:'sport'}
const ignore=new Set(['na','dla','z','i','w','cm','mm','zl','logo','grawer','grawerem','sportowe','nagrody','nagroda','personalizacja','komplet','miejsce','zestaw'])
const code=(str:string)=>norm(str).replaceAll(' ','')
const table=new WeakMap<Variant,{all:string;sku:string}>()
function index(p:Product,v:Variant){
 let item=table.get(v)
 if(!item){item={all:norm([p.name,p.category,p.sport,p.id,p.subcategory,p.alsoIn?.join(" "),v.label,v.sku,v.symbol,v.ean,...Object.values(v.specs)].join(' ')),sku:code(v.sku)};table.set(v,item)}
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
 const words=raw.split(' ').filter(x=>x&&!ignore.has(x)).slice(0,8).map(w=>Object.hasOwn(tags,w)?tags[w]:w)
 const exact=code(q),max=Math.round(Number((budget?.[1]||f.do||'').replace(',','.'))*100),min=Math.round(Number(f.od?.replace(',','.'))*100)
 const facets:Record<string,Record<string,number>>={}
 const found:{p:Product;v:Variant;score:number}[]=[]
 let uncertain=0
 for(const p of data){
  if(f.str&&p.catalogPage!==Number(f.str)&&!p.catalogPages?.includes(Number(f.str)))continue
  if(f.kategoria&&f.kategoria!==p.category&&!p.alsoIn?.includes(f.kategoria)||f.rodzaj&&p.subcategory!==f.rodzaj||f.sekcja==='nowosci'&&!p.isNew||f.sekcja==='bestsellery'&&!p.bestseller)continue
  let best:Variant|undefined,rank=-1
  const values:Record<string,Set<string>>={}
  for(const v of p.variants){
   let score=p.featured?10:0
   if(!q&&!f.str&&!f.kategoria&&!f.sport&&!f.rodzaj&&!f.sort)score+=spotlight.includes(p.id)?spotlight.length-spotlight.indexOf(p.id):0
   if(raw||f.sport){
    const row=index(p,v)
    if(f.sport&&p.sport!==f.sport)continue
    if(exact&&(row.sku===exact||v.ean===exact))score+=100
    else if(exact&&row.sku.includes(exact))score+=70
    else if(words.every(w=>row.all.includes(w)))score+=40
    else if(words.length&&words.every(w=>row.all.includes(w)||row.all.split(' ').some(x=>near(w,x))))score+=5
    else continue
   }
   if((max>0||min>0)&&v.price===null){uncertain++;continue}
   if(max>0&&Number(v.price)>max||min>0&&Number(v.price)<min)continue
   if(Object.entries(keyed).some(([k,fn])=>f[k]&&fn(v)!==f[k]))continue
   const replace=score===rank&&v.price!==null&&best&&(best.price===null||((f.sort==='malejaco')?v.price>best.price:v.price<best.price))
   if(rank<score||replace){rank=score;best=v}
   if(limit>8)for(const [k,val] of Object.entries({kategoria:p.category,rodzaj:p.subcategory,sport:p.sport||'',kolor:color(v),wysokosc:height(v),srednica:diameter(v),material:material(v)})){
    if(val)(values[k]??=new Set()).add(val)
    if(k==='kategoria')for(const other of p.alsoIn??[])values[k].add(other)
   }
  }
  if(best){
   found.push({p,v:best,score:rank})
   for(const [k,set] of Object.entries(values))for(const val of set){const map=facets[k]??=Object.create(null);map[val]=(map[val]||0)+1}
  }
 }
 const sort=f.sort
 found.sort((a,b)=>{
  if(sort==='katalog')return (a.p.catalogPage??Infinity)-(b.p.catalogPage??Infinity)
  if(sort==='az'||sort==='za')return (sort==='az'?1:-1)*coll.compare(a.p.name,b.p.name)
  if(sort==='cena'||sort==='malejaco'){
   if(a.v.price===null||b.v.price===null)return Number(a.v.price===null)-Number(b.v.price===null)
   return (a.v.price-b.v.price)*(sort==='cena'?1:-1)
  }
  if(sort==='nowosci'||sort==='popularne'){const field=sort==='nowosci'?'isNew':'bestseller';return Number(!!b.p[field])-Number(!!a.p[field])}
  return b.score-a.score
 })
 const pages=Math.ceil(found.length/limit),page=Math.max(1,Math.min(pages,Math.floor(Number(f.strona)||1)))
 return {products:found.slice((page-1)*limit,page*limit).map(x=>summarize(x.p,x.v)),count:found.length,page,pages,facets:Object.fromEntries(Object.entries(facets).map(([k,v])=>[k,{...v}])) as typeof facets,uncertain}
}
export function disciplines(data:Product[]){
 const all=groups(data.map(x=>x.sport||''))
 return all.length?all:sports.filter(s=>data.some(p=>norm(p.name).includes(norm(s))))
}
