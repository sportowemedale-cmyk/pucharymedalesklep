import type {NextRequest} from 'next/server'
import {createHmac,timingSafeEqual} from 'node:crypto'
import {areas,roles,type Role} from '../tools/sync-ui'
import {StoreError} from './store'

const fail=(msg:string,status:number):never=>{throw new StoreError(msg,status)}
export const prod=process.env.NODE_ENV==='production'
export const cookieName=(prod?'__Host-':'')+'pm-panel'
export const timeout=60*60*4
export const keys={
  owner:process.env.ADMIN_TOKEN,admin:process.env.ADMIN_MANAGER_TOKEN,orders:process.env.ADMIN_ORDERS_TOKEN,
  production:process.env.ADMIN_PRODUCTION_TOKEN,editor:process.env.ADMIN_EDITOR_TOKEN
}
export const enabled=(v:string|undefined):v is string=>!!v&&v.length>=32
export const same=(a:string,b:string)=>{
  const left=Buffer.from(a),right=Buffer.from(b)
  return left.length===right.length&&timingSafeEqual(left,right)
}
export function sign(key:string,message:string){
  return createHmac('sha256',key).update('pm.admin.v1.'+message).digest('base64url')
}
export function session(req:NextRequest):Role{
  const parts=req.cookies.get(cookieName)?.value?.split('.')||[]
  if(parts.length!==4)return fail('Zaloguj się do panelu.',401)
  const [role,exp,nonce,sig]=parts
  const verified=roles.find(v=>v===role)
  const key=verified&&keys[verified]
  if(!verified||!enabled(key)||!sig||!(Number(exp)>Date.now())||!same(sign(key,[role,exp,nonce].join('.')),sig))
    return fail('Zaloguj się do panelu.',401)
  return verified
}
export const authorize=(role:Role,capability:string)=>{
  if(!areas[role].includes(capability))fail('Brak uprawnień.',403)
}
