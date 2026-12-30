'use client'

import {useState,type CSSProperties} from 'react'
import {Check,Ruler} from 'lucide-react'
import type {Variant} from '../types'
import {money} from '../lib/shopCommon'
import type {ChoiceGroup} from '../lib/variantChoices'
import {Dialog} from './ShopBase'
import {Photo} from './Photo'
import styles from './PodiumPreview.module.css'

type Props={group:ChoiceGroup;selected:Variant[];amount:number|null;choose?():void}

export function PodiumPreview({group,selected,amount,choose}:Props){
  const [open,setOpen]=useState(false)
  const [level,setLevel]=useState(false)
  const chosen=group.items.filter(v=>selected.includes(v))
  // The chosen heights and the suggested trio both follow the product's podium order.
  const cups=(chosen.length>=3?chosen.slice(0,3):group.podium).map(v=>({
    sku:v.sku,image:v.image,height:Number(v.specs['Wysokość [cm]']?.replace(',','.'))
  }))
  if(cups.length!==3||cups.some(c=>!c.image||!Number.isFinite(c.height)||c.height<=0))return null
  const label=chosen.length>3?'Trzy najwyższe z wybranych':chosen.length===3?'Wybrane wysokości':'Proponowany zestaw'
  const difference=(cups[0].height-cups[2].height).toLocaleString('pl-PL')
  const close=()=>setOpen(false)
  return <div className={styles.wrap}>
    <button className={styles.open} type="button" aria-haspopup="dialog" onClick={()=>{setLevel(false);setOpen(true)}}>
      <Ruler size={21} aria-hidden/>Porównaj wysokości
    </button>
    {open&&<Dialog close={close} title="Porównanie wysokości">
      <div className={styles.preview}>
        <div className={styles.modes} role="group" aria-label="Ustawienie pucharów">
          {['Na podium','Obok siebie'].map((name,i)=>{
            const active=level===Boolean(i)
            return <button key={name} type="button" aria-pressed={active} onClick={()=>setLevel(Boolean(i))}>
              {active&&<Check size={18} aria-hidden/>}{name}
            </button>
          })}
        </div>
        <figure className={styles.scene}>
          <figcaption>{label}{group.name&&' · '+group.name.toLowerCase()}</figcaption>
          <div className={styles.stage} data-level={level}>
            {cups.map((c,i)=><div key={c.sku} className={styles.place} style={{'--ratio':c.height/cups[0].height} as CSSProperties}>
              <strong><span className={styles.sr}>{i+1}. miejsce · </span>{c.height.toLocaleString('pl-PL')} cm</strong>
              <div className={styles.photo}><Photo src={c.image} alt={'Puchar '+c.sku} loading="eager"/></div>
              <div className={styles.block}>
                <span aria-hidden>{['I','II','III'][i]}</span>
              </div>
            </div>)}
          </div>
        </figure>
        <p>Różnica między I a III miejscem wynosi <strong>{difference} cm</strong>.<br/>Proporcje na zdjęciach są orientacyjne.</p>
        <div className={styles.actions}>
          {choose&&<button type="button" className="sh-btn" onClick={()=>{close();choose()}}>
            Wybierz te 3 puchary · <span>{money(amount)}</span>
          </button>}
          <button type="button" onClick={close}>Wróć do zdjęć</button>
        </div>
      </div>
    </Dialog>}
  </div>
}
