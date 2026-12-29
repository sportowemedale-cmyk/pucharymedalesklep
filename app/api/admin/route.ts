import {configured} from '../../../lib/partner-ftp'
import {syncPartner} from '../../../lib/partner-run'
import {NextRequest, NextResponse} from 'next/server'
import {createHmac,randomUUID,timingSafeEqual} from 'node:crypto'
import {z} from 'zod'
import {getAdminState, allProducts, getDraftState, updateCatalog, editDraft, recordPrice, StoreError, storageMode, getContactPage, deleteContact} from '../../../lib/store'
import {stage, csv, productInput, fetchFeed, type ImportReport} from '../../../tools/sync'
import {areas,roles,production,delivery,statuses,type Role,type Panel} from '../../../tools/sync-ui'

export const maxDuration=150
export const preferredRegion='fra1'
export const dynamic='force-dynamic'
export const runtime='nodejs'
const prod=process.env.NODE_ENV==='production'
const cookieName=(prod?'__Host-':'')+'pm-panel'
const timeout=60*60*4
const headers={'Cache-Control':'private, no-store, max-age=0','X-Robots-Tag':'noindex, nofollow'}
const json=(payload:unknown,status=200)=>NextResponse.json(payload,{status,headers})
const fail=(msg:string,status=400):never=>{throw new StoreError(msg,status)}
const keys={
  owner:process.env.ADMIN_TOKEN,admin:process.env.ADMIN_MANAGER_TOKEN,orders:process.env.ADMIN_ORDERS_TOKEN,
  production:process.env.ADMIN_PRODUCTION_TOKEN,editor:process.env.ADMIN_EDITOR_TOKEN
}
const enabled=(v:string|undefined):v is string=>!!v&&v.length>=32
const same=(a:string,b:string)=>{
  const left=Buffer.from(a),right=Buffer.from(b)
  return left.length===right.length&&timingSafeEqual(left,right)
}
function sign(key:string,message:string){
  return createHmac('sha256',key).update('pm.admin.v1.'+message).digest('base64url')
}
const limits=new Map<string,number[]>()
function login(req:NextRequest,value:unknown){
  if(!Object.values(keys).some(enabled))return json({error:'Dostęp do panelu nie został skonfigurowany.'},503)
  const addr=process.env.VERCEL?req.headers.get('x-vercel-forwarded-for')?.split(',')[0]||'client':'local'
  const now=Date.now()
  if(limits.size>2500)for(const [ip,list] of limits)if(list[list.length-1]<now-300000)limits.delete(ip)
  const recent=(limits.get(addr)||[]).filter(ts=>ts>now-300000)
  if(recent.length>=6||limits.size>5000)return json({error:'Limit prób logowania. Spróbuj za pięć minut.'},429)
  const role=roles.find(role=>{
    const key=keys[role]
    return enabled(key)&&typeof value==='string'&&value.length<=512&&same(key,value)
  })
  if(!role){limits.set(addr,[...recent,now]);return json({error:'Nieprawidłowy klucz dostępu.'},401)}
  limits.delete(addr)
  const msg=[role,now+timeout*1000,randomUUID()].join('.')
  const res=json({ok:true})
  res.cookies.set(cookieName,msg+'.'+sign(keys[role]!,msg),{httpOnly:true,secure:prod,sameSite:'strict',path:'/',maxAge:timeout})
  return res
}
function session(req:NextRequest):Role{
  const [role,exp,nonce,sig]=req.cookies.get(cookieName)?.value?.split('.')||[]
  const verified=roles.find(v=>v===role)
  const key=verified&&keys[verified]
  if(!verified||!enabled(key)||!sig||!(Number(exp)>Date.now())||!same(sign(key,[role,exp,nonce].join('.')),sig))
    return fail('Zaloguj się do panelu.',401)
  return verified
}
const authorize=(role:Role,capability:string)=>{
  if(!areas[role].includes(capability))fail('Brak uprawnień.',403)
}
function problem(error:unknown){
  if(error instanceof StoreError)return json({error:error.message},error.status)
  if(error instanceof z.ZodError)return json({error:'Sprawdź dane w polu '+(error.issues[0]?.path.join('.')||'formularza')+'.'},400)
  return json({error:'Nie udało się odczytać lub zapisać danych. Sprawdź połączenie z magazynem.'},503)
}
const revision=z.number().int().nonnegative()
function commitImport(report:ImportReport,origin:string,prices:boolean,confirmed:boolean){
  if(report.errors.length)fail('Plik zawiera błędy. Nie zapisano żadnych zmian.')
  if(report.hasPrices&&!prices)fail('Potwierdź, że ceny są detaliczne i brutto w PLN.')
  if(report.suspicious&&!confirmed)fail('Zweryfikuj nietypowe zmiany cen.')
  return {result:report,message:origin+' · dodano '+report.added+', zmieniono '+report.updated+', bez zmian '+report.unchanged+', zablokowano '+report.locked}
}
async function schedule(req:NextRequest){
  const key=process.env.CRON_SECRET
  if(!enabled(key)||!same(req.headers.get('authorization')||'','Bearer '+key))return json({error:'Brak dostępu.'},401)
  if(configured())return json(await syncPartner())
  const before=await getAdminState()
  try{
    const source=await fetchFeed()
    const result=await updateCatalog(before.revision,state=>commitImport(stage(state,source,'Harmonogram'),'Harmonogram',true,false))
    return json({added:result.added,updated:result.updated})
  }catch(error){
    const reason=error instanceof StoreError?error.message:'Błąd źródła lub połączenia.'
    await updateCatalog(before.revision,()=>({result:null,message:'Harmonogram wstrzymany · '+reason})).catch(()=>{})
    throw error
  }
}
export async function GET(req:NextRequest){
  try{
    const params=req.nextUrl.searchParams
    if(params.get('sync')==='1')return await schedule(req)
    const role=session(req)
    if(params.has('contacts')){
      if(role!=='owner')return fail('Brak uprawnień.',403)
      return json(await getContactPage(Number(params.get('page'))))
    }
    const can=(s:string)=>areas[role].includes(s)
    const state=await getAdminState()
    const products=allProducts(state)
    if(params.has('export')){
      authorize(role,'catalog')
      const stream=new ReadableStream({
        start(controller){
          const encoder=new TextEncoder()
          for(let offset=0;offset<products.length;offset+=250){
            const data=csv(products.slice(offset,offset+250))
            controller.enqueue(encoder.encode(offset?'\r\n'+data.slice(data.indexOf('\n')+1):data))
          }
          controller.close()
        }
      })
      return new Response(stream,{headers:{...headers,'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="puchary-medale.csv"'}})
    }
    const query=(params.get('q')||'').trim().toLowerCase().slice(0,200)
    const page=Math.max(0,Math.floor(Number(params.get('page'))||0))
    const offset=Math.max(0,Math.floor(Number(params.get('draftPage'))||0))
    const filtered=can('catalog')?products.filter(p=>(
      !query||[p.id,p.name,p.category,p.subcategory,...p.variants.map(v=>v.sku)].some(s=>s.toLowerCase().includes(query))
    )&&(!params.has('archived')||state.flags[p.id]?.archived)&&(!params.has('unknown')||p.variants.some(v=>!v.price))):[]
    const orders=can('orders')?await getDraftState():{revision:0,drafts:[]}
    const search=(params.get('draftQuery')||'').trim().toLowerCase().slice(0,200)
    const drafts=orders.drafts.filter(d=>(!search||[d.id,d.status,d.production,d.employee,...d.items.flatMap(v=>[v.sku,v.personal?.method])].some(s=>s?.toLowerCase().includes(search)))&&
      (role!=='production'&&!params.has('personal')||d.items.some(v=>v.personal)))
    if(params.has('due'))drafts.sort((a,b)=>(a.due||a.eventDate||'9999').localeCompare(b.due||b.eventDate||'9999'))
    const variants=products.flatMap(p=>p.variants)
    const payload:Panel={
      role,mode:storageMode,revision:state.revision,draftRevision:orders.revision,feed:!!process.env.TRYUMF_RETAIL_CSV_URL,partner:configured(),partnerReport:can('catalog')?state.partner?.report:undefined,
      count:products.length,variants:variants.length,unknown:variants.filter(v=>v.price==null).length,photosMissing:variants.filter(v=>!v.image).length,
      categories:new Set(products.map(p=>p.category)).size,archived:products.filter(p=>state.flags[p.id]?.archived).length,
      cms:can('cms')?state.cms:{},history:can('catalog')?state.history.filter(r=>!query||r.sku.toLowerCase().includes(query)).slice(0,150):[],
      audit:can('catalog')?state.audit.slice(0,75):[],products:filtered.slice(page*12,page*12+12).map(product=>({product,flags:state.flags[product.id]})),total:filtered.length,
      draftCount:drafts.length,pending:drafts.filter(d=>d.status==='Nowe').length,
      drafts:drafts.slice(offset*10,offset*10+10).map(({owner:_,...d})=>d)
    }
    return json(payload)
  }catch(error){return problem(error)}
}
const cmsSchema=z.object({
  notice:z.string().trim().max(120),heroTitle:z.string().trim().max(95),heroDescription:z.string().trim().max(220),
  contact:z.string().trim().max(1800),faq:z.string().trim().max(8000).refine(s=>!s||s.split('\n').every(v=>v.split('|').length===2&&v.split('|').every(w=>w.trim())))
}).strict()
const orderSchema=z.object({
  id:z.string().min(1),status:z.enum(statuses),delivery:z.enum(delivery),employee:z.string().trim().max(80),
  due:z.union([z.literal(''),z.iso.date()]),internal:z.string().max(3000),production:z.enum([...production,'Oczekuje na akceptację','Zaakceptowane','Do poprawy']),
  proof:z.string().trim().max(2500),offerGross:z.number().int().positive().max(999999999).nullable()
})
export async function POST(req:NextRequest){
  try{
    const origin=req.headers.get('origin')
    if(!origin||new URL(origin).host!==req.headers.get('host')||req.headers.get('x-pm-panel')!=='1'||!req.headers.get('content-type')?.startsWith('application/json'))
      return fail('Nieprawidłowe źródło żądania.',403)
    if(Number(req.headers.get('content-length'))>4_100_000)return fail('Zbyt duży plik.',413)
    const body=await req.json().catch(()=>({}))
    if(body.action==='login')return login(req,body.key)
    if(body.action==='logout'){
      const res=json({ok:true})
      res.cookies.set(cookieName,'',{maxAge:0,httpOnly:true,secure:prod,sameSite:'strict',path:'/'})
      return res
    }
    const role=session(req)
    if(body.action==='deleteContact'){
      if(role!=='owner')return fail('Brak uprawnień.',403)
      await deleteContact(z.uuid().parse(body.id),revision.parse(body.revision))
      return json({ok:true})
    }
    const rev=revision.parse(body.revision)
    if(body.action==='partner'){
      if(role!=='owner')return fail('Brak uprawnień.',403)
      return json(await syncPartner(rev))
    }
    if(body.action==='draft'){
      authorize(role,'orders')
      const input=orderSchema.parse(body.input)
      await editDraft(input.id,rev,d=>{
        if(!d.items.some(v=>v.personal)&&role==='production')fail('Brak uprawnień.',403)
        if(role!=='production'){
          d.status=input.status;d.delivery=input.delivery;d.offerGross=input.offerGross
        }
        if(input.production!==d.production&&!production.includes(input.production))fail('Ten status zależy od decyzji klienta.')
        if(d.proofs?.length&&['W personalizacji','Gotowe'].includes(input.production)&&d.proofs.at(-1)?.decision!=='accepted')
          fail('Projekt wymaga akceptacji.')
        d.production=input.production;d.employee=input.employee;d.due=input.due;d.internal=input.internal
        if(input.proof){
          const proofs=d.proofs??=[]
          if(proofs.length>=30)fail('Osiągnięto limit wersji.')
          proofs.push({at:new Date().toISOString(),description:input.proof,version:proofs.length+1})
          d.production='Oczekuje na akceptację'
        }
        return [role,d.status,d.production,d.delivery,input.proof?'Nowy projekt':''].filter(Boolean).join(' · ')
      })
      return json({ok:true})
    }
    if(body.action==='cms'){
      authorize(role,'cms')
      const cms=cmsSchema.parse(body.input)
      await updateCatalog(rev,state=>{state.cms=cms;return {result:null,message:role+' · Zaktualizowano treści'}})
      return json({ok:true})
    }
    authorize(role,'catalog')
    if(body.action==='preview'||body.action==='import'){
      const source=z.string().parse(body.csv)
      if(body.action==='preview')return json(stage(await getAdminState(),source,'Podgląd'))
      return json(await updateCatalog(rev,state=>commitImport(stage(state,source,'CSV'),role+' · CSV',body.prices===true,body.confirmed===true)))
    }
    if(body.action==='product'){
      const {id,name,category,subcategory,description,sport,featured,locked,archived,sku,price,label,image,availability}=productInput.parse(body.input)
      await updateCatalog(rev,state=>{
        const products=allProducts(state)
        const found=products.find(p=>p.id===id)
        const p=found?structuredClone(found):{id,name,category,subcategory,variants:[]}
        const old=p.variants.find(v=>v.sku===sku)
        if(!old&&products.some(p=>p.variants.some(v=>v.sku.toUpperCase()===sku.toUpperCase())))fail('SKU jest już przypisany.')
        if(!old&&!image)fail('Dodaj zdjęcie nowego wariantu.')
        if(old?.price!==price&&price!=null&&body.prices!==true)fail('Potwierdź detaliczną cenę brutto.')
        const v={...old,sku,price,label,image,availability,specs:old?.specs??{}}
        recordPrice(state,old,v,role)
        if(old)p.variants[p.variants.indexOf(old)]=v
        else p.variants.push(v)
        state.changes[id]={...p,name,category,subcategory,description,sport,featured,updated:new Date().toISOString()}
        state.flags[id]={locked,archived}
        return {result:null,message:role+' · '+sku+' · '+(archived?'Archiwum':'Zapisano produkt')}
      })
      return json({ok:true})
    }
    return fail('Nieznana operacja.')
  }catch(error){return problem(error)}
}
