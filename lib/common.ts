import type {Product,Variant} from '../types'
export const SITE=process.env.NEXT_PUBLIC_SITE_URL||'https://pucharymedalesklep.vercel.app'
export const addr='ul. Gagarina 100, 44-268 Jastrzębie-Zdrój', email='biuro.stsmedia@gmail.com',map='https://www.google.com/maps/dir/?api=1&destination=Gagarina+100%2C+44-268+Jastrz%C4%99bie-Zdr%C3%B3j'
export const categoryPaths:Record<string,string>={"Puchary": "/sts27/8d058224df60.webp", "Medale": "/sts27/7003475b1f9b.webp", "Statuetki": "/sts27/af4b983cb387.webp", "Trofea": "/sts27/9cd02019fa44.webp", "Dyplomy": "/sts27/1c0f2a8c1c4f.webp", "Figurki": "/sts27/3f36fd10e85a.webp", "Akcesoria": "/sts27/0924247e64fe.webp"}
export const cats=Object.keys(categoryPaths)
export const sports=['Piłka nożna','Siatkówka','Koszykówka','Bieganie','Lekkoatletyka','Pływanie','Tenis','Szachy','Kolarstwo','Wędkarstwo','Karate','Boks','Taniec','Gimnastyka','Piłka ręczna','Tenis stołowy','Judo','Hokej','Narciarstwo','Straż pożarna','Jeździectwo','Badminton','Hokej na lodzie','Łucznictwo']
export function catPath(c:string,sub?:string){return '/katalog?kategoria='+encodeURIComponent(c)+(sub?'&rodzaj='+encodeURIComponent(sub):'')}
export function productLink(id:string,sku?:string){return '/produkt/'+encodeURIComponent(id)+(sku?'?sku='+encodeURIComponent(sku):'')}
export type NavGroup={name:string;items:string[]}
export type CardData=Pick<Product,'id'|'name'|'category'|'subcategory'|'sport'|'isNew'|'bestseller'|'catalogPage'> & Pick<Variant,'symbol'|'sku'|'price'|'image'|'label'|'availability'> & {count:number;second?:string;from?:boolean}
export function summarize(p:Product,v:Variant=p.variants.reduce((a,b)=>(b.price??Infinity)<(a.price??Infinity)?b:a)):CardData{
 const {id,name,category,subcategory,sport,isNew,bestseller}=p,{image,price,label,sku}=v
 return {symbol:v.symbol,catalogPage:p.catalogPage,from:price!=null&&p.variants.some(b=>b.price!=null&&b.price>price)&&!p.variants.some(b=>b.price!=null&&b.price<price),availability:v.availability,id,name,category,subcategory,sport,isNew,bestseller,sku,price,label,image,count:p.variants.length,second:v.images?.find(i=>i!==image)}
}
export const money=(n:number|null)=>n===null?'Zapytaj o cenę':(n/100).toLocaleString('pl-PL',{minimumFractionDigits:2})+' zł'
export type Params=Record<string,string|undefined>
export const norm=(s:string)=>s.toLowerCase().replaceAll('ł','l').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim()
export const toParams=(p:Record<string,string|string[]|undefined>)=>Object.fromEntries(Object.entries(p).map(([k,v])=>[k,Array.isArray(v)?v[0]:v])) as Params
