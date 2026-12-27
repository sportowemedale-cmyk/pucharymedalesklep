import type {Product,Variant} from '../types'
export const SITE=process.env.NEXT_PUBLIC_SITE_URL||'https://pucharymedalesklep.vercel.app'
export const addr='ul. Gagarina 100, 44-268 Jastrzębie-Zdrój', email='biuro.stsmedia@gmail.com',map='https://www.google.com/maps/dir/?api=1&destination=Gagarina+100%2C+44-268+Jastrz%C4%99bie-Zdr%C3%B3j'
export const categoryPaths:Record<string,string>={
 'Puchary':'/tryumf/puchary.webp','Statuetki':'/tryumf/statuetki.webp','Statuetki szklane':'/kategorie/gs811-32.jpg',
 'Dyplomy':'/tryumf/dyplomy.webp','Medale':'/tryumf/medale.webp','Wstążki':'/kategorie/v8-bk-r-y.jpg',
 'Figurki':'/kategorie/f24.jpg','Akcesoria':'/kategorie/h429-g.jpg','Trofea':'/tryumf/trofea.webp',
 'Produkty z usługą':'/kategorie/hg15.jpg','Wyprzedaż':'/tryumf/puchary.webp','Katalog 2027':'/tryumf/nowe.webp'
}
export const cats=Object.keys(categoryPaths)
export const sports=['Piłka nożna','Siatkówka','Koszykówka','Bieganie','Lekkoatletyka','Pływanie','Tenis','Szachy','Kolarstwo','Wędkarstwo','Karate','Boks','Taniec','Gimnastyka','Piłka ręczna','Tenis stołowy','Judo','Hokej','Narciarstwo','Straż pożarna','Jeździectwo','Badminton','Hokej na lodzie','Łucznictwo']
export function catPath(c:string,sub?:string){return '/katalog?kategoria='+encodeURIComponent(c)+(sub?'&rodzaj='+encodeURIComponent(sub):'')}
export function productLink(id:string,sku?:string){return '/produkt/'+encodeURIComponent(id)+(sku?'?sku='+encodeURIComponent(sku):'')}
export type NavGroup={name:string;items:string[];count?:number}
export type CardData=Pick<Product,'id'|'name'|'category'|'subcategory'|'sport'|'isNew'|'bestseller'|'bestPrice'> & Pick<Variant,'symbol'|'sku'|'price'|'image'|'label'|'availability'|'stock'|'pack'|'net'> & {count:number; sale?:boolean;second?:string;from?:boolean}
export function summarize(p:Product,v:Variant=p.variants.reduce((a,b)=>(b.price??Infinity)<(a.price??Infinity)?b:a),showFamily=false):CardData{
 const {id,name,category,subcategory,sport,isNew,bestseller}=p,{image,price,label,sku}=v
 const lead=(showFamily&&p.family?.[0])||image||p.cover||''
 return {stock:v.stock,pack:v.pack,net:v.net,sale:p.alsoIn?.includes("Wyprzedaż"),bestPrice:p.bestPrice,symbol:v.symbol,from:price!=null&&p.variants.some(b=>b.price!=null&&b.price>price)&&!p.variants.some(b=>b.price!=null&&b.price<price),availability:v.availability,id,name:showFamily?name:v.title||name,category,subcategory,sport,isNew,bestseller,sku,price,label,image:lead,count:p.variants.length,second:[image,...v.images??[],...p.family??[]].find(i=>i&&i!==lead)}
}
export const inStock=(v:Pick<Variant,'stock'>)=>!!v.stock&&!['Brak','Na zamówienie'].includes(v.stock)
export const stockLabel=(v:Pick<Variant,'stock'>)=>v.stock==='Brak'?'Chwilowo brak':inStock(v)?'W magazynie':v.stock||'Do potwierdzenia'
export const money=(n:number|null)=>n===null?'Zapytaj o cenę':(n/100).toLocaleString('pl-PL',{minimumFractionDigits:2})+' zł'
export type Params=Record<string,string|undefined>
export const norm=(s:string)=>s.toLowerCase().replaceAll('ł','l').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim()
export const toParams=(p:Record<string,string|string[]|undefined>)=>Object.fromEntries(Object.entries(p).map(([k,v])=>[k,Array.isArray(v)?v[0]:v])) as Params
