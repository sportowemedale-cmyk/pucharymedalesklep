import {siteOrigin} from '../../../lib/siteOrigin'
import {authenticate,auth,identity,notify} from '../../../lib/identity'
import {testEvent,eventSchema} from '../../../lib/payments'
import {summary,carriers} from '../../../lib/pricing'
import {sql,getRules} from '../../../lib/store'
import {NextRequest, NextResponse} from 'next/server'
import {createHash,randomBytes} from 'node:crypto'
import {z} from 'zod'
import {maxQty,maxRows,maxLines,maxText,maxNote,maxName,aligns,methods,fonts,indexProducts,unitPrice,validQty} from '../../../lib/shopCommon'
import {getProducts, draftsByOwner, saveDraft, decideProof, storageMode, StoreError, type Draft, type DraftItem} from '../../../lib/store'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
const cookieName = process.env.VERCEL ? '__Host-pm_guest' : 'pm_guest'
const hash = (s:string) => createHash('sha256').update(s).digest('hex')
const rates = new Map<string, {count:number;until:number}>()
const text = (n:number) => z.string().max(n).refine(t=>!/[\x00-\x08\x0B\x0C\x0E-\x1F]/.test(t))
const line = z.object({
  id:text(200), sku:text(200), qty:z.number().int().min(1).max(maxQty),
  price:z.number().int().positive().nullable(), note:text(maxNote).optional(),
  personal:z.object({
    extras:z.partialRecord(z.enum(['Tabliczka','Wstążka','Emblemat']),text(60)).optional(),
    method:z.string().refine(m=>methods.includes(m)),
    text:text(maxText), names:z.array(text(maxName)).max(maxRows).optional(),
    font:z.string().refine(f=>fonts.includes(f)),align:z.enum(aligns),logo:z.boolean().optional()
  }).strict().optional()
}).strict()

const contact=z.object({person:text(90).min(1),mail:z.email().max(100),phone:text(22),org:text(90),shipping:z.enum(carriers).optional(),address:text(90),city:text(90),zip:text(10),country:text(90),point:text(40),buyer:text(90),invoiceAddress:text(90),recipient:text(90),nip:z.string().regex(/^([0-9]{10})?$/),invoice:text(5)}).refine(d=>(!d.invoice||!!(d.buyer&&d.invoiceAddress))&&(!d.shipping||d.shipping===carriers[0]||(d.address&&d.city&&/^([0-9]{2}-[0-9]{3})$/.test(d.zip)&&d.country&&(d.shipping!==carriers[1]||d.point))))
const input = z.discriminatedUnion('action',[
  z.object({action:z.literal('design'),line}),
  z.object({action:z.literal('removeDesign'),id:z.uuid()}),
  z.object({action:z.literal('payment'),data:eventSchema}),
  z.object({action:z.literal('coupon'),code:text(50)}),
  z.object({action:z.literal('proof'),id:text(70),version:z.number().int().positive(),
    decision:z.enum(['accepted','changes']),message:text(maxNote)}).strict(),
  z.object({action:z.literal('save'),request:z.string().uuid(),test:z.literal(true),
    contact,consent:z.literal(true),files:z.array(z.uuid()).max(10),expected:z.number().int().nullable(),code:text(50),kind:z.enum(['order','quote']),items:z.array(line).max(maxLines),
    notes:text(2500),eventDate:z.union([z.literal(''),z.iso.date()])}).strict(),
  z.object({action:z.literal('logout')}).strict()
])

function token(req:NextRequest) {
  const id = req.cookies.get(cookieName)?.value
  return id && /^[0-9a-f]{64}$/.test(id) ? id : null
}

function reply(obj:unknown,status=200,session?:string) {
  const res=NextResponse.json(obj,{status,headers:{
    'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff'
  }})
  if(session!==undefined) res.cookies.set(cookieName,session,{maxAge:session?30*86400:0,path:'/',
    secure:!!process.env.VERCEL || process.env.NODE_ENV==='production',httpOnly:true,sameSite:'lax'})
  return res
}

function limited(req:NextRequest,limit:number,bucket:string) {
  const now=Date.now()
  if(rates.size>4000) for(const [key,val] of rates) if(val.until<now) rates.delete(key)
  const key=hash(bucket+((req.headers.get('x-real-ip')??'local').slice(0,100)))
  const old=rates.get(key)
  if(!old||old.until<now){
    if(rates.size>8000) return true
    rates.set(key,{count:1,until:now+60_000})
    return false
  }
  return ++old.count>limit
}

const tooMany = () => reply({error:'Zbyt wiele prób. Odczekaj minutę i spróbuj ponownie.'},429)
const unavailable = () => reply({error:'Zapis testowy jest chwilowo niedostępny. Spróbuj ponownie później.'},503)
export async function GET(req:NextRequest) {
  if(req.headers.get('x-pm-test')!=='1') return reply({error:'Nieprawidłowe żądanie.'},403)
  if(limited(req,60,'read')) return tooMany()
  const existing = token(req)
  const session = existing ?? randomBytes(32).toString('hex')
  try {
    const client=await identity(session)
    const designs=sql&&client?await sql`select id,data from pm_designs where client=${client.id} order by created desc`:[]
    const {code,...rules}=await getRules()
    const drafts = existing && storageMode!=='readonly' ? await draftsByOwner(client?.id||hash(session)) : []
    return reply({designs,client,accounts:!!sql,rules:{...rules,percent:undefined},coupon:!!code,writable:storageMode!=='readonly',drafts:drafts.map(d=>({
      id:d.id,kind:d.kind,createdAt:d.createdAt,items:d.items,notes:d.notes,
      eventDate:d.eventDate,status:d.status,production:d.production,delivery:d.delivery,
      payment:d.payment,summary:d.summary,proofs:d.proofs,offerGross:d.offerGross
    }))},200,session)
  } catch(e) {return e instanceof StoreError ? reply({error:e.message},e.status) : unavailable()}
}

export async function POST(req:NextRequest) {
  if(req.headers.get('x-pm-test')!=='1'||req.headers.get('content-type')?.split(';')[0]!=='application/json'
      ||req.headers.get('sec-fetch-site')==='cross-site') return reply({error:'Niedozwolone żądanie.'},403)
  const origin=req.headers.get('origin')
  if(origin && !siteOrigin(req)) return reply({error:'Niedozwolone źródło żądania.'},403)
  if(limited(req,15,'write')) return tooMany()
  const len=Number(req.headers.get('content-length'))
  if(!len || len>120000) return reply({error:'Formularz jest zbyt duży. Skróć napisy lub podziel zestaw.'},413)
  const parsed = z.union([input,auth]).safeParse(await req.json().catch(()=>null))
  if(!parsed.success) return reply({error:'Sprawdź dane formularza i treść personalizacji.'},400)
  const body=parsed.data

  if(storageMode==='readonly') return unavailable()
  const session=token(req)
  if(!session) return reply({error:'Odśwież stronę, aby rozpocząć bezpieczną sesję testową.'},401)
  try {
    if(body.action==='logout'){
      if(sql)await sql`delete from pm_sessions where token=${hash(session)}`
      return reply({ok:true},200,'')
    }
    const a=auth.safeParse(body)
    if(a.success)return reply({ok:true},200,await authenticate(a.data,session))
    const user=await identity(session)
    const owner=user?.id||hash(session)
    if(body.action==='design'||body.action==='removeDesign'){
      if(!sql||!user)return reply({error:'Zaloguj się, aby zapisać projekt.'},401)
      if(body.action==='removeDesign')await sql`delete from pm_designs where client=${user.id} and id=${body.id}`
      else{
        const saved=body.line,entry=indexProducts(await getProducts()).get(saved.sku)
        if(!entry||saved.id!==entry.product.id||!validQty(entry.variant,saved.qty)||!saved.personal||saved.personal.logo||saved.personal.names&&saved.personal.names.length!==saved.qty)return reply({error:'Sprawdź wariant i liczbę napisów.'},400)
        const added=await sql`insert into pm_designs(client,data) select ${user.id},${sql.json(JSON.parse(JSON.stringify(saved)))} where (select count(*) from pm_designs where client=${user.id})<30 returning id`
        if(!added.length)return reply({error:'Usuń jeden z 30 projektów.'},400)
      }
      return reply({ok:true})
    }
    if(body.action==='payment')return reply({payment:await testEvent(body.data,owner)})
    const rules=await getRules()
    if(body.action==='coupon')return body.code&&body.code===rules.code?reply({percent:rules.percent}):reply({error:'Nieprawidłowy kod.'},400)
    if(body.action!=='save'&&body.action!=='proof')return unavailable()
    if(body.action==='proof'){
      if(body.decision==='changes'&&!body.message.trim()) return reply({error:'Opisz proponowane poprawki.'},400)
      await decideProof(owner,body.id,body.version,body.decision,body.message)
      return reply({ok:true})
    }
    if(!body.items.length && (body.kind==='order'||!body.notes.trim())) return reply({error:'Uzupełnij zapytanie lub wybierz produkty.'},400)
    const idx=indexProducts(await getProducts())
    const items:DraftItem[]=[]
    for(const l of body.items){
      const match=idx.get(l.sku)
      if(!match||match.product.id!==l.id||!validQty(match.variant,l.qty)||unitPrice(match.variant,l.qty)!==l.price){
        return reply({error:'Katalog lub cena uległy zmianie. Wróć do koszyka i sprawdź pozycje.'},409)
      }
      const {product,variant}=match
      if(l.personal?.names && (l.personal.names.length!==l.qty||l.personal.names.some(n=>!n.trim()))){
        return reply({error:'Liczba indywidualnych napisów nie zgadza się z liczbą sztuk.'},400)
      }
      if(l.personal && !(l.personal.text.trim()||l.personal.names?.length||l.note?.trim()||l.personal.logo||Object.values(l.personal.extras||{}).some(Boolean))) {
        return reply({error:'Uzupełnij personalizację.'},400)
      }
      items.push({id:product.id,name:variant.title||product.name,image:variant.image||product.cover||'',label:variant.label,
        sku:variant.sku,qty:l.qty,price:unitPrice(variant,l.qty),personal:l.personal,note:l.note})
    }
    if(body.kind==='order'&&!body.contact.shipping)return reply({error:'Wybierz dostawę.'},400)
    if(body.code&&body.code!==rules.code)return reply({error:'Kod jest nieaktualny.'},409)
    const amounts=summary(body.items,rules,body.contact.shipping||'',!!body.code)
    if(body.kind==='order'){
      for(const row of items){
        const variant=idx.get(row.sku)!.variant
        const n=variant.availability?.match(/\(([0-9]+) szt/)
        const qty=items.filter(i=>i.sku===row.sku).reduce((a,b)=>a+b.qty,0)
        if(variant.stock==='Brak'||n&&qty>Number(n[1]))return reply({error:row.sku+' · brak wymaganej ilości. Zmień liczbę sztuk lub poproś o wycenę.'},409)
      }
      if(amounts.sum!==body.expected)return reply({error:'Koszt uległ zmianie. Odśwież podsumowanie.'},409)
    }
    if(body.files.length&&(!sql||(await sql`select id from pm_files where owner=${owner} and id in ${sql(body.files)}`).length!==body.files.length))return reply({error:'Sprawdź załączniki.'},400)
    const draft:Draft={contact:body.contact,files:body.files,summary:amounts,consentAt:new Date().toISOString(),payment:amounts.sum&&body.kind==='order'?'pending':undefined,kind:body.kind,id:'TEST-'+hash(owner+body.request).slice(0,16).toUpperCase(),owner,createdAt:new Date().toISOString(),
      items,notes:body.notes,eventDate:body.eventDate||undefined}
    const saved=await saveDraft(draft)
    if(saved.createdAt===draft.createdAt)await notify(body.contact.mail,'Potwierdzenie testowe '+saved.id,'Zapisano '+saved.id+'. To test. Nie pobrano płatności i nie zostanie rozpoczęta realizacja.').catch(()=>false)
    return reply({id:saved.id,payment:saved.payment,amount:saved.summary?.sum})
  } catch(e) {return e instanceof StoreError ? reply({error:e.message},e.status) : unavailable()}
}
