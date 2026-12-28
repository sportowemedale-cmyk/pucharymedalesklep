import {execFileSync} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {existsSync,writeFileSync,mkdirSync,readFileSync} from 'node:fs'
import path from 'node:path'
import postgres from 'postgres'
import {parseEnv} from 'node:util'
const bin=path.resolve('node_modules/@embedded-postgres/linux-x64/native/bin')
const root=path.resolve('.cache'),dir=root+'/postgres',pwd=root+'/localpass'
mkdirSync(root,{recursive:true,mode:0o700})
const opt={stdio:'inherit'}
if(!existsSync(dir+'/PG_VERSION')){
 if(existsSync('.env.local'))throw Error('Istnieje .env.local. Skonfiguruj bazę osobno.')
 const secret=()=>randomBytes(32).toString('hex')
 const pass=secret()
 writeFileSync(pwd,pass,{mode:0o600})
 execFileSync(bin+'/initdb',['-D',dir,'--no-locale','-E','UTF8','-U','studio','--auth=scram-sha-256','--pwfile='+pwd],opt)
 writeFileSync('.env.local','DATABASE_URL=postgres://studio:'+pass+'@127.0.0.1:55436/postgres\nADMIN_TOKEN='+secret()+'\nWEBHOOK_SECRET='+secret()+'\nPUBLIC_INDEX=no\n',{mode:0o600,flag:'wx'})
}
const {DATABASE_URL}=parseEnv(readFileSync('.env.local','utf8'))
const url=new URL(DATABASE_URL)
if(url.hostname!=='127.0.0.1'||url.port!=='55436'||url.username!=='studio')throw Error('Oczekiwano bazy lokalnej.')
const db=postgres(DATABASE_URL,{max:1,connect_timeout:3})
try{
 await db.unsafe('select 1')
 console.log('PostgreSQL jest dostępny.')
}catch(error){
 if(error.code!=='ECONNREFUSED')throw error
 execFileSync(bin+'/pg_ctl',['-D',dir,'-l',root+'/pg.log','-o','-h 127.0.0.1 -p 55436 -k '+root,'start'],opt)
}finally{await db.end()}
