'use client'

import Link from 'next/link'
import {useRef,useState} from 'react'
import {ArrowRight,ChevronLeft,ChevronRight,Expand,X} from 'lucide-react'
import {catPath} from '../lib/common'

// Order of the first four photos matches the gallery inputs in the CMS.
const photos=[
 ['galeria/smoki','Medale odlewane','Medale','Smoczy relief na srebrnym i złotym medalu'],
 ['mob1','Puchary','Puchary','Trzy złote puchary z geometrycznym zdobieniem'],
 ['mob0','Statuetki','Statuetki','Statuetki dla koszykarzy, szachistów i golfistów'],
 ['galeria/drakens','Trofea klubowe','Trofea','Trofea z emblematem Drakens Iława na drewnianych podstawach'],
 ['galeria/polmaraton','Medale biegowe','Medale','Medale z górskim pejzażem na Śnieżny Półmaraton pod Górkę'],
 ['galeria/litery','Wypukłe litery','Medale','Zbliżenie na napisy w kolorze złota, srebra i brązu'],
 ['galeria/azur','Ażurowe detale','Medale','Niebieski medal z ażurowym wzorem na tle płatków śniegu'],
 ['galeria/piramida','Nietypowe kształty','Medale','Złota nagroda w kształcie piramidy na jasnym sznurku']
]

export function Gallery({images,full=false}:{images?:string[];full?:boolean}){
 const dialog=useRef<HTMLDialogElement>(null)
 const touch=useRef<{clientX:number;clientY:number}|null>(null)
 const [index,select]=useState<number|null>(null)
 const items=photos.map(([file,name,category,alt],i)=>({
  name,category,src:images?.[i]||'/tryumf/'+file+'.webp',alt:images?.[i]?name:alt
 }))
 const active=items[index??0]
 function move(step:number){select(i=>((i??0)+step+items.length)%items.length)}
 return <>
  <div className="galleryGrid">{items.slice(0,full?items.length:4).map(({name,category,src,alt},i)=>
   <div key={name}>
    <button className="galleryPhoto" aria-label={'Powiększ zdjęcie – '+name}
     onClick={()=>{select(i);dialog.current?.showModal()}}>
     <img src={src} alt={alt} loading="lazy" decoding="async"/>
     <span><Expand size={16}/></span>
    </button>
    <Link prefetch={false} href={catPath(category)}>{name}<ArrowRight size={17}/></Link>
   </div>
  )}</div>
  <dialog onClose={()=>select(null)} ref={dialog} className="galleryView" aria-label="Galeria nagród Tryumf"
   onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}
   onKeyDown={e=>{if(e.key==='ArrowLeft')move(-1);if(e.key==='ArrowRight')move(1)}}>
   <div className="galleryFrame">
    <button className="galleryClose" aria-label="Zamknij galerię" onClick={()=>dialog.current?.close()}><X/></button>
    <div className="galleryImage" onTouchStart={e=>{touch.current=e.touches.length===1?e.touches[0]:null}}
     onTouchEnd={e=>{
      const start=touch.current,end=e.changedTouches[0]
      if(!start||!end)return
      const dx=end.clientX-start.clientX
      if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(end.clientY-start.clientY))move(dx<0?1:-1)
     }}>
     {index!==null&&<img key={active.src} src={active.src} alt={active.alt}/>}
    </div>
    <div className="galleryControls">
     <button aria-label="Poprzednie zdjęcie" onClick={()=>move(-1)}><ChevronLeft/></button>
     <div aria-live="polite">{active.name}<small>Tryumf · {(index??0)+1} / {items.length}</small></div>
     <button aria-label="Następne zdjęcie" onClick={()=>move(1)}><ChevronRight/></button>
    </div>
   </div>
  </dialog>
 </>
}
