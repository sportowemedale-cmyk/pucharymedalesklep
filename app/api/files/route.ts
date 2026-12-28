import {siteOrigin} from '../../../lib/siteOrigin'
import {NextRequest} from 'next/server'
import {identity,digest} from '../../../lib/identity'
import {sql} from '../../../lib/store'
import sharp from 'sharp'
export async function POST(req:NextRequest){
 const token=req.cookies.get(process.env.VERCEL?'__Host-pm_guest':'pm_guest')?.value
 const n=Number(req.headers.get('content-length'))
 const err=(status:number)=>Response.json({error:'Sprawdź format i wielkość załącznika lub odśwież sesję.'},{status})
 if(!sql||!token||!/^[a-f0-9]{64}$/.test(token)||req.headers.get('x-pm-test')!=='1'||!siteOrigin(req))return err(403)
 if(!n||n>3145728)return err(413)
 const owner=(await identity(token))?.id||digest(token)
 const [count]=await sql`select count(*) as n from pm_files where owner=${owner} and created>now()-interval '1 hour'`
 if(+count.n>=20)return err(429)
 try{
 const raw=Buffer.from(await req.arrayBuffer())
 let mime=req.headers.get('content-type'),content:Buffer
 if(mime==='application/pdf'){
  if(raw.subarray(0,5).toString()!=='%PDF-'||/\/(JavaScript|JS|OpenAction|Launch|EmbeddedFile|AA|XFA|RichMedia)\b/i.test(raw.toString('latin1')))return err(400)
  const {PDFDocument}=await import('pdf-lib')
  const src=await PDFDocument.load(raw,{throwOnInvalidObject:true})
  if(src.getPageCount()>10||!src.getPageCount())return err(400)
  const doc=await PDFDocument.create()
  for(const sheet of await doc.copyPages(src,src.getPageIndices())){
   const {PDFName}=await import('pdf-lib')
   for(const name of ['Annots','AA','PresSteps'])sheet.node.delete(PDFName.of(name))
   doc.addPage(sheet)
  }
  content=Buffer.from(await doc.save())
 }else{
  const image=sharp(raw,{limitInputPixels:16000000})
  const meta=await image.metadata()
  if(!['png','jpeg','svg'].includes(meta.format||'')||mime!==(meta.format==='svg'?'image/svg+xml':'image/'+meta.format))return err(400)
  if(meta.format==='svg'&&/<!DOCTYPE|<!ENTITY|<script|foreignObject|href\s*=|url\(/i.test(raw.toString()))return err(400)
  content=await image.rotate().resize({width:3200,height:3200,fit:'inside',withoutEnlargement:true}).png().toBuffer()
  mime='image/png'
 }
 if(content.length>12000000)return err(413)
 const [file]=await sql`insert into pm_files(owner,mime,content) values(${owner},${mime},${content}) returning id`
 return Response.json({id:file.id})
 }catch{return err(400)}
}
