import {createHmac,timingSafeEqual} from 'node:crypto'
import {eventSchema,testEvent} from '../../../lib/payments'
export async function POST(req:Request){
 const secret=process.env.WEBHOOK_SECRET
 const len=Number(req.headers.get('content-length'))
 if(!secret||secret.length<32||!len||len>2048)return new Response(null,{status:403})
 const data=await req.text(),mac=createHmac('sha256',secret).update(data).digest()
 const sig=Buffer.from(req.headers.get('x-pm-signature')||'','hex')
 if(sig.length!==mac.length||!timingSafeEqual(mac,sig))return new Response(null,{status:401})
 try{return Response.json({test:true,payment:await testEvent(eventSchema.parse(JSON.parse(data)))})}
 catch{return new Response(null,{status:409})}
}
