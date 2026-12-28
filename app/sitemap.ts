import {pages} from '../components/Info'
import type {MetadataRoute} from 'next'
import {SITE,catPath,productLink} from '../lib/common'
import {products,navigation} from '../lib/catalog'
export const dynamic='force-dynamic'
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
 const data=await products()
 return [...['/','/katalog','/personalizacja','/dla-firm-i-klubow','/dyscypliny','/zestaw','/kontakt',...Object.keys(pages).filter(k=>!['personalizacja','kontakt','dla-firm-i-klubow','zwroty','reklamacje','cookies','regulamin','polityka-prywatnosci','dostawa-i-platnosci'].includes(k)).map(k=>'/'+k),...navigation(data).map(n=>catPath(n.name))].map(s=>({url:SITE+s})),...data.map(p=>({url:SITE+productLink(p.id),lastModified:p.updated||undefined}))]
}
