import type {Line,Product,Variant,Personal} from '../types'
import {inStock} from './common'
import {fonts,methods,inscriptionPrice,isCup,maxQty,salePrice,total,validQty} from './shopCommon'
import {ribbonPlan} from './ribbons'

export type EventKind='individual'|'team'|'festival'
export type Recipients='all'|'both'|'winners'|'cups'
export type Part='cups'|'medals'|'ribbons'
export type Picks=Partial<Record<Part,string>>
export type Preferences={
  event:EventKind;people:string;teams:string;players:string;budget:string
  recipients:Recipients;withRibbon:boolean;withInscription:boolean;caption:string
}
export const initial:Preferences={event:'individual',people:'30',teams:'6',players:'5',budget:'500',recipients:'both',withRibbon:true,withInscription:false,caption:''}
export const events:Record<EventKind,string>={individual:'Zawody indywidualne',team:'Turniej drużynowy',festival:'Bieg lub festyn'}
export const recipients:Record<Recipients,string>={both:'Wszyscy i podium',all:'Medale dla wszystkich',winners:'Tylko zwycięzcy',cups:'Same puchary'}
const cupIds=['9201','9202','9308','9306','7247','7260','7262','7235m','4173','3163','2085','2100','1076']
const medalIds=['mmc1032','mmc1132','mmc1140','mmc30050','mmc6060','mmc1270','mmc1170','mmc7010']
const ribbonIds=['v8-w-r','v8-bl','v8-r','v8-gn','v2-w-r','v2-bl','v2-r','v2-gn']
export const plannerIds=[...cupIds,...medalIds,...ribbonIds]
export const places=['I miejsce','II miejsce','III miejsce']
export const partNames:Record<Part,string>={cups:'Puchary',medals:'Medale',ribbons:'Wstążki'}
const colors=['złoty','srebrny','brązowy']
export function budgetCents(input:string){
 const value=input.trim().replace(/[\s\u00a0]/g,'').replace(',','.')
 if(!/^\d{1,8}(\.\d{1,2})?$/.test(value))return 0
 return Math.round(Number(value)*100)
}
export function count(value:string){
 const n=Number(value)
 return /^\d+$/.test(value.trim())&&n>0&&n<=maxQty?n:0
}

export function quantities(cfg:Preferences){
 const team=cfg.event==='team'
 const perTeam=team?count(cfg.players):1
 const competitors=team?count(cfg.teams):count(cfg.people)
 const people=competitors*perTeam
 const podium=Math.min(3,competitors)
 const cups=cfg.recipients==='all'?0:podium
 const medals=cfg.recipients==='cups'?0:cfg.recipients==='winners'?podium*perTeam:people
 return {people,perTeam,podium,cups,medals,ribbons:cfg.withRibbon?medals:0,budget:budgetCents(cfg.budget)}
}

function available(v:Variant,n:number){
 const stock=v.availability?.match(/([\d\s]+)\s*szt\./i)
 return !!v.image&&v.price!==null&&v.price>0&&inStock(v)&&!v.pack&&!v.specs.Opakowanie&&
   validQty(v,n)&&(!stock||Number(stock[1].replace(/\s/g,''))>=n)
}
const height=(v:Variant)=>Number(v.specs['Wysokość [cm]']?.replace(',','.'))
export type Bundle={
  part:Part;id:string;title:string;description:string;rank:number
  items:Variant[];lines:Line[];amount:number
}
function bundle(p:Product,part:Part,items:Variant[],qty:number,title:string,description:string,rank:number,cfg:Preferences):Bundle{
 const lines=items.map((v,i):Line=>{
  const personal:Personal|undefined=part==='cups'&&cfg.withInscription?{
    method:methods[1],font:fonts[0],align:'center',text:[places[i],cfg.caption.trim()].filter(Boolean).join('\n')
  }:undefined
  return {id:p.id,sku:v.sku,qty,personal,price:salePrice(p,v,qty,personal)}
 })
 return {part,id:p.id,items,title,description,rank,lines,amount:total(lines)!}
}

export function buildProposals(cfg:Preferences,catalog:Product[],picks:Picks={}){
 const q=quantities(cfg)
 const byId=new Map(catalog.map(p=>[p.id,p]))
 const cups:Bundle[]=[],medals:Bundle[]=[],ribbons:Bundle[]=[]
 const fees=cfg.withInscription?inscriptionPrice*q.cups:0
 if(q.people>0&&q.people<=maxQty&&q.budget>0){
  if(q.cups)for(const id of cupIds){
   const p=byId.get(id)
   if(!p||p.category!=='Puchary'||!isCup(p))continue
   const byColor=id==='9201'||id==='9202'
   const variants=p.variants.filter(v=>available(v,1)&&height(v)>0&&!/przykryw|podstawa osobno/i.test(v.label))
   const items=byColor?colors.slice(0,q.cups).map(c=>variants.find(v=>v.specs.Kolor===c)).filter((v):v is Variant=>!!v):
     variants.sort((a,b)=>height(b)-height(a)).slice(0,q.cups)
   if(items.length!==q.cups||(!byColor&&new Set(items.map(height)).size!==items.length))continue
   const dimensions=byColor?height(items[0]).toLocaleString('pl-PL')+' cm · '+items.map(v=>v.specs.Kolor).join(', '):
     items.map(v=>height(v).toLocaleString('pl-PL')).join(' / ')+' cm'
   const metal=/metalowy/i.test(p.name)
   const size=items.reduce((sum,v)=>sum+height(v),0)/q.cups
   cups.push(bundle(p,'cups',items,1,'Model '+id.toUpperCase(),dimensions,Math.min(54,size)+(metal?7:0),cfg))
  }
  if(q.medals)for(const id of medalIds){
   const p=byId.get(id)
   if(!p||p.category!=='Medale')continue
   const n=cfg.recipients==='winners'?q.podium:1
   const qty=q.medals/n
   const items=colors.slice(0,n).map(c=>p.variants.find(v=>v.specs.Kolor===c&&available(v,qty))).filter((v):v is Variant=>!!v)
   if(items.length!==n)continue
   const mm=Math.round(Number(items[0].specs['Średnica [cm]']?.replace(',','.'))*10)
   if(!mm)continue
   const label=n===1?'Złoty · '+id.toUpperCase():items.map(v=>v.specs.Kolor).join(', ')
   medals.push(bundle(p,'medals',items,qty,'Medal '+mm+' mm',label,mm,cfg))
  }
  if(q.ribbons)for(const id of ribbonIds){
   const p=byId.get(id)
   if(!p||p.category!=='Wstążki')continue
   const v=p.variants.find(v=>available(v,q.ribbons))
   if(!v)continue
   const name=(v.title||p.name).replace(/^Wstążka\s+\d+\s*mm\s*[-–]\s*/i,'')
   const mm=Math.round(Number(v.specs['Szerokość [cm]']?.replace(',','.'))*10)
   ribbons.push(bundle(p,'ribbons',[v],q.ribbons,name[0].toUpperCase()+name.slice(1),mm+' mm · '+v.sku,0,cfg))
  }
 }
 const groups={cups,medals,ribbons}
 const combinations:{parts:Bundle[];amount:number;rank:number}[]=[]
 const medalSets:{parts:Bundle[];rank:number}[]=[]
 if(!q.medals)medalSets.push({parts:[],rank:0})
 for(const medal of medals){
  if(!q.ribbons)medalSets.push({parts:[medal],rank:medal.rank})
  else for(const ribbon of ribbons){
   const variants=[medal,ribbon].flatMap(b=>b.items.map(variant=>[variant.sku,{variant,product:byId.get(b.id)!}] as const))
   const match=ribbonPlan([...medal.lines,...ribbon.lines],new Map(variants))
   if(!match.needs.length&&!match.needsHelp)medalSets.push({parts:[medal,ribbon],rank:medal.rank})
  }
 }
 for(const cup of q.cups?cups:[undefined]){
  for(const ms of medalSets){
   const parts=cup?[cup,...ms.parts]:ms.parts
   if(!parts.length)continue
   // Prioritise legible medal diameters and a clearly graduated podium. Prefer
   // the lower total on a tie, without using up the customer's entire limit.
   const rank=(cup?.rank||0)+(ms.rank>50?50+(ms.rank-50)*.34:ms.rank)*(q.medals>10?1:.55)
   combinations.push({parts,amount:parts.reduce((sum,p)=>sum+p.amount,0),rank})
  }
 }
 combinations.sort((a,b)=>a.amount-b.amount)
 const recommended=(list:typeof combinations)=>list.reduce<typeof combinations[number]|undefined>(
  (best,next)=>next.amount<=q.budget&&(!best||next.rank>best.rank)?next:best,undefined)
 const matches=combinations.filter(c=>c.parts.every(b=>!picks[b.part]||picks[b.part]===b.id))
 const choice=recommended(matches)||matches[0]
 const lines=choice?.parts.flatMap(b=>b.lines)||[]
 return {q,fees,groups,choice,lines,minimum:combinations[0]?.amount,automatic:recommended(combinations)}
}
