import {execFileSync} from 'node:child_process'
import {writeFileSync,mkdirSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import postgres from 'postgres'
import data from '../catalog.json' with {type:'json'}
const url=new URL(process.env.DATABASE_URL)
assert.equal(url.hostname,'127.0.0.1')
const source=postgres(url.href)
const target='importcheck'+Date.now()
await source`create database ${source(target)}`
await source.end()
url.pathname='/'+target
const db=postgres(url.href)
const snapshot='.cache/'+target+'.json'
mkdirSync('.cache',{recursive:true})
const run=()=>execFileSync(process.execPath,['tools/load.mjs','--apply'],{env:{...process.env,DATABASE_URL:url.href,TRYUMF_SNAPSHOT:snapshot},stdio:'pipe'})
try{
 for(const name of ['001_storage','003_studio']){
   const {readFileSync}=await import('node:fs')
   await db.unsafe(readFileSync('db/'+name+'.sql','utf8'))
 }
 await db`insert into pm_models(id,position,data) values('old',0,'{}')`
 await db`insert into pm_skus(sku,model,position,data) values('oldsku','old',0,'{}')`
 writeFileSync(snapshot,JSON.stringify(data.slice(0,1)))
 assert.throws(run,/Zbyt wiele wycofań/)
 await db`delete from pm_skus where model='old'`
 await db.unsafe("create function stop_sync() returns trigger language plpgsql as $$begin raise exception 'test-stop-sync'; end$$; create trigger stop_sync before insert on pm_sync for each row execute function stop_sync()")
 assert.throws(run,/test-stop-sync/)
 const [{n}]=await db`select count(*) as n from pm_models`
 assert.equal(+n,1)
 assert.equal((await db`select active from pm_models where id='old'`)[0].active,true)
 assert.equal((await db`select count(*)::int as n from pm_skus`)[0].n,0)
 console.log('Próg wycofań i wycofanie całej transakcji po błędzie zapisu historii OK')
}finally{await db.end()}
