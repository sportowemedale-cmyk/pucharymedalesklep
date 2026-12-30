import {NextRequest,NextResponse} from 'next/server'
import {createHash,randomBytes} from 'node:crypto'
import {authorize,session} from '../../../lib/panelSession'
import {StoreError} from '../../../lib/store'
import {maxArtworkBytes,orderArtwork,saveArtwork} from '../../../lib/artwork'

export const runtime='nodejs'
export const dynamic='force-dynamic'
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow'}
const fail=(error:string,status:number)=>NextResponse.json({error},{headers,status})
const unavailable=(error:unknown)=>error instanceof StoreError?fail(error.message,error.status):
  fail('Nie udało się odczytać lub zapisać projektu. Spróbuj ponownie później.',503)
const hash=(s:string)=>createHash('sha256').update(s).digest('hex')
const guestCookie=process.env.VERCEL?'__Host-pm_guest':'pm_guest'
const limits=new Map<string,number>()
let resetAt=0
function limited(req:NextRequest){
  if(Date.now()>=resetAt){limits.clear();resetAt=Date.now()+60_000}
  const ip=process.env.VERCEL?req.headers.get('x-vercel-forwarded-for')?.split(',')[0]:'local'
  const addr=hash(ip||'unknown')
  if(!limits.has(addr)&&limits.size>=4000)return true
  const count=(limits.get(addr)||0)+1
  limits.set(addr,count)
  return count>12
}

// Apply the limit to the actual request body, even if Content-Length is absent.
async function readUpload(req:NextRequest,type:string){
  const limit=maxArtworkBytes+16_384
  const tooLarge=new StoreError('Prześlij jeden plik do 4 MB.',413)
  if(Number(req.headers.get('content-length'))>limit)throw tooLarge
  const reader=req.body?.getReader()
  if(!reader)return null
  const chunks:Uint8Array[]=[]
  let size=0
  for(;;){
    const {value,done}=await reader.read()
    if(done)break
    size+=value.byteLength
    if(size>limit){await reader.cancel();throw tooLarge}
    chunks.push(value)
  }
  const form=await new Response(Buffer.concat(chunks),{headers:{'Content-Type':type}}).formData()
  const file=form.get('file')
  return [...form.keys()].length===1&&file&&typeof file!=='string'?file:null
}

export async function POST(req:NextRequest){
  const origin=req.headers.get('origin')
  const host=req.headers.get('host')
  if(req.headers.get('x-pm-test')!=='1'||req.headers.get('sec-fetch-site')==='cross-site'||
    (origin&&origin!=='https://'+host&&origin!=='http://'+host))return fail('Niedozwolone źródło żądania.',403)
  const type=req.headers.get('content-type')||''
  if(type.split(';')[0].trim().toLowerCase()!=='multipart/form-data')return fail('Nieprawidłowy format przesyłki.',415)
  if(limited(req))return fail('Zbyt wiele prób. Odczekaj minutę i spróbuj ponownie.',429)
  let file:File|null
  try{file=await readUpload(req,type)}
  catch(e){return e instanceof StoreError?unavailable(e):fail('Nie udało się odczytać pliku.',400)}
  if(!file)return fail('Wybierz jeden projekt w formacie JPG lub PNG.',400)
  const old=req.cookies.get(guestCookie)?.value
  const guest=old&&/^[a-f0-9]{64}$/.test(old)?old:randomBytes(32).toString('hex')
  try{
    const ref=await saveArtwork(hash(guest),file)
    const result=NextResponse.json(ref,{headers})
    result.cookies.set(guestCookie,guest,{httpOnly:true,maxAge:30*86400,path:'/',sameSite:'lax',
      secure:!!process.env.VERCEL||process.env.NODE_ENV==='production'})
    return result
  }catch(e){return unavailable(e)}
}

export async function GET(req:NextRequest){
  try{
    authorize(session(req),'orders')
    const artwork=await orderArtwork(req.nextUrl.searchParams.get('id')||'')
    if(!artwork)return fail('Nie znaleziono projektu lub minął termin jego przechowywania.',404)
    return new Response(new Uint8Array(artwork.data),{headers:{
      ...headers,'Content-Type':'image/'+artwork.format,
      'Content-Disposition':"attachment; filename=\"projekt."+artwork.format+"\"; filename*=UTF-8''"+
        encodeURIComponent(artwork.name).replaceAll('(','%28').replaceAll(')','%29')
    }})
  }catch(e){return unavailable(e)}
}
