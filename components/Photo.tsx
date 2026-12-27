'use client'
import {useState,type ComponentProps} from 'react'
export function Photo({src,alt,...props}:ComponentProps<'img'>){
 const [failed,setFailed]=useState<unknown>()
 return !src||failed===src ? <span className="noimage" role="img" aria-label={alt}>Zdjęcie w przygotowaniu</span> : <img alt={alt||''} loading="lazy" decoding="async" referrerPolicy="no-referrer" {...props} src={src} onError={()=>setFailed(src)}/>
}
