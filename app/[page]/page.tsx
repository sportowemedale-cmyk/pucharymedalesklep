import {Info,pages} from '../../components/Info'
import {ShopPage} from '../../components/Shop'
import {Saved} from '../../components/Cards'
import {getCMS} from '../../lib/store'
import {products,disciplines} from '../../lib/catalog'
import Link from 'next/link'
import {notFound} from 'next/navigation'
import {SetBuilder} from '../../components/SetBuilder'
type Props={params:Promise<{page:string}>;searchParams:Promise<{sku?:string}>}
const titles:Record<string,string>={konto:'Konto',koszyk:'Koszyk',wycena:'Wycena',zamowienie:'Zamówienie',zestaw:'Zestaw nagród',ulubione:'Ulubione',dyscypliny:'Dyscypliny'}
export async function generateMetadata({params}:Props){const {page}=await params;return {title:titles[page]||pages[page]?.[0]||'Nie znaleziono strony',alternates:{canonical:'/'+page}}}
export default async function Page({params,searchParams}:Props){
 const {page}=await params
 if(page==='konto'||page==='koszyk'||page==='zamowienie'||page==='wycena')return <ShopPage page={page} sku={(await searchParams).sku}/>
 if(page==='ulubione')return <Saved/>
 if(page==='dyscypliny')return <main className="wrap pmSection"><h1>Dyscypliny sportowe</h1><div className="sportLinks">{disciplines(await products()).map(s=><Link key={s} href={'/katalog?sport='+encodeURIComponent(s)}>{s}</Link>)}</div></main>
 if(page==='zestaw')return <SetBuilder/>
 if(Object.hasOwn(pages,page))return <Info page={page} contact={(await getCMS()).contact}/>
 notFound()
}
