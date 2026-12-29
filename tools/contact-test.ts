/** tsx tools/contact-test.ts · tylko fikcyjne zgłoszenia i odizolowany zapis lokalny. */
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {mkdirSync,mkdtempSync,readFileSync,readdirSync} from 'node:fs'
import {NextRequest} from 'next/server'
import type {ContactPage} from '../lib/store'

async function main(){
  if(process.env.VERCEL||process.env.DATABASE_URL||process.env.BLOB_READ_WRITE_TOKEN)throw Error('Uruchom w izolowanym środowisku.')
  process.env.PM_FILE_TESTS='1'
  process.env.ADMIN_TOKEN=randomUUID()
  process.env.ADMIN_MANAGER_TOKEN=randomUUID()
  mkdirSync('.next',{recursive:true})
  process.chdir(mkdtempSync('.next/pm-contact-test-'))
  const {POST}=await import('../app/api/contact/route')
  const admin=await import('../app/api/admin/route')
  const {saveContact,getContactPage,StoreError}=await import('../lib/store')
  const origin='https://localhost'
  const headers={host:'localhost',origin,'content-type':'application/json; charset=utf-8'}
  const valid={email:'test+demo@example.org',message:'Wiadomość testowa\nDruga linia.'}
  async function submit(data:unknown,expected=200,extra:Record<string,string>={}){
    const body=typeof data==='string'?data:JSON.stringify(data)
    const res=await POST(new NextRequest(origin+'/api/contact',{method:'POST',headers:{...headers,...extra},body}))
    const payload=await res.json()
    assert.equal(res.status,expected,JSON.stringify(payload))
    assert.match(res.headers.get('cache-control')||'',/no-store/)
    if(expected===200)assert.deepEqual(payload,{ok:true})
    else assert.deepEqual(Object.keys(payload),['error'])
  }
  let cookie=''
  async function panel(data:unknown,expected=200){
    const res=await admin.POST(new NextRequest(origin+'/api/admin',{method:'POST',headers:{...headers,cookie,'x-pm-panel':'1'},body:JSON.stringify(data)}))
    assert.equal(res.status,expected)
    if(res.headers.get('set-cookie'))cookie=res.headers.get('set-cookie')!.split(';')[0]
  }
  async function inbox(expected=200):Promise<ContactPage>{
    const res=await admin.GET(new NextRequest(origin+'/api/admin?contacts=1',{headers:{cookie}}))
    assert.equal(res.status,expected)
    assert.match(res.headers.get('cache-control')||'',/no-store/)
    return res.json()
  }
  await submit(valid,403,{origin:'https://example.org'})
  await submit(valid,403,{'sec-fetch-site':'cross-site'})
  await submit(valid,415,{'content-type':'text/plain'})
  await submit('{',400)
  await submit({...valid,message:' 123456789 '},400)
  await submit({...valid,email:'test@example.org\r\nbcc:demo@example.org'},400)
  await submit({...valid,name:'a'.repeat(81)},400)
  await submit({...valid,message:'x'.repeat(2001)},400)
  await submit({...valid,unexpected:true},400)
  await submit(valid,413,{'content-length':'16385'})
  await submit('x'.repeat(16385),413)
  await submit({...valid,website:'https://example.org'})
  assert.equal((await getContactPage(0)).total,0)
  await submit({name:'  Test  ',email:' '+valid.email+' ',message:' '+valid.message+' ',website:''})
  const folder='.next/.pm-test'
  assert.deepEqual(readdirSync(folder),['contacts.json'])
  await inbox(401)
  const first=await getContactPage(0)
  const {id,createdAt,...fields}=first.messages[0]
  assert.ok(Date.parse(createdAt))
  assert.deepEqual(fields,{name:'Test',...valid})
  const remove={action:'deleteContact',id,revision:first.revision}
  await panel(remove,401)
  await panel({action:'login',key:process.env.ADMIN_MANAGER_TOKEN})
  await inbox(403)
  await panel(remove,403)
  await panel({action:'login',key:process.env.ADMIN_TOKEN})
  assert.deepEqual(await inbox(),first)
  const regular=await admin.GET(new NextRequest(origin+'/api/admin',{headers:{cookie}}))
  assert.equal(regular.status,200)
  assert.ok(!(await regular.text()).includes(valid.email))
  await Promise.all([submit({...valid,message:'a'.repeat(2000)}),submit({...valid,message:'1234567890'})])
  await submit({...valid,email:valid.email.toUpperCase()},429)
  await submit({...valid,email:'other@example.org',name:'A'.repeat(80)})
  await submit({...valid,message:'Test z błędnym znakiem\u0000'},400)
  await submit({...valid,email:'other@example.org'},429)
  await panel(remove,409)
  const page=await inbox()
  assert.equal(page.total,4)
  await panel({...remove,revision:page.revision})
  assert.equal((await inbox()).total,3)
  assert.ok(!readFileSync(folder+'/contacts.json','utf8').includes(id))
  await panel({action:'logout'})
  await inbox(401)
  for(let i=0;i<27;i++)await saveContact({...valid,email:'page'+i+'@example.org'})
  const last=await getContactPage(55)
  assert.equal(last.page,2)
  assert.equal(last.messages.length,10)
  assert.equal(last.total,30)
  await assert.rejects(saveContact({...valid,email:'limit@example.org'}),e=>e instanceof StoreError&&e.status===429)
  console.log('OK · formularz kontaktowy, limity, prywatna skrzynka, role, równoległy zapis i usuwanie')
}
main().catch(e=>{console.error(e);process.exitCode=1})
