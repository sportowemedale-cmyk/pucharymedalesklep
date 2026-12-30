'use client'

import Link from 'next/link'
import {useState} from 'react'
import type {Line} from '../types'
import {indexProducts,money} from '../lib/shopCommon'
import {ribbonPlan,ribbonOptions,ribbonSkus} from '../lib/ribbons'
import {Photo} from './Photo'
import {useCart,useProducts} from './ShopBase'
import styles from './RibbonSuggestion.module.css'

type Props={lines:Line[];idx:ReturnType<typeof indexProducts>;compact:boolean;addRibbons:(next:Line[],label:string)=>void}

export function RibbonSuggestion({lines,idx,compact,addRibbons}:Props){
  const cart=useCart()
  const {needs,needsHelp}=ribbonPlan(lines,idx)
  const products=useProducts(needs.flatMap(ribbonSkus))
  if(products.loading)return null
  const offers=needs.map(need=>({need,options:ribbonOptions(need,products.index,lines)}))
  if(!offers.some(o=>o.options.length)&&(needsHelp||offers.length)){
    return <section className={styles.offer+' sh-no-print '+styles.help+(compact?' '+styles.compact:'')}>
      <h3>Potrzebujesz wstążek?</h3>
      <p>Zadzwoń, a sprawdzimy, które pasują do Twoich medali.</p>
      <div>
        <a href="tel:+48667281723">667 281 723</a>
        <Link href="/katalog?kategoria=Wst%C4%85%C5%BCki" onClick={cart.close}>Zobacz wstążki</Link>
      </div>
    </section>
  }
  return offers.map(({need,options})=><Suggestion key={need.widths.join('-')} lines={lines} compact={compact} addRibbons={addRibbons}
    v3={need.widths[0]===20} options={options}/>)
}

function Suggestion({lines,compact,v3,options,addRibbons}:Pick<Props,'lines'|'compact'|'addRibbons'>&{
  v3:boolean;options:ReturnType<typeof ribbonOptions>
}){
  const [sku,select]=useState('')
  const option=options.find(o=>o.line.sku===sku)??options[0]
  if(!option)return null
  const {line,label,image,merge}=option
  const {qty,price}=line
  const title=v3?'Wstążki V3 do medali':'Wstążki do medali'
  const action='Dodaj '+qty+' szt. za '+money(qty*price)
  function add(){
    const next=[...lines]
    if(merge<0)next.push(line)
    else next[merge]={...line,qty:lines[merge].qty+qty}
    addRibbons(next,'Dodano wstążki · '+qty+' szt. · '+label)
  }
  return <section className={styles.offer+' sh-no-print'+(compact?' '+styles.compact:'')}>
    <div className={styles.content}>
      <div className={styles.picture}><Photo alt="" src={image}/></div>
      <div className={styles.description}>
        <h3>{v3?'Dodać wstążki V3?':'Dodać wstążki do medali?'}</h3>
        <span aria-live="polite">{money(price)} za sztukę</span>
      </div>
      <select aria-label={title+' – kolor i szerokość'} value={line.sku} onChange={e=>select(e.target.value)}>
        {options.map(o=><option key={o.line.sku} value={o.line.sku}>{o.label}</option>)}
      </select>
      <button type="button" className="sh-btn sh-alt" onClick={add} aria-label={action+' · '+title+' · '+label}>
        {action}
      </button>
    </div>
  </section>
}
