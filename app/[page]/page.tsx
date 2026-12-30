import {Comparison} from '../../components/Compare'
import {Info,pages} from '../../components/Info'
import {ShopPage} from '../../components/Shop'
import {Saved} from '../../components/Cards'
import {getCMS} from '../../lib/store'
import {products,disciplines} from '../../lib/catalog'
import Link from 'next/link'
import {notFound} from 'next/navigation'
import {plannerIds} from '../../lib/setPlanner'
import {SetBuilder} from '../../components/SetBuilder'
type Props={params:Promise<{page:string}>;searchParams:Promise<{sku?:string;budzet?:string;osoby?:string}>}
const titles:Record<string,string>={porownanie:'Porównanie produktów',konto:'Konto',koszyk:'Koszyk',wycena:'Wycena',zamowienie:'Zamówienie',zestaw:'Zestaw nagród',ulubione:'Ulubione',dyscypliny:'Dyscypliny'}
export async function generateMetadata({params}:Props){const {page}=await params;return {title:titles[page]||pages[page]?.[0]||'Nie znaleziono strony',alternates:{canonical:'/'+page}}}
export default async function Page({params,searchParams}:Props){
 const {page}=await params
 if(page==='konto'||page==='koszyk'||page==='zamowienie'||page==='wycena')return <ShopPage page={page} sku={(await searchParams).sku}/>
 if(page==='porownanie')return <Comparison/>
 if(page==='ulubione')return <Saved/>
 if(page==='dyscypliny')return <main className="wrap pmSection"><h1>Dyscypliny sportowe</h1><div className="sportLinks">{disciplines(await products()).map(s=><Link key={s} href={'/katalog?sport='+encodeURIComponent(s)}>{s}</Link>)}</div></main>
 if(page==='zestaw'){
  const all=await products()
  const common=[...plannerIds,'9201','2100','1076','2101','9202','mmc30050','mmc40050','mmc1532','mmc1740','mmc1250','dyplom-drewniany','v2-w-r','v8-bk','v8-r','v8-w-r','v2-bl','v8-bl','v8-bk-r-y']
  const choices=all.filter(p=>common.includes(p.id)).map(({id,name,category,subcategory,variants})=>({
   id,name,category,subcategory,
   variants:variants.filter(v=>v.image&&!v.pack&&!v.specs.Opakowanie&&v.stock!=='Brak'&&!v.availability?.startsWith('Brak'))
  }))
  const {budzet,osoby}=await searchParams
  const budget=typeof budzet==='string'?budzet.slice(0,14).trim():''
  const people=typeof osoby==='string'?osoby.slice(0,5).trim():''
  return <SetBuilder key={budget+'-'+people} options={choices} sports={disciplines(all)} budget={budget} people={people}/>
 }
 if(Object.hasOwn(pages,page))return <Info page={page} contact={(await getCMS()).contact}/>
 notFound()
}
