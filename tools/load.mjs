import postgres from 'postgres'
import {readFileSync,existsSync,writeFileSync} from 'node:fs'
import {z} from 'zod'
const apply=process.argv.includes('--apply')
const file=process.env.TRYUMF_SNAPSHOT||'catalog.json'
const text=z.string().trim().min(1)
const product=z.object({id:text.regex(/^[a-z0-9-]+$/),name:text,category:text,variants:z.array(z.object({sku:text,price:z.number().int().positive().nullable(),specs:z.record(z.string(),z.string()),image:z.string(),label:z.string()}).passthrough()).min(1)}).passthrough()
const rows=z.array(product).min(1).parse(JSON.parse(readFileSync(file,'utf8')))
const models=rows.map(({variants,...data},position)=>({id:data.id,position,data,active:true}))
const skus=rows.flatMap(p=>p.variants.map((v,position)=>({sku:v.sku,model:p.id,position,data:v})))
const photos=new Set(rows.flatMap(p=>[p.cover,...p.family||[],...p.variants.flatMap(v=>[v.image,...v.images||[]])]).filter(Boolean))
const missing=[...photos].filter(p=>!/^\/produkty\/[a-zA-Z0-9_.-]+$/.test(p)||!existsSync('public'+p))
const ids=new Set(models.map(m=>m.id)),keys=new Map(skus.map(v=>[v.sku,v.model]))
if(missing.length||keys.size!==skus.length||ids.size!==models.length)throw Error('Duplikaty lub braki plików '+missing.slice(0,5))
const db=postgres(process.env.DATABASE_URL,{max:1,prepare:false})
try{
 if(apply)for(const name of ['001_storage','003_studio'])await db.unsafe(readFileSync('db/'+name+'.sql','utf8'))
 const [{ready}]=await db`select to_regclass('pm_models') is not null as ready`
 const current=ready?await db`select sku,model,data from pm_skus`:[]
 const old=new Map(current.map(r=>[r.sku,r.data]))
 const removed=current.filter(v=>!keys.has(v.sku))
 const errors=skus.filter(v=>!v.data.image).map(v=>v.sku)
 const report={models:models.length,variants:skus.length,categories:new Set(rows.map(p=>p.category)).size,departments:new Set(rows.flatMap(p=>[p.category,...p.alsoIn||[]])).size,photos:photos.size,noPrice:rows.filter(p=>p.variants.every(v=>v.price==null)).length,noPriceSKU:skus.filter(v=>v.data.price==null).length,noImage:rows.filter(p=>!p.cover&&!p.variants.some(v=>v.image)).length,errors,newSKU:skus.filter(v=>!old.has(v.sku)).length,changedPrices:skus.filter(v=>old.has(v.sku)&&old.get(v.sku).price!==v.data.price).length,withdrawn:removed.map(v=>v.sku)}
 console.log(report)
 if(apply){
 if(removed.length>current.length*.05||current.some(v=>keys.has(v.sku)&&keys.get(v.sku)!==v.model))throw Error('Przerwano. Zbyt wiele wycofań lub zmiana przypisania SKU.')
 await db.begin(async tx=>{
 await tx`lock table pm_models,pm_skus in share row exclusive mode`
 await tx`update pm_models set active=false`
 for(let i=0;i<models.length;i+=400)await tx`insert into pm_models ${tx(models.slice(i,i+400))} on conflict(id) do update set data=excluded.data,position=excluded.position,active=true`
 for(let i=0;i<skus.length;i+=500)await tx`insert into pm_skus ${tx(skus.slice(i,i+500))} on conflict(sku) do update set data=excluded.data,position=excluded.position`
 if(removed.length)await tx`delete from pm_skus where sku in ${tx(removed.map(v=>v.sku))}`
 await tx`insert into pm_sync(report) values(${tx.json(report)})`
 })
 writeFileSync('IMPORT_REPORT.md',`# Import Tryumf

Wczytano do PostgreSQL ${report.models} z ${rows.length} wykrytych modeli, ${report.variants} wariantów, ${report.categories} głównych kategorii (${report.departments} działów z powiązaniami). Liczba lokalnych unikalnych zdjęć w danych wynosi ${photos.size}. Ścieżki sprawdzone na dysku. Bez duplikatów kodów i identyfikatorów.

Bez ceny całego modelu – ${report.noPrice}, bez ceny wariantu – ${report.noPriceSKU}. Bez zdjęcia modelu – ${report.noImage}. Warianty bez zdjęcia własnego (${errors.length}) – ${errors.join(', ')||'brak'}. Wycofania względem poprzedniej bazy – ${removed.length}. Szczegóły w pm_sync.

Źródłem jest zapis publicznego polskiego katalogu z repozytorium (27.12.2026), a nie nowy odczyt hurtowni. Nie potwierdzono aktualności cen brutto, dostępności ani odsetka pokrycia bieżącej oferty. HTTP 403 na stronie, robots.txt oraz sitemap.xml. Brak dokumentacji API, aktualnego eksportu partnera i dostępu do B2B. Ceny netto nie zastępują detalicznych.
`)
 }
}finally{await db.end()}
