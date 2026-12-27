/** Run locally with tsx tools/sync-test.ts. No network, private test store under .next. */
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {mkdtempSync,mkdirSync} from 'node:fs'
import {NextRequest} from 'next/server'
async function main(){
  if(process.env.VERCEL||process.env.DATABASE_URL||process.env.BLOB_READ_WRITE_TOKEN)throw Error('Use an isolated environment.')
  process.env.PM_FILE_TESTS='1'
  process.env.ADMIN_TOKEN=randomUUID()
  process.env.ADMIN_EDITOR_TOKEN=randomUUID()
  mkdirSync('.next',{recursive:true})
  const dir=mkdtempSync('.next/pm-test-run-')
  process.chdir(dir)
  const {GET,POST}=await import('../app/api/admin/route')
  const {getProducts,saveDraft,draftsByOwner,decideProof,getAdminState}=await import('../lib/store')
  const {stage,csv}=await import('./sync')
  const origin='https://localhost'
  let cookie=''
  async function send(data:unknown,expected=200){
    const res=await POST(new NextRequest(origin+'/api/admin',{method:'POST',headers:{host:'localhost',origin,'x-pm-panel':'1','content-type':'application/json',cookie},body:JSON.stringify(data)}))
    const json=await res.json()
    assert.equal(res.status,expected,JSON.stringify(json).slice(0,200))
    if(res.headers.get('set-cookie'))cookie=res.headers.get('set-cookie')!.split(';')[0]
    return json
  }
  async function view(expected=200){
    const r=await GET(new NextRequest(origin+'/api/admin',{headers:{cookie}}))
    assert.equal(r.status,expected)
    return r.json()
  }
  const products=await getProducts()
  const p=products[0],v=p.variants[0]
  assert.ok(p&&v)
  console.log('Modele',products.length)
  const exported=stage(await getAdminState(),csv(products.slice(0,1000)),'Test')
  assert.deepEqual(exported.errors,[])
  assert.equal(exported.updated,0)
  const reviewHeader='sku;retail_gross_pln;orientacyjna_brutto_pln_za_sztuke\n'
  const testReview=stage(await getAdminState(),reviewHeader+v.sku+';;134,21','Test')
  assert.equal(testReview.updated,0)
  assert.equal(testReview.hasPrices,false)
  const manual=stage(await getAdminState(),reviewHeader+v.sku+';154,00;134,21','Test')
  assert.equal(manual.updated,1)
  await view(401)
  await send({action:'login',key:process.env.ADMIN_EDITOR_TOKEN})
  await send({action:'preview',revision:0,csv:'sku\n1'},403)
  await send({action:'logout'})
  await view(401)
  await send({action:'login',key:process.env.ADMIN_TOKEN})
  const admin=await view()
  assert.equal(admin.count,products.length)
  const params={action:'import',revision:0,prices:true,csv:'sku;retail_gross_pln\n'+v.sku+';111,23'}
  const preview=await send({...params,action:'preview'})
  assert.equal(preview.updated,1)
  assert.equal((await view()).revision,0)
  await send({...params,prices:false},400)
  await send({...params,csv:params.csv+'\n'+v.sku+';100'},400)
  await send({...params,csv:'sku;retail_gross_pln\n'+v.sku+';0'},400)
  await send({...params,confirmed:true})
  assert.equal((await getProducts())[0].variants[0].price,11123)
  await send(params,409)
  const second=await send({...params,revision:1})
  assert.equal(second.updated,0)
  assert.equal((await view()).history.length,1)
  await send({...params,revision:2,csv:params.csv.replace('111,23','555,88')},400)
  const prop={id:p.id,name:p.name,category:p.category,subcategory:p.subcategory,sport:'',featured:true,description:'Opis testowy',price:11123,locked:true,archived:true,sku:v.sku,label:v.label,image:v.image,availability:''}
  await send({action:'product',input:prop,revision:2})
  assert.ok(!(await getProducts()).find(entry=>entry.id===p.id))
  assert.equal((await send({...params,revision:3})).locked,1)
  const cms={notice:'Test',heroTitle:'',heroDescription:'',contact:'',faq:'Pytanie|Odpowiedź'}
  await send({action:'cms',input:cms,revision:4})
  assert.equal((await view()).cms.notice,'Test')
  const draft={owner:'test',id:randomUUID(),kind:'quote' as const,createdAt:new Date().toISOString(),items:[]}
  await saveDraft(draft)
  await saveDraft(draft)
  assert.equal((await draftsByOwner('test')).length,1)
  assert.equal((await draftsByOwner('other')).length,0)
  const revision=(await view()).draftRevision
  await send({action:'draft',revision,input:{id:draft.id,production:'Projekt w przygotowaniu',delivery:'Do ustalenia',status:'Wycena',proof:'Treść testowa',employee:'',internal:'Prywatne',offerGross:12000,due:''}})
  const visible=(await draftsByOwner('test'))[0]
  assert.ok(!('internal' in visible))
  assert.equal(visible.offerGross,12000)
  await assert.rejects(decideProof('other',draft.id,1,'accepted',''))
  await decideProof('test',draft.id,1,'accepted','')
  assert.equal((await view()).drafts[0].production,'Zaakceptowane')
  console.log('OK · role, sesje, eksport CSV, podgląd, import, blokady, historia, archiwizacja, CMS, prywatność szkiców i akceptacja projektu')
}
main().catch(e=>{console.error(e);process.exitCode=1})
