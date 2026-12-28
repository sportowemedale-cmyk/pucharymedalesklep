import {createServer} from 'node:net'
import {randomUUID} from 'node:crypto'
import {spawn} from 'node:child_process'
import {setTimeout as delay} from 'node:timers/promises'
import {request,expect} from '@playwright/test'
import assert from 'node:assert/strict'
assert.equal(new URL(process.env.DATABASE_URL).hostname,'127.0.0.1')
const host='http://localhost:3197'
let reset
const smtp=createServer(socket=>{
 socket.write('220 localhost\r\n')
 let buffer='',message=false
 socket.on('data',chunk=>{
  buffer+=chunk
  while(buffer.includes('\r\n')){
   const i=buffer.indexOf('\r\n'),line=buffer.slice(0,i)
   buffer=buffer.slice(i+2)
   if(message&&line!=='.'){message+=line;continue}
   if(line==='.'){
     reset=String(message).replaceAll('=3D','=').replaceAll('=','').match(/#reset([0-9a-f]{64})/)?.[1]
     message=false
   }
   if(line==='DATA'){message=' ';socket.write('354 write message\r\n')}
   else if(line==='QUIT')socket.end('221 bye\r\n')
   else socket.write('250 OK\r\n')
  }
 })
})
await new Promise(resolve=>smtp.listen(0,'127.0.0.1',resolve))
const child=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-p','3197','-H','127.0.0.1'],{env:{...process.env,NEXT_PUBLIC_SITE_URL:host,MAIL_FROM:'test@example.com',SMTP_URL:'smtp://127.0.0.1:'+smtp.address().port},stdio:'ignore'})
const c=await request.newContext({baseURL:host,extraHTTPHeaders:{origin:host,'x-pm-test':'1'}})
try{
 await delay(2400)
 assert.equal(child.exitCode,null)
 const start=async()=>await c.get('/api/shop')
 const post=async(data,status=200)=>expect((await c.post('/api/shop',{data})).status()).toBe(status)
 const email=randomUUID()+'@example.com',password=randomUUID(),next=randomUUID()
 await start()
 await post({action:'register',email,password})
 await post({action:'forgot',email})
 assert.ok(reset,'Mail without reset link')
 await post({action:'reset',key:reset,password:next})
 await start()
 await post({action:'reset',key:reset,password:next},400)
 await post({action:'login',email,password},401)
 await post({action:'login',email,password:next})
 console.log('Reset przez lokalny serwer SMTP, jednorazowy link i zmiana hasła OK')
}finally{
 child.kill('SIGTERM')
 smtp.close()
 await c.dispose()
}
