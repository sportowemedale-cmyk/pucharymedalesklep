'use client'
import {useSyncExternalStore,useState,useEffect} from 'react'
import {Heart} from 'lucide-react'
const fav='pmFavoritesT'
export function read(key:string):string[]{try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return []}}
export function save(key:string,items:string[]){try{localStorage.setItem(key,JSON.stringify(items)); window.dispatchEvent(new Event('pmStorage'))}catch{}}
function listen(fn:()=>void){window.addEventListener('pmStorage',fn);window.addEventListener('storage',fn);return ()=>{window.removeEventListener('pmStorage',fn);window.removeEventListener('storage',fn)}}
export function useStored(key:string):string[]{return JSON.parse(useSyncExternalStore(listen,()=>JSON.stringify(read(key)),()=>'[]'))}
export function useFavorites(){return useStored(fav)}
export function Favorite({id}:{id:string}){
 const all=useFavorites(),on=all.includes(id)
 const [changed,set]=useState(false)
 useEffect(()=>{if(changed){const t=setTimeout(()=>set(false),1450);return ()=>clearTimeout(t)}},[changed])
 return <button type="button" className={'favorite '+(on?'liked':'')} aria-pressed={on} aria-label={on?'Usuń z ulubionych':'Dodaj do ulubionych'} onClick={()=>{save(fav,on?all.filter(x=>x!==id):[id,...all]);set(true)}}><Heart size={21} fill={on?'currentColor':'none'}/>{changed&&<span role="status">{on?'Zapisano':'Usunięto'}</span>}</button>
}
