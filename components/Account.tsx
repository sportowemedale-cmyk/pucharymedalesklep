'use client'
import {useEffect,useState} from 'react'
import {shopApi} from './ShopBase'
import {read,save} from './Favorite'
export type Client={email:string;profile:{person?:string;address?:string;phone?:string;favorites?:string[]}}
const actions={register:'Załóż konto',login:'Zaloguj się',forgot:'Wyślij link',reset:'Ustaw nowe hasło',profile:'Zapisz profil i ulubione'}
export function Profile({client,reload}:{client?:Client;reload:()=>void}){
 const [mode,set]=useState<keyof typeof actions>(client?'profile':'login')
 const [msg,tell]=useState(''),[busy,wait]=useState(false)
 useEffect(()=>{if(location.hash.startsWith('#reset='))set('reset')},[])
 return <form className="sh-stack" key={mode} onSubmit={async e=>{
  e.preventDefault();wait(true);tell('')
  const form=Object.fromEntries(new FormData(e.currentTarget))
  try{
   await shopApi(mode==='profile'?{action:mode,profile:{...form,favorites:read('pmFavoritesT')}}:{action:mode,...form,key:location.hash.slice(7)})
   if(mode==='forgot')tell('Jeśli adres jest zarejestrowany, otrzymasz e-mail.')
   else if(mode==='reset'){history.replaceState(null,'','/konto');set('login');tell('Hasło zostało zmienione.')}
   else{
    if(mode==='login'){
     const data=await shopApi<{client:Client}>()
     save('pmFavoritesT',Array.from(new Set([...read('pmFavoritesT'),...data.client.profile.favorites||[]])))
    }
    reload()
   }
  }catch(err){tell((err as Error).message)}finally{wait(false)}
 }}>
 <h2>{client?'Twój profil':mode==='forgot'?'Odzyskaj dostęp':actions[mode]}</h2>
 <small>Konto testowe. Użyj fikcyjnych danych i osobnego hasła.</small>
 {mode==='profile'?<><strong>{client?.email}</strong>
 {(['person','phone','address'] as const).map((field,i)=><label className="sh-field" key={field}>{['Imię i nazwisko','Telefon','Adres dostawy'][i]}<input maxLength={[90,22,200][i]} name={field} defaultValue={client?.profile[field]}/></label>)}</>:<>
 {mode!=='reset'&&<label className="sh-field">E-mail<input required type="email" autoComplete="email" name="email"/></label>}
 {mode!=='forgot'&&<label className="sh-field">Hasło (min. 12 znaków)<input required type="password" autoComplete={mode==='login'?'current-password':'new-password'} name="password" minLength={12} maxLength={128}/></label>}</>}
 <button className="sh-btn" disabled={busy}>{actions[mode]}</button>
 {!client&&<><button type="button" className="sh-link" onClick={()=>{tell('');set(mode==='login'?'register':'login')}}>{mode==='login'?'Utwórz konto':'Wróć do logowania'}</button>
 {mode==='login'&&<button type="button" className="sh-link" onClick={()=>{tell('');set('forgot')}}>Nie pamiętam hasła</button>}</>}
 {msg&&<p role="status">{msg}</p>}
 </form>
}
const labels:Record<string,string>={pending:'Oczekuje',success:'Symulacja udana',error:'Odmowa',cancel:'Anulowano',retry:'Ponów próbę',refund:'Zwrot testowy'}
export function Payment({order,status,amount}:{order:string;status?:string;amount?:number|null}){
 const [state,set]=useState(status),[error,tell]=useState(''),[busy,wait]=useState(false)
 if(!state||!amount)return <p>Kwota wymaga potwierdzenia przez pracownię.</p>
 return <div className="sh-stack-xs"><strong>Symulacja płatności · {labels[state]}</strong>
 <p>{(amount/100).toFixed(2).replace('.',',')} zł · bez obciążenia konta</p>
 <div className="sh-row">{(state==='pending'?['success','error','cancel']:state==='success'?['refund']:state==='refund'?[]:['retry']).map(result=><button type="button" key={result} className="sh-btn sh-alt" disabled={busy} onClick={async()=>{
  wait(true);tell('')
  try{const r=await shopApi<{payment:string}>({action:'payment',data:{order,result,amount,event:crypto.randomUUID()}});set(r.payment)}catch(e){tell((e as Error).message)}finally{wait(false)}
 }}>{result==='success'?'Symuluj sukces':result==='cancel'?'Anuluj':labels[result]}</button>)}</div>
 {error&&<p role="alert">{error}</p>}</div>
}
