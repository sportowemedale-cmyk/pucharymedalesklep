import {timingSafeEqual} from 'node:crypto'
import {syncPartner} from '../../../lib/partner-run'
import {StoreError} from '../../../lib/store'

export const dynamic='force-dynamic'
export const runtime='nodejs'
export const preferredRegion='fra1'
export const maxDuration=150
export async function GET(req:Request){
 const key=process.env.CRON_SECRET
 const secret=Buffer.from('Bearer '+key)
 const sent=Buffer.from(req.headers.get('authorization')||'')
 const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex'}
 if(!key||key.length<32||sent.length!==secret.length||!timingSafeEqual(sent,secret))return new Response(null,{status:401,headers})
 try{return Response.json(await syncPartner(),{headers})}
 catch(e){return Response.json({error:e instanceof StoreError?e.message:'Aktualizacja niedostępna.'},{status:e instanceof StoreError?e.status:503,headers})}
}
