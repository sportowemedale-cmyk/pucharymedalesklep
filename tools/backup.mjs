import {gzipSync,gunzipSync} from 'node:zlib'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import postgres from 'postgres'
if(!process.env.DATABASE_URL)throw Error('Brak DATABASE_URL')
const db=postgres(process.env.DATABASE_URL,{max:1,prepare:false})
const tables=['pm_store','pm_models','pm_skus','pm_sync','pm_clients','pm_designs','pm_files','pm_test_orders','pm_events']
const copy=process.argv[2]
try{
 if(!copy){
  const payload=await db.begin('isolation level repeatable read read only',async sql=>{
   const snapshot={}
   for(const name of tables)snapshot[name]=(await sql`select to_jsonb(t) as data from ${sql(name)} as t`).map(r=>r.data)
   return snapshot
  })
  mkdirSync('.cache/backups',{recursive:true,mode:0o700})
  const file='.cache/backups/studio-'+Date.now()+'.json.gz'
  writeFileSync(file,gzipSync(JSON.stringify(payload)),{mode:0o600,flag:'wx'})
  console.log(file)
 }else{
  const snapshot=JSON.parse(gunzipSync(readFileSync(copy)))
  if(!snapshot.pm_models.length||!snapshot.pm_skus.length)throw Error('Niekompletna kopia')
  await db.begin(async sql=>{
   for(const name of tables){
    if((await sql`select 1 from ${sql(name)} limit 1`).length)throw Error('Docelowa baza nie jest pusta.')
    if(!Array.isArray(snapshot[name]))throw Error('Brak tabeli '+name)
    for(let i=0;i<snapshot[name].length;i+=200){
      const chunk=sql.json(snapshot[name].slice(i,i+200))
      await sql`insert into ${sql(name)} overriding system value select * from jsonb_populate_recordset(null::${sql(name)},${chunk}::jsonb)`
    }
   }
   await sql`select setval(pg_get_serial_sequence('pm_sync','id'),coalesce(max(id),1)) from pm_sync`
   await sql`update pm_clients set reset=null,expires=null`
  })
  console.log('Przywrócono kopię. Sesje pozostają wylogowane.')
 }
}finally{await db.end()}
