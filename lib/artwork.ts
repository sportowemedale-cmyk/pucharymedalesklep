import {randomUUID} from 'node:crypto'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import path from 'node:path'
import {get,put} from '@vercel/blob'
import sharp from 'sharp'
import type {Artwork} from '../types'
import {getDraftState,storageMode,StoreError} from './store'

export const maxArtworkBytes=4_000_000
const maxPixels=20_000_000
const ttlDays=30
const testDir=path.join(process.cwd(),'.next','.pm-test','artwork')
const prefix='pracownia/v1/artwork/'
const validId=(id:string)=>/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id)
const png=Buffer.from([137,80,78,71,13,10,26,10])
const jpeg=Buffer.from([255,216,255])
const invalid=()=>new StoreError('Wybierz prawidłowy plik JPG lub PNG do 20 megapikseli.',415)
const tooLarge=()=>new StoreError('Projekt jest za duży. Wybierz mniejszy obraz do 4 MB.',413)
const unavailable=()=>new StoreError('Magazyn projektów jest chwilowo niedostępny.',503)

async function write(key:string,bytes:Buffer){
  if(storageMode==='test'){
    await mkdir(testDir,{recursive:true,mode:0o700})
    await writeFile(path.join(testDir,key),bytes,{mode:0o600,flag:'wx'})
  }else if(process.env.BLOB_READ_WRITE_TOKEN){
    await put(prefix+key,bytes,{access:'private',addRandomSuffix:false,allowOverwrite:false,ttlDays,
      contentType:'application/octet-stream'})
  }else throw unavailable()
}

async function read(key:string):Promise<Buffer|null>{
  if(storageMode==='test'){
    try{return await readFile(path.join(testDir,key))}
    catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')return null;throw error}
  }
  if(!process.env.BLOB_READ_WRITE_TOKEN)throw unavailable()
  const blob=await get(prefix+key,{access:'private',useCache:false})
  if(!blob)return null
  if(blob.statusCode!==200)throw unavailable()
  return Buffer.from(await new Response(blob.stream).arrayBuffer())
}

// Completely re-encode the single raster image. Strip EXIF (including GPS),
// trailing data and non-image content. Never forward a user-supplied MIME type.
async function normalize(file:File){
  if(file.size>maxArtworkBytes)throw tooLarge()
  const raw=Buffer.from(await file.arrayBuffer())
  const isPng=raw.subarray(0,png.length).equals(png)&&file.type==='image/png'&&/\.png$/i.test(file.name)
  const isJpeg=raw.subarray(0,jpeg.length).equals(jpeg)&&file.type==='image/jpeg'&&/\.jpe?g$/i.test(file.name)
  if(!isPng&&!isJpeg)throw invalid()
  const image=sharp(raw,{limitInputPixels:maxPixels,failOn:'warning'}).autoOrient().timeout({seconds:10})
  const meta=await image.metadata()
  if(meta.format!==(isPng?'png':'jpeg')||(meta.pages??1)!==1||meta.width*meta.height>maxPixels)throw invalid()
  const data=await (isPng?image.png({compressionLevel:7}):image.jpeg({quality:95,chromaSubsampling:'4:4:4'})).toBuffer()
  if(data.length>maxArtworkBytes)throw tooLarge()
  // Avoid splitting a non-BMP letter at the length limit: the attachment
  // filename must remain encodable as UTF-8.
  const base=file.name.normalize('NFC').replace(/\.[^.]*$/,'').replace(/[^\p{L}\p{N} ()_-]/gu,'_')
    .trim().slice(0,95).replace(/[\uD800-\uDBFF]$/,'')
  return {data,name:(base||'projekt')+(isPng?'.png':'.jpg')}
}

export async function saveArtwork(owner:string,file:File):Promise<Artwork>{
  if(!/^[a-f0-9]{64}$/.test(owner))throw unavailable()
  const {data,name}=await normalize(file).catch(error=>{throw error instanceof StoreError?error:invalid()})
  const id=randomUUID()
  // Keep the small ownership check separate so checkout never loads the artwork.
  await write(id+'.img',data)
  await write(id+'.json',Buffer.from(JSON.stringify({owner,name,expires:Date.now()+ttlDays*86_400_000})))
  return {id,name}
}

export async function ownedArtwork(owner:string,id:string):Promise<Artwork|null>{
  if(!validId(id)||!/^[a-f0-9]{64}$/.test(owner))return null
  const info=await read(id+'.json')
  if(!info)return null
  const {owner:creator,name,expires}=JSON.parse(info.toString())
  if(creator!==owner||typeof name!=='string'||!(expires>Date.now()))return null
  return {id,name}
}

export async function orderArtwork(id:string){
  if(!validId(id))return null
  const {drafts}=await getDraftState()
  const draft=drafts.find(d=>d.items.some(item=>item.artwork?.id===id))
  if(!draft)return null
  const ref=await ownedArtwork(draft.owner,id)
  if(!ref)return null
  const data=await read(id+'.img')
  if(!data)return null
  return {...ref,data,format:ref.name.endsWith('.png')?'png':'jpeg'}
}
