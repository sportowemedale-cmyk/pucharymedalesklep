'use client'
import {useEffect,useRef} from 'react'
import Link from 'next/link'

type Flags={statistics:boolean;marketing:boolean}
const key='pmPrivacy-v2'
const ga=process.env.NEXT_PUBLIC_GA4_ID,gtm=process.env.NEXT_PUBLIC_GTM_ID,pixel=process.env.NEXT_PUBLIC_META_PIXEL_ID
const stats=!!(ga&&/^G-[A-Z0-9]+$/.test(ga)||gtm&&/^GTM-[A-Z0-9]+$/.test(gtm))
const ads=!!pixel&&/^\d{6,22}$/.test(pixel)
function consent():Flags|null{
 try{
  const c=JSON.parse(localStorage.getItem(key)||'null')
  if(c&&typeof c.statistics==='boolean'&&typeof c.marketing==='boolean')return c
 }catch{}
 return null
}
function load(src:string){
 const script=document.createElement('script')
 script.src=src;script.async=true;script.referrerPolicy='no-referrer'
 document.head.appendChild(script)
}
function initialize(c:Flags){
 if(!/^\/(?:katalog|produkt\/[a-z0-9-]+|zestaw)?$/.test(location.pathname)||location.search||location.hash)return
 const w=window as Window&{dataLayer?:unknown[];fbq?:unknown;pmStarted?:boolean}
 if(w.pmStarted)return
 w.pmStarted=true
 if(stats&&c.statistics){
  const list=w.dataLayer??=[]
  // gtag consumes an Arguments object. Analytics only, advertising disabled.
  // eslint-disable-next-line prefer-rest-params -- Google's command queue distinguishes array entries from Arguments.
  function push(command:string,...params:unknown[]){if(command&&params.length)list.push(arguments)}
  push('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'})
  if(gtm&&/^GTM-[A-Z0-9]+$/.test(gtm)){
   list.push({'gtm.start':Date.now(),event:'gtm.js'})
   load('https://www.googletagmanager.com/gtm.js?id='+gtm)
  }else if(ga&&/^G-[A-Z0-9]+$/.test(ga)){
   push('js',new Date());push('config',ga,{allow_google_signals:false,allow_ad_personalization_signals:false})
   load('https://www.googletagmanager.com/gtag/js?id='+ga)
  }
 }
 if(ads&&c.marketing&&!w.fbq){
  const queue:unknown[][]=[]
  const fbq=Object.assign((...args:unknown[])=>{if(fbq.callMethod)fbq.callMethod(...args);else queue.push(args)},
   {loaded:true,version:'2.0',queue,callMethod:undefined as undefined|((...args:unknown[])=>void)})
  w.fbq=fbq
  fbq('init',pixel);fbq('track','PageView')
  load('https://connect.facebook.net/en_US/fbevents.js')
 }
}
export function Privacy(){
 const dialog=useRef<HTMLDialogElement>(null)
 const statistic=useRef<HTMLInputElement>(null),marketing=useRef<HTMLInputElement>(null)
 function open(){
  const c=consent()
  if(statistic.current)statistic.current.checked=!!c?.statistics
  if(marketing.current)marketing.current.checked=!!c?.marketing
  dialog.current?.showModal()
 }
 useEffect(()=>{
  if(!stats&&!ads)return
  const c=consent()
  if(!c)open()
  else initialize(c)
  function change(event:StorageEvent){if(event.key===key)location.reload()}
  window.addEventListener('storage',change)
  return ()=>window.removeEventListener('storage',change)
 },[])
 function save(statistics=false,marketing=false){
  try{localStorage.setItem(key,JSON.stringify({statistics,marketing,at:Date.now()}))}catch{return dialog.current?.close()}
  dialog.current?.close()
  if(stats||ads)location.reload()
 }
 return <><button onClick={open}>Ustawienia cookies</button>
 <dialog ref={dialog} className="pmDialog" aria-label="Ustawienia cookies"><div className="lightBox pmPrivacy">
 <h2>Ustawienia cookies</h2><p>Koszyk, ulubione i historia korzystają z pamięci przeglądarki. Sesja wymaga niezbędnych cookies. W każdej chwili możesz zmienić wybór w stopce.</p>
 {stats&&<label><input ref={statistic} type="checkbox"/> Statystyki odwiedzin Google Analytics</label>}
 {ads&&<label><input ref={marketing} type="checkbox"/> Marketing z Meta Pixel</label>}
 {!stats&&!ads&&<p>Statystyki i marketing są wyłączone w tej wersji.</p>}
 <Link prefetch={false} href="/cookies" onClick={()=>dialog.current?.close()}>Polityka cookies</Link>
 <button className="pmBtn" onClick={()=>save()}>Tylko niezbędne</button>
 {(ads||stats)&&<><button className="pmBtn" onClick={()=>save(stats,ads)}>Akceptuję wszystkie</button>
 <button onClick={()=>save(!!statistic.current?.checked,!!marketing.current?.checked)}>Zapisz wybrane</button></>}
 </div></dialog></>
}
