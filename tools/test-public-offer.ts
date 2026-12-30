import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {readFileSync,mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {NextRequest} from 'next/server'
import type {Product} from '../types'
import {publicOffer,retiredSection} from '../lib/publicOffer'
import {caseId,caseSku,diplomaId} from '../lib/diplomas'

async function verify(){
 if(process.env.VERCEL||process.env.DATABASE_URL||process.env.BLOB_READ_WRITE_TOKEN)throw Error('Use an isolated environment.')
 const original=readFileSync('catalog.json','utf8')
 const source:Product[]=JSON.parse(original)
 const snapshot=JSON.stringify(source)
 const offer=publicOffer(source)
 assert.equal(JSON.stringify(source),snapshot)
 assert.deepEqual(publicOffer(offer),offer)
 const current=new Set(offer.map(p=>p.id))
 const removed=source.filter(p=>!current.has(p.id))
 assert.equal(removed.length,431)
 assert.equal(removed.flatMap(p=>p.variants).length,650)
 const diplomas=offer.filter(p=>p.category==='Dyplomy'||p.alsoIn?.includes('Dyplomy'))
 assert.deepEqual(diplomas.map(p=>p.id),[diplomaId,caseId])
 const [boards,cases]=diplomas
 assert.deepEqual(boards.variants.map(v=>[v.sku,v.label,v.price]),[
  ['EX152','20 × 15 cm',6500],['EX153','23 × 18 cm',7500],
  ['EX154','25,5 × 20 cm',9500],['EX155','30,5 × 23 cm',11500]
 ])
 assert.equal(cases.variants.length,12)
 assert.equal(caseSku('EX155','INVALID'),'')
 assert.equal(caseSku('EX150','BL'),'')
 for(const [i,board] of boards.variants.entries()){
  const raw=source.find(p=>p.id==='hg255')!.variants.find(v=>v.sku==='HG255'+(i+2)+'/G')!
  assert.equal(board.image,raw.image)
  assert.equal(board.stock,raw.stock)
  for(const color of ['BL','GN','RR']){
   const sku='BTY'+['1608','1709','1810','1912'][i]+'/'+color
   assert.equal(caseSku(board.sku,color),sku)
   const item=cases.variants.find(v=>v.sku===sku)!
   assert.equal(item.specs['Pasuje do'],board.sku)
   assert.equal(item.price,[9900,11900,13900,15900][i])
   const original=source.flatMap(p=>p.variants).find(v=>v.sku===sku.replace('/RR','/R/R'))!
   assert.equal(item.image,original.image)
  }
 }
 // A refresh can change stock and images, but cannot override the agreed retail prices.
 const update=source.filter(p=>p.category==='Dyplomy').map(p=>({...p,variants:p.variants.map(v=>({
  ...v,price:200,net:100,stock:'Brak',image:'/updated.webp',tiers:[[2,1]] as [number,number][]
 }))}))
 const synced=publicOffer(update).flatMap(p=>p.variants)
 assert.deepEqual(synced.map(v=>[v.sku,v.price,v.net]),diplomas.flatMap(p=>p.variants.map(v=>[v.sku,v.price,v.net])))
 assert.ok(synced.every(v=>v.stock==='Brak'&&v.image==='/updated.webp'&&!v.tiers))
 assert.equal(publicOffer(update.filter(p=>p.id!=='hg255')).length,1)
 const mdf=source.find(p=>p.category==='Akcesoria'&&p.variants.some(v=>v.sku==='EX152'))!
 const moved={...mdf,category:'Trofea',subcategory:'Inne',variants:mdf.variants.filter(v=>v.sku==='EX152')}
 assert.deepEqual(publicOffer([...update,moved]),publicOffer(update))
 for(const p of source){
  if(retiredSection(p.category))assert.ok(!current.has(p.id),p.id)
  if(['Medale','Wstążki'].includes(p.category))assert.ok(current.has(p.id),p.id)
 }
 assert.equal(offer.filter(p=>p.category==='Wstążki').length,164)
 assert.equal(offer.find(p=>p.id==='6558')?.variants.length,3)
 for(const id of ['f24','h1-rd','boxmedal','31183t','7250','s690-wh','rfst3017','wbt90'])assert.ok(!current.has(id),id)
 for(const id of ['2100','mmc30050','v8-bk','mmc0550','wing-bmx-bas2','h28-bk'])assert.ok(current.has(id),id)
 for(const p of offer){
  const sections=[p.category,p.subcategory,...p.alsoIn||[],...Object.keys(p.order||{}),...Object.keys(p.groups||{}),...Object.values(p.groups||{}).flat()]
  assert.ok(!sections.some(retiredSection),p.id)
  if(p.serviceId)assert.ok(current.has(p.serviceId),p.id)
  for(const v of p.variants)if(v.caseId)assert.ok(current.has(v.caseId),v.sku)
 }
 const delayed=source.find(p=>p.category==='Akcesoria')!
 assert.equal(publicOffer([{...delayed,id:'newly-imported',featured:true,alsoIn:['Wyprzedaż']}]).length,0)

 // Call the same routes as the browser with isolated file storage. No network or real orders.
 process.env.PM_FILE_TESTS='1'
 process.chdir(mkdtempSync(join(tmpdir(),'pm-offer-')))
 const {GET}=await import('../app/api/products/route')
 const {POST}=await import('../app/api/shop/route')
 const {default:sitemap}=await import('../app/sitemap')
 const list=async(params:Record<string,string>)=>(await GET(new Request('https://localhost/api/products?'+new URLSearchParams(params)))).json()
 for(const q of ['Figurka','Figurki','Akcesoria','F24','B700/G']){
  assert.equal((await list({q,quick:'1'})).count,0,q)
 }
 for(const kategoria of ['Akcesoria','Figurki']){
  assert.equal((await list({kategoria})).count,0)
 }
 assert.deepEqual((await list({ids:'f24,boxmedal',full:'1'})).products,[])
 assert.deepEqual((await list({skus:'F24,B700/G'})).products,[])
 assert.deepEqual((await list({skus:'HG2552/G,HG154/G,BTY1608/R/R'})).products,[])
 assert.deepEqual((await list({kategoria:'Dyplomy'})).products.map((p:Product)=>p.id),[diplomaId,caseId])
 const urls=new Set((await sitemap()).map(x=>new URL(x.url).pathname))
 for(const p of removed)assert.ok(!urls.has('/produkt/'+p.id),p.id)
 for(const p of offer)assert.ok(urls.has('/produkt/'+p.id),p.id)
 const p=source.find(p=>p.id==='f24')!,v=p.variants[0]
 for(const kind of ['order','quote']){
  const body=JSON.stringify({action:'save',request:randomUUID(),test:true,kind,notes:'',eventDate:'',items:[{id:p.id,sku:v.sku,qty:1,price:v.price}]})
  const headers={'content-type':'application/json','content-length':String(Buffer.byteLength(body)),'x-pm-test':'1',cookie:'pm_guest='+'a'.repeat(64)}
  const response=await POST(new NextRequest('https://localhost/api/shop',{method:'POST',headers,body}))
  assert.equal(response.status,409)
 }
 console.log('OK · publiczny katalog, wstążki, podpowiedzi, mapa strony i odrzucanie wycofanych pozycji')
}
verify().catch(e=>{console.error(e);process.exitCode=1})
