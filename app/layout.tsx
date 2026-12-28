import type {Metadata} from 'next'
import '@fontsource-variable/inter'
import '@fontsource-variable/playfair-display/wght-italic.css'
import '../components/shop.css'

import './global.css'
import './store.css'
import './studio.css'
import {Shell} from '../components/Header'
import {Footer} from '../components/Footer'
import {getCMS} from '../lib/store'
import {disciplines,navigation,products} from '../lib/catalog'
import {SITE,email} from '../lib/common'
export const metadata:Metadata={metadataBase:new URL(SITE),verification:{google:process.env.GOOGLE_SITE_VERIFICATION},title:{default:'Puchary i Medale – nagrody sportowe z personalizacją',template:'%s | Puchary i Medale'},description:'Puchary, medale, dyplomy i statuetki z grawerem na turnieje i wydarzenia firmowe. Pracownia nagród w Jastrzębiu-Zdroju.',robots:{index:process.env.PUBLIC_INDEX==='yes',follow:process.env.PUBLIC_INDEX==='yes'},openGraph:{images:['/studio/gold1984.webp'],locale:'pl_PL',siteName:'Puchary i Medale',type:'website'}}
export const dynamic='force-dynamic'
export default async function Layout({children}:{children:React.ReactNode}){
 const [list,cms]=await Promise.all([products(),getCMS()])
 const nav=navigation(list)
 const ld={'@context':'https://schema.org','@type':'Store',name:'Puchary i Medale Sp. z o.o.',image:SITE+'/studio/gold1984.webp',url:SITE,telephone:'+48667281723',email,address:{'@type':'PostalAddress',streetAddress:'ul. Gagarina 100',postalCode:'44-268',addressLocality:'Jastrzębie-Zdrój',addressCountry:'PL'}}
 return <html lang="pl"><head><link rel="preload" href="/fonts/inter-pl.woff2" as="font" type="font/woff2" crossOrigin="anonymous"/></head><body><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(ld)}}/><Shell nav={nav} sport={disciplines(list)} notice={cms.notice}>{children}<Footer hours={cms.hours} categories={nav.map(x=>x.name)}/></Shell></body></html>
}
