import {Comparison} from '../../components/Compare'
import {Info,pages} from '../../components/Info'
import {ShopPage} from '../../components/Shop'
import {Saved} from '../../components/Cards'
import {getCMS,personalRate} from '../../lib/store'
import {products,disciplines} from '../../lib/catalog'
import Link from 'next/link'
import {notFound} from 'next/navigation'
import {summarize} from '../../lib/common'
import {SetBuilder} from '../../components/SetBuilder'
type Props={params:Promise<{page:string}>;searchParams:Promise<{sku?:string}>}
const titles:Record<string,string>={porownanie:'Porównanie produktów',konto:'Konto',koszyk:'Koszyk',wycena:'Wycena',zamowienie:'Zamówienie',zestaw:'Zestaw nagród',ulubione:'Ulubione',dyscypliny:'Dyscypliny'}
export async function generateMetadata({params}:Props){const {page}=await params;return {description:(await getCMS()).pages?.[page]?.slice(0,158)||pages[page]?.[1]?.slice(0,158),title:titles[page]||pages[page]?.[0]||'Nie znaleziono strony',alternates:{canonical:'/'+page}}}
export default async function Page({params,searchParams}:Props){
 const {page}=await params
 if(page==='konto'||page==='koszyk'||page==='zamowienie'||page==='wycena')return <ShopPage page={page} sku={(await searchParams).sku}/>
 if(page==='porownanie')return <Comparison/>
 if(page==='ulubione')return <Saved/>
 if(page==='dyscypliny')return <main className="wrap pmSection"><h1>Dyscypliny sportowe</h1><div className="sportLinks">{disciplines(await products()).map(s=><Link key={s} href={'/katalog?sport='+encodeURIComponent(s)}>{s}</Link>)}</div></main>
 if(page==='zestaw'){
  const all=await products()
  const common=['9201','2100','1076','2101','9202','mmc30050','mmc40050','mmc1532','mmc1740','mmc1250','hg15','hg255','hg265','v2-w-r','v8-bk','v8-r','v8-w-r','v2-bl','v8-bl','v8-bk-r-y']
  const choices=all.filter(p=>common.includes(p.id))
   .flatMap(p=>p.variants.filter(v=>v.image&&!v.specs.Opakowanie&&!!v.stock&&!['Brak','Na zamówienie'].includes(v.stock)).map(v=>summarize(p,v)))
  return <SetBuilder rate={await personalRate()} options={choices} sports={disciplines(all)}/>
 }
 if(Object.hasOwn(pages,page))return <Info page={page} cms={await getCMS()}/>
 notFound()
}
