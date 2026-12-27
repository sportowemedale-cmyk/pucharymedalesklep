import {Info,pages} from '../../components/Info'
import {ShopPage} from '../../components/Shop'
import {Saved} from '../../components/Cards'
import {getCMS} from '../../lib/store'
import {products,disciplines} from '../../lib/catalog'
import Link from 'next/link'
import {notFound} from 'next/navigation'
import {summarize} from '../../lib/common'
import {SetBuilder} from '../../components/SetBuilder'
type Props={params:Promise<{page:string}>;searchParams:Promise<{sku?:string}>}
const titles:Record<string,string>={konto:'Konto',koszyk:'Koszyk',wycena:'Wycena',zamowienie:'Zamówienie',zestaw:'Zestaw nagród',ulubione:'Ulubione',dyscypliny:'Dyscypliny'}
export async function generateMetadata({params}:Props){const {page}=await params;return {title:titles[page]||pages[page]?.[0]||'Nie znaleziono strony',alternates:{canonical:'/'+page}}}
export default async function Page({params,searchParams}:Props){
 const {page}=await params
 if(page==='konto'||page==='koszyk'||page==='zamowienie'||page==='wycena')return <ShopPage page={page} sku={(await searchParams).sku}/>
 if(page==='ulubione')return <Saved/>
 if(page==='dyscypliny')return <main className="wrap pmSection"><h1>Dyscypliny sportowe</h1><div className="sportLinks">{disciplines(await products()).map(s=><Link key={s} href={'/katalog?sport='+encodeURIComponent(s)}>{s}</Link>)}</div></main>
 if(page==='zestaw'){
  const all=await products()
  const common=['9201','2100','1076','2101','9202','mmc30050','mmc2040','mmc5550','hg15','hg255','hg265','v8-bk-r-y','v8-bk','v8-r-w','v8-b-w-r']
  const choices=all.filter(p=>common.includes(p.id)||p.subcategory==='Wstążki'&&p.id.startsWith('v8-')&&p.id.length<9)
   .flatMap(p=>p.variants.filter(v=>v.image&&!v.specs.Opakowanie&&!v.availability?.startsWith('Brak')).map(v=>summarize(p,v)))
  return <SetBuilder options={choices} sports={disciplines(all)}/>
 }
 if(Object.hasOwn(pages,page))return <Info page={page} contact={(await getCMS()).contact}/>
 notFound()
}
