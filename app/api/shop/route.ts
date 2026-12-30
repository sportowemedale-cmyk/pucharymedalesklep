// Obsługa wyłącznie wersji testowej. Pliki przechowywane oddzielnie. Brak płatności.
import {NextRequest, NextResponse} from 'next/server'
import {createHash,randomBytes} from 'node:crypto'
import {z} from 'zod'
import {maxQty,maxRows,maxLines,maxText,maxNote,maxName,aligns,methods,fonts,indexProducts,salePrice,inscriptionFee,validQty} from '../../../lib/shopCommon'
import {packSize} from '../../../lib/variantChoices'
import {caseSku,caseColors,diplomaId,caseId} from '../../../lib/diplomas'
import {ownedArtwork} from '../../../lib/artwork'
import {products} from '../../../lib/catalog'
import {draftsByOwner, saveDraft, decideProof, storageMode, StoreError, type Draft, type DraftItem} from '../../../lib/store'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
const cookieName = process.env.VERCEL ? '__Host-pm_guest' : 'pm_guest'
const hash = (s:string) => createHash('sha256').update(s).digest('hex')
const rates = new Map<string, {count:number;until:number}>()
const text = (n:number) => z.string().max(n).refine(t=>!/[\x00-\x08\x0B\x0C\x0E-\x1F]/.test(t))
const line = z.object({
  id:text(200), sku:text(200), qty:z.number().int().min(1).max(maxQty),
  price:z.number().int().positive().nullable(), note:text(maxNote).optional(),
  caseSku:z.string().min(1).max(32).optional(),
  artwork:z.object({id:z.string().uuid(),name:text(100)}).strict().optional(),
  personal:z.object({
    method:z.string().refine(m=>methods.includes(m)),
    text:text(maxText), names:z.array(text(maxName)).max(maxRows).optional(),
    font:z.string().refine(f=>fonts.includes(f)),align:z.enum(aligns),logo:z.boolean().optional()
  }).strict().optional()
}).strict()

const input = z.discriminatedUnion('action',[
  z.object({action:z.literal('proof'),id:text(70),version:z.number().int().positive(),
    decision:z.enum(['accepted','changes']),message:text(maxNote)}).strict(),
  z.object({action:z.literal('save'),request:z.string().uuid(),test:z.literal(true),
    kind:z.enum(['order','quote']),items:z.array(line).max(maxLines),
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
    const drafts = existing && storageMode!=='readonly' ? await draftsByOwner(hash(session)) : []
    return reply({writable:storageMode!=='readonly',drafts:drafts.map(d=>({
      id:d.id,kind:d.kind,createdAt:d.createdAt,items:d.items,notes:d.notes,
      eventDate:d.eventDate,status:d.status,production:d.production,delivery:d.delivery,
      proofs:d.proofs,offerGross:d.offerGross
    }))},200,session)
  } catch(e) {return e instanceof StoreError ? reply({error:e.message},e.status) : unavailable()}
}

export async function POST(req:NextRequest) {
  if(req.headers.get('x-pm-test')!=='1'||req.headers.get('content-type')?.split(';')[0]!=='application/json'
      ||req.headers.get('sec-fetch-site')==='cross-site') return reply({error:'Niedozwolone żądanie.'},403)
  const origin=req.headers.get('origin')
  if(origin && !['https://','http://'].some(prefix=>origin===prefix+req.headers.get('host'))) return reply({error:'Niedozwolone źródło żądania.'},403)
  if(limited(req,15,'write')) return tooMany()
  const len=Number(req.headers.get('content-length'))
  if(!len || len>120000) return reply({error:'Formularz jest zbyt duży. Skróć napisy lub podziel zestaw.'},413)
  const parsed = input.safeParse(await req.json().catch(()=>null))
  if(!parsed.success) return reply({error:'Sprawdź dane formularza i treść personalizacji.'},400)
  const body=parsed.data
  if(body.action==='logout') return reply({ok:true},200,'')
  if(storageMode==='readonly') return unavailable()
  const session=token(req)
  if(!session) return reply({error:'Odśwież stronę, aby rozpocząć bezpieczną sesję testową.'},401)
  const owner=hash(session)
  try {
    if(body.action==='proof'){
      if(body.decision==='changes'&&!body.message.trim()) return reply({error:'Opisz proponowane poprawki.'},400)
      await decideProof(owner,body.id,body.version,body.decision,body.message)
      return reply({ok:true})
    }
    if(!body.items.length && (body.kind==='order'||!body.notes.trim())) return reply({error:'Uzupełnij zapytanie lub wybierz produkty.'},400)
    const idx=indexProducts(await products())
    const items:DraftItem[]=[]
    for(const l of body.items){
      const match=idx.get(l.sku)
      if(!match||match.product.id!==l.id||!validQty(match.variant,l.qty)||salePrice(match.product,match.variant,l.qty,l.personal,l.caseSku)!==l.price){
        return reply({error:'Katalog lub cena uległy zmianie. Wróć do koszyka i sprawdź pozycje.'},409)
      }
      const {product,variant}=match
      if((l.artwork||l.caseSku)&&product.id!==diplomaId)return reply({error:'Sprawdź produkt i dołączone dodatki.'},400)
      if(l.caseSku){
        const matched=idx.get(l.caseSku)
        if(!matched||matched.product.id!==caseId||matched.variant.stock==='Brak'||
           !caseColors.some(c=>caseSku(variant.sku,c.value)===l.caseSku)){
          return reply({error:'Dobierz etui pasujące do rozmiaru dyplomu.'},400)
        }
      }
      const artwork=l.artwork?await ownedArtwork(owner,l.artwork.id):undefined
      if(l.artwork&&!artwork)return reply({error:'Projekt wygasł lub jest niedostępny. Edytuj dyplom i wgraj plik ponownie.'},400)
      if(body.kind==='order'&&variant.stock==='Brak'){
        return reply({error:'Wariant '+variant.sku+' jest chwilowo niedostępny. Zmień go w koszyku lub poproś o wycenę.'},409)
      }
      if(l.personal?.names && (l.personal.names.length!==l.qty||l.personal.names.some(n=>!n.trim()))){
        return reply({error:'Liczba indywidualnych napisów nie zgadza się z liczbą sztuk.'},400)
      }
      if(l.personal && !(l.personal.text.trim()||l.personal.names?.length||l.note?.trim()||l.personal.logo)) {
        return reply({error:'Uzupełnij personalizację.'},400)
      }
      items.push({id:product.id,name:variant.title||product.name,image:variant.image||product.cover||'',label:variant.label,
        sku:variant.sku,qty:l.qty,price:salePrice(product,variant,l.qty,l.personal,l.caseSku),caseSku:l.caseSku,artwork:artwork??undefined,
        inscriptionFee:inscriptionFee(product,variant,l.personal)||undefined,packSize:variant.pack?packSize(variant):undefined,
        personal:l.personal,note:l.note})
    }
    const draft:Draft={kind:body.kind,id:'TEST-'+hash(owner+body.request).slice(0,16).toUpperCase(),owner,createdAt:new Date().toISOString(),
      items,notes:body.notes,eventDate:body.eventDate||undefined}
    const saved=await saveDraft(draft)
    return reply({id:saved.id})
  } catch(e) {return e instanceof StoreError ? reply({error:e.message},e.status) : unavailable()}
}
