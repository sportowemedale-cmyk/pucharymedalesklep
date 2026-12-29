import Papa from 'papaparse'
import {createHash} from 'node:crypto'
import type {Product,Variant} from '../types'

export const files=['karty_tow_champion.csv','karty_tow.csv','karty_tow_TryumfCom.csv','stany_mag.csv','GETIN.csv'] as const
export type Files=Map<string,Buffer>
type Row=Record<string,string>
export type Item={sku:string;id:string;group:string;name:string;kind:string;size:string;gross:number|null;net:number|null;qty:number;ean?:string}
export type Feed={cards:Map<string,Item>;stock:Map<string,{id:string;qty:number}>;gtin:Map<string,string>;at:string}
export type Report={at:string;count:number;stock:number;unmatched:number;added:number;changed:number;locked:number;unpriced:number;missing:number}
const fail=():never=>{throw Error('Niepełny lub niespójny plik dostawcy.')}
function rows(data:Files,name:string,fields:string[]){
 const buf=data.get(name)
 if(!buf?.length||buf.length>6000000)return fail()
 const text=new TextDecoder(name===files[2]?'utf-16le':'windows-1250',{fatal:true}).decode(buf)
 const csv=Papa.parse<string[]>(text,{skipEmptyLines:true,delimiter:name===files[3]?',':';'})
 const header=csv.data.shift()?.map(k=>k.trim())
 if(!header||csv.errors.length||fields.some(k=>!header.includes(k)))return fail()
 return csv.data.map(line=>{
  if(line.length!==header.length)return fail()
  const row:Row=Object.create(null)
  for(const field of fields)row[field]=line[header.indexOf(field)].trim()
  if(!row.SymKar||row.SymKar.length>100||/[\x00-\x1f<>]/.test(row.SymKar)||!/^\d+$/.test(row.mg_KarId))return fail()
  return row
 })
}
const amount=(value:string)=>{
 if(!value)return null
 if(!/^\d{1,6}([.,]\d{1,2})?$/.test(value))return fail()
 const cents=Math.round(Number(value.replace(',','.'))*100)
 return cents>0?cents:fail()
}
const barcode=(n:string)=>/^\d{13}$/.test(n)&&[...n].reduce((s,c,i)=>s+Number(c)*(i%2?3:1),0)%10===0
export function parseFeed(data:Files,at:string):Feed{
 const stock:Feed['stock']=new Map(),cards:Feed['cards']=new Map(),gtin:Feed['gtin']=new Map()
 // GETIN has two identical header labels and no line breaks between records.
 const input=new TextDecoder('windows-1250').decode(data.get(files[4])).trim().replace(/^"SymKar","SymKar"\s*/,'')
 const pairs=/"([^"\r\n]+)","(\d{13})"\s*/gy
 let n=0
 while(n<input.length){
  const pair=pairs.exec(input)
  if(!pair||!barcode(pair[2]))return fail()
  gtin.set(pair[1].trim(),pair[2])
  n=pairs.lastIndex
 }
 const keys=['SymKar','mg_KarId']
 for(const r of rows(data,files[3],[...keys,'StanDys'])){
  if(!/^\d{1,8}$/.test(r.StanDys))return fail()
  const prior=stock.get(r.SymKar)
  if(prior&&(prior.id!==r.mg_KarId||prior.qty!==Number(r.StanDys)))return fail()
  stock.set(r.SymKar,{id:r.mg_KarId,qty:Number(r.StanDys)})
 }
 for(const file of [files[0],files[1],files[2]]){
  const secondary=file===files[2],full=file===files[1]
  const fields=secondary?['ItemDesc_PL','CUnitGrossPrice','CUnitNetPrice','Vat']:['Nazwa','CenaDetalicznaBrutto','Cena','vat','wymiar']
  for(const r of rows(data,file,[...keys,'SymKarGroup',...fields,...(full?['EAN','Grupa_Level0']:[])])){
   const sku=r.SymKar,prev=cards.get(sku),s=stock.get(sku)
   const gross=amount(r[fields[1]]),net=amount(r[fields[2]])
   if(!s||s.id!==r.mg_KarId||r[fields[3]]!=='23'||!r[fields[0]]||!r.SymKarGroup)return fail()
   if((gross===null)!==(net===null)||gross&&net&&Math.abs(gross-Math.round(net*1.23))>1)return fail()
   if(prev&&(prev.id!==r.mg_KarId||prev.gross!==gross||prev.net!==net))return fail()
   if(secondary&&prev)continue
   cards.set(sku,{sku,id:s.id,group:r.SymKarGroup,name:r[fields[0]],kind:r.Grupa_Level0||'',size:r.wymiar||'',
    gross,net,qty:s.qty,ean:gtin.get(sku)||(barcode(r.EAN||'')?r.EAN:undefined)})
  }
 }
 if(cards.size<4000||stock.size<5000||gtin.size<4800||[...cards.values()].filter(c=>c.gross).length<4000)return fail()
 return {cards,stock,gtin,at}
}
export function supply(qty:number,at:string){
 return {stock:qty?'Dostępne':'Brak',stockAt:at,availability:qty?('Dostępne'+(qty<100?' · '+qty+' szt.':'')):'Chwilowo brak'}
}
function category(name:string,kind:string){
 const text=(kind+' '+name).toLowerCase()
 if(/postument|herb|wklejka|krążek|blacha|naklejka|blaszka|papier|laminat|podstawa |podkład/.test(name.toLowerCase()))return 'Akcesoria'
 if(/dyplom/.test(text))return 'Dyplomy'
 if(/wstążka/.test(text))return 'Wstążki'
 if(/puchar/.test(text))return 'Puchary'
 if(/medal/.test(text))return 'Medale'
 if(/szklan/.test(text))return 'Statuetki szklane'
 if(/figur/.test(text))return 'Figurki'
 if(/trofe|statuet/.test(text))return 'Statuetki'
 return 'Akcesoria'
}
export function makeProduct(c:Item,at:string):Product{
 const group=category(c.name,c.kind)
 const id='pm-'+c.group.toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,55)+'-'+createHash('sha256').update(group+'|'+c.group).digest('hex').slice(0,8)
 const sub=group==='Puchary'?(/plastik/i.test(c.name)?'Plastikowe':'Metalowe'):
  group==='Medale'?((c.size.match(/R[- ]*(\d+)\s*mm/i)?.[1]||'')+' mm').trim():
  group==='Akcesoria'?(/naklej|wklej|blaszka/i.test(c.name)?'Wklejki':/herb/i.test(c.name)?'Herby':'Materiały i dodatki'):group
 return {id,category:group,subcategory:sub==='mm'?group:sub,name:c.name,variants:[],updated:at}
}
export function makeVariant(c:Item,at:string):Variant{
 return {sku:c.sku,title:c.name,label:c.size||c.sku,image:'',price:c.gross,net:c.net??undefined,vat:23,
  specs:c.size?{'Wymiary':c.size}:{},ean:c.ean,...supply(c.qty,at)}
}
