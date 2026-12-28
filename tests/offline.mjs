import {spawn} from 'node:child_process'
import {setTimeout as delay} from 'node:timers/promises'
import assert from 'node:assert/strict'
const child=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-p','3198','-H','127.0.0.1'],{env:{...process.env,DATABASE_URL:'postgres://localhost:1/unreachable'},stdio:'ignore'})
try{
 const root='http://127.0.0.1:3198'
 await delay(2400)
 assert.equal(child.exitCode,null)
 const res=await fetch(root+'/api/products?skus=2100B')
 assert.equal(res.status,200)
 const rows=(await res.json()).products[0].variants
 assert.ok(rows.some(v=>v.sku==='2100B'))
 assert.ok(rows.every(v=>v.price===null&&!v.stock&&!v.net&&!v.tiers))
 const api=await fetch(root+'/api/shop',{headers:{'x-pm-test':'1'}})
 assert.equal(api.status,503)
 console.log('Awaria bazy · widoczny katalog, ceny ukryte, sesja niedostępna')
}finally{child.kill('SIGTERM')}
