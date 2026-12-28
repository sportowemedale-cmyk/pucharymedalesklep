'use client'
import {useState} from 'react'
import {ArrowRight} from 'lucide-react'
import Link from 'next/link'
const options=[['Puchar','2100',0],['Medal','mmc30050',1],['Szkło','m65',3]] as const
export function Studio(){
 const [index,select]=useState(0),[text,set]=useState(''),[font,choose]=useState('Klasyczny')
 const [,id,image]=options[index]
 return <section className="studioEditor">
  <div className="sample"><img src={'/studio/'+image+'.webp'} loading="lazy" alt={options[index][0]}/><div className="plateDemo" style={{fontFamily:font==='Nowoczesny'?'inherit':'Georgia, serif',fontStyle:font==='Kursywa'?'italic':'normal'}}>{text||'I miejsce\nTurniej o Puchar Miasta'}</div></div>
  <div className="sh sh-stack"><h2>Dodaj dedykację</h2>
  <div className="pmTabs">{options.map(([name],i)=><button key={name} onClick={()=>select(i)} aria-pressed={i===index}>{name}</button>)}</div>
  <label className="sh-field">Treść na nagrodzie<textarea maxLength={140} rows={3} value={text} onChange={e=>set(e.target.value)} placeholder="Miejsce, nazwa wydarzenia i data"/></label>
  <label className="sh-field">Krój pisma<select value={font} onChange={e=>choose(e.target.value)}>{['Klasyczny','Nowoczesny','Kursywa'].map(f=><option key={f}>{f}</option>)}</select></label>
  <small>Podgląd poglądowy. Na karcie wybranego modelu dopasujesz rozmiar, logo i osobne napisy.</small>
  <Link prefetch={false} href={'/produkt/'+id+'?projekt=1'} onClick={()=>sessionStorage.setItem('pmDesign',JSON.stringify({id,text,font}))} className="sh-btn">Dopasuj model i napis <ArrowRight size={17}/></Link>
  </div></section>
}
