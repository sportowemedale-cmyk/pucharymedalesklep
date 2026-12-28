import {SITE} from '../../lib/common'
import {merchantFeed} from '../../lib/merchant'
import {getProducts,getRules} from '../../lib/store'
export const dynamic='force-dynamic'
export async function GET(){
 if(process.env.MERCHANT_ENABLED!=='yes'||process.env.PUBLIC_INDEX!=='yes'||!SITE.startsWith('https://'))return new Response(null,{status:404})
 try{
  await getRules()
  const data=await getProducts()
  const body=merchantFeed(data,SITE)
  if(body.includes('<item>'))return new Response(body,{headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'no-store'}})
 }catch{}
 return new Response(null,{status:503})
}
