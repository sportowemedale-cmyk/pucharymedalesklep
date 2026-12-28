import {personalRate} from '../../../lib/store'
import {notFound} from 'next/navigation'
import {products} from '../../../lib/catalog'
import {SITE,summarize,catPath} from '../../../lib/common'
import {ProductView} from '../../../components/Shop'
import {Cards,Saved} from '../../../components/Cards'
type Props={params:Promise<{id:string}>,searchParams:Promise<{sku?:string}>}
async function load(params:Props['params']){
 const {id}=await params,p=(await products()).find(i=>i.id===id)
 if(!p)notFound()
 return p
}
export async function generateMetadata({params,searchParams}:Props){const p=await load(params),sku=(await searchParams).sku,v=p.variants.find(t=>t.sku===sku)??p.variants[0];return {title:(v.title||p.name)+' '+v.sku,description:[p.name,p.subcategory,v.label,'Sprawdź warianty i dopasuj personalizację.'].join(' · '),alternates:{canonical:'/produkt/'+p.id},openGraph:{images:v.image?[v.image]:[]}}}
export default async function Page({params,searchParams}:Props){
 const full=await load(params),all=await products()
 const live=new Set(all.map(p=>p.id))
 const product={...full,serviceId:live.has(full.serviceId||'')?full.serviceId:undefined,variants:full.variants.map(v=>v.caseId&&!live.has(v.caseId)?{...v,caseId:undefined}:v)}
 const others=all.filter(p=>p.category===product.category&&p.id!==product.id).sort((a,b)=>Number(b.subcategory===product.subcategory)-Number(a.subcategory===product.subcategory))
 const ld=[{'@context':'https://schema.org','@type':'ProductGroup',productGroupID:product.id,name:product.name,url:SITE+'/produkt/'+product.id,hasVariant:product.variants.map(v=>({'@type':'Product',sku:v.sku,offers:v.price!=null&&process.env.PUBLIC_INDEX==='yes'?{'@type':'Offer',price:(v.price/100).toFixed(2),priceCurrency:'PLN',url:SITE+'/produkt/'+product.id+'?sku='+encodeURIComponent(v.sku)}:undefined,image:v.image,name:v.title||product.name+' '+v.label}))},
 {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[
  {'@type':'ListItem',position:1,name:'Strona główna',item:SITE+'/'},
  {'@type':'ListItem',position:2,name:product.category,item:SITE+catPath(product.category)},
  {'@type':'ListItem',position:3,name:product.name,item:SITE+'/produkt/'+product.id}]}]
 return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(ld).replace(/</g,'\\u003c')}}/><ProductView rate={await personalRate()} key={product.id} product={product} sku={(await searchParams).sku}/>{others.length>0&&<section className="wrap pmSection"><h2>Podobne produkty</h2><Cards items={others.slice(0,4).map(p=>summarize(p))}/></section>}<Saved recent={product.id}/></>
}
