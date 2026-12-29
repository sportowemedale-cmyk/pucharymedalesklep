import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {files,parseFeed,makeVariant,type Item,type Feed} from '../lib/partner'
import {reconcile} from '../lib/partner-sync'
import {allProducts,type CatalogState} from '../lib/store'
import {GET} from '../app/api/partner/route'

const empty=():CatalogState=>({revision:0,changes:{},flags:{},audit:[],history:[],cms:{}})
async function test(){
 const at='2026-12-29T16:45:03.000Z'
 const state=empty()
 const cup:Item={sku:'2100B',id:'1',group:'2100',name:'Puchar',kind:'PUCHARY',size:'',gross:34991,net:28448,qty:0}
 const add={...cup,sku:'TEST-NEW',group:'TEST',qty:44}
 const feed:Feed={at,cards:new Map([[cup.sku,cup],[add.sku,add]]),gtin:new Map(),stock:new Map([['2100B',{id:'1',qty:0}],['TEST-NEW',{id:'2',qty:44}]])}
 const current=allProducts(state).filter(p=>p.id==='2100')
 const r=reconcile(state,current,feed)
 assert.equal(r.changed,1);assert.equal(r.added,1)
 const refreshed=allProducts(state)
 const v=refreshed.find(p=>p.id==='2100')!.variants.find(v=>v.sku==='2100B')!
 assert.equal(v.price,34991);assert.equal(v.stock,'Brak')
 assert.deepEqual(refreshed.find(p=>p.id.startsWith('pm-test-'))!.variants[0],makeVariant(add,at))
 assert.equal(reconcile(state,refreshed,feed).added,0)
 state.flags['2100']={locked:true,archived:false}
 cup.gross=35000
 reconcile(state,allProducts(state),feed)
 assert.equal(allProducts(state).find(p=>p.id==='2100')!.variants.find(v=>v.sku==='2100B')!.price,34991)
 assert.throws(()=>parseFeed(new Map(),at))
 assert.equal((await GET(new Request('https://localhost/api/partner'))).status,401)
 console.log('OK · magazyn, nowe produkty, ponowienie, blokady, autoryzacja')
 const dir=process.argv[2]
 if(!dir)return
 const data=new Map(files.map(f=>[f,readFileSync(join(dir,f))]))
 const real=parseFeed(data,at),test=empty()
 const result=reconcile(test,allProducts(test),real)
 const index=new Map(allProducts(test).flatMap(p=>p.variants.map(v=>[v.sku,v] as const)))
 for(const [sku,c] of real.cards){
  const v=index.get(sku)!
  if(c.gross!==null){assert.equal(v.price,c.gross,sku);assert.equal(v.net,c.net,sku)}
  else assert(v.price&&v.price>0)
  assert.equal(v.stock,c.qty?'Dostępne':'Brak',sku)
  if(c.ean)assert.equal(v.ean,c.ean,sku)
 }
 console.log(result, 'compressed',test.partner?.packed.length)
 data.set(files[3],Buffer.from('abc'))
 assert.throws(()=>parseFeed(data,at))
}
test().catch(e=>{console.error(e);process.exitCode=1})
