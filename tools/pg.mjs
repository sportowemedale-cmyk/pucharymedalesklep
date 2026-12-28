import {execFileSync} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {existsSync,writeFileSync,mkdirSync,readFileSync} from 'node:fs'
import path from 'node:path'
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
if(!readFileSync('.env.local','utf8').includes('@127.0.0.1:55436/postgres'))throw Error('Oczekiwano bazy lokalnej.')
const ctl=(...args)=>execFileSync(bin+'/pg_ctl',['-D',dir,...args],opt)
try{ctl('status')}catch{ctl('-l',root+'/pg.log','-o','-h 127.0.0.1 -p 55436 -k '+root,'start')}
