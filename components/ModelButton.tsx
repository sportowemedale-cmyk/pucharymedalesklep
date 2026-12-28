'use client'
import {useEffect,useRef,useState} from 'react'
import {Box,X} from 'lucide-react'
export function ModelButton({medal=false}:{medal?:boolean}){
 const ref=useRef<HTMLDialogElement>(null),view=useRef<HTMLDivElement>(null)
 const [active,set]=useState(false),[silver,change]=useState(false),[failed,fail]=useState(false)
 useEffect(()=>{
  if(!active)return
  let alive=true,stop:(()=>void)|undefined
  import('./StudioModel').then(({render})=>{if(alive&&view.current)stop=render(view.current,medal,silver)}).catch(()=>fail(true))
  return ()=>{alive=false;stop?.()}
 },[active,silver,medal])
 return <><button type="button" className="modelOpen" onClick={()=>{ref.current?.showModal();set(true)}}><Box size={18}/>Zobacz w 3D</button>
 <dialog ref={ref} className="studioModel" onClose={()=>set(false)} aria-label="Model poglądowy">
 <button aria-label="Zamknij model" onClick={()=>ref.current?.close()}><X/></button>
 <h2>{medal?'Medal':'Puchar'} · model poglądowy</h2>
 <div ref={view}>{failed&&<img src={medal?'/studio/1.webp':'/studio/0.webp'} alt="Widok zastępczy"/>}</div>
 {failed?<p>Widok 3D niedostępny w tej przeglądarce.</p>:<><p>Przeciągnij lub użyj strzałek, żeby obrócić model.</p>
 {['Złoto','Srebro'].map((m,i)=><button key={m} aria-pressed={silver===!!i} onClick={()=>change(!!i)}>{m}</button>)}</>}
 </dialog></>
}
