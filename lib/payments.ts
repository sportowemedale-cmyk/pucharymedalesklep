import {z} from 'zod'
import {mutateDrafts,StoreError} from './store'
export const eventSchema=z.object({order:z.string().regex(/^TEST-[A-F0-9]{16}$/),event:z.uuid(),result:z.enum(['success','cancel','error','retry','refund']),amount:z.number().int().positive()})
export interface PaymentAdapter{start(id:string,amount:number):Promise<{url:string}>;verify(payload:string,signature:string):Promise<z.infer<typeof eventSchema>>}
export async function testEvent(event:z.infer<typeof eventSchema>,owner?:string){
 return mutateDrafts(s=>{
  const d=s.drafts.find(x=>x.id===event.order&&(!owner||owner===x.owner))
  if(!d||d.kind!=='order'||!d.payment||d.summary?.sum!==event.amount||d.status==='Anulowane')throw new StoreError('Nie można zmienić tej płatności.',409)
  if(d.events?.includes(event.event))return d.payment
  const allowed:Record<string,string[]>={pending:['success','cancel','error'],success:['refund'],error:['retry'],cancel:['retry']}
  if(!allowed[d.payment]?.includes(event.result)||(d.events?.length||0)>=50)throw new StoreError('Odśwież status płatności.',409)
  ;(d.events??=[]).push(event.event)
  d.payment=event.result==='retry'?'pending':event.result
  ;(d.history??=[]).unshift(new Date().toISOString()+' · Test płatności · '+d.payment)
  return d.payment
 })
}
