'use client'
import {useState,type ComponentProps} from 'react'
const cached:Record<string,string>={
  "https://b.assecobs.com/_img/tryumf/6f1a3dd0-061b-4fae-8e58-ceec07ccb517/puchar-metalowy-zloty.jpg?org_if_sml=1&w=768": "/kategorie/2100.jpg",
  "https://b.assecobs.com/_img/tryumf/010cd040-5aa7-4313-be22-2b8d247e2130/dyplom-drewniany-z-grawerem-na-laminacie.png?org_if_sml=1&w=768": "/kategorie/hg15.jpg",
  "https://b.assecobs.com/_img/tryumf/8ccd84b4-6a0c-40cd-9af1-88f8c16be66c/figurka-plastikowa-zlota-pilka-nozna.jpg?org_if_sml=1&w=768": "/kategorie/f24.jpg",
  "https://b.assecobs.com/_img/tryumf/86044e78-ba3d-42e7-9616-9aceb52ee9a8/statuetka-szklana-z-rozklejona-podstawa.jpg?org_if_sml=1&w=768": "/kategorie/gs811-32.jpg",
  "https://b.assecobs.com/_img/tryumf/354533f0-eab9-4055-8792-b5f99b34381d/figurka-plastikowa-zlota-pilka-nozna.jpg?org_if_sml=1&w=768": "/kategorie/h429-g.jpg",
  "https://b.assecobs.com/_img/tryumf/3c1f753c-91de-45b3-bae3-7ed6c4f14ccc/medal-zloty-50-mm.jpg?org_if_sml=1&w=768": "/kategorie/mmc30050.jpg",
  "https://b.assecobs.com/_img/tryumf/722c6142-7f45-4ed4-b229-cabe578c716d/wstazka-11-mm-czarno-czerwono-zolta.png?org_if_sml=1&w=768": "/kategorie/v8-bk-r-y.jpg"
}
export function Photo({src,alt,...props}:ComponentProps<'img'>){
 const [failed,setFailed]=useState<unknown>()
 return !src||failed===src ? <span className="noimage" role="img" aria-label={alt}>Zdjęcie w przygotowaniu</span> : <img alt={alt||''} loading="lazy" decoding="async" referrerPolicy="no-referrer" {...props} src={typeof src==='string'&&cached[src]?cached[src]:src} onError={()=>setFailed(src)}/>
}
