import {products,search} from '../../../lib/catalog'
import {summarize} from '../../../lib/common'
export async function GET(req:Request){
 const query=new URL(req.url).searchParams,data=await products()
 if(query.has('skus')){
  const skus=new Set(query.get('skus')!.split(',').slice(0,100))
  return Response.json({products:data.filter(p=>p.variants.some(v=>skus.has(v.sku)))})
 }
 if(query.has('ids')){
  const ids=query.get('ids')!.split(',').slice(0,100)
  const list=data.filter(p=>ids.includes(p.id)).sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id))
  return Response.json({products:query.get('full')==='1'?list.slice(0,1):list.map(p=>summarize(p))})
 }
 return Response.json(search(data,Object.fromEntries(query.entries()),query.get('quick')==='1'?5:24))
}
