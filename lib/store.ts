import {get, put, BlobPreconditionFailedError} from '@vercel/blob'
import postgres from 'postgres'
import {mkdir, open, readFile, rename, writeFile} from 'node:fs/promises'
import path from 'node:path'
import {priced,type Rules,type Summary} from './pricing'
import {cache} from 'react'
import base from '../catalog.json'
import type {Product, Variant} from '../types'

export type DraftItem={
  id:string;name:string;image:string;sku:string;qty:number;price:number|null;label:string;note?:string
  personal?:{extras?:Record<string,string>;method:string;text:string;names?:string[];font:string;align:string;logo?:boolean}
}
export type Proof={version:number;description:string;at:string;decision?:'accepted'|'changes';message?:string;decidedAt?:string}
export type Draft={
  id:string;owner:string;kind:'order'|'quote';createdAt:string;items:DraftItem[];notes?:string
  contact?:Record<string,string>;summary?:Summary;payment?:string;events?:string[];files?:string[];consentAt?:string
  eventDate?:string;offerGross?:number|null;status?:string;production?:string;delivery?:string;proofs?:Proof[]
}
export type InternalDraft=Draft & {
  employee?:string;internal?:string;due?:string;history?:string[]
}
export type CMS={pages?:Record<string,string>;hours?:string;gallery?:string[];heroImage?:string}&Partial<Record<'heroTitle'|'heroDescription'|'notice'|'contact'|'faq',string>>
export type PriceChange={sku:string;before:number|null;after:number|null;at:string;origin:string}
export type CatalogState={
  revision:number
  changes: Record<string, Product>
  flags: Record<string,{locked:boolean;archived:boolean}>
  history: PriceChange[]
  audit: {at:string;message:string}[]
  rules?:Rules
  cms: CMS
}
export type Orders={revision:number; drafts:InternalDraft[]}
type Data=CatalogState|Orders
type Scope='catalog'|'drafts'
type Snapshot<T>={data:T;etag?:string}
export class StoreError extends Error{
  constructor(message:string, public status=400){super(message)}
}
const conflict=()=>new StoreError('Dane zostały zmienione. Odśwież widok i spróbuj ponownie.',409)
export const storageMode=process.env.DATABASE_URL?'postgres':process.env.BLOB_READ_WRITE_TOKEN?'blob':
  process.env.PM_FILE_TESTS==='1'&&!process.env.VERCEL?'test':'readonly'
export const sql=storageMode==='postgres'?postgres(process.env.DATABASE_URL!,{max:2,idle_timeout:15,connect_timeout:6,prepare:false}):null
const testDir=path.join(process.cwd(),'.next','.pm-test')
// A preview must never edit the existing site's orders or catalogue.
const filename=(scope:Scope)=>process.env.VERCEL_ENV==='preview'
  ? 'pracownia/premium-preview-v1/'+scope+'.json'
  : (scope==='catalog'?'pracownia/tryumf1/':'pracownia/v1/')+scope+'.json'
const file=(scope:Scope)=>path.join(testDir,scope+'.json')
const defaults=(scope:Scope):Data=>scope==='catalog'
  ? {revision:0,changes:{},flags:{},history:[],audit:[],cms:{}}
  : {revision:0,drafts:[]}

let snapshot:{version:string;products:Product[]}|undefined
async function attach(state:CatalogState){
 if(!sql)return
 const [row]=await sql`select max(id)::text as version from pm_sync`
 if(!row.version)throw new Error('Najpierw wykonaj import.')
 if(snapshot?.version!==row.version){
   const data=await sql`select m.data,jsonb_agg(s.data order by s.position) as variants from pm_models m join pm_skus s on s.model=m.id where m.active group by m.id order by m.position`
   snapshot={version:row.version,products:data.map(d=>({...d.data,variants:d.variants}))}
 }
 Object.defineProperty(state,'source',{value:snapshot!.products,enumerable:false})
}
async function read<T extends Data>(scope:Scope):Promise<Snapshot<T>>{
  let data:T|undefined, etag:string|undefined
  if(sql){
    const rows=await sql`select body from pm_store where scope=${scope}`
    data=rows[0]?.body??defaults(scope)
    if(scope==='catalog')await attach(data as CatalogState)
    else (data as Orders).drafts=(await sql`select data from pm_test_orders order by created desc`).map(r=>r.data)
  }else if(storageMode==='blob'){
    const result=await get(filename(scope),{access:'private',useCache:false})
    if(result){
      if(result.statusCode!==200)throw new Error('Błąd odczytu')
      etag=result.blob.etag
      data=await new Response(result.stream).json()
      if(!etag||!data)throw new Error('Brak wersji zapisu')
    }
  }else if(storageMode==='test'){
    try{data=JSON.parse(await readFile(file(scope),'utf8'))}
    catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e}
  }
  if(data && !Number.isSafeInteger(data.revision))throw new Error('Nieprawidłowa wersja')
  return {data:data??defaults(scope) as T,etag}
}

async function write<T extends Data>(scope:Scope,{data,etag}:Snapshot<T>){
  const revision=data.revision++
  const encoded=JSON.stringify(data)
  if((!sql||scope==='catalog')&&Buffer.byteLength(encoded)>16_000_000) throw new StoreError('Osiągnięto limit danych wersji testowej.',413)
  if(sql){
    await sql.begin(async tx=>{
      const body=scope==='drafts'?{revision:data.revision}:JSON.parse(encoded)
      const rows=revision===0
        ? await tx`insert into pm_store(scope,revision,body) values (${scope},1,${tx.json(body)}) on conflict do nothing returning revision`
        : await tx`update pm_store set revision=revision+1, body=${tx.json(body)}, updated_at=now() where scope=${scope} and revision=${revision} returning revision`
      if(!rows.length)throw conflict()
      if(scope==='drafts')for(const draft of (data as Orders).drafts){
        await tx`insert into pm_test_orders(id,owner,data) values(${draft.id},${draft.owner},${tx.json(JSON.parse(JSON.stringify(draft)))})
          on conflict(id) do update set data=excluded.data where pm_test_orders.data is distinct from excluded.data`
      }
    })
  } else if(storageMode==='blob'){
    try{
      await put(filename(scope),encoded,{access:'private',addRandomSuffix:false,contentType:'application/json',
        allowOverwrite:!!etag, ifMatch:etag})
    }catch(e){
      if(e instanceof BlobPreconditionFailedError || (e instanceof Error && /already exists/i.test(e.message)))throw conflict()
      throw e
    }
  } else if(storageMode==='test'){
    await mkdir(testDir,{recursive:true})
    const dest=file(scope)
    const lock=await open(dest+'.lock','wx').catch(()=>{throw conflict()})
    try{
      if((await read(scope)).data.revision!==revision)throw conflict()
      await writeFile(dest+'.new',encoded,{mode:0o600})
      await rename(dest+'.new',dest)
    }finally{
      await lock.close()
      const fs=await import('node:fs/promises')
      await fs.unlink(dest+'.lock')
    }
  } else throw new StoreError('Trwały zapis jest wyłączony.',503)
}

export function allProducts(state:CatalogState){
  const map=new Map(((state as CatalogState&{source?:Product[]}).source??base as unknown as Product[]).map(p=>[p.id,p]))
  for(const p of Object.values(state.changes))map.set(p.id,p)
  return [...map.values()]
}
export const getAdminState=async()=>(await read<CatalogState>('catalog')).data
// The public trial can still show the bundled catalogue if an external store is down.
// Never quote stale prices from the unmodified snapshot on this path.
const publicCatalog=cache(async()=>{
  try{return await getAdminState()}
  catch{console.warn('Magazyn zmian katalogu jest niedostępny. Wyświetlam katalog bez cen.');return null}
})
export async function getProducts():Promise<Product[]>{
  const state=await publicCatalog()
  if(!state)return (base as unknown as Product[]).map(p=>({...p,variants:p.variants.map(v=>({...v,price:null,tiers:undefined,net:undefined,pieceGross:undefined,stock:undefined,availability:undefined}))}))
  return allProducts(state).filter(p=>!state.flags[p.id]?.archived).map(p=>priced(p,state.rules||{},!!state.flags[p.id]?.locked))
}
export async function personalRate(){return (await publicCatalog())?.rules?.personal}
export async function getRules():Promise<Rules>{const state=await publicCatalog();if(!state)throw new StoreError("Katalog jest niedostępny.",503);return state.rules||{}}
export async function getCMS():Promise<CMS>{return (await publicCatalog())?.cms??{}}
export function recordPrice(state:CatalogState,old:Variant|undefined,v:Variant,origin:string){
  if((old?.price??null)!==v.price){
    state.history.unshift({at:new Date().toISOString(),sku:v.sku,before:old?.price??null,after:v.price,origin})
    delete v.net
    delete v.pieceGross
  }
}
export async function updateCatalog<T>(revision:number,fn:(s:CatalogState)=>{message:string;result:T}){
  const snapshot=await read<CatalogState>('catalog')
  if(snapshot.data.revision!==revision)throw conflict()
  const {message,result}=fn(snapshot.data)
  snapshot.data.audit.unshift({message,at:new Date().toISOString()})
  snapshot.data.audit=snapshot.data.audit.slice(0,1000)
  await write('catalog',snapshot)
  return result
}
export const getDraftState=async()=>(await read<Orders>('drafts')).data
function toPublic(d:InternalDraft):Draft{
  const {id,owner,kind,createdAt,items,notes,eventDate,status,production,delivery,proofs,offerGross}=d
  return {id,owner,kind,createdAt,items,notes,eventDate,status,production,delivery,proofs,offerGross,contact:d.contact,summary:d.summary,payment:d.payment,files:d.files,consentAt:d.consentAt}
}
export async function draftsByOwner(owner:string):Promise<Draft[]>{
  if(!owner)return []
  if(sql)return (await sql`select data from pm_test_orders where owner=${owner} order by created desc`).map(r=>toPublic(r.data))
  return (await getDraftState()).drafts.filter(d=>d.owner===owner).map(toPublic)
}
export async function mutateDrafts<T>(fn:(state:Orders)=>T,attempts=3):Promise<T>{
  const snapshot=await read<Orders>('drafts')
  const result=fn(snapshot.data)
  try{await write('drafts',snapshot)}catch(e){
    if(e instanceof StoreError&&e.status===409&&attempts>1)return mutateDrafts(fn,attempts-1)
    throw e
  }
  return result
}
export async function saveDraft(draft:Draft):Promise<Draft>{
  if(!draft.id||!draft.owner||JSON.stringify(draft).length>60000)throw new StoreError('Nieprawidłowy szkic.')
  return mutateDrafts(s=>{
    const existing=s.drafts.find(d=>d.id===draft.id)
    if(existing){
      if(existing.owner!==draft.owner)throw conflict()
      return toPublic(existing)
    }
    if(s.drafts.length>=500||s.drafts.filter(d=>d.owner===draft.owner).length>=30)
      throw new StoreError('Osiągnięto limit szkiców testowych.',429)
    const clean:InternalDraft={...toPublic(draft),status:'Nowe',production:'Nie rozpoczęto',delivery:'Do ustalenia',proofs:[],history:[]}
    s.drafts.unshift(clean)
    return toPublic(clean)
  })
}
export async function editDraft(id:string,revision:number,fn:(d:InternalDraft)=>string){
  await mutateDrafts(s=>{
    if(s.revision!==revision)throw conflict()
    const d=s.drafts.find(d=>d.id===id)
    if(!d)throw new StoreError('Nie znaleziono szkicu.',404)
    const log=fn(d)
    ;(d.history??=[]).unshift(new Date().toISOString()+' · '+log)
  },1)
}
export async function decideProof(owner:string,id:string,version:number,decision:'accepted'|'changes',message:string){
  if(!owner||!['accepted','changes'].includes(decision)||typeof message!=='string'||message.length>2000)
    throw new StoreError('Sprawdź dane decyzji.')
  await mutateDrafts(s=>{
    const d=s.drafts.find(d=>d.id===id&&d.owner===owner)
    const p=d?.proofs?.at(-1)
    if(!d||!p||p.version!==version||p.decision)throw conflict()
    p.decision=decision;p.message=message;p.decidedAt=new Date().toISOString()
    d.production=decision==='accepted'?'Zaakceptowane':'Do poprawy'
    ;(d.history??=[]).unshift(p.decidedAt+' · Projekt '+version+' · '+d.production)
  })
}
