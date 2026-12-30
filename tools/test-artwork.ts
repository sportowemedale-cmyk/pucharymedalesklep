/** tsx tools/test-artwork.ts • wyłącznie izolowane dane i pliki testowe. */
import assert from 'node:assert/strict'
import {createHash,randomUUID} from 'node:crypto'
import {mkdirSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {NextRequest} from 'next/server'
import sharp from 'sharp'

async function main(){
  if(process.env.VERCEL||process.env.DATABASE_URL||process.env.BLOB_READ_WRITE_TOKEN)throw Error('Uruchom w izolowanym środowisku.')
  process.env.PM_FILE_TESTS='1'
  process.env.ADMIN_TOKEN=randomUUID()
  process.env.ADMIN_EDITOR_TOKEN=randomUUID()
  process.env.ADMIN_PRODUCTION_TOKEN=randomUUID()
  mkdirSync('.next',{recursive:true})
  process.chdir(mkdtempSync('.next/pm-artwork-test-'))
  const route=await import('../app/api/artwork/route')
  const shop=await import('../app/api/shop/route')
  const admin=await import('../app/api/admin/route')
  const {ownedArtwork,maxArtworkBytes}=await import('../lib/artwork')
  const origin='https://localhost'
  const headers={host:'localhost',origin,'x-pm-test':'1'}
  const file=(bytes:Buffer,name='dyplom.png',type='image/png')=>new File([new Uint8Array(bytes)],name,{type})
  async function send(files:File[],expected=200,extra:Record<string,string>={}){
    const body=new FormData()
    for(const entry of files)body.append('file',entry)
    const result=await route.POST(new NextRequest(origin+'/api/artwork',{method:'POST',headers:{...headers,...extra},body}))
    assert.equal(result.status,expected)
    assert.match(result.headers.get('cache-control')||'',/no-store/)
    return result
  }
  async function login(key:string){
    const res=await admin.POST(new NextRequest(origin+'/api/admin',{method:'POST',
      headers:{...headers,'content-type':'application/json','x-pm-panel':'1'},body:JSON.stringify({action:'login',key})}))
    assert.equal(res.status,200)
    return res.headers.get('set-cookie')!.split(';')[0]
  }
  async function download(id:string,cookie:string,expected:number){
    const res=await route.GET(new NextRequest(origin+'/api/artwork?id='+encodeURIComponent(id),{headers:{cookie}}))
    assert.equal(res.status,expected)
    assert.match(res.headers.get('cache-control')||'',/no-store/)
    return res
  }
  const png=await sharp({create:{width:32,height:20,channels:3,background:'gold'}}).withMetadata().png().toBuffer()
  const jpeg=await sharp(png).jpeg().toBuffer()
  await send([file(png)],403,{origin:'https://example.org'})
  await send([file(png)],403,{'x-pm-test':''})
  await send([file(png)],403,{'sec-fetch-site':'cross-site'})
  await send([file(png)],415,{'content-type':'application/json'})
  await send([file(Buffer.from('<html>'))],415)
  await send([file(png.subarray(0,20))],415)
  await send([file(jpeg)],415)
  await send([file(png),file(png)],400)
  await send([file(Buffer.alloc(maxArtworkBytes+1))],413)
  await send([file(Buffer.alloc(maxArtworkBytes+20_000))],413)
  const tooBig=await sharp({create:{width:5000,height:4001,channels:3,background:'white'}}).png().toBuffer()
  await send([file(tooBig)],415)
  const uploaded=await send([file(Buffer.concat([png,Buffer.from('TEST-TRAILER')]),'Złoty.<test>.PNG')])
  const ref=await uploaded.json()
  assert.deepEqual(Object.keys(ref).sort(),['id','name'])
  assert.match(ref.id,/^[a-f0-9-]{14}4[a-f0-9-]{21}$/)
  assert.equal(ref.name,'Złoty__test_.png')
  const cookie=uploaded.headers.get('set-cookie')!
  assert.match(cookie,/HttpOnly/)
  assert.match(cookie,/SameSite=lax/i)
  const guest=cookie.split(';')[0]
  assert.match(guest,/^pm_guest=[0-9a-f]{64}$/)
  const owner=createHash('sha256').update(guest.split('=')[1]).digest('hex')
  assert.deepEqual(await ownedArtwork(owner,ref.id),ref)
  assert.equal(await ownedArtwork('a'.repeat(64),ref.id),null)
  assert.equal(await ownedArtwork(owner,'../drafts'),null)
  const second=await send([file(jpeg,'x'.repeat(120)+'.JPeG','image/jpeg')],200,{cookie:guest})
  assert.equal(second.headers.get('set-cookie')!.split(';')[0],guest)
  const other=await second.json()
  assert.equal(other.name,'x'.repeat(95)+'.jpg')
  assert.deepEqual(await ownedArtwork(owner,other.id),other)
  const production=await login(process.env.ADMIN_PRODUCTION_TOKEN)
  const editor=await login(process.env.ADMIN_EDITOR_TOKEN)
  await download(ref.id,'',401)
  await download(ref.id,guest,401)
  await download(ref.id,editor,403)
  await download(ref.id,production,404)
  async function checkout(cookie:string,expected:number){
    const body=JSON.stringify({action:'save',request:randomUUID(),test:true,kind:'order',notes:'',eventDate:'',
      items:[{id:'dyplom-drewniany',sku:'EX152',qty:1,price:6500,artwork:{...ref,name:'podmieniony.jpg'}}]})
    const res=await shop.POST(new NextRequest(origin+'/api/shop',{method:'POST',body,
      headers:{...headers,cookie,'content-type':'application/json','content-length':String(Buffer.byteLength(body))}}))
    assert.equal(res.status,expected,JSON.stringify(await res.json()))
  }
  await checkout('pm_guest='+'a'.repeat(64),400)
  await checkout(guest,200)
  const panel=await admin.GET(new NextRequest(origin+'/api/admin?personal=1',{headers:{cookie:production}}))
  assert.equal(panel.status,200)
  const {drafts}=await panel.json()
  assert.equal(drafts.length,1)
  assert.equal(drafts[0].owner,undefined)
  assert.deepEqual(drafts[0].items[0].artwork,ref)
  await download(other.id,production,404)
  await download(ref.id,editor,403)
  const result=await download(ref.id,production,200)
  assert.equal(result.headers.get('content-type'),'image/png')
  assert.equal(result.headers.get('x-content-type-options'),'nosniff')
  assert.ok(result.headers.get('content-disposition')?.startsWith('attachment;'))
  assert.ok(result.headers.get('content-disposition')?.endsWith(encodeURIComponent(ref.name)))
  const data=Buffer.from(await result.arrayBuffer())
  assert.ok(!data.includes('TEST-TRAILER'))
  const meta=await sharp(data).metadata()
  assert.equal(meta.width,32)
  assert.equal(meta.height,20)
  assert.equal(meta.exif,undefined)
  const path='.next/.pm-test/artwork/'+ref.id+'.json'
  writeFileSync(path,JSON.stringify({...JSON.parse(readFileSync(path,'utf8')),expires:0}))
  assert.equal(await ownedArtwork(owner,ref.id),null)
  await download(ref.id,production,404)
  await checkout(guest,400)
  console.log('OK: pliki JPG/PNG, limity, sesja gościa, zamówienie, dostęp ról, metadane i wygasanie projektu.')
}
main().catch(error=>{console.error(error);process.exitCode=1})
