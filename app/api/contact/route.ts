import {NextRequest,NextResponse} from 'next/server'
import {createHash} from 'node:crypto'
import {z} from 'zod'
import {saveContact,storageMode,StoreError} from '../../../lib/store'

export const runtime='nodejs'
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}
const reply=(body:{ok:true}|{error:string},status=200)=>NextResponse.json(body,{status,headers})
const form=z.object({
  name:z.string().trim().max(80).refine(v=>!/\p{Cc}/u.test(v)).optional(),
  email:z.string().trim().max(254).pipe(z.email()),
  message:z.string().trim().min(10).max(2000).refine(v=>!/\p{Cc}/u.test(v.replace(/[\n\r\t]/g,''))),
  website:z.string().optional()
}).strict()

// Krótkotrwały limit prób przed odczytem Blob. Adres IP nie trafia do zgłoszenia.
const attempts=new Map<string,number>()
let resetAt=0
function limited(req:NextRequest){
  if(Date.now()>=resetAt){attempts.clear();resetAt=Date.now()+60_000}
  const addr=process.env.VERCEL?req.headers.get('x-vercel-forwarded-for')?.split(',')[0]:'local'
  const key=createHash('sha256').update(addr||'unknown').digest('hex')
  if(!attempts.has(key)&&attempts.size>=4000)return true
  const count=(attempts.get(key)||0)+1
  attempts.set(key,count)
  return count>15
}

async function readForm(req:NextRequest){
  const maxBytes=16_384
  const tooLarge=new StoreError('Formularz jest za duży.',413)
  if(Number(req.headers.get('content-length'))>maxBytes)throw tooLarge
  const reader=req.body?.getReader()
  if(!reader)return null
  const decoder=new TextDecoder('utf-8',{fatal:true})
  let bytes=0,text=''
  for(;;){
    const {value,done}=await reader.read()
    if(done)break
    bytes+=value.byteLength
    if(bytes>maxBytes){await reader.cancel();throw tooLarge}
    text+=decoder.decode(value,{stream:true})
  }
  return JSON.parse(text+decoder.decode()) as unknown
}

export async function POST(req:NextRequest){
  const origin=req.headers.get('origin')
  const host=req.headers.get('host')
  if(req.headers.get('sec-fetch-site')==='cross-site'||(origin&&origin!=='https://'+host&&origin!=='http://'+host))
    return reply({error:'Niedozwolone źródło żądania.'},403)
  if(req.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')
    return reply({error:'Nieprawidłowy format formularza.'},415)
  if(limited(req))return reply({error:'Zbyt wiele prób. Spróbuj ponownie za minutę.'},429)
  let body:unknown
  try{body=await readForm(req)}catch(error){
    if(error instanceof StoreError)return reply({error:error.message},error.status)
    return reply({error:'Nie udało się odczytać formularza.'},400)
  }
  const parsed=form.safeParse(body)
  if(!parsed.success)return reply({error:'Sprawdź adres e-mail, imię (do 80 znaków) i wiadomość (10–2000 znaków).'},400)
  const {name,email,message,website}=parsed.data
  if(website)return reply({ok:true})
  try{
    if(storageMode!=='readonly'){
      await saveContact({name:name||undefined,email,message})
      return reply({ok:true})
    }
  }catch(error){
    if(error instanceof StoreError&&error.status===429)return reply({error:error.message},429)
  }
  return reply({error:'Nie udało się zapisać wiadomości. Spróbuj ponownie później.'},503)
}
