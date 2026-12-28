import {request,expect} from '@playwright/test'
import {randomUUID} from 'node:crypto'
import {PDFDocument} from 'pdf-lib'
import data from '../catalog.json' with {type:'json'}
const root=process.env.URL||'http://localhost:3000'
if(!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(root))throw Error('Test tylko dla lokalnej bazy')
const c=await request.newContext({baseURL:root,extraHTTPHeaders:{origin:root,'x-pm-test':'1','x-pm-panel':'1'}})
const post=async(path,data,expected=200)=>{
 const r=await c.post('/api/'+path,{data});const body=await r.json()
 expect(r.status(),JSON.stringify(body).slice(0,200)).toBe(expected);return body
}
const shop=(params,n)=>post('shop',params,n)
await c.get('/api/shop')
await post('admin',{action:'login',key:process.env.ADMIN_TOKEN})
const admin=async()=>await (await c.get('/api/admin')).json()
const old=(await admin()).rules||{category:{},product:{},promo:{},shipping:{},code:''}
const rules=async input=>post('admin',{action:'rules',revision:(await admin()).revision,input})
try{
 await rules({...old,code:'TEST10',percent:10,personal:350,shipping:{DPD:1700},category:{Puchary:20}})
 await shop({action:'coupon',code:'BAD'},400)
 expect((await shop({action:'coupon',code:'TEST10'})).percent).toBe(10)
 const variant=async sku=>(await (await c.get('/api/products?skus='+encodeURIComponent(sku))).json()).products[0].variants.find(v=>v.sku===sku)
 expect((await variant('2100B')).price).toBe(43738)
 const contact={person:'Test',mail:'test@example.com',phone:'',org:'',address:'',zip:'',city:'',country:'',point:'',buyer:'',invoiceAddress:'',recipient:'',nip:'',invoice:'',shipping:'Odbiór w Jastrzębiu-Zdroju'}
 const line={id:'mmc30050',sku:'MMC30050/G',qty:2,price:550}
 const params={action:'save',request:randomUUID(),test:true,kind:'order',items:[line],contact,consent:true,expected:990,code:'TEST10',notes:'',eventDate:'',files:[]}
 await shop({...params,expected:100},409)
 await shop({...params,items:[{...line,price:500}]},409)
 const p=data.find(p=>p.variants.some(v=>v.stock==='Brak'&&!!v.price)),v=p.variants.find(v=>v.stock==='Brak'&&v.price)
 await shop({...params,items:[{id:p.id,sku:v.sku,qty:1,price:(await variant(v.sku)).price}]},409)
 const send=(buf,type)=>c.post('/api/files',{data:buf,headers:{'content-type':type}})
 expect((await send(Buffer.from('not an image'),'image/png')).status()).toBe(400)
 const file=await PDFDocument.create();file.addPage()
 const pdf=await send(Buffer.from(await file.save()),'application/pdf')
 expect(pdf.status()).toBe(200)
 const svg=await send(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" height="32" width="32"><circle r="10" cx="16" cy="16"/></svg>'),'image/svg+xml')
 expect(svg.status()).toBe(200)
 params.files=[(await pdf.json()).id,(await svg.json()).id]
 const [one,two]=await Promise.all([shop(params),shop(params)])
 expect(one.id).toBe(two.id)
 expect((await admin()).drafts.filter(d=>d.id===one.id)).toHaveLength(1)
 for(const id of params.files)expect((await c.get('/api/admin?file='+id)).status()).toBe(200)
 console.log('OK · rabat, marża, nieaktualna cena, niedostępność, PDF, SVG, błędny obraz, pobranie i podwójny zapis')
}finally{await rules(old);await c.dispose()}
