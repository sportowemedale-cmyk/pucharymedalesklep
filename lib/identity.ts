import {createHash,randomBytes,scrypt,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
import {sql,StoreError} from './store'
import {z} from 'zod'
import nodemailer from 'nodemailer'
const derive=promisify(scrypt)
export const digest=(s:string)=>createHash('sha256').update(s).digest('hex')
const token=()=>randomBytes(32).toString('hex')
export const profile=z.object({person:z.string().max(90),address:z.string().max(200),phone:z.string().max(22),favorites:z.array(z.string().max(160)).max(150).optional()})
const login=z.object({email:z.email().max(200).toLowerCase(),password:z.string().min(12).max(128)})
export const auth=z.discriminatedUnion('action',[
 login.extend({action:z.literal('login')}),login.extend({action:z.literal('register')}),
 z.object({action:z.literal('profile'),profile}),
 z.object({action:z.literal('forgot'),email:z.email().max(200).toLowerCase()}),
 z.object({action:z.literal('reset'),password:z.string().min(12).max(128),key:z.string().length(64)})
])
export async function identity(session:string){
 if(!sql)return
 const [c]=await sql`select c.id,c.email,c.profile from pm_sessions s join pm_clients c on c.id=s.client where s.token=${digest(session)} and s.expires>now()`
 return c as {id:string;email:string;profile:z.infer<typeof profile>}|undefined
}
export async function notify(to:string,subject:string,text:string){
 if(!process.env.SMTP_URL||!process.env.MAIL_FROM)return false
 await nodemailer.createTransport(process.env.SMTP_URL).sendMail({from:process.env.MAIL_FROM,to,subject,text})
 return true
}
export async function authenticate(body:z.infer<typeof auth>,session:string){
 if(!sql)throw new StoreError('Konta wymagają połączenia z bazą.',503)
 const fresh=token(),salt=token()
 if(body.action==='profile'){
  const c=await identity(session)
  if(!c)throw new StoreError('Zaloguj się.',401)
  await sql`update pm_clients set profile=${sql.json(body.profile)} where id=${c.id}`
  return
 }
 if(body.action==='forgot'){
  if(!process.env.SMTP_URL||!process.env.MAIL_FROM||!process.env.NEXT_PUBLIC_SITE_URL)throw new StoreError('Odzyskiwanie hasła wymaga konfiguracji poczty.',503)
  const rows=await sql`update pm_clients set reset=${digest(fresh)},expires=now()+interval '20 minutes' where email=${body.email} returning id`
  if(rows.length)await notify(body.email,'Zmiana hasła do konta testowego','Otwórz w ciągu 20 minut '+process.env.NEXT_PUBLIC_SITE_URL+'/konto#reset='+fresh)
  return
 }
 const hash=async(s:string)=>(await derive(body.password,s,64) as Buffer)
 const encode=async()=>salt+':'+(await hash(salt)).toString('hex')
 if(body.action==='reset'){
  const password=await encode()
  await sql.begin(async t=>{
   const [c]=await t`update pm_clients set password=${password},reset=null,expires=null where reset=${digest(body.key)} and expires>now() returning id`
   if(!c)throw new StoreError('Nieprawidłowy lub wygasły link.')
   await t`delete from pm_sessions where client=${c.id}`
  })
  return
 }
 let id:string
 if(body.action==='register'){
  const [user]=await sql`insert into pm_clients(email,password) values(${body.email},${await encode()}) on conflict do nothing returning id`
  if(!user)throw new StoreError('Nie można utworzyć konta. Spróbuj logowania.')
  id=user.id
 }else{
  const [user]=await sql`select id,password from pm_clients where email=${body.email}`
  const [s,key]=(user?.password||salt+':').split(':')
  const result=await hash(s)
  if(!user||!timingSafeEqual(result,Buffer.from(key,'hex')))throw new StoreError('Błędny e-mail lub hasło.',401)
  id=user.id
 }
 await sql`insert into pm_sessions values(${digest(fresh)},${id},now()+interval '30 days')`
 await sql`delete from pm_sessions where expires<now() or token=${digest(session)}`
 return fresh
}
